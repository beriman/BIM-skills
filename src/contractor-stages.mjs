import { isDeepStrictEqual } from 'node:util';
import { planStraightWall, planStraightWall2D } from './drawing-to-3d.mjs';
import { drawings, hasText, isDate, key, list } from './contractor-intake.mjs';

export const blocked = (reason, details = {}) => ({ status: 'blocked', reason, ...details });
const ready = output => ({ status: 'ready_for_review', output });
const distinct = ids => new Set(ids).size === ids.length;
const finite = value => typeof value === 'number' && Number.isFinite(value);
const nonnegative = value => finite(value) && value >= 0;

function deliveryRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return false;
  const seen = new Map();
  for (const row of rows) {
    if (![row?.id, row?.title, row?.team, row?.owner, row?.format, row?.purpose, row?.acceptance, row?.milestone].every(hasText) ||
        !isDate(row.due) || !isDate(row.milestoneDate) || row.due > row.milestoneDate ||
        seen.has(row.id) || !Array.isArray(row.dependsOn) || !distinct(row.dependsOn) ||
        row.dependsOn.some(id => !seen.has(id) || seen.get(id) > row.due)) return false;
    seen.set(row.id, row.due);
  }
  return true;
}

function tidp(record) {
  const plans = list(record.plans);
  const rows = plans.flatMap(plan => list(plan?.rows));
  if (!Array.isArray(record.expectedTeams) || !record.expectedTeams.length ||
      !record.expectedTeams.every(hasText) || !distinct(record.expectedTeams) ||
      !distinct(plans.map(plan => plan?.team)) || plans.length !== record.expectedTeams.length ||
      plans.some(plan => !record.expectedTeams.includes(plan?.team) || !hasText(plan?.id) ||
        !hasText(plan?.revision) || !list(plan.rows).length || plan.rows.some(row => row?.team !== plan.team)) ||
      !distinct(plans.map(plan => plan?.id)) || !deliveryRows(rows)) {
    return blocked('incomplete_tidp');
  }
  return ready({ plans, sources: record.sources });
}

function midp(record, results) {
  const tidpPlans = results.TIDP.output.plans;
  const expected = new Map(tidpPlans.flatMap(plan => plan.rows.map(row =>
    [row.id, { ...row, tidp: { id: plan.id, revision: plan.revision } }])));
  if (!hasText(record.baseline) || !deliveryRows(record.rows) || record.rows.length !== expected.size ||
      record.rows.some(row => !isDeepStrictEqual(row, expected.get(row.id)))) {
    return blocked('midp_does_not_match_tidp');
  }
  return ready({ baseline: record.baseline, rows: record.rows, sources: record.sources });
}

function wallProposal(record, intake, kinds, plan, results) {
  const plans = results.TIDP?.output?.plans;
  if (record.containerId !== undefined && (!hasText(record.containerId) ||
      (plans && !plans.some(team => team.rows.some(row => row.id === record.containerId))))) {
    return blocked('unplanned_information_container');
  }
  const facts = new Map(intake.intake.understanding.draft.facts.map(fact => [fact.topic, fact.value]));
  if (!Array.isArray(record.views) || !kinds.every(kind => record.views.some(view => view?.kind === kind)) ||
      record.views.some(view => {
    const ref = { projectId: record.sources[0].projectId, id: view?.sheet, revision: view?.revision };
    const source = record.sources.find(refIn => key(refIn) === key(ref));
    const metadata = intake.sourceFor(source);
    return !kinds.includes(view?.kind) || metadata?.category !== view.kind ||
      metadata.informationState !== 'Published' ||
      view.frame !== facts.get('grid_and_frame') || view.level !== facts.get('location_and_levels');
  })) {
    return blocked('view_revision_grid_or_level_unverified');
  }
  const proposal = plan({ ...record, published: record.views.map(({ sheet, revision }) => ({ sheet, revision })) },
    { canRead: ({ sheet, revision }) => record.sources.some(ref => ref.id === sheet && ref.revision === revision) });
  if (proposal.status !== 'proposal_only') return blocked(proposal.reason, { issues: proposal.issues });
  const output = { proposal, elementIds: [proposal.intent.wall], sources: record.sources };
  if (record.containerId !== undefined) output.containerId = record.containerId;
  if (plan === planStraightWall2D) output.level = facts.get('location_and_levels');
  return ready(output);
}

export function sameWallPlan(a, b) {
  const samePoint = (first, second) => first[0] === second[0] && first[1] === second[1];
  return a.wall === b.wall && a.frame === b.frame && a.type === b.type && a.width === b.width &&
    ((samePoint(a.start, b.start) && samePoint(a.end, b.end)) ||
     (samePoint(a.start, b.end) && samePoint(a.end, b.start)));
}

function sequence(record, results) {
  const { baseline, activities, links } = record;
  if (!hasText(baseline) || !Array.isArray(activities) || !activities.length || !Array.isArray(links)) {
    return blocked('schedule_baseline_or_mapping_missing');
  }
  const seen = new Map();
  for (const activity of activities) {
    if (![activity?.id, activity?.wbs].every(hasText) || !isDate(activity.start) ||
        !isDate(activity.finish) || activity.finish < activity.start || seen.has(activity.id) ||
        !Array.isArray(activity.predecessors) || !distinct(activity.predecessors) ||
        activity.predecessors.some(id => !seen.has(id) || seen.get(id).finish > activity.start)) {
      return blocked('invalid_baseline_sequence');
    }
    seen.set(activity.id, activity);
  }
  const elements = results['3D'].output.elementIds;
  if (links.length !== elements.length || !distinct(links.map(link => link?.elementId)) ||
      links.some(link => !elements.includes(link?.elementId) || seen.get(link.activityId)?.wbs !== link.wbs ||
        !hasText(link?.wbs))) return blocked('unmapped_model_element_or_activity');
  return ready({ baseline, activities, links, modelSources: results['3D'].output.sources, sources: record.sources });
}

function cost(record, results, intake) {
  const { item, rate, measurement } = record;
  const intent = results['3D'].output.proposal.intent;
  if (record.elementId !== intent.wall || !hasText(item?.code) || item.unit !== 'm²' ||
      !nonnegative(item.quantity) || !nonnegative(item.contractValue) || !hasText(item.currency) ||
      !isDate(item.asOf) || !nonnegative(rate?.value) || rate.unit !== item.unit ||
      rate.currency !== item.currency || !isDate(rate.asOf) ||
      measurement?.rule !== 'gross_wall_area' || !nonnegative(measurement.tolerance) ||
      !Array.isArray(measurement.exclusions) || !measurement.exclusions.every(hasText) ||
      !hasText(measurement.spotCheck) || !intake.hasCategory([item.source], 'boq') ||
      !['boq', 'rates'].includes(intake.sourceFor(rate.source)?.category) ||
      !record.sources.some(ref => isDeepStrictEqual(ref, item.source)) ||
      !record.sources.some(ref => isDeepStrictEqual(ref, rate.source))) {
    return blocked('quantity_rule_item_or_rate_unverified');
  }
  const quantity = Number((intent.length * intent.height / 1_000_000).toFixed(9));
  const delta = Number((quantity - item.quantity).toFixed(9));
  if (Math.abs(delta) > measurement.tolerance) {
    return blocked('boq_quantity_mismatch', { quantity, contractQuantity: item.quantity, delta, unit: item.unit,
      rfi: intake.draftRfi(item.code, 'Mohon konfirmasi penyebab selisih kuantitas model dan BoQ serta dasar ukurnya.',
        [item.source, ...results['3D'].output.sources]) });
  }
  const estimate = quantity * rate.value;
  if (!Number.isFinite(estimate)) return blocked('estimate_out_of_range');
  return ready({ elementId: intent.wall, measurement, quantity, unit: item.unit, delta,
    estimate: { value: estimate, currency: rate.currency, asOf: rate.asOf },
    rate, contract: item, modelSources: results['3D'].output.sources, sources: record.sources });
}

async function attributes(stage, record, results, intake, profile) {
  const definition = profile?.uses?.[stage];
  const requirements = list(definition?.attributes);
  if (!hasText(definition?.purpose) || !requirements.length ||
      !requirements.every(hasText) || !distinct(requirements) ||
      !['bep', 'eir'].some(category => intake.hasCategory(definition.sources, category)) ||
      !await intake.verified('definition-' + stage, definition)) return blocked('project_use_undefined');
  const elements = results['3D'].output.elementIds;
  const rows = list(record.attributes);
  const attributeKey = row => JSON.stringify([row?.elementId, row?.name]);
  if (rows.length !== elements.length * requirements.length || !distinct(rows.map(attributeKey)) ||
      rows.some(row => !requirements.includes(row?.name) || !elements.includes(row?.elementId) ||
        (!hasText(row.value) && !finite(row.value) && typeof row.value !== 'boolean') ||
        !intake.sourceFor(row.source) ||
        !record.sources.some(ref => isDeepStrictEqual(ref, row.source)))) return blocked('attribute_evidence_missing');
  return ready({ purpose: definition.purpose, attributes: rows, requirementSources: definition.sources,
    modelSources: results['3D'].output.sources, sources: record.sources });
}

export const evaluateStage = {
  TIDP: tidp,
  MIDP: midp,
  '2D': (record, results, intake) => wallProposal(record, intake, ['plan', 'detail'], planStraightWall2D, results),
  '3D': (record, results, intake) => wallProposal(record, intake, drawings, planStraightWall, results),
  '4D': sequence,
  '5D': cost,
  '6D': (...args) => attributes('6D', ...args),
  '7D': (...args) => attributes('7D', ...args),
};
