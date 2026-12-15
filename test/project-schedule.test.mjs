import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSchedule } from '../src/project/schedule.mjs';

function fixture() {
  const ctx = {
    project: { asOf: '2024-03-01' }, model: { revision: 'R04' },
    elements: ['P1', 'P2', 'P3'].map(id => ({ id })),
    source: key => ['SCH', 'SITE'].includes(key) ? { key } : null,
  };
  const survey = {
    id: 'A', wbs: 'Z1.1', title: 'Ukur', start: '2024-02-27', finish: '2024-02-27',
    predecessors: [], elementIds: [], nonModelReason: 'Survei lokasi',
    actualSource: 'SITE', actualPct: 100, actualStart: '2024-02-27', actualFinish: '2024-02-27',
  };
  const install = {
    id: 'B', wbs: 'Z1.2', title: 'Pasang', start: '2024-02-29', finish: '2024-03-02',
    predecessors: [{ id: 'A', lagDays: 1 }], elementIds: ['P1', 'P2'],
    actualSource: 'SITE', actualPct: 25, actualStart: '2024-02-29',
  };
  const last = {
    id: 'C', wbs: 'Z1.2', title: 'Pasang tahap akhir', start: '2024-03-03', finish: '2024-03-03',
    predecessors: [{ id: 'B', lagDays: 0 }, { id: 'A', lagDays: 0 }], elementIds: ['P3'],
  };
  const config = {
    baseline: 'BL-001', calendar: 'calendar_days', containerId: 'PLN-4D',
    modelRevision: 'R04', source: 'SCH', activities: [last, install, survey],
  };
  const run = () => evaluateSchedule(config, ctx);
  const codes = () => run().issues.map(item => item.code);
  return { ctx, config, survey, install, last, run, codes };
}

test('4D sorts out-of-order activities, accounts for leap days and distinguishes missing and zero snapshots', () => {
  const { config, run, last } = fixture();
  const original = structuredClone(config);
  const result = run();
  assert.deepEqual(result.issues, []);
  assert.deepEqual(config, original);
  assert.deepEqual(result.rows.map(r => r.id), ['A', 'B', 'C']);
  assert.deepEqual(result.rows.map(r => r.durationDays), [1, 3, 1]);
  assert.deepEqual(result.rows.map(r => r.plannedPct), [100, 66.6667, 0]);
  assert.deepEqual(result.rows.map(r => r.actualPct), [100, 25, null]);
  assert.deepEqual(result.rows.map(r => r.variancePctPoints), [0, -41.6667, null]);
  assert.equal(result.rows[0].nonModelReason, 'Survei lokasi');
  assert.deepEqual(result.rows[1].elementIds, ['P1', 'P2']);
  assert.deepEqual(result.rows[1].predecessors, ['A FS+1']);
  assert.ok(result.rows.every(r => r.source === 'SCH' && r.modelRevision === 'R04' && r.baseline === 'BL-001'));
  Object.assign(last, { actualSource: 'SITE', actualPct: 0 });
  const updated = run();
  assert.deepEqual(updated.issues, []);
  assert.equal(updated.rows[2].actualPct, 0);
  assert.equal(updated.rows[2].variancePctPoints, 0);
  assert.equal(result.rows[2].actualPct, null);
});

test('4D works without any actuals and clamps linear planned progress at the start and end boundaries', () => {
  const { config, ctx, run } = fixture();
  for (const row of config.activities) {
    for (const key of ['actualSource', 'actualPct', 'actualStart', 'actualFinish']) delete row[key];
  }
  for (const [date, expected] of [['2024-02-26', [0, 0, 0]], ['2024-02-29', [100, 33.3333, 0]],
    ['2024-03-02', [100, 100, 0]], ['2024-03-03', [100, 100, 100]]]) {
    ctx.project.asOf = date;
    const report = run();
    assert.deepEqual(report.issues, []);
    assert.deepEqual(report.rows.map(r => r.plannedPct), expected);
    assert.ok(report.rows.every(r => r.actualPct === null && r.variancePctPoints === null));
  }
});

test('4D detects cycles, missing references, duplicated predecessors and unsupported link logic', () => {
  const { survey, codes } = fixture();
  survey.predecessors.push({ id: 'B', lagDays: 0 });
  assert.equal(codes().filter(c => c === 'schedule_cycle').length, 3);
  for (const [edge, code] of [
    [undefined, 'missing_predecessors'], [[null], 'unknown_predecessor'],
    [[{ id: 'X', lagDays: 0 }], 'unknown_predecessor'],
    [[{ id: 'A', lagDays: 1 }, { id: 'A', lagDays: 2 }], 'invalid_fs_link'],
    [[{ id: 'A', lagDays: 1, type: 'SS' }], 'invalid_fs_link'],
    ...[null, undefined, -1, 1.5, '1'].map(lagDays => [[{ id: 'A', lagDays }], 'invalid_fs_link']),
  ]) {
    const f = fixture();
    f.install.predecessors = edge;
    assert.ok(f.codes().includes(code), code);
  }
});

test('4D detects FS conflicts for dates and actual evidence, including zero lag and waiting days', () => {
  const { install, last, survey, codes } = fixture();
  install.start = '2024-02-28';
  assert.deepEqual(codes(), ['planned_fs_conflict']);
  install.start = '2024-02-29';
  last.start = '2024-03-02';
  assert.deepEqual(codes(), ['planned_fs_conflict']);
  last.start = '2024-03-03';
  install.actualStart = '2024-02-28';
  assert.deepEqual(codes(), ['actual_fs_conflict']);
  install.actualStart = '2024-02-29';
  survey.actualPct = 80;
  delete survey.actualFinish;
  assert.deepEqual(codes(), ['actual_fs_conflict']);
});

test('4D reports uncovered, duplicate and unknown elements and requires an explicit non-model scope', () => {
  const { install, last, survey, codes } = fixture();
  install.elementIds = ['P1', 'P1', 'P3', 'PX'];
  delete survey.nonModelReason;
  assert.deepEqual(codes().sort(), ['duplicate_schedule_element', 'duplicate_schedule_element',
    'invalid_activity_scope', 'unknown_schedule_element', 'unmapped_schedule_element'].sort());
  last.nonModelReason = 'Keliru';
  assert.equal(codes().filter(c => c === 'invalid_activity_scope').length, 2);
});

test('4D validates actual percentages and observed dates independently from planned values', () => {
  for (const edit of [{ actualPct: '10' }, { actualPct: -1 }, { actualPct: 101 }, { actualPct: null },
    { actualPct: 100 }, { actualStart: null }, { actualStart: '2024-03-02' }, { actualFinish: '2024-03-01' },
    { actualPct: 100, actualFinish: '2024-02-28' }, { actualPct: 100, actualFinish: '2024-03-02' }]) {
    const { install, run } = fixture();
    Object.assign(install, edit);
    const report = run();
    assert.ok(report.issues.some(i => i.code === 'invalid_progress' && i.id === 'B'));
    assert.equal(report.rows[1].actualPct, null);
    assert.equal(report.rows[1].variancePctPoints, null);
  }
});

test('4D holds unreadable sources and mismatched models and omits values that cannot be checked', () => {
  const { ctx, config, install, run } = fixture();
  install.actualSource = 'OLD';
  const progress = run();
  assert.equal(progress.issues[0].code, 'progress_source_missing');
  assert.equal(progress.rows[1].actualPct, null);
  assert.equal(progress.rows[1].actualStart, null);
  assert.equal(progress.rows[1].actualSource, null);
  assert.equal(progress.rows[1].plannedPct, 66.6667);
  ctx.model.revision = 'R03';
  assert.ok(run().issues.some(i => i.code === 'schedule_model_mismatch'));
  ctx.model.revision = 'R04';
  config.source = 'OLD';
  const blocked = run();
  assert.deepEqual(blocked.rows, []);
  assert.equal(blocked.issues[0].code, 'schedule_source_missing');
});

test('4D rejects invalid calendar data, activity identities, WBS, and malformed input without throwing', () => {
  const { install, config, ctx, codes } = fixture();
  install.finish = '2024-02-30';
  install.title = '  ';
  config.activities.push({ ...install });
  assert.deepEqual(codes().sort(), ['invalid_activity_dates', 'invalid_activity_id', 'missing_activity_data'].sort());
  install.finish = '2024-03-02';
  install.durationDays = 4;
  assert.ok(codes().includes('invalid_activity_dates'));
  ctx.project.asOf = '2023-02-29';
  config.calendar = 'workdays';
  assert.deepEqual(codes().sort(), ['invalid_data_date', 'unsupported_calendar']);
  for (const data of [null, {}, { ...config, activities: [null] }, { ...config, activities: 1 }]) {
    assert.ok(evaluateSchedule(data, fixture().ctx).issues.length);
    assert.ok(evaluateSchedule(data, null).issues.length);
  }
});
