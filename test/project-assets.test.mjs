import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAssets } from '../src/project/assets.mjs';

function fixture(mode = 'installed') {
  const keys = new Set(['AIR', 'OM', 'SITE', 'GAR', 'CX', 'WO', 'AIR-PASSIVE']);
  const ctx = {
    project: { recipient: 'Pengelola', asOf: '2024-02-29' },
    model: { containerId: 'MEP-MDL', revision: 'R02' },
    elements: [{ id: 'E1', type: 'AHU' }, { id: 'E2', type: 'PARTISI' }],
    source: key => keys.has(key) ? { key } : null,
  };
  const row = {
    id: 'AHU-01', elementId: 'E1', room: 'R-201', owner: 'FM', task: 'Inspeksi filter',
    intervalMonths: 1, manualSource: 'OM',
    ...(mode === 'planning' ? { plannedStart: '2026-01-31' } : {
      siteSource: 'SITE', installedOn: '2023-12-16', serial: 'SN-01',
      commissionedOn: '2024-01-31', commissioningSource: 'CX',
      warrantyStart: '2023-12-16', warrantyEnd: '2024-02-29', warrantySource: 'GAR',
    }),
  };
  const config = {
    mode, containerId: 'FM-7D', modelRevision: 'R02', air: 'AIR', purpose: 'Operasi',
    requiredAtHandover: ['warranty', 'commissioning', 'serial'], rows: [row],
    exclusions: [{ elementId: 'E2', reason: 'Lingkup sistem aktif', source: 'AIR-PASSIVE' }],
  };
  return { ctx, config, row, keys };
}

function blocked({ ctx, config }, code) {
  const result = evaluateAssets(config, ctx);
  assert.equal(result.summary, null);
  assert.ok(result.issues.some(i => i.code === code), JSON.stringify(result.issues));
  return result;
}

test('7D keeps draft inspections separate from equipment in service and excludes supported exceptions', () => {
  const sample = fixture('planning');
  const before = structuredClone(sample.config);
  const output = evaluateAssets(sample.config, sample.ctx);
  assert.deepEqual(output.issues, []);
  assert.deepEqual(sample.config, before);
  assert.deepEqual(output.exclusions, before.exclusions);
  assert.equal(output.rows[0].modelRevision, 'R02');
  assert.equal(output.rows[0].installedOn, null);
  assert.equal(output.rows[0].maintenanceStatus, 'planned');
  assert.equal(output.rows[0].nextServiceOn, '2026-02-28');
  assert.equal(output.rows[0].warrantyStatus, null);
  assert.deepEqual(output.summary, { assetCount: 1, excludedCount: 1,
    overdueCount: null, dueTodayCount: null, expiredWarrantyCount: null });
  sample.row.installedOn = '2023-12-01';
  blocked(sample, 'asset_plan_invalid');
});

test('7D clamps a calendar month and counts a due date or warranty expiry through its final day', () => {
  const { config, ctx, row } = fixture();
  const first = evaluateAssets(config, ctx);
  assert.deepEqual(first.issues, []);
  assert.equal(first.rows[0].nextServiceOn, '2024-02-29');
  assert.equal(first.rows[0].warrantyStatus, 'active');
  assert.equal(first.rows[0].maintenanceStatus, 'due_today');
  assert.equal(first.summary.dueTodayCount, 1);
  ctx.project.asOf = '2024-03-01';
  const later = evaluateAssets(config, ctx);
  assert.equal(later.summary.overdueCount, 1);
  assert.equal(later.summary.expiredWarrantyCount, 1);
  row.lastServiceOn = '2024-02-29';
  row.serviceSource = 'WO';
  const serviced = evaluateAssets(config, ctx);
  assert.equal(serviced.rows[0].nextServiceOn, '2024-03-29');
  assert.equal(serviced.rows[0].maintenanceStatus, 'scheduled');
  assert.equal(serviced.summary.overdueCount, 0);
});

test('7D checks required and optional evidence without inventing installation, a warranty or a serial number', () => {
  for (const [key, code] of [['AIR', 'asset_profile_missing'], ['OM', 'asset_details_missing'],
    ['SITE', 'installation_evidence_missing'], ['CX', 'commissioning_evidence_missing'],
    ['GAR', 'warranty_evidence_missing']]) {
    const sample = fixture();
    sample.keys.delete(key);
    assert.deepEqual(blocked(sample, code).rows, []);
  }
  const sample = fixture();
  delete sample.row.serial;
  blocked(sample, 'asset_serial_missing');
  sample.config.requiredAtHandover = [];
  delete sample.row.warrantyEnd;
  blocked(sample, 'warranty_evidence_missing');
  for (const field of ['warrantySource', 'warrantyStart', 'commissioningSource', 'commissionedOn']) delete sample.row[field];
  const noTestRequired = evaluateAssets(sample.config, sample.ctx);
  assert.equal(noTestRequired.rows[0].warrantyStatus, null);
  assert.equal(noTestRequired.rows[0].nextServiceOn, '2024-01-16');
});

test('7D rejects inconsistent or unsupported dates and impossible service intervals', () => {
  for (const [fields, code] of [
    [{ installedOn: '2024-03-01' }, 'installation_evidence_missing'],
    [{ commissionedOn: '2023-12-15' }, 'commissioning_evidence_missing'],
    [{ warrantyEnd: '2023-12-15' }, 'warranty_evidence_missing'],
    [{ warrantyEnd: '2024-02-30' }, 'warranty_evidence_missing'],
    [{ lastServiceOn: '2024-01-28', serviceSource: 'WO' }, 'service_evidence_missing'],
    [{ lastServiceOn: '2024-02-14' }, 'service_evidence_missing'],
    [{ lastServiceOn: '2024-03-02', serviceSource: 'WO' }, 'service_evidence_missing'],
    ...[0, -1, 1.5, '1', 100000].map(intervalMonths => [{ intervalMonths }, 'asset_service_interval_invalid']),
  ]) {
    const sample = fixture();
    Object.assign(sample.row, fields);
    assert.deepEqual(blocked(sample, code).rows, []);
  }
});

test('7D checks coverage, duplicate tags, assignments, unknown elements and evidence for exclusions', () => {
  const sample = fixture('planning');
  sample.config.exclusions[0].source = 'UNAVAILABLE';
  blocked(sample, 'asset_exclusion_unsupported');
  sample.config.exclusions[0].elementId = 'E1';
  assert.deepEqual(blocked(sample, 'asset_mapping_duplicate').rows, []);
  sample.config.exclusions = [];
  blocked(sample, 'asset_unmapped');
  sample.config.rows.push({ ...sample.row, elementId: 'E2' });
  assert.deepEqual(blocked(sample, 'asset_id_invalid').rows, []);
  sample.config.rows[1].id = 'A2';
  sample.config.rows[1].elementId = 'OTHER';
  blocked(sample, 'asset_element_unknown');
  sample.config.rows[1].elementId = 'E2';
  assert.equal(evaluateAssets(sample.config, sample.ctx).summary.assetCount, 2);
  sample.config.modelRevision = 'R01';
  blocked(sample, 'asset_model_mismatch');
});

test('7D reports malformed inputs without throwing or publishing partial totals', () => {
  for (const config of [undefined, {}, { rows: [null, false], exclusions: [null] }]) {
    const result = evaluateAssets(config);
    assert.equal(result.summary, null);
    assert.ok(result.issues.every(i => i.code && i.id && i.message));
  }
  for (const required of [undefined, ['unsupported'], ['serial', 'serial']]) {
    const sample = fixture();
    sample.config.requiredAtHandover = required;
    blocked(sample, 'asset_requirements_invalid');
  }
});
