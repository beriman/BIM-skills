import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { destination } from '../project/output.mjs';
import { line } from '../project/csv.mjs';
import { importFile, inputTables, projectFile, sha256 } from './input.mjs';
import { gridOf, numeric, realFields } from './schema.mjs';
import { reviewExchange } from './review.mjs';
import { assetFields, checkReceipt } from './receipt.mjs';
import { cobieView } from './view.mjs';

const json = obj => JSON.stringify(obj, null, 2) + '\n';

function parse(args) {
  const [file, ...tail] = args;
  if (!file?.trim() || file.startsWith('--')) {
    throw new Error('Gunakan cobie <proyek.json|buku.xlsx|folder-CSV> [--proyek data.json] [--out folder] [--xlsx].');
  }
  const flags = new Map();
  for (let i = 0; i < tail.length; i++) {
    const key = tail[i];
    if (flags.has(key)) throw new Error('Gunakan setiap opsi cobie hanya sekali.');
    if (key === '--xlsx') {
      flags.set(key, true);
      continue;
    }
    const value = tail[++i];
    if (!['--out','--proyek','--versi','--model','--hasil-impor'].includes(key) || !value?.trim() || value.startsWith('--')) {
      throw new Error('Periksa pilihan dan nilai argumen cobie.');
    }
    flags.set(key, value);
  }
  const out = flags.get('--out'), version = flags.get('--versi'), xlsx = flags.has('--xlsx');
  const modelFolder = flags.get('--model'), generate = extname(file).toLowerCase() === '.json';
  const compare = flags.get('--proyek'), project = generate ? file : compare;
  if (version && !['3','2.4'].includes(version)) throw new Error('Pilih --versi 3 atau --versi 2.4.');
  if (generate && compare) throw new Error('Gunakan --proyek bersama masukan XLSX atau folder CSV.');
  if (modelFolder && !project) throw new Error('Opsi --model memerlukan data proyek.');
  if (xlsx && !out) throw new Error('Gunakan --xlsx bersama --out untuk menyimpan buku kerja.');
  const receipt = flags.get('--hasil-impor');
  if (version === '2.4' && (xlsx || project || receipt)) throw new Error('COBie 2.4 hanya mendukung pemeriksaan relasi pada tabel yang diterima.');
  return { file, project, generate, modelFolder, out, version, xlsx, receipt };
}

function tableCsv(name, grid) {
  return '\ufeff' + grid.map((row, i) => line(row.map((value, j) => {
    // Keep negative coordinates numeric. Double a literal escape prefix before CSV quoting.
    if (i && name !== 'Instruction' && realFields.has(grid[0][j]) && numeric(value)) return Number(value);
    return typeof value === 'string' && /^'+[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
  }))).join('');
}

function rowsCsv(records, fields) {
  return '\ufeff' + line(Object.values(fields)) +
    records.map(row => line(Object.keys(fields).map(key => row[key]))).join('');
}

async function output({ report, tables }, identity, opts) {
  const files = {
    'laporan.json':json(report),
    'ringkasan.html':cobieView(report),
    'temuan.csv':rowsCsv(report.issues, { table:'Tabel', row:'Baris', field:'Kolom', code:'Kode', message:'Tindak lanjut' }),
    'aset.csv':rowsCsv(report.assets, assetFields),
  };
  if (tables) {
    for (const [sheet, data] of Object.entries(gridOf(tables))) files['tabel/' + sheet + '.csv'] = tableCsv(sheet, data);
    if (opts.xlsx) {
      const { makeWorkbook } = await import('./workbook.mjs');
      files['COBie-V3.xlsx'] = await makeWorkbook(tables, report.project);
    }
  }
  const directory = await destination(opts.out, opts.modelFolder, identity.exchange?.type === 'csv' && opts.file);
  if (tables) await mkdir(join(directory, 'tabel'));
  const manifest = { version:1, status:report.status, profile:report.profile, input:identity, files:[] };
  for (const [name, data] of Object.entries(files)) {
    await writeFile(join(directory, name), data, { flag:'wx' });
    manifest.files.push({ name, bytes:Buffer.byteLength(data), sha256:sha256(data) });
  }
  await writeFile(join(directory, 'manifest.json'), json(manifest), { flag:'wx' });
}

export async function runCobie(args) {
  const opts = parse(args);
  const project = opts.project ? await projectFile(opts.project) : null;
  const exchange = opts.generate ? null : await inputTables(opts.file);
  const result = await reviewExchange({ grids:exchange?.grids, projectInput:project?.input, version:opts.version,
    source:exchange?.identity.type ?? 'project', modelFolder:opts.modelFolder });
  const { report, tables } = result;
  if ((opts.xlsx || opts.receipt) && report.version === '2.4') {
    throw new Error('Ekspor buku kerja dan perbandingan hasil impor hanya tersedia untuk V3.');
  }
  const identity = { exchange:exchange?.identity, project:project && { sha256:project.hash } };
  if (opts.receipt && tables) {
    const receipt = await importFile(opts.receipt);
    const { summary, issues } = checkReceipt(report.assets, receipt.grid);
    report.importCheck = summary;
    identity.receipt = { sha256:receipt.hash };
    if (issues.length) {
      report.issues = report.issues.concat(issues);
      report.status = 'needs_clarification';
      result.tables = null;
    }
  }
  if (opts.out) await output(result, identity, opts);
  const lines = [
    report.profile + ' · ' + (report.status === 'ready_for_review' ? 'siap ditinjau' : 'perlu klarifikasi') +
      (report.project?.synthetic ? ' · latihan' : ''),
    report.assets.length + ' aset · ' + (report.counts.Space ?? 0) + ' ruang · ' + (report.counts.Document ?? 0) +
      ' tautan dokumen · ' + report.issues.length + ' temuan',
    ...report.issues.slice(0, 30).map(item => [item.table, item.row && 'baris ' + item.row, item.field, item.code, item.message].filter(Boolean).join(' · ')),
  ];
  if (report.issues.length > 30) lines.push('Lihat seluruh temuan melalui --out atau --json.');
  if (opts.receipt) {
    const check = report.importCheck;
    lines.push(check ? 'Hasil impor · ' + check.matched + ' dari ' + check.expected + ' aset cocok · ' + check.received + ' baris diterima' :
      'Pemeriksaan hasil impor tertahan sampai seluruh temuan pada acuan V3 diselesaikan.');
  }
  if (opts.out) {
    lines.push('Tinjauan · ' + join(opts.out, 'ringkasan.html'));
    if (result.tables) lines.push('Tabel CSV · ' + join(opts.out, 'tabel'));
    if (result.tables && opts.xlsx) lines.push('Buku kerja · ' + join(opts.out, 'COBie-V3.xlsx'));
  }
  lines.push('Cocokkan AIR dan templat penerima, lalu uji impor di sistem fasilitas sebelum serah terima.');
  return { report, lines };
}
