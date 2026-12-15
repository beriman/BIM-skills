import { hasText, inspectContractorPackage } from './contractor-intake.mjs';
import { blocked, evaluateStage, sameWallPlan } from './contractor-stages.mjs';
import { informationRule, informationSummary } from './information-use.mjs';
import manifest from '../workflows/kontraktor-paket-awal.v1.json' with { type: 'json' };

const requiredControls = ['authorizeContext', 'readAuthorizedMetadata', 'evidenceSupports', 'verifyRecord'];
const stageOrder = manifest.stages.map(stage => stage.id);

/**
 * Normalize through a trusted host and evaluate a contractor package without publication or edits.
 * Input refs and proposed facts carry no authorization. The host evaluates scope, revisions,
 * suitability for the purpose and support for each whole proposed record before it can be used.
 */
export async function evaluateContractorWorkflow(input, host) {
  const { projectId, scopeId, purpose } = input?.context ?? {};
  if (![projectId, scopeId, purpose].every(hasText) || !host ||
      requiredControls.some(name => typeof host[name] !== 'function')) {
    return { ...blocked('missing_project_or_host_controls'), operations: [] };
  }
  const context = { projectId, scopeId, purpose };
  if (await host.authorizeContext(context) !== true) {
    return { ...blocked('project_context_not_authorized'), operations: [] };
  }

  const profile = host.informationProfile;
  const rule = informationRule(profile, context);
  if ('informationProfile' in host && !rule) {
    return { ...blocked('information_profile_or_purpose_unavailable'), operations: [] };
  }
  const requested = input.requestedStages ?? manifest.stages
    .filter(({ id, includeByDefaultIfPresent }) => !includeByDefaultIfPresent || Object.hasOwn(input.deliverables ?? {}, id))
    .map(({ id }) => id);
  if (!Array.isArray(requested) || !requested.length || requested.some(stage => !stageOrder.includes(stage))) {
    return { ...blocked('unknown_or_missing_stage'), operations: [] };
  }
  const selected = new Set(requested);
  for (const { id, prerequisite } of [...manifest.stages].reverse()) {
    if (selected.has(id) && prerequisite) selected.add(prerequisite);
  }

  const review = await inspectContractorPackage(input, context, host, rule);
  const results = {};
  for (const { id: stage, prerequisite, categories = [] } of manifest.stages) {
    if (!selected.has(stage)) continue;
    const record = input.deliverables?.[stage];
    const absent = review.absent(categories);
    if (review.intake.understanding.status !== 'ready_to_plan') {
      results[stage] = blocked('project_context_incomplete');
    } else if (prerequisite && results[prerequisite]?.status !== 'ready_for_review') {
      results[stage] = blocked('prerequisite_not_ready', { prerequisite });
    } else if (absent.length) {
      results[stage] = blocked('package_documents_unavailable', { categories: absent });
    } else if (['2D', '3D'].includes(stage) && !review.geometryReady) {
      results[stage] = blocked('initial_package_needs_clarification');
    } else if (rule && record && ['2D', '3D'].includes(stage) && !hasText(record.containerId)) {
      results[stage] = blocked('missing_information_container_id');
    } else if (['TIDP', 'MIDP'].includes(stage) &&
        !['bep', 'eir'].some(category => review.hasCategory(record?.sources, category) && !review.absent([category]).length)) {
      results[stage] = blocked('planning_requirements_unavailable');
    } else if (!categories.every(category => review.hasCategory(record?.sources, category)) ||
        !await review.verified(stage, record)) {
      results[stage] = blocked('stage_evidence_missing_or_unverified');
    } else {
      results[stage] = await evaluateStage[stage](record, results, review, input.profile);
      if (stage === '3D' && results['2D']?.output && results['3D'].output) {
        const drawing = results['2D'].output, model = results['3D'].output;
        const duplicate = drawing.containerId && drawing.containerId === model.containerId;
        if (duplicate || !sameWallPlan(drawing.proposal.intent, model.proposal.intent)) {
          const reason = duplicate ? 'duplicate_information_container' : 'drawing_model_geometry_mismatch';
          results['2D'] = blocked(reason, { otherStage: '3D' });
          results['3D'] = blocked(reason, { otherStage: '2D' });
        }
      }
    }
  }

  const completed = requested.every(stage => results[stage].status === 'ready_for_review');
  return { status: completed ? 'ready_for_review' : 'needs_clarification',
    context, informationManagement: informationSummary(profile, rule), intake: review.intake, stages: results, operations: [] };
}
