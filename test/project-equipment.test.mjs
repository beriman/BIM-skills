import test from 'node:test';
import assert from 'node:assert/strict';
import example from '../examples/proyek-aset.json' with { type: 'json' };
import { evaluateProject } from '../src/project/evaluate.mjs';

test('equipment links two TIDPs to counted FCUs, replacement estimates, product carbon and floor EUI', async () => {
  const report = await evaluateProject(structuredClone(example));
  const { stages, model, links } = report;
  assert.deepEqual(report.issues, []);
  assert.equal(report.status, 'ready_for_review');
  assert.equal(report.informationManagement.cdeState, null);
  assert.deepEqual(report.operations, []);
  assert.equal(stages.TIDP.teams.length, 2);
  assert.equal(stages.MIDP.rows.length, 5);
  assert.equal(model.mode, 'quantities');
  assert.ok(model.elements.every(e => e.area_m2 === null && e.volume_m3 === null));
  assert.deepEqual(stages['5D'].totals, {
    currency: 'IDR', estimate: 37500000, contractValue: 36000000, variance: 1500000,
  });
  assert.deepEqual(report.progressValue, { currency: 'IDR', planned: 37500000, recorded: 37500000, delta: 0 });
  assert.equal(stages['6D'].totalKgCO2e, 950);
  assert.equal(stages['6D'].energy.method, 'measured');
  assert.equal(stages['6D'].energy.euiKwhM2Year, 118);
  assert.deepEqual(links.map(r => [r.elementId, r.activityId, r.actualPct, r.estimate, r.kgCO2e, r.assetId, r.nextServiceOn]), [
    ['U01', 'A10', 100, 18750000, 475, 'FCU-01', '2026-04-15'],
    ['U02', 'A20', 100, 18750000, 475, 'FCU-02', '2026-04-30'],
  ]);
  const assets = stages['7D'];
  assert.deepEqual(assets.summary, {
    assetCount: 2, excludedCount: 0, overdueCount: 1, dueTodayCount: 1, expiredWarrantyCount: 1,
  });
  assert.deepEqual(assets.rows.map(r => [r.maintenanceStatus, r.warrantyStatus]), [
    ['overdue', 'expired'], ['due_today', 'active'],
  ]);
  // The second FCU was installed a day later than planned, within the actual work period.
  assert.ok(assets.rows[1].installedOn > stages['4D'].rows[1].finish);
  assert.equal(assets.rows[1].installedOn, stages['4D'].rows[1].actualFinish);
});

test('integrated review catches installations outside actual activity dates or before completion', async () => {
  for (const [tag, edit] of [
    ['FCU-01', input => { input.assets.rows[0].installedOn = '2024-12-08'; }],
    ['FCU-01', input => { input.assets.rows[0].installedOn = '2024-12-11'; }],
    ['FCU-02', input => {
      input.schedule.activities[1].actualPct = 80;
      delete input.schedule.activities[1].actualFinish;
    }],
  ]) {
    const input = structuredClone(example);
    edit(input);
    assert.equal((await evaluateProject(input, { stage: '7D' })).status, 'ready_for_review');
    const { stages, links } = await evaluateProject(input);
    assert.equal(stages['4D'].status, 'ready_for_review');
    assert.equal(stages['7D'].status, 'needs_clarification');
    assert.equal(stages['7D'].summary, null);
    assert.ok(stages['7D'].issues.some(i => i.code === 'installation_progress_conflict' && i.id === tag));
    assert.ok(links.every(r => r.assetId === null && r.nextServiceOn === null && r.estimate === 18750000));
  }
});

test('installed equipment requires traceable site evidence and a current warranty register', async () => {
  const input = structuredClone(example);
  input.assets.rows[0].siteSource = 'MISSING';
  input.sources.find(s => s.key === 'WARRANTY').currentForPurpose = false;
  const { stages, issues, sources } = await evaluateProject(input);
  assert.equal(stages['4D'].status, 'ready_for_review');
  assert.equal(stages['7D'].summary, null);
  assert.ok(issues.some(i => i.code === 'installation_evidence_missing' && i.id === 'FCU-01'));
  assert.ok(issues.some(i => i.code === 'warranty_evidence_missing' && i.id === 'FCU-02'));
  for (const key of ['MISSING', 'WARRANTY']) {
    assert.ok(issues.some(i => i.stage === 'CDE' && i.code === 'source_ineligible' && i.id === key));
    assert.ok(!sources.some(s => s.key === key));
  }
});

test('a count mismatch blocks only the dependent FM deliverable in the MIDP', async () => {
  const input = structuredClone(example);
  input.cost.items[0].quantity = 3;
  const { stages, issues, links } = await evaluateProject(input);
  assert.ok(issues.some(i => i.code === 'boq_quantity_mismatch' && i.id === 'ME-21'));
  assert.ok(issues.some(i => i.code === 'dependency_not_ready' && i.id === 'FM-6D'));
  assert.equal(stages['6D'].status, 'blocked');
  assert.equal(stages['7D'].status, 'ready_for_review');
  assert.ok(links.every(r => r.estimate === null && r.kgCO2e === null && r.assetId));
});

test('an incomplete metering year cannot supply a measured annual EUI', async () => {
  const input = structuredClone(example);
  input.performance.energy.end = '2025-12-30';
  const { stages, issues } = await evaluateProject(input);
  assert.ok(issues.some(i => i.stage === '6D' && i.code === 'energy_period_invalid'));
  assert.equal(stages['6D'].energy, null);
  assert.equal(stages['7D'].status, 'ready_for_review');
});
