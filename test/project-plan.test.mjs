import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTidp, evaluateMidp } from '../src/project/plan.mjs';
import { dependencyOrder } from '../src/project/dependencies.mjs';

const ctx = {
  project: { asOf: '2026-10-17', eir: 'EIR', bep: 'BEP' },
  source: key => ['EIR', 'BEP', 'TRANS', 'TA', 'TQ'].includes(key) ? { id: key, revision: '02' } : null,
};

function example() {
  const base = { title: 'Hasil', format: 'CSV', purpose: 'Koordinasi', owner: 'Penyusun', reviewer: 'Pemeriksa',
    milestone: 'M1', acceptance: 'ID cocok', start: '2026-10-01', check: '2026-10-02', due: '2026-10-03' };
  return {
    expectedTeams: ['ARS', 'QS'],
    milestones: [{ id: 'M1', date: '2026-10-23' }],
    plans: [
      { id: 'TQ', team: 'QS', revision: '02', source: 'TQ', rows: [
        { ...base, id: 'QUANT', dependsOn: ['MODEL'], start: '2026-10-11', check: '2026-10-18', due: '2026-10-21' },
      ] },
      { id: 'TA', team: 'ARS', revision: '02', source: 'TA', rows: [
        { ...base, id: 'MODEL', dependsOn: ['PLAN'], start: '2026-10-04', check: '2026-10-07', due: '2026-10-09' },
        { ...base, id: 'PLAN', dependsOn: [] },
      ] },
    ],
    midp: { baseline: 'BL02', sources: [{ id: 'TA', revision: '02' }, { id: 'TQ', revision: '02' }] },
  };
}
const evaluate = config => evaluateMidp(config, ctx, evaluateTidp(config, ctx));
const codes = result => result.issues.map(item => item.code);

test('TIDP and MIDP consolidate across teams with no model or input-order assumptions', () => {
  const plan = example(), original = structuredClone(plan);
  const result = evaluate(plan);
  assert.deepEqual(plan, original);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.rows.map(r => r.id), ['PLAN', 'MODEL', 'QUANT']);
  assert.deepEqual(result.teams.map(r => r.containers), [2, 1]);
  assert.deepEqual(result.rows.map(r => r.tidpId), ['TA', 'TA', 'TQ']);
  assert.ok(result.rows.every(r => r.baseline === 'BL02' && r.tidpRevision === '02' && r.eir === 'EIR'));
  const model = result.rows[1];
  assert.equal(model.durationDays, 6);
  assert.equal(model.reviewWindowDays, 2);
  assert.equal(model.milestoneBufferDays, 14);
  assert.equal(model.delivery, 'past_due_unconfirmed');
  assert.equal(model.actual, null);
  assert.equal(result.rows[2].delivery, 'not_reported');
  plan.plans[1].rows.reverse();
  plan.plans.reverse();
  plan.midp.sources.reverse();
  assert.deepEqual(evaluate(plan), result);
});

test('TIDP retains actual delivery, variance and evidence separately, rejecting invalid or future dates', () => {
  const plan = example(), model = plan.plans[1].rows[0];
  Object.assign(model, { actual: '2026-10-10', actualSource: 'TRANS' });
  const result = evaluate(plan);
  assert.deepEqual(result.issues, []);
  assert.equal(result.rows[1].actualVarianceDays, 1);
  assert.equal(result.rows[1].delivery, 'submitted_late');
  assert.equal(result.rows[1].due, '2026-10-09');
  model.actual = '2026-10-12';
  assert.ok(codes(evaluateTidp(plan, ctx)).includes('actual_dependency_late'));
  for (const [actual, actualSource] of [['2026-10-18', 'TRANS'], ['2026-10-10', 'unknown'], [null, 'TRANS']]) {
    Object.assign(model, { actual, actualSource });
    const tidp = evaluateTidp(plan, ctx);
    assert.ok(codes(tidp).includes('actual_evidence_missing'));
    assert.equal(tidp.rows.find(r => r.id === 'MODEL').actual, null);
  }
});

test('missing teams, late dependencies and review dates are reported independently', () => {
  const plan = example();
  plan.expectedTeams.push('MEP');
  const row = plan.plans[0].rows[0];
  row.start = '2026-10-08';
  row.check = '2026-10-25';
  row.due = '2026-10-24';
  const tidp = evaluateTidp(plan, ctx);
  assert.deepEqual(codes(tidp).sort(), ['dependency_after_start', 'milestone_missed', 'missing_team', 'review_outside_plan']);
  const midp = evaluateMidp(plan, ctx, tidp);
  assert.deepEqual(codes(midp), ['tidp_not_ready']);
  assert.deepEqual(midp.rows, []);
});

test('bad inputs trigger useful diagnostics and do not yield an apparently valid master', () => {
  for (const [reason, change] of [
    ['duplicate_tidp', c => c.plans.push(c.plans[1])],
    ['duplicate_container', c => c.plans[0].rows[0].id = 'MODEL'],
    ['dependency_cycle', c => c.plans[1].rows[1].dependsOn = ['QUANT']],
    ['dependency_missing', c => c.plans[0].rows[0].dependsOn = ['ELSE']],
    ['invalid_dependencies', c => c.plans[0].rows[0].dependsOn = ['MODEL', 'MODEL']],
    ['invalid_milestone', c => c.milestones.push(c.milestones[0])],
    ['invalid_milestone', c => c.milestones[0].date = '2026-02-29'],
    ['invalid_plan_date', c => c.plans[0].rows[0].start = '2026-04-31'],
    ['milestone_unknown', c => c.plans[0].rows[0].milestone = 'M2'],
    ['tidp_source_mismatch', c => c.plans[0].revision = '03'],
    ['tidp_source_mismatch', c => c.plans[0].source = 'TA'],
    ['container_fields_missing', c => c.plans[0].rows[0].reviewer = ' '],
    ['container_fields_missing', c => c.plans[0].rows[0].owner = null],
  ]) {
    const plan = example();
    change(plan);
    assert.ok(codes(evaluateTidp(plan, ctx)).includes(reason), reason);
    assert.deepEqual(evaluate(plan).rows, [], reason);
  }
  const noAccess = evaluateTidp(example(), { ...ctx, source: () => null });
  assert.ok(codes(noAccess).includes('requirements_unavailable'));
  assert.deepEqual(noAccess.rows, []);
  for (const bad of [null, false, 0, '', [], {}, { expectedTeams: [{ id: 'X' }], plans: [null] }]) {
    assert.ok(evaluateTidp(bad, ctx).issues.length);
    assert.ok(evaluateMidp(bad, ctx, bad).issues.length);
  }
});

test('MIDP requires exactly one matching ID and revision per TIDP and rejects stale results', () => {
  for (const sources of [[], [{ id: 'TA', revision: '02' }], ...['TA', 'TQ', 'OTHER'].map(id =>
    [{ id: 'TA', revision: '02' }, { id, revision: '01' }])]) {
    const plan = example();
    plan.midp.sources = sources;
    const result = evaluate(plan);
    assert.ok(codes(result).some(code => code.startsWith('midp_source_')));
    assert.deepEqual(result.rows, []);
  }
  const plan = example(), original = evaluateTidp(plan, ctx);
  plan.plans[0].rows[0].owner = 'Baru';
  assert.deepEqual(codes(evaluateMidp(plan, ctx, original)), ['tidp_not_ready']);
});

test('MIDP records added, removed, revision-only and date changes without rewriting history', () => {
  const plan = example();
  const previous = {
    baseline: 'BL01', rows: [
      { id: 'MODEL', tidpId: 'TA', tidpRevision: '01', due: '2026-10-07' },
      { id: 'PLAN', tidpId: 'TA', tidpRevision: '01', due: '2026-10-03' },
      { id: 'OTHER', tidpId: 'TT', tidpRevision: '01', due: '2026-10-18' },
    ],
  };
  plan.midp.previous = previous;
  assert.deepEqual(codes(evaluate(plan)), ['change_reason_missing']);
  plan.midp.changeReason = 'Penunjukan tim berubah';
  const snapshot = structuredClone(previous);
  const result = evaluate(plan);
  assert.deepEqual(previous, snapshot);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.changes.map(r => [r.id, r.change, r.shiftDays]), [
    ['MODEL', 'modified', 2], ['OTHER', 'removed', null], ['PLAN', 'modified', 0], ['QUANT', 'added', null],
  ]);
  previous.rows[0].tidpRevision = '02';
  assert.ok(codes(evaluate(plan)).includes('previous_revision_conflict'));
  previous.rows[1].tidpRevision = '02';
  assert.ok(codes(evaluate(plan)).includes('date_changed_without_revision'));
  previous.rows.push(previous.rows[0]);
  assert.ok(codes(evaluate(plan)).includes('previous_row_invalid'));
  previous.baseline = 'BL02';
  assert.ok(codes(evaluate(plan)).includes('previous_baseline_invalid'));
});

test('dependency traversal tolerates deep chains and identifies all nodes blocked by a cycle', () => {
  const graph = new Map(Array.from({ length: 12000 }, (_, i) => [String(i), i ? [String(i - 1)] : []]));
  assert.deepEqual(dependencyOrder(graph).order, [...graph.keys()]);
  const cycle = new Map([['A', ['B']], ['C', ['A']], ['B', ['A']], ['D', []]]);
  assert.deepEqual(dependencyOrder(cycle), { order: ['D'], unresolved: ['A', 'B', 'C'] });
});
