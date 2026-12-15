import { date, issue, list, text, unique } from './common.mjs';

const handover = ['serial', 'commissioning', 'warranty'];
const actualFields = ['installedOn', 'siteSource', 'serial', 'commissionedOn', 'commissioningSource',
  'warrantyStart', 'warrantyEnd', 'warrantySource', 'lastServiceOn', 'serviceSource'];

// Use the same day of the target month, clamped to its last day.
function addMonths(start, months) {
  if (!date(start) || !Number.isSafeInteger(months) || months < 1) return null;
  const d = new Date(start);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months + 1, 0);
  if (!Number.isFinite(d.getTime()) || d.getUTCFullYear() > 9999) return null;
  d.setUTCDate(Math.min(day, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

function installedDetails(row, required, asOf, evidence, report) {
  const { installedOn, commissionedOn, lastServiceOn, warrantyStart, warrantyEnd } = row;
  const within = (value, start) => date(value) && date(start) && date(asOf) && value >= start && value <= asOf;
  if (row.plannedStart != null || !date(installedOn) || !date(asOf) || installedOn > asOf || !evidence(row.siteSource)) {
    report('installation_evidence_missing', 'Periksa tanggal pemasangan aktual dan sumber lapangan. Pisahkan tanggal rencana.');
  }
  if ((required.includes('serial') || row.serial != null) && (!text(row.serial) || /^n\/a$/i.test(row.serial))) {
    report('asset_serial_missing', 'Lengkapi nomor seri dari bukti unit terpasang.');
  }
  if (required.includes('commissioning') || commissionedOn != null || row.commissioningSource != null) {
    if (!within(commissionedOn, installedOn) || !evidence(row.commissioningSource)) {
      report('commissioning_evidence_missing', 'Periksa bukti dan tanggal uji fungsi antara pemasangan dan tanggal data.');
    }
  }
  if (lastServiceOn != null || row.serviceSource != null) {
    if (!within(lastServiceOn, commissionedOn ?? installedOn) || !evidence(row.serviceSource)) {
      report('service_evidence_missing', 'Periksa bukti dan tanggal servis terakhir terhadap awal operasi dan tanggal data.');
    }
  }
  let warrantyStatus = null;
  if (required.includes('warranty') || [warrantyStart, warrantyEnd, row.warrantySource].some(v => v != null)) {
    if (!date(warrantyStart) || !date(warrantyEnd) || warrantyEnd < warrantyStart || !evidence(row.warrantySource)) {
      report('warranty_evidence_missing', 'Periksa bukti garansi beserta tanggal awal dan akhir yang berlaku.');
    } else if (date(asOf)) {
      warrantyStatus = asOf < warrantyStart ? 'pending' : asOf > warrantyEnd ? 'expired' : 'active';
    }
  }
  return warrantyStatus;
}

export function evaluateAssets(config, ctx) {
  const { purpose, air, mode, requiredAtHandover } = config ?? {};
  const { recipient, asOf } = ctx?.project ?? {};
  const { containerId: modelId, revision: modelRevision } = ctx?.model ?? {};
  const required = list(requiredAtHandover);
  const planning = mode === 'planning';
  const evidence = key => text(key) && typeof ctx?.source === 'function' && ctx.source(key);
  const issues = [], rows = [], exclusions = [];
  const report = (code, id, message) => issues.push(issue(code, id, message));
  if (![purpose, recipient].every(text) || !date(asOf) || !evidence(air)) {
    report('asset_profile_missing', '7D', 'Konfirmasi AIR, tujuan penggunaan, penerima dan tanggal data aset.');
  }
  if ((!planning && mode !== 'installed') || !Array.isArray(requiredAtHandover) ||
      !unique(required) || required.some(name => !handover.includes(name))) {
    report('asset_requirements_invalid', '7D', 'Pilih mode planning atau installed dan daftar bukti serah terima sesuai AIR.');
  }
  const elements = new Map();
  for (const element of list(ctx?.elements)) {
    if (!text(element?.id) || !text(element?.type) || elements.has(element.id)) {
      report('asset_model_element_invalid', element?.id, 'Periksa ID unik dan tipe tiap elemen model.');
    } else elements.set(element.id, element.type);
  }
  if (!elements.size || !text(modelId) || !text(modelRevision) || config?.modelRevision !== modelRevision) {
    report('asset_model_mismatch', '7D', 'Cocokkan kontainer dan revisi model serta daftar elemen dengan lingkup 7D.');
  }
  if (!Array.isArray(config?.rows) || (config?.exclusions != null && !Array.isArray(config.exclusions))) {
    report('asset_lists_invalid', '7D', 'Gunakan daftar aset dan daftar pengecualian per elemen.');
  }
  const validProfile = issues.length === 0;
  const records = list(config?.rows), exceptions = list(config?.exclusions);
  // Count both sides before emitting rows. A collision invalidates the first row as well as the later one.
  const mapped = new Map(), assetIds = new Map();
  for (const row of [...records, ...exceptions]) {
    mapped.set(row?.elementId, (mapped.get(row?.elementId) ?? 0) + 1);
  }
  for (const row of records) assetIds.set(row?.id, (assetIds.get(row?.id) ?? 0) + 1);
  function checkElement(elementId, id) {
    if (!elements.has(elementId)) {
      report('asset_element_unknown', id, 'Tautkan rekaman ke ID elemen yang ada di model.');
    } else if (mapped.get(elementId) > 1) {
      report('asset_mapping_duplicate', id, 'Elemen sudah dipetakan ke aset atau pengecualian lain.');
    }
  }
  for (const [index, row] of records.entries()) {
    const before = issues.length;
    const { id, elementId, room, owner, task, intervalMonths, manualSource, plannedStart } = row ?? {};
    const name = text(id) ? id : '7D-' + (index + 1);
    const fail = (code, message) => report(code, name, message);
    checkElement(elementId, name);
    if (!text(id) || assetIds.get(id) > 1) fail('asset_id_invalid', 'Berikan ID aset unik pada tiap baris.');
    if (![room, owner, task].every(text) || !evidence(manualSource)) {
      fail('asset_details_missing', 'Lengkapi lokasi, penanggung jawab, kegiatan pemeliharaan dan referensi manual O&M.');
    }
    let warrantyStatus = null;
    if (planning) {
      if (!date(plannedStart) || actualFields.some(field => row?.[field] != null)) {
        fail('asset_plan_invalid', 'Cantumkan awal rencana tanpa mengisi data pemasangan, garansi atau servis aktual.');
      }
    } else if (mode === 'installed' && row) {
      warrantyStatus = installedDetails(row, required, asOf, evidence, fail);
    }
    const start = planning ? plannedStart : row?.lastServiceOn ?? row?.commissionedOn ?? row?.installedOn;
    const nextServiceOn = addMonths(start, intervalMonths);
    if (!nextServiceOn) fail('asset_service_interval_invalid', 'Periksa tanggal acuan dan interval dalam bulan bulat positif.');
    if (!validProfile || issues.length !== before) continue;
    const maintenanceStatus = planning ? 'planned' : nextServiceOn < asOf ? 'overdue' :
      nextServiceOn === asOf ? 'due_today' : 'scheduled';
    rows.push({ id, elementId, type: elements.get(elementId), modelId, modelRevision, room, owner, task, manualSource,
      mode, air, recipient, asOf, requiredAtHandover: required.join(', '), intervalMonths, plannedStart: plannedStart ?? null,
      ...Object.fromEntries(actualFields.map(field => [field, row[field] ?? null])),
      nextServiceOn, maintenanceStatus, warrantyStatus });
  }
  for (const row of exceptions) {
    const before = issues.length;
    const { elementId, reason, source } = row ?? {};
    checkElement(elementId, elementId);
    if (!text(reason) || !evidence(source)) {
      report('asset_exclusion_unsupported', elementId, 'Periksa alasan dan rujukan yang mendukung pengecualian elemen.');
    }
    if (validProfile && issues.length === before) exclusions.push({ elementId, reason, source });
  }
  for (const id of elements.keys()) {
    if (!mapped.has(id)) report('asset_unmapped', id, 'Petakan elemen ke aset atau lengkapi bukti pengecualian.');
  }
  const summary = issues.length ? null : {
    assetCount: rows.length, excludedCount: exclusions.length,
    overdueCount: planning ? null : rows.filter(r => r.maintenanceStatus === 'overdue').length,
    dueTodayCount: planning ? null : rows.filter(r => r.maintenanceStatus === 'due_today').length,
    expiredWarrantyCount: planning ? null : rows.filter(r => r.warrantyStatus === 'expired').length,
  };
  const profile = validProfile ? { mode, purpose, air, recipient, asOf, requiredAtHandover: [...required] } : {};
  return { ...profile, issues, rows, exclusions, summary };
}
