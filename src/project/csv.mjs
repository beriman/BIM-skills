import { list, rounded } from './common.mjs';

// Neutralize spreadsheet formulas before CSV quoting, including invisible prefixes.
// Signed numeric measurements and variances must remain usable as numbers.
function cell(value) {
  if (value == null) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = Array.isArray(value) ? value.join(' | ') : String(value);
  if (/^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠\t\r\n]/u.test(text)) text = "'" + text;
  return /[",;\t\r\n]|^\s|\s$/u.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export const line = values => values.map(cell).join(',') + '\r\n';
const ready = stage => stage?.status === 'ready_for_review';
const planFields = {
  team: 'Tim', tidpId: 'ID TIDP', tidpRevision: 'Revisi TIDP', source: 'Sumber TIDP',
  id: 'ID kontainer', stage: 'Dimensi', title: 'Judul', owner: 'PIC', reviewer: 'Pemeriksa',
  format: 'Format', purpose: 'Tujuan', acceptance: 'Kriteria penerimaan', dependsOn: 'Pendahulu',
  start: 'Mulai', check: 'Cek', due: 'Target serah', durationDays: 'Durasi (hari)',
  reviewWindowDays: 'Waktu tinjauan (hari)', milestone: 'Milestone', milestoneDate: 'Tanggal milestone',
  milestoneBufferDays: 'Cadangan milestone (hari)', actual: 'Serah aktual', actualSource: 'Bukti serah',
  delivery: 'Status penyerahan', actualVarianceDays: 'Aktual − target (hari)',
  unconfirmedInputs: 'Pendahulu tanpa bukti serah', eir: 'Sumber EIR', bep: 'Sumber BEP',
};

// Use fixed filenames. Team labels from the project only appear inside cells.
function planningTables(write, tidp, midp) {
  if (tidp) {
    const teams = new Map(list(tidp.teams).map(({ team }) => [team, []]));
    for (const row of list(tidp.rows)) {
      if (!teams.has(row.team)) teams.set(row.team, []);
      teams.get(row.team).push(row);
    }
    write('tidp.csv', planFields, tidp.rows, { 'Status TIDP': tidp.status });
    let index = 0;
    for (const rows of teams.values()) {
      const filename = 'tidp-' + String(++index).padStart(2, '0') + '.csv';
      write(filename, planFields, rows, { 'Status TIDP': tidp.status });
    }
  }
  if (midp) {
    const status = { 'Status MIDP': midp.status };
    write('midp.csv', { baseline: 'Baseline MIDP', ...planFields }, midp.rows, status);
    write('perubahan-midp.csv', {
      id: 'ID kontainer', change: 'Perubahan', previousBaseline: 'Baseline lama', baseline: 'Baseline MIDP',
      previousDue: 'Target lama', due: 'Target serah', shiftDays: 'Pergeseran (hari)',
      previousTidpId: 'ID TIDP lama', previousTidpRevision: 'Revisi TIDP lama',
      tidpId: 'ID TIDP', tidpRevision: 'Revisi TIDP', reason: 'Alasan perubahan',
    }, midp.changes, status);
  }
}

function costTables(write, cost, trace) {
  const rows = list(cost.rows).map(row => ({ ...row, kind: 'Item' }));
  // Put totals in separate columns so summing item values cannot count the total twice.
  if (ready(cost) && cost.totals) {
    const { currency, contractValue, estimate, variance } = cost.totals;
    rows.push({ kind: 'Total', currency, totalContract: contractValue, totalEstimate: estimate, totalVariance: variance });
  }
  write('5d-biaya.csv', {
    kind: 'Jenis baris', id: 'Item BoQ', title: 'Uraian', scope: 'Lingkup', elementIds: 'ID elemen',
    rule: 'Aturan ukur', unit: 'Satuan', modelQuantity: 'Kuantitas model', boqQuantity: 'Kuantitas BoQ',
    delta: 'Model − BoQ', tolerance: 'Toleransi', rate: 'Tarif satuan', rateDate: 'Tanggal tarif',
    currency: 'Mata uang', contractValue: 'Nilai kontrak', estimate: 'Estimasi', variance: 'Estimasi − kontrak',
    rateSource: 'Sumber tarif', measurementSource: 'Sumber aturan ukur', boqSource: 'Sumber BoQ',
    totalContract: 'Total kontrak', totalEstimate: 'Total estimasi', totalVariance: 'Total selisih',
  }, rows, trace);
  const allocations = ready(cost) ? list(cost.allocations).map(row => ({ ...row, kind: 'Alokasi' })) : [];
  for (const row of list(cost.exclusions)) allocations.push({ ...row, kind: 'Pengecualian' });
  write('5d-alokasi.csv', {
    kind: 'Jenis baris', elementId: 'ID elemen', itemId: 'Item BoQ', quantity: 'Kuantitas', unit: 'Satuan',
    currency: 'Mata uang', estimate: 'Estimasi', reason: 'Alasan pengecualian', source: 'Bukti pengecualian',
  }, allocations, trace);
}

function performanceTables(write, performance, trace) {
  const profile = { 'Tujuan 6D': performance.purpose, 'Sumber persyaratan': performance.requirementSource, ...trace };
  const rows = list(performance.rows).map(row => ({ ...row, kind: 'Elemen' }));
  if (ready(performance) && performance.totalKgCO2e != null) {
    rows.push({ kind: 'Total', module: performance.module, total: performance.totalKgCO2e });
  }
  write('6d-karbon.csv', {
    kind: 'Jenis baris', elementId: 'ID elemen', product: 'Produk', module: 'Modul', unit: 'Satuan EPD',
    quantity: 'Kuantitas', kgCO2ePerUnit: 'kgCO2e per unit', kgCO2e: 'kgCO2e', total: 'Total kgCO2e',
    source: 'Sumber EPD', validFrom: 'Berlaku mulai', validUntil: 'Berlaku hingga',
    densityKgM3: 'Massa jenis (kg/m³)', densitySource: 'Bukti massa jenis',
  }, rows, { 'Batas material': performance.boundary, ...profile });
  write('6d-energi.csv', {
    method: 'Metode', basis: 'Basis', boundary: 'Batas energi', start: 'Awal', end: 'Akhir',
    energyKwh: 'Energi (kWh)', areaM2: 'Luas (m²)', euiKwhM2Year: 'EUI (kWh/m²/tahun)',
    source: 'Bukti energi', areaSource: 'Bukti luas',
  }, performance.energy ? [performance.energy] : [], profile);
}

function assetTable(write, assets, trace) {
  const rows = list(assets.rows).map(row => ({ ...row, kind: 'Aset' }));
  for (const row of list(assets.exclusions)) rows.push({ ...row, kind: 'Pengecualian' });
  write('7d-aset.csv', {
    kind: 'Jenis baris', id: 'ID aset', elementId: 'ID elemen', type: 'Tipe', room: 'Lokasi', owner: 'PIC',
    task: 'Pemeliharaan', intervalMonths: 'Interval (bulan)', manualSource: 'Manual', plannedStart: 'Awal rencana',
    installedOn: 'Terpasang', siteSource: 'Bukti lapangan', serial: 'Nomor seri',
    commissionedOn: 'Uji fungsi', commissioningSource: 'Bukti uji', warrantyStart: 'Awal garansi',
    warrantyEnd: 'Akhir garansi', warrantySource: 'Bukti garansi', warrantyStatus: 'Status garansi',
    lastServiceOn: 'Servis terakhir', serviceSource: 'Bukti servis', nextServiceOn: 'Servis berikutnya',
    maintenanceStatus: 'Status pemeliharaan', reason: 'Alasan pengecualian', source: 'Bukti pengecualian',
  }, rows, { 'Mode aset': assets.mode, 'Tujuan 7D': assets.purpose, 'Sumber AIR': assets.air,
    'Bukti wajib saat serah terima': assets.requiredAtHandover, ...trace });
}

function elementTable(write, report, modelTrace) {
  const elements = new Map(report.model.elements.map(row => [row.id, row]));
  const rows = report.links.map(link => {
    const element = elements.get(link.elementId);
    const row = { ...link, locator: element?.locator };
    for (const key of ['length_m', 'width_m', 'height_m', 'area_m2', 'volume_m3']) {
      const value = element?.[key];
      row[key] = value == null ? null : rounded(value) || value;
    }
    return row;
  });
  const stages = {};
  for (const key of ['4D', '5D', '6D', '7D']) {
    const stage = report.stages[key];
    if (stage) {
      stages['ID keluaran ' + key] = stage.containerId;
      stages['Status ' + key] = stage.status;
    }
  }
  write('elemen.csv', {
    elementId: 'ID elemen', type: 'Tipe', locator: 'Lokasi bukti', length_m: 'Panjang (m)', width_m: 'Lebar (m)',
    height_m: 'Tinggi (m)', area_m2: 'Luas (m²)', volume_m3: 'Volume (m³)', activityId: 'ID aktivitas', wbs: 'WBS',
    plannedPct: 'Rencana (%)', actualPct: 'Aktual (%)', items: 'Item BoQ', currency: 'Mata uang',
    estimate: 'Estimasi', kgCO2e: 'kgCO2e', assetId: 'ID aset', nextServiceOn: 'Servis berikutnya',
  }, rows, { 'Acuan koordinat': report.model.frame, 'Mode model': report.model.mode,
    'SHA-256 model': report.model.fingerprint, ...stages, ...modelTrace });
}

export function projectCSVs(report) {
  const files = {};
  const { project, model, stages, informationManagement: policy } = report;
  const { TIDP, MIDP, '4D': schedule, '5D': cost, '6D': performance, '7D': assets } = stages;
  const context = {
    'ID proyek': project?.id, Area: project?.area, 'Tanggal data': project?.asOf, 'Status paket': report.status,
    'Mode proyek': project ? (project.synthetic ? 'Latihan' : 'Proyek') : null,
    'Tujuan proyek': project?.purpose, Penerima: project?.recipient,
    'ID standar': policy?.policyId, 'Revisi standar': policy?.revision,
  };
  const modelTrace = {
    'ID model': model?.containerId, 'Revisi model': model?.revision, 'Sumber model': model?.source, 'Bukti QA': model?.qaSource,
  };
  function write(name, fields, rows, trace = {}) {
    const metadata = { ...trace, ...context };
    const columns = Object.keys(fields), suffix = ',' + line(Object.values(metadata));
    const lines = [line([...Object.values(fields), ...Object.keys(metadata)])];
    for (const row of list(rows)) lines.push(columns.map(key => cell(row[key])).join(',') + suffix);
    files[name] = '\uFEFF' + lines.join('');
  }
  function technical(key) {
    const stage = stages[key];
    const plan = list(MIDP?.rows).find(row => row.id === stage.containerId);
    return { 'ID keluaran': stage.containerId, 'Status tahap': stage.status, 'ID TIDP': plan?.tidpId,
      'Revisi TIDP': plan?.tidpRevision, 'Baseline MIDP': MIDP?.baseline, ...modelTrace };
  }
  const issues = list(report.issues).map(row => ({
    ...row, stage: row.stage ?? 'Proyek', status: stages[row.stage]?.status ?? report.status,
    containerId: stages[row.stage]?.containerId,
  }));
  write('temuan.csv', {
    stage: 'Tahap', status: 'Status tahap', containerId: 'ID keluaran', id: 'Rujukan', code: 'Kode temuan', message: 'Tindak lanjut',
  }, issues, modelTrace);
  write('sumber.csv', {
    key: 'Kunci', id: 'ID sumber', revision: 'Revisi', locator: 'Lokasi bukti', classification: 'Klasifikasi',
    informationState: 'Keadaan CDE', suitabilityCode: 'Kode penggunaan',
  }, report.sources, { 'Rujukan standar': policy?.policyRef, 'Mode pemeriksaan': policy?.mode });

  planningTables(write, TIDP, MIDP);
  if (schedule) write('4d-jadwal.csv', {
    id: 'ID aktivitas', title: 'Pekerjaan', wbs: 'WBS', start: 'Mulai', finish: 'Selesai', durationDays: 'Durasi (hari)',
    predecessors: 'Pendahulu FS', elementIds: 'ID elemen', nonModelReason: 'Alasan tanpa model',
    plannedPct: 'Rencana (%)', actualPct: 'Aktual (%)', variancePctPoints: 'Selisih (poin persentase)',
    actualStart: 'Mulai aktual', actualFinish: 'Selesai aktual', actualSource: 'Bukti progres',
    baseline: 'Baseline jadwal', source: 'Sumber jadwal',
  }, schedule.rows, { Kalender: schedule.calendar, ...technical('4D') });
  if (cost) costTables(write, cost, technical('5D'));
  if (performance) performanceTables(write, performance, technical('6D'));
  if (assets) assetTable(write, assets, technical('7D'));
  if (report.links && model?.elements) elementTable(write, report, modelTrace);
  if (ready(schedule) && ready(cost) && report.progressValue) {
    write('nilai-progres.csv', {
      currency: 'Mata uang', planned: 'Nilai rencana', recorded: 'Nilai progres tercatat', delta: 'Tercatat − rencana',
    }, [report.progressValue], { 'ID keluaran 4D': schedule.containerId, 'Status 4D': schedule.status,
      'Baseline jadwal': schedule.baseline, 'ID keluaran 5D': cost.containerId, 'Status 5D': cost.status,
      'Baseline MIDP': MIDP?.baseline, ...modelTrace });
  }
  return files;
}
