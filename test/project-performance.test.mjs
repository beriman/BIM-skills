import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePerformance } from '../src/project/performance.mjs';

function fixture() {
  const sources = new Set(['EIR', 'BEP', 'EPD', 'DENSITY', 'ENERGY', 'SURVEY']);
  const ctx = {
    model: { revision: 'R02' },
    project: { asOf: '2026-10-21', eir: 'EIR', bep: 'BEP' },
    elements: [4.8, 3.2, 2.4].map((length, index) => ({
      id: 'P' + (index + 1), type: 'P-120', length_m: length, area_m2: length * 2.7, volume_m3: length * 2.7 * 0.12,
    })),
    source: key => sources.has(key) ? { key } : null,
  };
  const entry = { elementIds: ['P1', 'P2', 'P3'], product: 'Blok', source: 'EPD', validFrom: '2025-01-01',
    validUntil: '2029-12-31', module: 'A1-A3', unit: 'm3', kgCO2ePerUnit: 180 };
  const energy = { method: 'modelled', basis: 'site', boundary: 'L02 terkondisi', start: '2026-01-01', end: '2026-12-31',
    source: 'ENERGY', areaSource: 'SURVEY', energyKwh: 27600, areaM2: 240 };
  const config = { modelRevision: 'R02', purpose: 'Kinerja material dan energi', requirementSource: 'EIR',
    carbon: { module: 'A1-A3', boundary: 'Partisi homogen', entries: [entry] }, energy };
  return { config, ctx, sources, entry, energy, run: () => evaluatePerformance(config, ctx) };
}

test('6D keeps material factors, declared scope and energy evidence separate', () => {
  const { config, ctx, run } = fixture();
  const before = structuredClone(config);
  const elements = structuredClone(ctx.elements);
  const result = run();
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.rows.map(row => [row.elementId, row.quantity, row.kgCO2e]), [
    ['P1', 1.5552, 279.936], ['P2', 1.0368, 186.624], ['P3', 0.7776, 139.968]
  ]);
  assert.equal(result.totalKgCO2e, 606.528);
  assert.equal(result.energy.euiKwhM2Year, 115);
  assert.equal(result.energy.areaSource, 'SURVEY');
  assert.equal(result.module, config.carbon.module);
  assert.equal(result.boundary, config.carbon.boundary);
  assert.deepEqual(config, before);
  assert.deepEqual(ctx.elements, elements);
});

test('6D requires an explicit project purpose, a current EIR or BEP and at least one metric', () => {
  const { config, run, sources } = fixture();
  config.modelRevision = 'R01';
  assert.equal(run().issues[0].code, 'performance_model_mismatch');
  config.modelRevision = 'R02';
  config.requirementSource = 'EPD';
  assert.equal(run().totalKgCO2e, null);
  config.requirementSource = 'BEP';
  sources.delete('BEP');
  assert.equal(run().energy, null);
  sources.add('BEP');
  delete config.carbon;
  assert.deepEqual(run().issues, []);
  assert.equal(run().totalKgCO2e, null);
  assert.deepEqual(run().rows, []);
  delete config.energy;
  assert.equal(run().issues[0].code, 'performance_metric_missing');
  config.purpose = '';
  assert.equal(run().issues[0].code, 'performance_profile_missing');
});

test('6D applies the declared linear, areal, volumetric or individual measure per product', () => {
  const { config, entry, run } = fixture();
  delete config.energy;
  for (const [unit, expected] of [['m', 10.4], ['m²', 28.08], ['m³', 3.3696], ['unit', 3]]) {
    Object.assign(entry, { unit, kgCO2ePerUnit: 1 });
    const result = run();
    assert.deepEqual(result.issues, []);
    assert.equal(result.totalKgCO2e, expected);
    assert.equal(result.energy, null);
  }
  entry.elementIds = ['P2', 'P1'];
  config.carbon.entries.push({ ...entry, elementIds: ['P3'], product: 'Blok lain', kgCO2ePerUnit: -0.5 });
  assert.equal(run().totalKgCO2e, 1.5);
});

test('6D requires a positive density and traceable evidence to convert volume into mass', () => {
  const { entry, sources, run } = fixture();
  Object.assign(entry, { unit: 'kg', kgCO2ePerUnit: 0.18 });
  assert.equal(run().issues[0].code, 'epd_density_missing');
  Object.assign(entry, { densityKgM3: 1000, densitySource: 'DENSITY' });
  assert.equal(run().totalKgCO2e, 606.528);
  assert.equal(run().rows[0].quantity, 1555.2);
  sources.delete('DENSITY');
  assert.equal(run().totalKgCO2e, null);
  assert.deepEqual(run().rows, []);
  assert.equal(run().energy.euiKwhM2Year, 115);
});

test('6D refuses mixed modules, inconsistent EPD data, untrusted or out-of-date evidence and overflow', () => {
  for (const change of [
    { module: 'D' }, { validFrom: '2027-01-01' }, { validUntil: '2026-10-20' }, { validFrom: '2025-02-29' },
    { source: 'HIDDEN' }, { unit: 'tonnes' }, { kgCO2ePerUnit: '180' }, { kgCO2ePerUnit: Number.MAX_VALUE },
    { kgCO2ePerUnit: 6e307 },
  ]) {
    const { entry, run } = fixture();
    Object.assign(entry, change);
    assert.equal(run().totalKgCO2e, null);
    assert.ok(run().issues.length);
  }
  const { entry, config, run } = fixture();
  entry.elementIds = ['P1'];
  config.carbon.entries.push({ ...entry, elementIds: ['P2', 'P3'], kgCO2ePerUnit: 20 });
  assert.ok(run().issues.some(i => i.code === 'epd_factor_conflict'));
});

test('6D holds the material total for omissions, unknown objects, duplicate IDs and missing measures', () => {
  for (const ids of [['P1'], ['P3', 'P3', 'P2', 'P1'], ['P1', 'P2', 'P3', 'P4'], [], null]) {
    const { entry, run } = fixture();
    entry.elementIds = ids;
    const result = run();
    assert.ok(result.issues.length);
    assert.equal(result.totalKgCO2e, null);
  }
  const { ctx, run } = fixture();
  ctx.elements[0].volume_m3 = null;
  assert.equal(run().totalKgCO2e, null);
  ctx.elements[0] = { ...ctx.elements[1] };
  assert.ok(run().issues.some(i => i.code === 'carbon_element_invalid'));
});

test('6D accepts a full fiscal year spanning leap day and flags future measured data or unsupported inputs', () => {
  const { energy, run } = fixture();
  energy.method = 'measured';
  assert.equal(run().energy, null);
  Object.assign(energy, { start: '2023-04-01', end: '2024-03-31', basis: 'source' });
  assert.equal(run().energy.euiKwhM2Year, 115);
  energy.energyKwh = 0;
  assert.equal(run().energy.euiKwhM2Year, 0);
  for (const change of [
    { start: '2023-02-29' }, { end: '2024-03-30' }, { areaM2: 0 }, { areaSource: 'N/A' },
    { energyKwh: -1 }, { method: 'unknown' }, { basis: '' }, { boundary: ' ' }, { source: 'HIDDEN' },
    { energyKwh: Number.MAX_VALUE, areaM2: 0.5 }
  ]) {
    const sample = fixture();
    Object.assign(sample.energy, change);
    const result = sample.run();
    assert.equal(result.energy, null);
    assert.equal(result.totalKgCO2e, 606.528);
    assert.ok(result.issues.length);
  }
});

test('6D malformed and missing JSON produces actionable diagnostics without exceptions', () => {
  for (const value of [undefined, null, true, 23, '', [], {}, { id: ['P1'] }]) {
    const { config, ctx } = fixture();
    assert.ok(evaluatePerformance(value, ctx).issues.length);
    assert.ok(evaluatePerformance(config, value).issues.length);
    config.carbon.entries = [value];
    config.energy = value;
    const result = evaluatePerformance(config, ctx);
    assert.ok(result.issues.length);
    assert.equal(result.totalKgCO2e, null);
    assert.equal(result.energy, null);
    assert.ok(result.issues.every(i => i.code && i.id && i.message));
  }
});
