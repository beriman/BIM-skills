import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createWallFiles } from '../wall-files.mjs';
import { evaluateProject, projectStages } from './evaluate.mjs';
import { readProjectWorkbook } from './workbook.mjs';
import { projectCSVs } from './csv.mjs';
import { projectView } from './view.mjs';

const jsonText = obj => JSON.stringify(obj, null, 2) + '\n';
const digest = data => createHash('sha256').update(data).digest('hex');
const labels = { ready_for_review: 'siap ditinjau', needs_clarification: 'perlu klarifikasi', blocked: 'tertahan' };

function parse(args) {
  const [file, ...tail] = args;
  if (!file?.trim() || file.startsWith('--')) {
    throw new Error('Gunakan proyek <berkas.json|berkas.xlsx> [--tahap ID] [--model folder | --gambar] [--out folder].');
  }
  const flags = new Map();
  for (let i = 0; i < tail.length; i++) {
    const key = tail[i];
    if (key === '--gambar' && !flags.has(key)) {
      flags.set(key, true);
      continue;
    }
    const value = tail[++i];
    if (!['--tahap', '--out', '--model'].includes(key) || flags.has(key) || !value?.trim() || value.startsWith('--')) {
      throw new Error('Periksa pilihan perintah proyek. Gunakan setiap opsi satu kali dengan nilai yang sesuai.');
    }
    flags.set(key, value);
  }
  const stage = flags.get('--tahap')?.toUpperCase(), modelFolder = flags.get('--model');
  if (stage && !projectStages.includes(stage)) throw new Error('Pilih tahap ' + projectStages.join(', ') + '.');
  const drawings = flags.has('--gambar'), out = flags.get('--out');
  if ((modelFolder || drawings) && (stage === 'TIDP' || stage === 'MIDP')) {
    throw new Error('Tahap perencanaan tidak menggunakan --model atau --gambar.');
  }
  if (drawings && (!out || modelFolder)) throw new Error('Gunakan --gambar bersama --out untuk data dinding tanpa --model.');
  return { file, stage, modelFolder, out, drawings };
}

async function loadInput(file) {
  const type = extname(file).slice(1).toLowerCase();
  const info = await lstat(file);
  if (!['json', 'xlsx'].includes(type) || !info.isFile() || info.size > 16 * 1024 * 1024) {
    throw new Error('Pilih berkas JSON atau XLSX lokal biasa berukuran maksimal 16 MiB.');
  }
  const raw = await readFile(file);
  const sha256 = digest(raw);
  let input;
  if (type === 'xlsx') {
    input = readProjectWorkbook(file);
    if (digest(await readFile(file)) !== sha256) throw new Error('Buku kerja berubah saat dibaca. Tutup lalu coba lagi.');
  } else {
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  }
  return { input, identity: { type, sha256 } };
}

// Resolve the nearest existing parent first so a new subdirectory cannot alter the model under review.
async function canonical(folder) {
  let cursor = resolve(folder);
  const rest = [];
  for (;;) {
    try {
      return join(await realpath(cursor), ...rest.reverse());
    } catch (e) {
      if (e.code !== 'ENOENT' || dirname(cursor) === cursor) throw e;
      rest.push(basename(cursor));
      cursor = dirname(cursor);
    }
  }
}

async function destination(folder, modelFolder) {
  const directory = resolve(folder);
  if (modelFolder) {
    const path = relative(await canonical(modelFolder), await canonical(directory));
    if (!path || (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep))) {
      throw new Error('Simpan hasil proyek di luar folder ekspor model.');
    }
  }
  await mkdir(directory, { recursive: true });
  if (!(await lstat(directory)).isDirectory() || (await readdir(directory)).length) {
    throw new Error('Gunakan folder keluaran baru atau kosong tanpa tautan simbolik.');
  }
  return directory;
}

function drawWalls(report, input) {
  const { id: projectId, area: scopeId, purpose } = report.project;
  const { containerId, revision, fingerprint } = report.model;
  const trace = { mode: 'local', context: { projectId, scopeId, purpose },
    declaredModel: { containerId, revision, fingerprint } };
  return createWallFiles(input.model, 'both', trace);
}

async function exportReport(report, identity, folder, modelFolder, drawings) {
  const files = { 'laporan.json': jsonText(report), 'ringkasan.html': projectView(report), ...projectCSVs(report) };
  const directory = await destination(folder, modelFolder);
  if (drawings) {
    await mkdir(join(directory, 'gambar'));
    for (const [name, content] of Object.entries(drawings)) files['gambar/' + name] = content;
  }
  const manifest = { version: 1, status: report.status, selected: report.selected, input: identity, files: [] };
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(directory, name), content, { flag: 'wx' });
    manifest.files.push({ name, bytes: Buffer.byteLength(content), sha256: digest(content) });
  }
  // An interrupted run has no completion manifest. Never replace a user's existing report.
  await writeFile(join(directory, 'manifest.json'), jsonText(manifest), { flag: 'wx' });
}

export async function runProject(args) {
  const { file, stage, modelFolder, out, drawings } = parse(args);
  const { input, identity } = await loadInput(file);
  if (drawings && input?.model?.mode !== 'walls') throw new Error('Opsi --gambar memerlukan koordinat dinding dalam mode walls.');
  const report = await evaluateProject(input, { stage, modelFolder });
  const geometry = drawings && report.model?.geometry ? drawWalls(report, input) : null;
  if (out) await exportReport(report, identity, out, modelFolder, geometry);
  const { project, stages, progressValue, issues } = report;
  const lines = [
    'Draf lokal' + (project?.synthetic ? ' · latihan' : '') + (project ? ' · ' + [project.id, project.area, project.asOf].join(' · ') : ''),
    ...Object.entries(stages).map(([key, stage]) => key + ' · ' + labels[stage.status] + ' · ' + stage.rows.length + ' baris'),
    ...issues.map(x => [x.stage, x.code, x.id, x.message].filter(Boolean).join(' · '))
  ];
  const totals = stages['5D']?.totals;
  const impact = stages['6D'], assets = stages['7D'];
  const fmt = n => n.toLocaleString('id-ID', { maximumFractionDigits: 9 });
  if (stages.MIDP?.status === 'ready_for_review') {
    lines.push('MIDP · ' + stages.MIDP.baseline + ' · ' + stages.MIDP.teams.length + ' tim · ' + stages.MIDP.changes.length + ' perubahan');
  }
  if (totals) lines.push('Estimasi ' + totals.currency + ' ' + fmt(totals.estimate) + ' · kontrak ' + fmt(totals.contractValue));
  if (impact?.status === 'ready_for_review') {
    if (impact.totalKgCO2e != null) lines.push('Karbon ' + impact.module + ' · ' + fmt(impact.totalKgCO2e) + ' kgCO₂e');
    if (impact.energy) lines.push('Intensitas energi · ' + fmt(impact.energy.euiKwhM2Year) + ' kWh/m² per tahun');
  }
  if (assets?.summary) lines.push('Aset · ' + assets.summary.assetCount + (assets.mode === 'planning' ? ' dalam perencanaan' :
    ' terpasang · ' + assets.summary.overdueCount + ' terlambat · ' + assets.summary.dueTodayCount + ' jatuh tempo hari ini'));
  if (progressValue) {
    const amount = n => n == null ? 'belum diketahui' : progressValue.currency + ' ' + n.toLocaleString('id-ID', { maximumFractionDigits: 6 });
    lines.push('Nilai progres · rencana ' + amount(progressValue.planned) + ' · tercatat ' +
      amount(progressValue.recorded) + ' · selisih ' + amount(progressValue.delta));
  }
  if (out) lines.push('Laporan · ' + join(out, 'ringkasan.html'));
  if (drawings) lines.push(geometry ? 'Draf 2D dan 3D · ' + join(out, 'gambar') : 'Gambar tertahan. Periksa masukan proyek dan model.');
  lines.push('Cocokkan bukti dan izin penggunaan dengan CDE proyek sebelum penyerahan.');
  return { report, lines };
}
