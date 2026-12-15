import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { date } from './common.mjs';

// Stable column order shared by the template and the importer. Data starts at B6.
export const headers = {
  Proyek: ['Bagian', 'Parameter', 'Nilai', 'Petunjuk'],
  Sumber: ['Kunci', 'ID sumber', 'Revisi', 'Lokasi bukti', 'Klasifikasi', 'Keadaan CDE', 'Kode penggunaan', 'Berlaku'],
  Tim: ['Tim', 'ID TIDP', 'Revisi TIDP', 'Kunci sumber', 'ID rujukan MIDP', 'Revisi acuan MIDP'],
  Milestone: ['ID milestone', 'Tanggal batas'],
  TIDP: ['ID kontainer', 'Tim', 'Tahap', 'Judul', 'PIC', 'Pemeriksa', 'Format', 'Tujuan', 'Kriteria penerimaan',
    'Milestone', 'Mulai', 'Cek', 'Target serah', 'Pendahulu', 'Serah aktual', 'Bukti serah'],
  'MIDP awal': ['ID kontainer', 'Target lama', 'ID TIDP lama', 'Revisi lama'],
  Model: ['ID elemen', 'Tipe', 'X awal', 'Y awal', 'X akhir', 'Y akhir', 'Tebal', 'Elevasi bawah', 'Elevasi atas'],
  '4D': ['ID aktivitas', 'Pekerjaan', 'WBS', 'Mulai', 'Selesai', 'Pendahulu FS', 'ID elemen', 'Alasan tanpa model',
    'Aktual (%)', 'Mulai aktual', 'Selesai aktual', 'Bukti progres'],
  '5D': ['Item BoQ', 'Uraian', 'Lingkup', 'Aturan ukur', 'Satuan', 'ID elemen', 'Kuantitas BoQ', 'Toleransi',
    'Nilai kontrak', 'Tarif satuan', 'Unit tarif', 'Mata uang tarif', 'Tanggal tarif', 'Sumber tarif'],
  '6D': ['Produk', 'ID elemen', 'Sumber EPD', 'Berlaku mulai', 'Berlaku hingga', 'Modul', 'Satuan EPD',
    'kgCO2e per unit', 'Massa jenis (kg/m³)', 'Bukti massa jenis'],
  '7D': ['ID aset', 'ID elemen', 'Lokasi', 'PIC', 'Pemeliharaan', 'Interval (bulan)', 'Manual', 'Awal rencana',
    'Terpasang', 'Bukti lapangan', 'Nomor seri', 'Uji fungsi', 'Bukti uji', 'Awal garansi', 'Akhir garansi',
    'Bukti garansi', 'Servis terakhir', 'Bukti servis']
};

function excelDate(value) {
  if (value == null || date(value)) return value;
  if (Number.isInteger(value) && value >= 1 && value <= 2958465 && value !== 60) {
    // Excel's 1900 calendar includes a fictitious leap day at serial 60.
    return new Date(Date.UTC(1899, 11, value < 60 ? 31 : 30) + value * 86400000).toISOString().slice(0, 10);
  }
  throw new Error('Gunakan tanggal Excel tanpa jam atau teks YYYY-MM-DD.');
}

function split(value) {
  if (value == null) return [];
  if (typeof value !== 'string') throw new Error('Isi daftar dengan ID teks yang dipisahkan tanda |.');
  return value.split('|').map(id => id.trim());
}

function choice(value, choices) {
  if (!choices.includes(value)) throw new Error('Pilih ' + choices.join(' atau ') + '.');
  return value;
}
function logical(value) {
  if (typeof value === 'boolean') return value;
  return choice(value, ['Ya', 'Tidak']) === 'Ya';
}
function progress(value) {
  if (value == null) return value;
  if (typeof value !== 'number' || value < 0 || value > 1) throw new Error('Isi progres sebagai persentase Excel dari 0% sampai 100%.');
  return Number((value * 100).toPrecision(15));
}

function records(tables, name, map) {
  const [keys, ...values] = tables[name] ?? [];
  if (JSON.stringify(keys) !== JSON.stringify(headers[name])) {
    throw new Error('Periksa nama lembar dan urutan judul pada ' + name + ' mulai dari B5.');
  }
  return values.flatMap((cells, index) => {
    if (cells.every(value => value == null)) return [];
    try {
      return [map(cells.map(value => value ?? undefined))];
    } catch (e) {
      throw new Error(name + ' baris ' + (index + 6) + ' · ' + e.message);
    }
  });
}

export function projectFromTables(tables) {
  const unused = new Map();
  records(tables, 'Proyek', ([section, label, value]) => {
    const key = section + '/' + label;
    if (unused.has(key)) throw new Error('Parameter berulang ' + key);
    unused.set(key, value);
  });
  const read = (section, label) => {
    const key = section + '/' + label;
    if (!unused.has(key)) throw new Error('Lembar Proyek kehilangan parameter ' + key);
    const value = unused.get(key);
    unused.delete(key);
    return value;
  };
  const field = label => read('Proyek', label);
  const project = {
    id: field('ID proyek'), area: field('Area'), purpose: field('Tujuan'), recipient: field('Penerima'),
    asOf: excelDate(field('Tanggal data')), synthetic: choice(field('Mode'), ['Latihan', 'Proyek']) === 'Latihan',
    eir: field('Sumber EIR'), bep: field('Sumber BEP')
  };
  const policy = {
    id: read('CDE', 'ID standar'), revision: read('CDE', 'Revisi standar'), policyRef: read('CDE', 'Rujukan'),
    allowed: ['Published', 'Shared'].flatMap(informationState =>
      split(read('CDE', 'Kode ' + informationState)).map(suitabilityCode => ({ informationState, suitabilityCode })))
  };
  const sources = records(tables, 'Sumber', ([key,id,revision,locator,classification,informationState,suitabilityCode,current]) =>
    ({ key, id, revision, locator, classification, informationState, suitabilityCode, currentForPurpose: logical(current) }));
  const pins = [];
  const plans = records(tables, 'Tim', ([team, id, revision, source, pin, pinnedRevision]) => {
    pins.push({ id: pin, revision: pinnedRevision });
    return { team, id, revision, source, rows: [] };
  });
  const byTeam = new Map(plans.map(plan => [plan.team, plan]));
  records(tables, 'TIDP', ([id,team,stage,title,owner,reviewer,format,purpose,acceptance,milestone,start,check,due,prior,actual,actualSource]) => {
    const plan = byTeam.get(team);
    if (!plan) throw new Error('Lengkapi tim pada lembar Tim.');
    plan.rows.push({ id, stage, title, owner, reviewer, format, purpose, acceptance, milestone,
      start: excelDate(start), check: excelDate(check), due: excelDate(due), dependsOn: split(prior), actual: excelDate(actual), actualSource });
  });
  const planning = {
    expectedTeams: split(read('Rencana', 'Tim wajib')),
    milestones: records(tables, 'Milestone', ([id, day]) => ({ id, date: excelDate(day) })),
    plans, midp: { baseline: read('Rencana', 'Baseline MIDP'), sources: pins, changeReason: read('Rencana', 'Alasan revisi') }
  };
  const previous = { baseline: read('Rencana', 'Baseline lama'),
    rows: records(tables, 'MIDP awal', ([id,due,tidpId,tidpRevision]) => ({ id, due: excelDate(due), tidpId, tidpRevision })) };
  if (previous.baseline || previous.rows.length) planning.midp.previous = previous;
  const model = {
    mode: 'walls', containerId: read('Model', 'ID model'), revision: read('Model', 'Revisi model'),
    source: read('Model', 'Sumber model'), qaSource: read('Model', 'Bukti QA'), frame: read('Model', 'Acuan'),
    units: read('Model', 'Satuan'), walls: records(tables, 'Model', ([wall,type,x,y,u,v,width,base,top]) =>
      ({ wall, type, start: [x,y], end: [u,v], width, base, top }))
  };
  const binding = stage => ({ containerId: read(stage, 'ID keluaran'), modelId: read(stage, 'ID model'), modelRevision: read(stage, 'Revisi model') });
  const schedule = {
    ...binding('4D'), calendar: 'calendar_days', baseline: read('4D', 'Baseline'), source: read('4D', 'Sumber jadwal'),
    activities: records(tables, '4D', ([id,title,wbs,start,finish,links,elements,nonModelReason,actualPct,actualStart,actualFinish,actualSource]) => {
      const predecessors = split(links).map(label => {
        const parsed = /^(.+)\+(\d+)$/.exec(label);
        if (!parsed) throw new Error('Gunakan ID+hari, misalnya A210+0.');
        return { id: parsed[1], lagDays: Number(parsed[2]) };
      });
      return { id, title, wbs, start: excelDate(start), finish: excelDate(finish), predecessors, elementIds: split(elements),
        nonModelReason, actualPct: progress(actualPct), actualStart: excelDate(actualStart), actualFinish: excelDate(actualFinish), actualSource };
    })
  };
  const cost = {
    ...binding('5D'), currency: read('5D', 'Mata uang'), moneyDecimals: read('5D', 'Desimal uang'),
    measurementSource: read('5D', 'Aturan ukur'), boqSource: read('5D', 'Sumber BoQ'),
    items: records(tables, '5D', ([id,title,scope,rule,unit,elements,quantity,tolerance,contractValue,value,rateUnit,currency,asOf,source]) =>
      ({ id, title, scope, rule, unit, elementIds: split(elements), quantity, tolerance, contractValue,
        rate: { value, unit: rateUnit, currency, asOf: excelDate(asOf), source } }))
  };
  const performance = { ...binding('6D'), purpose: read('6D', 'Tujuan'), requirementSource: read('6D', 'Persyaratan') };
  const carbon = { module: read('6D', 'Modul karbon'), boundary: read('6D', 'Batas material'),
    entries: records(tables, '6D', ([product,elements,source,start,end,module,unit,kgCO2ePerUnit,densityKgM3,densitySource]) =>
      ({ product, elementIds: split(elements), source, validFrom: excelDate(start), validUntil: excelDate(end),
        module, unit, kgCO2ePerUnit, densityKgM3, densitySource })) };
  if (carbon.module || carbon.boundary || carbon.entries.length) performance.carbon = carbon;
  const energy = { method: read('Energi', 'Metode'), basis: read('Energi', 'Basis'), boundary: read('Energi', 'Batas'),
    start: excelDate(read('Energi', 'Awal')), end: excelDate(read('Energi', 'Akhir')), source: read('Energi', 'Bukti energi'),
    areaSource: read('Energi', 'Bukti luas'), energyKwh: read('Energi', 'Energi (kWh)'), areaM2: read('Energi', 'Luas (m²)') };
  if (Object.values(energy).some(value => value != null)) performance.energy = energy;
  const assets = {
    ...binding('7D'), purpose: read('7D', 'Tujuan'), air: read('7D', 'Sumber AIR'),
    mode: read('7D', 'Mode'), requiredAtHandover: split(read('7D', 'Bukti wajib')),
    rows: records(tables, '7D', ([id,elementId,room,owner,task,intervalMonths,manualSource,plannedStart,installedOn,siteSource,
      serial,commissionedOn,commissioningSource,warrantyStart,warrantyEnd,warrantySource,lastServiceOn,serviceSource]) =>
      ({ id, elementId, room, owner, task, intervalMonths, manualSource,
        plannedStart: excelDate(plannedStart), installedOn: excelDate(installedOn), siteSource, serial,
        commissionedOn: excelDate(commissionedOn), commissioningSource, warrantyStart: excelDate(warrantyStart),
        warrantyEnd: excelDate(warrantyEnd), warrantySource, lastServiceOn: excelDate(lastServiceOn), serviceSource })),
    exclusions: []
  };
  if (unused.size) throw new Error('Parameter tidak dikenal pada lembar Proyek. Periksa ' + unused.keys().next().value);
  return { version: 1, project, policy, sources, planning, model, schedule, cost, performance, assets };
}

export function readProjectWorkbook(path) {
  const script = fileURLToPath(new URL('../../scripts/read-project-xlsx.py', import.meta.url));
  const command = process.platform === 'win32' ? 'py' : 'python3';
  const args = [...(command === 'py' ? ['-3'] : []), '-I', '-X', 'utf8', script, path];
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 60000 });
  if (result.error?.code === 'ENOENT') throw new Error('Pasang Python 3.10+ untuk membaca Excel atau pilih masukan JSON.');
  if (result.status !== 0) throw new Error(result.stderr?.trim() || 'Gagal memuat buku kerja proyek.');
  return projectFromTables(JSON.parse(result.stdout));
}
