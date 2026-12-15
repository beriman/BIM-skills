import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import example from '../examples/proyek-bim.json' with { type: 'json' };
import { evaluateProject } from '../src/project/evaluate.mjs';
import { createWallFiles } from '../src/wall-files.mjs';

const project = () => structuredClone(example);
const source = (input, key) => input.sources.find(row => row.key === key);
const technical = ['4D', '5D', '6D', '7D'];
const ready = 'ready_for_review';
const issue = (report, code) => assert.ok(report.issues.some(i => i.code === code), code);

test('one project links six local drafts by container, revision, element and evidence', async () => {
  const input = project();
  const report = await evaluateProject(input);
  assert.deepEqual(input, example);
  assert.deepEqual(report.issues, []);
  assert.equal(report.status, ready);
  assert.deepEqual(report.selected, ['TIDP', 'MIDP', ...technical]);
  assert.ok(report.selected.every(stage => report.stages[stage].status === ready));
  assert.deepEqual(report.operations, []);
  assert.equal(report.informationManagement.reference, 'ISO 19650');
  assert.equal(report.informationManagement.cdeState, null);
  assert.equal(report.stages.TIDP.teams.length, 5);
  assert.equal(report.stages.MIDP.rows.length, 6);
  for (const stage of technical) {
    const id = report.stages[stage].containerId;
    const row = report.stages.MIDP.rows.find(item => item.id === id);
    assert.ok(report.sources.some(s => s.id === row.tidpId && s.revision === row.tidpRevision));
  }
  assert.deepEqual(report.links.map(r => [r.elementId, r.activityId, r.estimate, r.kgCO2e, r.assetId]), [
    ['P1', 'A220', 3240000, 279.936, 'PT-L02-01'],
    ['P2', 'A230', 2160000, 186.624, 'PT-L02-02'],
    ['P3', 'A240', 1620000, 139.968, 'PT-L02-03'],
  ]);
  assert.equal(report.stages['5D'].totals.estimate, 7020000);
  assert.equal(report.stages['6D'].totalKgCO2e, 606.528);
  assert.equal(report.stages['6D'].energy.euiKwhM2Year, 115);
  assert.equal(report.stages['7D'].summary.assetCount, 3);
  assert.deepEqual(report.progressValue, { currency: 'IDR', planned: 4320000, recorded: 4104000, delta: -216000 });
});

test('stage selection follows only the required inputs and rejects unknown stages', async () => {
  const input = project();
  delete input.model;
  delete input.cost;
  delete input.schedule;
  delete input.assets;
  delete input.performance;
  for (const stage of ['TIDP', 'MIDP']) {
    const result = await evaluateProject(input, { stage });
    assert.equal(result.status, ready);
    assert.deepEqual(Object.keys(result.stages), stage === 'MIDP' ? ['TIDP', 'MIDP'] : ['TIDP']);
    assert.equal(result.model, undefined);
    assert.ok(!result.sources.some(s => s.key === 'MODEL'));
  }
  await assert.rejects(evaluateProject(input, { stage: '99D' }));
  const technicalOnly = project();
  delete technicalOnly.planning;
  for (const stage of technical) {
    const result = await evaluateProject(technicalOnly, { stage });
    assert.deepEqual(Object.keys(result.stages), [stage]);
    assert.equal(result.status, ready);
    assert.equal(result.links.length, 3);
    assert.equal(result.progressValue, undefined);
    if (stage !== '5D') assert.ok(!result.sources.some(s => s.key === 'RATE'));
  }
});

test('a stale MIDP pin holds the integrated package while the independent TIDP stays usable', async () => {
  const input = project();
  input.planning.midp.sources[0].revision = 'R01';
  const result = await evaluateProject(input);
  issue(result, 'midp_source_mismatch');
  assert.equal(result.stages.TIDP.status, ready);
  assert.ok(technical.every(stage => result.stages[stage].status !== ready));
  assert.equal(result.progressValue, undefined);
});

test('source use matches state and suitability as a pair, with no exposure of rejected rate data', async () => {
  const input = project();
  source(input, 'RATE').suitabilityCode = 'SIM-KOORD';
  const result = await evaluateProject(input);
  issue(result, 'source_ineligible');
  assert.ok(!result.sources.some(s => s.key === 'RATE'));
  assert.equal(result.stages['4D'].status, ready);
  assert.equal(result.stages['7D'].status, ready);
  assert.equal(result.stages['5D'].totals, null);
  assert.ok(result.stages['5D'].rows.every(r => r.rate === null));
  assert.ok(result.links.every(r => r.estimate === null));
  assert.equal(result.progressValue, undefined);
});

test('two current revisions are ambiguous and superseded evidence cannot revive an invalid stage', async () => {
  const input = project();
  const other = { ...source(input, 'SCH'), key: 'SCH-OLD', revision: 'R01' };
  input.sources.push(other);
  const ambiguous = await evaluateProject(input, { stage: '4D' });
  issue(ambiguous, 'source_ineligible');
  assert.equal(ambiguous.stages['4D'].rows.length, 0);
  other.currentForPurpose = false;
  assert.equal((await evaluateProject(input, { stage: '4D' })).status, ready);
  input.schedule.source = other.key;
  issue(await evaluateProject(input, { stage: '4D' }), 'source_ineligible');
});

test('incomplete projects, copied synthetic identifiers and duplicate source keys fail before model use', async () => {
  for (const [code, modify] of [
    ['project_incomplete', input => input.project.asOf = '2026-02-30'],
    ['synthetic_project', input => input.project.synthetic = false],
    ['information_policy_missing', input => input.policy.allowed = []],
    ['duplicate_source_key', input => input.sources.push({ ...input.sources[0] })],
    ['requirements_ineligible', input => source(input, 'EIR').currentForPurpose = false],
  ]) {
    const input = project();
    modify(input);
    const result = await evaluateProject(input);
    issue(result, code);
    assert.equal(result.model, undefined);
    assert.ok(Object.values(result.stages).every(stage => stage.status !== ready));
  }
});

test('each technical stage must name the exact model and revision even when evaluated alone', async () => {
  for (const [stage, section] of [['4D', 'schedule'], ['5D', 'cost'], ['6D', 'performance'], ['7D', 'assets']]) {
    for (const field of ['modelId', 'modelRevision']) {
      const input = project();
      input[section][field] = 'OTHER';
      const report = await evaluateProject(input, { stage });
      issue(report, 'model_reference_mismatch');
      assert.equal(report.stages[stage].rows.length, 0);
    }
  }
});

test('invalid or duplicated wall models and a second key for the same model as QA block technical outputs', async () => {
  for (const [code, modify] of [
    ['model_revision_unverified', input => delete input.model],
    ['model_revision_unverified', input => input.model.revision = 'R00'],
    ['invalid_wall_model', input => input.model.walls[2].wall = 'P1'],
    ['model_measurement_failed', input => input.model.walls[2] = { ...input.model.walls[0], wall: 'P3' }],
    ['model_mode_conflict', input => input.model.elements = []],
    ['model_qa_unavailable', input => {
      input.sources.push({ ...source(input, 'MODEL'), key: 'QA-ALIAS' });
      input.model.qaSource = 'QA-ALIAS';
    }],
  ]) {
    const input = project();
    modify(input);
    const report = await evaluateProject(input);
    issue(report, code);
    assert.equal(report.stages.MIDP.status, ready);
    assert.ok(technical.every(stage => report.stages[stage].status !== ready));
    assert.equal(report.links, undefined);
  }
});

test('quantity registers preserve unknown dimensions, reject duplicate IDs and never infer area from type', async () => {
  const input = project();
  delete input.model.walls;
  input.model.mode = 'quantities';
  input.model.elements = [12.96, 8.64, 6.48].map((area_m2, i) => ({
    id: 'P' + (i + 1), type: 'P-120', locator: 'Baris ' + (i + 1), area_m2,
  }));
  const run = () => evaluateProject(input, { stage: '5D' });
  const report = await run();
  assert.equal(report.status, ready);
  assert.equal(report.stages['5D'].totals.estimate, 7020000);
  assert.equal(report.model.elements[0].volume_m3, null);
  input.model.elements[0].area_m2 = null;
  issue(await run(), 'missing_cost_measure');
  input.model.elements[0].area_m2 = -1;
  issue(await run(), 'invalid_element_measure');
  input.model.elements[0].area_m2 = 12.96;
  input.model.elements[1].id = 'P1';
  issue(await run(), 'invalid_element_id');
  input.model.elements = [];
  issue(await run(), 'empty_elements');
});

function exportInput(t, mode = 'both', trace) {
  const input = project(), modelFolder = mkdtempSync(join(tmpdir(), 'bim-integrated-'));
  t.after(() => rmSync(modelFolder, { force: true, recursive: true }));
  const files = createWallFiles(input.model, mode, trace);
  for (const [name, body] of Object.entries(files)) writeFileSync(join(modelFolder, name), body);
  delete input.model.walls;
  input.model.mode = 'export';
  input.model.sha256 = createHash('sha256').update(files['geometri.json']).digest('hex');
  return { input, modelFolder };
}

test('the linked export must match the exact manifest hash, model frame and companion bytes', async t => {
  const { input, modelFolder } = exportInput(t);
  const run = () => evaluateProject(input, { stage: '5D', modelFolder });
  const report = await run();
  assert.equal(report.status, ready);
  assert.equal(report.model.fingerprint, input.model.sha256);
  assert.equal(report.stages['5D'].totals.estimate, 7020000);
  const { sha256, frame } = input.model;
  input.model.sha256 = '0'.repeat(64);
  issue(await run(), 'export_mismatch');
  Object.assign(input.model, { sha256, frame: 'OTHER' });
  issue(await run(), 'export_mismatch');
  input.model.frame = frame;
  issue(await evaluateProject(input, { stage: '5D' }), 'export_link_missing');
  writeFileSync(join(modelFolder, 'model-3d.ifc'), 'corrupted');
  issue(await run(), 'export_invalid');
});

test('a valid 2D export or a 3D export from a different package cannot furnish the project model', async t => {
  const plan = exportInput(t, '2D');
  issue(await evaluateProject(plan.input, { stage: '4D', modelFolder: plan.modelFolder }), 'export_mismatch');
  const context = { projectId: example.project.id, scopeId: 'OTHER', purpose: example.project.purpose };
  const trace = { mode: 'profiled', context, containers: [{ stage: '3D', containerId: example.model.containerId }] };
  const wrong = exportInput(t, '3D', trace);
  issue(await evaluateProject(wrong.input, { stage: '4D', modelFolder: wrong.modelFolder }), 'export_context_mismatch');
  context.scopeId = example.project.area;
  const match = exportInput(t, '3D', trace);
  assert.equal((await evaluateProject(match.input, { stage: '4D', modelFolder: match.modelFolder })).status, ready);
});

test('weighted progress sums all scopes and counts a shared activity once per assigned element', async () => {
  const input = project();
  input.schedule.activities[2].elementIds = ['P2', 'P3'];
  input.schedule.activities.pop();
  input.cost.items.push({ ...input.cost.items[1], id: 'FIN-01', scope: 'lapisan' });
  const report = await evaluateProject(input);
  assert.deepEqual(report.issues, []);
  const linked = report.links.find(r => r.elementId === 'P3');
  assert.equal(linked.activityId, 'A230');
  assert.deepEqual(linked.items, ['AR-015', 'FIN-01']);
  assert.equal(linked.estimate, 3240000);
  assert.equal(report.progressValue.planned, 3240000 + (2160000 + 3240000) * 0.5);
  assert.equal(report.progressValue.recorded, 3240000 + (2160000 + 3240000) * 0.4);
});

test('planned values use unrounded fractions of the inclusive activity duration', async () => {
  const input = project();
  input.schedule.activities[2].finish = '2026-10-22';
  const report = await evaluateProject(input);
  assert.equal(report.status, ready);
  assert.equal(report.progressValue.planned, 3240000 + 2160000 * 2 / 3);
});

test('unreported progress on a priced element suppresses the recorded value and variance, unlike observed zero', async () => {
  const input = project();
  const last = input.schedule.activities.at(-1);
  delete last.actualPct;
  delete last.actualSource;
  const result = await evaluateProject(input);
  assert.equal(result.status, ready);
  assert.equal(result.links.find(link => link.elementId === 'P3').actualPct, null);
  assert.deepEqual(result.progressValue, { currency: 'IDR', planned: 4320000, recorded: null, delta: null });
});

test('treats a missing or misbound output as a failed dependency without holding independent branches', async () => {
  for (const [section, failure, dependent, independent] of [
    ['schedule','4D','7D','6D'], ['cost','5D','6D','7D'],
  ]) {
    for (const missing of [true, false]) {
      const input = project();
      if (missing) delete input[section];
      else input[section].containerId = 'UNKNOWN';
      const result = await evaluateProject(input);
      assert.equal(result.stages[failure].status, 'blocked');
      assert.equal(result.stages[dependent].status, 'blocked');
      assert.equal(result.stages[independent].status, ready);
      issue(result, 'dependency_not_ready');
    }
  }
  const input = project();
  [input.cost.containerId, input.schedule.containerId] = [input.schedule.containerId, input.cost.containerId];
  const result = await evaluateProject(input);
  issue(result, 'planned_stage_mismatch');
  assert.ok(technical.every(key => result.stages[key].status === 'blocked'));
});

test('a parallel 5D container does not inherit a failure from its sibling in the same team', async () => {
  const input = project();
  const qs = input.planning.plans.find(p => p.team === 'QS');
  qs.rows.push({ ...qs.rows[0], id: 'QS-OTHER', title: 'Paket mandiri' });
  input.planning.plans.find(p => p.team === 'ENV').rows[0].dependsOn = ['QS-OTHER'];
  input.cost.items[0].quantity = 22.96;
  const result = await evaluateProject(input);
  issue(result, 'boq_quantity_mismatch');
  assert.equal(result.stages['5D'].totals, null);
  assert.equal(result.stages['6D'].status, ready);
  assert.equal(result.stages['7D'].status, ready);
  assert.equal(result.progressValue, undefined);
});

test('the same EPD reference cannot silently supply conflicting factors via an alias', async () => {
  const input = project();
  const [factor] = input.performance.carbon.entries;
  input.sources.push({ ...source(input, 'EPD'), key: 'EPD-ALIAS' });
  input.performance.carbon.entries = [{ ...factor, elementIds: ['P1','P2'] },
    { ...factor, source: 'EPD-ALIAS', elementIds: ['P3'], kgCO2ePerUnit: 18000 }];
  const result = await evaluateProject(input);
  issue(result, 'epd_factor_conflict');
  assert.equal(result.stages['6D'].totalKgCO2e, null);
  assert.ok(result.links.every(row => row.kgCO2e === null));
  source(input, 'EPD-ALIAS').locator = 'Tabel faktor untuk kondisi luar';
  assert.equal((await evaluateProject(input)).status, ready);
});

test('stage selection is isolated per report and invalid export hash types are held', async () => {
  const input = project();
  (await evaluateProject(input)).selected.pop();
  const next = await evaluateProject(input);
  assert.deepEqual(next.selected, ['TIDP', 'MIDP', ...technical]);
  delete input.model.walls;
  input.model.mode = 'export';
  input.model.sha256 = { toString:null };
  issue(await evaluateProject(input, { modelFolder:'example' }), 'export_link_missing');
});

test('a mismatched source project is ineligible and a live project rejects leftover synthetic evidence', async () => {
  const input = project();
  source(input, 'RATE').projectId = 'WRONG';
  const wrong = await evaluateProject(input);
  issue(wrong, 'source_ineligible');
  assert.equal(wrong.stages['6D'].status, 'blocked');
  assert.equal(wrong.stages['7D'].status, ready);
  delete source(input, 'RATE').projectId;
  input.project.id = 'PRJ-A';
  input.policy.id = 'STD-A';
  input.project.synthetic = false;
  for (const rule of [...input.policy.allowed, ...input.sources]) rule.suitabilityCode = rule.suitabilityCode.replace('SIM-', '');
  issue(await evaluateProject(input), 'synthetic_source');
  source(input, 'ENERGY').id = 'EN-01';
  assert.equal((await evaluateProject(input)).status, ready);
});

test('a predecessor without a delivery record remains visible even if the successor is submitted', async () => {
  const input = project();
  const [prior, successor] = input.planning.plans[0].rows;
  delete prior.actual;
  delete prior.actualSource;
  const result = await evaluateProject(input);
  const { rows } = result.stages.MIDP;
  assert.equal(rows.find(r => r.id === prior.id).delivery, 'past_due_unconfirmed');
  assert.deepEqual(rows.find(r => r.id === successor.id).unconfirmedInputs, [prior.id]);
});
