import test from 'node:test';
import assert from 'node:assert/strict';
import { costByElement, evaluateCost, valueProgress } from '../src/project/cost.mjs';
import { evaluateSchedule } from '../src/project/schedule.mjs';

function fixture() {
  const rate = { value: 250000, currency: 'IDR', unit: 'm²', source: 'RATE', asOf: '2026-10-02' };
  const item = (id, elementIds, quantity, contractValue) => ({
    id, title: 'Pasangan partisi', scope: 'partisi', rule: 'area_m2', unit: 'm²', elementIds,
    quantity, tolerance: 0.01, contractValue, rate: { ...rate },
  });
  const config = {
    containerId: 'QS-5D', modelRevision: 'R02', currency: 'IDR', moneyDecimals: 0,
    measurementSource: 'QTO', boqSource: 'BOQ',
    items: [item('AR-014', ['P1', 'P2'], 21.6, 5184000), item('AR-015', ['P3'], 6.48, 1555200)],
  };
  const ctx = {
    project: { asOf: '2026-10-21' }, model: { containerId: 'ARS-MDL', revision: 'R02' },
    elements: [4.8, 3.2, 2.4].map((length, i) => ({
      id: 'P' + (i + 1), length_m: length, area_m2: length * 2.7, volume_m3: length * 2.7 * 0.12,
    })),
    source: key => ['RATE', 'BOQ', 'QTO'].includes(key) ? { key } : null,
  };
  return { config, ctx };
}

function blocked(edit, expected) {
  const { config, ctx } = fixture();
  edit(config, ctx, config.items[0]);
  const report = evaluateCost(config, ctx);
  assert.ok(report.issues.some(i => i.code === expected), JSON.stringify(report.issues));
  assert.ok(report.issues.every(i => i.id && i.message));
  assert.equal(report.totals, null);
  assert.deepEqual(report.allocations, []);
  assert.deepEqual(JSON.parse(JSON.stringify(report)), report);
  return report;
}

test('5D reconciles multiple elements per item and preserves distinct contract and estimate values', () => {
  const { config, ctx } = fixture();
  const before = structuredClone([config, ctx.elements]);
  const result = evaluateCost(config, ctx);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.totals, { currency: 'IDR', estimate: 7020000, contractValue: 6739200, variance: 280800 });
  assert.deepEqual(result.rows.map(row => row.modelQuantity), [21.6, 6.48]);
  assert.deepEqual(result.allocations.map(a => [a.itemId, a.elementId, a.estimate]),
    [['AR-014', 'P1', 3240000], ['AR-014', 'P2', 2160000], ['AR-015', 'P3', 1620000]]);
  assert.equal(result.rows[0].rateDate, '2026-10-02');
  assert.equal(result.rows[0].rateSource, 'RATE');
  assert.deepEqual([config, ctx.elements], before);
});

test('5D permits exact tolerance boundaries on either side and holds only disputed row estimates', () => {
  const { config, ctx } = fixture();
  config.items[0].quantity = 21.61;
  config.items[1].quantity = 6.47;
  const good = evaluateCost(config, ctx);
  assert.deepEqual(good.issues, []);
  assert.deepEqual(good.rows.map(row => row.delta), [-0.01, 0.01]);
  assert.equal(good.totals.estimate, 7020000);
  const bad = blocked((c, _, row) => { row.quantity = 22.96; }, 'boq_quantity_mismatch');
  assert.equal(bad.rows[0].delta, -1.36);
  assert.equal(bad.rows[0].estimate, null);
  assert.equal(bad.rows[0].variance, null);
  assert.equal(bad.rows[1].estimate, 1620000);
  assert.match(bad.issues[0].message, /QS/);
});

test('5D requires one measurement rule and unit per item, including length, volume and count', () => {
  const { config, ctx } = fixture();
  const base = config.items[0];
  config.items = [
    ['length_m', 'm', 10.4], ['volume_m3', 'm³', 3.3696], ['count', 'unit', 3],
  ].map(([rule, unit, quantity]) => ({
    ...base, id: rule, scope: rule, elementIds: ['P1', 'P2', 'P3'], rule, unit, quantity,
    rate: { ...base.rate, unit, value: 10000 },
  }));
  const good = evaluateCost(config, ctx);
  assert.deepEqual(good.issues, []);
  assert.deepEqual(good.rows.map(r => r.estimate), [104000, 33696, 30000]);
  assert.equal(good.totals.variance, 167696 - 3 * 5184000);
  for (const rule of ['constructor', 'area', 'length_m', 'count']) {
    blocked((c, _, row) => { row.rule = rule; }, 'invalid_measurement_unit');
  }
  blocked((c, ctx) => { ctx.elements[0].area_m2 = null; }, 'missing_cost_measure');
  blocked((c, _, row) => { row.rule = 'count'; row.unit = row.rate.unit = 'unit'; }, 'invalid_boq_quantity');
});

test('5D rejects missing sources, mismatched units, noncurrent rates and invalid dates without exposing rates', () => {
  const a = blocked(c => { c.boqSource = 'unknown'; }, 'invalid_boq_source');
  const b = blocked(c => { delete c.measurementSource; }, 'invalid_measurement_source');
  assert.deepEqual(a.rows, []);
  assert.deepEqual(b.rows, []);
  for (const invalid of [{ source: 'unknown' }, { currency: 'USD' }, { value: -1 }, { asOf: '2026-02-29' },
    { asOf: '2026-10-22' }, { unit: 'm' }, { value: '250000' }]) {
    const report = blocked((c, _, row) => { Object.assign(row.rate, invalid); }, 'invalid_cost_rate');
    assert.equal(report.rows[0].rate, null);
    assert.equal(report.rows[0].estimate, null);
  }
  blocked(c => { c.modelRevision = 'R01'; }, 'invalid_cost_model');
  blocked((c, ctx) => { ctx.project.asOf = '2026-10-32'; }, 'invalid_cost_basis');
});

test('5D detects duplicate billing on either row, duplicate IDs, unknown references and unpriced scope', () => {
  const overlap = blocked(c => { c.items[1].elementIds.push('P2'); }, 'duplicate_cost_scope');
  assert.ok(overlap.rows.every(row => row.estimate === null));
  blocked(c => { c.items[0].elementIds.push('P1'); }, 'invalid_cost_mapping');
  blocked(c => { c.items[0].elementIds.push('unknown'); }, 'invalid_cost_mapping');
  blocked(c => { c.items[0].id = c.items[1].id; }, 'invalid_cost_item');
  blocked(c => { c.items.pop(); }, 'unmapped_cost_element');
  blocked((c, ctx) => { ctx.elements[0].id = 'P3'; }, 'invalid_cost_model');
});

test('5D permits explicit, supported exclusions but rejects overlap and missing justification', () => {
  const { config, ctx } = fixture();
  const exclusion = { elementId: 'P3', reason: 'Paket lain', source: 'BOQ' };
  config.exclusions = [exclusion];
  config.items.pop();
  const result = evaluateCost(config, ctx);
  assert.deepEqual(result.issues, []);
  assert.equal(result.totals.estimate, 5400000);
  assert.deepEqual(result.exclusions, [exclusion]);
  blocked(c => { c.exclusions = [exclusion]; }, 'invalid_cost_exclusion');
  blocked(c => { c.items.pop(); c.exclusions = [{ ...exclusion, reason: '' }]; }, 'invalid_cost_exclusion');
  blocked(c => { c.items.pop(); c.exclusions = [{ ...exclusion, source: 'unknown' }]; }, 'invalid_cost_exclusion');
});

test('5D rounds the item once and allocates remainders consistently irrespective of input order', () => {
  const { config, ctx } = fixture();
  config.currency = 'USD';
  config.moneyDecimals = 2;
  config.items.pop();
  const row = config.items[0];
  row.elementIds = ['P3', 'P2', 'P1'];
  row.quantity = 0.015;
  row.contractValue = 0.03;
  row.rate.value = 1;
  row.rate.currency = 'USD';
  ctx.elements.forEach(e => { e.area_m2 = 0.005; });
  for (let i = 0; i < 2; i++) {
    const result = evaluateCost(config, ctx);
    assert.deepEqual(result.totals, { currency: 'USD', estimate: 0.02, contractValue: 0.03, variance: -0.01 });
    assert.deepEqual(Object.fromEntries(result.allocations.map(a => [a.elementId, a.estimate])), { P1: 0.01, P2: 0.01, P3: 0 });
    row.elementIds.reverse();
  }
});

test('5D refuses malformed, non-finite, overprecise and overflowing values without partial totals', () => {
  assert.equal(evaluateCost(null, null).totals, null);
  blocked(c => { c.items = [null, {}, 3]; }, 'invalid_cost_item');
  blocked(c => { c.moneyDecimals = -1; }, 'invalid_cost_basis');
  blocked(c => { c.items[0].quantity = Infinity; }, 'invalid_boq_quantity');
  blocked(c => { c.items[0].tolerance = -1; }, 'invalid_boq_quantity');
  blocked(c => { c.items[0].contractValue = 0.1; }, 'invalid_contract_value');
  blocked(c => { c.items[0].rate.value = Number.MAX_SAFE_INTEGER; }, 'cost_out_of_range');
  blocked(c => { c.items[0].contractValue = Number.MAX_SAFE_INTEGER; }, 'cost_out_of_range');
});

test('5D treats m2 and m² as the same dimension and scales large fractional rates from decimal input', () => {
  const { config, ctx } = fixture();
  config.items.pop();
  config.moneyDecimals = 2;
  const item = config.items[0];
  item.elementIds.push('P3');
  item.unit = 'm2';
  item.rate.value = 2000000000.1;
  item.quantity = 30000.05;
  ctx.elements.forEach((e, i) => { e.area_m2 = i === 0 ? 10000.05 : 10000; });
  const result = evaluateCost(config, ctx);
  assert.deepEqual(result.issues, []);
  assert.equal(result.rows[0].unit, 'm²');
  assert.equal(result.totals.estimate, 60000100003000.01);
});

function allocated(...amounts) {
  return {
    totals: { currency: 'USD' },
    allocations: amounts.map(([elementId, estimate], i) => ({ itemId: 'B' + i, elementId, estimate })),
  };
}
function timeline(...tasks) {
  return { asOf: '2026-10-21', rows: tasks.map(([elementIds, durationDays, actualPct, start = '2026-10-21']) =>
    ({ elementIds, durationDays, actualPct, start })) };
}

test('4D × 5D rounds 50% of a 2.01 count item up to 1.01 for both planned and recorded progress', () => {
  const { config, ctx } = fixture();
  ctx.elements = ctx.elements.filter(row => row.id === 'P2');
  ctx.source = key => ({ key });
  config.moneyDecimals = 2;
  config.currency = 'USD';
  const item = config.items[0];
  config.items = [{ ...item, elementIds: ['P2'], rule: 'count', unit: 'unit', quantity: 1, contractValue: 2.01,
    rate: { ...item.rate, value: 2.01, unit: 'unit', currency: 'USD' } }];
  const cost = evaluateCost(config, ctx);
  const schedule = evaluateSchedule({
    containerId: 'PLN-4D', modelRevision: 'R02', baseline: 'BL-1', source: 'SCH', calendar: 'calendar_days',
    activities: [{ id: 'A1', title: 'Pemasangan', wbs: 'L02', predecessors: [], elementIds: ['P2'],
      start: '2026-10-20', finish: '2026-10-23', actualStart: '2026-10-20', actualSource: 'SITE', actualPct: 50 }],
  }, ctx);
  assert.deepEqual(cost.issues, []);
  assert.deepEqual(schedule.issues, []);
  assert.equal(schedule.rows[0].durationDays, 4);
  assert.deepEqual(valueProgress(cost, schedule, 2), { currency: 'USD', planned: 1.01, recorded: 1.01, delta: 0 });
});

test('costByElement combines scopes in minor units, including a temporarily unrepresentable subtotal', () => {
  const cost = allocated(['P1', 0.1], ['P2', 80000000000000], ['P2', 0.01], ['P1', 0.2], ['P2', 0.01]);
  const before = structuredClone(cost);
  assert.deepEqual(costByElement(cost, 2), new Map([
    ['P1', { estimate: 0.3, ids: ['B0', 'B3'] }],
    ['P2', { estimate: 80000000000000.02, ids: ['B1', 'B2', 'B4'] }],
  ]));
  assert.deepEqual(cost, before);
});

test('progress sums thirds, sixths and decimal percentages before rounding and ignores rounded display values', () => {
  const cost = allocated(['P1', 0.01], ['P2', 0.01], ['P3', 0.01]);
  const thirds = timeline([['P1'], 3, 30.25], [['P2'], 3, 10.125], [['P3'], 3, 9.625]);
  const expected = { currency: 'USD', planned: 0.01, recorded: 0.01, delta: 0 };
  assert.deepEqual(valueProgress(cost, thirds, 2), expected);
  const mixed = timeline([['P1'], 3, 40.00000000001], [['P2'], 6, 9.99999999999]);
  const pair = allocated(['P1', 0.01], ['P2', 0.01]);
  assert.deepEqual(valueProgress(pair, mixed, 2), expected);
  mixed.rows.reverse();
  assert.deepEqual(valueProgress(pair, mixed, 2), expected);
  const large = timeline([['P1', 'P2'], 3, 0]);
  large.rows[0].plannedPct = 33.3333;
  assert.deepEqual(valueProgress(allocated(['P1', 1000000], ['P2', 2000000]), large, 0),
    { currency: 'USD', planned: 1000000, recorded: 0, delta: -1000000 });
  const tinyPercentage = timeline([['P1'], 1, 5e-11, '2026-10-22']);
  assert.deepEqual(valueProgress(allocated(['P1', 1e12]), tinyPercentage, 0),
    { currency: 'USD', planned: 0, recorded: 1, delta: 1 });
  // Reconcile the published amounts even when the raw difference is less than half a cent.
  assert.deepEqual(valueProgress(allocated(['P1', 0.01]), timeline([['P1'], 2, 49.99]), 2),
    { currency: 'USD', planned: 0.01, recorded: 0, delta: -0.01 });
});

test('progress clamps dates, ignores unpriced work and preserves missing evidence even for a zero price', () => {
  const cost = allocated(['P1', 2.01], ['P2', 0]);
  const schedule = timeline([['P1'], 4, 0, '2026-10-01'], [['P2'], 2, 0, '2026-10-22'], [['P3'], 7, null]);
  assert.deepEqual(valueProgress(cost, schedule, 2), { currency: 'USD', planned: 2.01, recorded: 0, delta: -2.01 });
  schedule.rows[1].actualPct = null;
  assert.deepEqual(valueProgress(cost, schedule, 2), { currency: 'USD', planned: 2.01, recorded: null, delta: null });
  schedule.rows[0].actualPct = 100;
  assert.deepEqual(valueProgress(cost, schedule, 2), { currency: 'USD', planned: 2.01, recorded: null, delta: null });
});

test('unsafe element, planned, recorded and delta amounts suppress the financial result', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const all = timeline([['P1', 'P2'], 1, 100]);
  for (const [cost, digits] of [
    [allocated(['P1', max], ['P1', 1]), 0],
    [allocated(['P1', 80000000000000], ['P1', 0.01]), 2],
  ]) {
    assert.equal(costByElement(cost, digits), null);
    assert.equal(valueProgress(cost, all, digits), null);
  }
  const split = allocated(['P1', max], ['P2', 1]);
  assert.equal(valueProgress(split, all, 0), null);
  assert.equal(valueProgress(split, timeline([['P1', 'P2'], 1, 100, '2026-10-22']), 0), null);
  const unsafeDelta = allocated(['P1', 80000000000000], ['P2', 0.01]);
  assert.equal(valueProgress(unsafeDelta, timeline([['P1'], 1, 0], [['P2'], 1, 100, '2026-10-22']), 2), null);
});
