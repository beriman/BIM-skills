import { informationRule, informationUseIssue } from '../information-use.mjs';
import { date, issue, list, text, unique } from './common.mjs';
import { projectModel } from './model.mjs';
import { evaluateTidp, evaluateMidp } from './plan.mjs';
import { evaluateSchedule } from './schedule.mjs';
import { costByElement, evaluateCost, valueProgress } from './cost.mjs';
import { evaluatePerformance } from './performance.mjs';
import { evaluateAssets } from './assets.mjs';

const technical = {
  '4D': ['schedule', evaluateSchedule],
  '5D': ['cost', evaluateCost],
  '6D': ['performance', evaluatePerformance],
  '7D': ['assets', evaluateAssets]
};
export const projectStages = Object.freeze(['TIDP', 'MIDP', ...Object.keys(technical)]);
const ready = stage => stage?.status === 'ready_for_review';
const block = (...issues) => ({ status: 'blocked', issues, rows: [] });
const result = data => ({ ...data, status: data.issues.length ? 'needs_clarification' : 'ready_for_review' });

// This local register checks declared metadata only. No project account or host permissions are granted.
export function projectContext(input, errors) {
  const { project, policy } = input ?? {};
  if (input?.version !== 1 || ![project?.id, project?.area, project?.purpose, project?.recipient].every(text) ||
      !date(project?.asOf) || typeof project?.synthetic !== 'boolean') {
    errors.push(issue('project_incomplete', 'Proyek', 'Periksa versi 1, proyek, area, tujuan, penerima, tanggal data dan penanda latihan.'));
    return;
  }
  const rule = informationRule({ projectId: project.id, id: policy?.id, revision: policy?.revision,
    purposes: { [project.purpose]: policy } }, { projectId: project.id, purpose: project.purpose });
  if (!rule || ![policy.id, policy.revision, policy.policyRef].every(text) ||
      !rule.allowed.every(item => text(item.suitabilityCode))) {
    errors.push(issue('information_policy_missing', 'Proyek', 'Cantumkan standar informasi, revisi, aturan dan pasangan keadaan dengan kode penggunaan.'));
    return;
  }
  if (!project.synthetic && [project.id, policy.id, ...rule.allowed.map(a => a.suitabilityCode)].some(s => /^SIM-/i.test(s))) {
    errors.push(issue('synthetic_project', 'Proyek', 'Ganti identitas dan kode contoh SIM-* atau gunakan mode latihan.'));
  }
  const sources = new Map(), current = new Map(), duplicate = new Set(), used = new Map();
  for (const item of list(input.sources)) {
    if (!text(item?.key) || sources.has(item.key)) {
      errors.push(issue('duplicate_source_key', item?.key, 'Isi kunci sumber yang unik di register.'));
      continue;
    }
    sources.set(item.key, item);
    if (item.currentForPurpose === true) {
      if (current.has(item.id) && current.get(item.id) !== item.revision) duplicate.add(item.id);
      current.set(item.id, item.revision);
    }
  }
  const rejected = new Map();
  function source(key) {
    if (!text(key)) return null;
    const item = sources.get(key);
    if (!project.synthetic && text(item?.id) && /^SIM-/i.test(item.id)) {
      rejected.set(key, issue('synthetic_source', key, 'Ganti sumber latihan SIM-* dengan bukti proyek atau gunakan mode latihan.'));
      return null;
    }
    if (!item || ![item.id, item.revision, item.locator, item.classification].every(text) ||
        (item.projectId !== undefined && item.projectId !== project.id) ||
        (item.area !== undefined && item.area !== project.area) ||
        (item.purpose !== undefined && item.purpose !== project.purpose) ||
        duplicate.has(item.id) || informationUseIssue(rule, item)) {
      rejected.set(key, issue('source_ineligible', key,
        'Periksa sumber, lokasi bukti, klasifikasi, revisi berlaku dan kode penggunaan untuk tujuan proyek.'));
      return null;
    }
    const { id, revision, locator, classification, informationState, suitabilityCode } = item;
    const record = { key, id, revision, locator, classification, informationState, suitabilityCode };
    used.set(key, record);
    return record;
  }
  if (!source(project.eir) || (project.bep != null && !source(project.bep))) {
    errors.push(issue('requirements_ineligible', 'Proyek', 'Rujuk EIR yang berlaku serta BEP bila dicantumkan.'));
  }
  return { project, source, used, rejected };
}

function containerIssue(stage, config, model, plan, seen) {
  const id = config?.containerId;
  if (!text(id) || id === model.containerId || seen.has(id)) {
    return issue('container_conflict', id, 'Gunakan ID keluaran yang unik dan berbeda dari ID model.');
  }
  if (config.modelId !== model.containerId || config.modelRevision !== model.revision) {
    return issue('model_reference_mismatch', id, 'ID atau revisi model pada tahap ini berbeda dari sumber 3D.');
  }
  if (plan) {
    if (!ready(plan)) return issue('midp_not_ready', id, 'Periksa TIDP dan MIDP sebelum menggabungkan keluaran.');
    const rows = new Map(plan.rows.map(row => [row.id, row]));
    if (rows.get(id)?.stage !== stage || rows.get(model.containerId)?.stage !== '3D') {
      return issue('planned_stage_mismatch', id, 'Cocokkan tahap pada TIDP dengan model dan kontainer ' + stage + '.');
    }
    const stack = [id], visited = new Set();
    while (stack.length) {
      const key = stack.pop();
      if (visited.has(key)) continue;
      visited.add(key);
      for (const parent of rows.get(key)?.dependsOn ?? []) stack.push(parent);
    }
    if (!rows.has(model.containerId) || !visited.has(model.containerId)) {
      return issue('container_not_planned', id, 'Tautkan ID keluaran dengan kontainer model melalui dependensi di MIDP.');
    }
  }
}

function byElement(stage, plural) {
  if (!ready(stage)) return new Map();
  const rows = new Map();
  for (const row of stage.rows) {
    for (const id of plural ? row.elementIds : [row.elementId]) rows.set(id, row);
  }
  return rows;
}

function checkInstallations(stages) {
  const schedule = stages['4D'], assets = stages['7D'];
  const times = byElement(schedule, true);
  if (ready(assets) && assets.mode === 'installed' && ready(schedule)) {
    for (const row of assets.rows) {
      const activity = times.get(row.elementId);
      if (activity.actualPct !== 100 || !activity.actualStart || !activity.actualFinish ||
          row.installedOn < activity.actualStart || row.installedOn > activity.actualFinish) {
        assets.issues.push(issue('installation_progress_conflict', row.id,
          'Cocokkan bukti pemasangan dengan tanggal selesai dan progres 4D untuk elemen ' + row.elementId + '.'));
      }
    }
    if (assets.issues.length) {
      assets.status = 'needs_clarification';
      assets.summary = null;
    }
  }
}

// MIDP is in topological order. Only propagate a failure to its declared successors.
function gateSuccessors(stages) {
  if (!ready(stages.MIDP)) return;
  const blockers = new Set();
  // If a selected output cannot be linked to the plan, its declared successors
  // still depend on it. When the binding is known, only that exact ID can block.
  const unbound = new Set(Object.keys(technical).filter(key => stages[key] &&
    !stages.MIDP.rows.some(row => row.stage === key && row.id === stages[key].containerId)));
  const unresolvedIds = new Set([...unbound].map(key => stages[key].containerId));
  for (const row of stages.MIDP.rows) {
    const prior = row.dependsOn.filter(key => blockers.has(key));
    const key = row.stage;
    const stage = Object.hasOwn(technical, key) && stages[key];
    if (prior.length) {
      blockers.add(row.id);
      if (stage?.containerId === row.id) {
        stages[key] = { containerId: row.id, ...block(...stage.issues,
          issue('dependency_not_ready', row.id, 'Tinjau pendahulu MIDP yang tertahan. Periksa ' + prior.join(', ') + '.')) };
      }
    }
    if (unbound.has(key) || (stage?.containerId === row.id && !ready(stage)) ||
        (key !== '2D' && key !== '3D' && unresolvedIds.has(row.id))) blockers.add(row.id);
  }
}

// Tie together only independently usable outputs. An unknown actual is never a zero.
function connect(report, precision) {
  const { '4D': schedule, '5D': cost, '6D': performance, '7D': assets } = report.stages;
  const times = byElement(schedule, true), impacts = byElement(performance, false);
  const assetMap = byElement(assets, false);
  const amounts = ready(cost) ? costByElement(cost, precision) : new Map();
  if (!amounts) report.issues.push({ stage: '5D', ...issue('element_value_out_of_range', cost.containerId,
    'Periksa besaran harga dan ketelitian alokasi biaya elemen.') });
  report.links = report.model.elements.map(e => {
    const task = times.get(e.id), price = amounts?.get(e.id), asset = assetMap.get(e.id);
    return { elementId: e.id, type: e.type, activityId: task?.id ?? null, wbs: task?.wbs ?? null,
      plannedPct: task?.plannedPct ?? null, actualPct: task?.actualPct ?? null,
      items: price?.ids ?? [], estimate: price?.estimate ?? null, currency: cost?.totals?.currency ?? null,
      kgCO2e: impacts.get(e.id)?.kgCO2e ?? null, assetId: asset?.id ?? null, nextServiceOn: asset?.nextServiceOn ?? null };
  });
  if (!amounts || !ready(schedule) || !ready(cost)) return;
  const values = valueProgress(cost, schedule, precision);
  if (values) report.progressValue = values;
  else report.issues.push({ stage: '4D/5D', ...issue('progress_value_out_of_range', cost.containerId,
    'Verifikasi pemetaan dan ketelitian nilai progres untuk mata uang proyek.') });
}

export async function evaluateProject(input, { stage, modelFolder } = {}) {
  if (stage !== undefined && !projectStages.includes(stage)) throw new Error('Pilih tahap ' + projectStages.join(', ') + '.');
  const selected = stage === 'MIDP' ? ['TIDP', 'MIDP'] : stage ? [stage] : [...projectStages];
  const issues = [], stages = {};
  const ctx = projectContext(input, issues);
  const report = { version: 1, status: 'needs_clarification', selected, project: null, stages, issues, sources: [],
    informationManagement: { reference: 'ISO 19650', mode: 'local_declaration', cdeState: null }, operations: [] };
  if (ctx) {
    const { id, area, purpose, asOf, recipient, synthetic, eir, bep } = input.project;
    report.project = { id, area, purpose, asOf, recipient, synthetic, eir, bep };
    const { id: policyId, revision, policyRef, allowed } = input.policy;
    Object.assign(report.informationManagement, { policyId, revision, policyRef,
      allowed: allowed.map(({ informationState, suitabilityCode }) => ({ informationState, suitabilityCode })) });
  }
  if (issues.length) {
    for (const key of selected) stages[key] = block();
  } else {
    if (selected.includes('TIDP')) stages.TIDP = result(evaluateTidp(input.planning, ctx));
    if (selected.includes('MIDP')) stages.MIDP = result(evaluateMidp(input.planning, ctx, stages.TIDP));
    if (selected.some(key => Object.hasOwn(technical, key))) {
      const model = await projectModel(input.model, ctx, modelFolder);
      report.model = model;
      issues.push(...model.issues.map(error => ({ stage: '3D', ...error })));
      const seen = new Set();
      const ids = selected.filter(key => Object.hasOwn(technical, key)).map(key => input[technical[key][0]]?.containerId);
      if (!unique(ids)) for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) seen.add(id);
      for (const key of selected) {
        if (!Object.hasOwn(technical, key)) continue;
        const [section, evaluate] = technical[key], config = input[section];
        const fault = model.issues.length ? issue('model_not_ready', key, 'Selesaikan temuan model 3D terlebih dahulu.')
          : containerIssue(key, config, model, stages.MIDP, seen);
        const output = fault ? block(fault) : result(evaluate(config, { ...ctx, model, elements: model.elements }));
        stages[key] = { ...output, containerId: text(config?.containerId) ? config.containerId : null };
      }
      if (!model.issues.length) {
        checkInstallations(stages);
        gateSuccessors(stages);
        connect(report, input.cost?.moneyDecimals);
      }
    }
  }
  for (const [stage, output] of Object.entries(stages)) {
    issues.push(...output.issues.map(error => ({ stage, ...error })));
  }
  if (ctx) {
    issues.push(...[...ctx.rejected.values()].map(error => ({ stage: 'CDE', ...error })));
    report.sources = [...ctx.used.values()];
  }
  report.status = issues.length ? 'needs_clarification' : 'ready_for_review';
  return report;
}
