import { realpathSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { checkPackage, routes, searchSkills, selectScope, startPackage, unsafeCell } from '../src/bim-registers.mjs';
import { measureWallFiles, verifyWallFiles } from '../src/verify-wall-files.mjs';

const help = `BIM-skills · Node.js 22+
  node scripts/bim.mjs cari [kata kunci]            Cari skill atau tampilkan semua
  node scripts/bim.mjs alur [id]                   Lihat alur atau rincian satu ID
  node scripts/bim.mjs mulai <id> --out <folder>   Siapkan register kosong dan contoh
  node scripts/bim.mjs periksa <folder>            Periksa struktur dan status register
  node scripts/bim.mjs verifikasi <folder>         Periksa integritas ekspor dinding 2D/3D
  node scripts/bim.mjs kuantitas <folder> [--out rekap.csv]   Rekap ukuran bruto dinding
  node scripts/bim.mjs cobie <proyek.json|buku.xlsx|folder-CSV> [--out folder] [--xlsx]
      Petakan aset terpasang ke COBie V3 atau periksa tabel dan bandingkan dengan --proyek data.json.
      Gunakan --hasil-impor ekspor.csv untuk membandingkan data penerima dengan acuan V3.
      Pilih --versi 3 atau --versi 2.4 (relasi terbatas). Gunakan --model untuk ekspor 3D.
      Membaca XLSX memerlukan Python 3.10+. Menulis XLSX memerlukan runtime spreadsheet Codex.
  node scripts/bim.mjs proyek <data.json|data.xlsx> [--out folder] [--tahap ID] [--model folder | --gambar]
      Tinjau TIDP, MIDP dan 4D–7D bersama atau pilih TIDP, MIDP, 4D, 5D, 6D, 7D.
      Excel memerlukan Python 3.10+. Pakai --model untuk sumber ekspor 3D
      atau --gambar bersama --out untuk menghasilkan 2D dan 3D dari data dinding.

Pilih ID skill, ID alur atau semua. Tambahkan --json untuk keluaran terstruktur.
Pemeriksaan lokal tidak memberi otorisasi CDE atau persetujuan teknis.`;
const [command, ...args] = process.argv.slice(2);
const json = args.at(-1) === '--json';
if (json) args.pop();

function show(value, lines) {
  console.log(json ? JSON.stringify(value, null, 2) : lines.join('\n'));
}

function displayNumber(value) {
  return value === null ? '' : String(Number(value.toPrecision(12)));
}

function exportMeasurements(dir, path, report) {
  const destination = resolve(path);
  const parent = relative(realpathSync(dir), realpathSync(dirname(destination)));
  if (!parent || (!isAbsolute(parent) && parent !== '..' && !parent.startsWith('..' + sep))) {
    throw new Error('Simpan CSV di luar folder ekspor.');
  }
  if (extname(destination).toLowerCase() !== '.csv') throw new Error('Gunakan berkas tujuan .csv.');
  const lines = ['id_elemen,tipe,acuan,panjang_m,tebal_m,tinggi_m,luas_bruto_satu_sisi_m2,volume_bruto_m3,sha256_geometri,status'];
  for (const r of report.rows) {
    const labels = [r.id, r.type, r.frame];
    if (labels.some(unsafeCell)) throw new Error('Label mirip formula. Periksa sumber atau gunakan keluaran JSON.');
    const text = labels.map(value => '"' + value.replaceAll('"', '""') + '"');
    const numbers = [r.length_m, r.width_m, r.height_m, r.area_m2, r.volume_m3].map(displayNumber);
    lines.push([...text, ...numbers, report.source.sha256, 'proposal_only'].join(','));
  }
  writeFileSync(destination, '\ufeff' + lines.join('\r\n') + '\r\n', { flag: 'wx' });
}

async function main() {
  if (!command || ['--help', '-h', 'bantuan'].includes(command)) {
    console.log(help);
  } else if (command === 'proyek' || command === 'cobie') {
    const run = command === 'cobie' ? (await import('../src/cobie/cli.mjs')).runCobie :
      (await import('../src/project/report.mjs')).runProject;
    const { report, lines } = await run(args);
    show(report, lines);
    if (report.status !== 'ready_for_review') process.exitCode = 1;
  } else if (command === 'cari') {
    const matches = searchSkills(args.join(' '));
    show(matches, matches.length ? matches.map(s => s.id + ' · ' + s.title + ' — ' + s.output) : ['Tidak ada skill yang cocok.']);
    if (!matches.length) process.exitCode = 1;
  } else if (command === 'alur' && !args.length) {
    show(routes, routes.map(r => r.id + ' · ' + r.title + ' (' + r.steps.length + ' skill)'));
  } else if (command === 'alur' && args.length === 1) {
    const scope = selectScope(args[0]);
    show(scope, [scope.title, scope.goal, ...scope.steps.map((id, i) => (i + 1) + '. ' + id + ' · ' + selectScope(id).goal)]);
  } else if (command === 'mulai' && args.length === 3 && args[1] === '--out' && args[2].trim()) {
    const result = startPackage(args[0], args[2]);
    show(result, [result.registers + ' register siap di ' + result.dir, 'Baca MULAI.md. Isi register/ dan pisahkan contoh/.']);
  } else if (command === 'periksa' && args.length === 1 && args[0].trim()) {
    const result = checkPackage(args[0]);
    const { siap_ditinjau, perlu_klarifikasi, invalid } = result.counts;
    show(result, [
      result.registers + ' register · ' + siap_ditinjau + ' siap ditinjau · ' + perlu_klarifikasi +
      ' perlu klarifikasi · ' + invalid + ' tidak valid',
      ...result.errors,
      result.ok ? 'Struktur lengkap. Lanjutkan pemeriksaan teknis dan sumber.' : 'Selesaikan temuan di atas.'
    ]);
    if (!result.ok) process.exitCode = 1;
  } else if (command === 'kuantitas' && (args.length === 1 ||
      (args.length === 3 && args[1] === '--out' && args[2].trim()))) {
    const result = await measureWallFiles(args[0]);
    if (!result.ok) {
      show(result, result.errors);
      process.exitCode = 1;
      return;
    }
    if (args[2]) exportMeasurements(args[0], args[2], result);
    const { wall_count, length_m, area_m2, volume_m3 } = result.totals;
    show(result, [
      ...result.rows.map(r => r.id + ' · ' + r.type + ' · ' + displayNumber(r.length_m) + ' m'),
      wall_count + ' dinding · panjang sumbu ' + displayNumber(length_m) + ' m',
      area_m2 === null ? 'Data 2D. Luas muka dan volume belum tersedia.' :
        'Luas bruto satu sisi ' + displayNumber(area_m2) + ' m² · volume bruto ' + displayNumber(volume_m3) + ' m³',
      result.caveat,
      ...(args[2] ? ['CSV · ' + args[2]] : [])
    ]);
  } else if (command === 'verifikasi' && args.length === 1) {
    const result = await verifyWallFiles(args[0]);
    show(result, [...result.checked.map(name => name + ' · cocok'), ...result.errors,
      result.ok ? 'Berkas konsisten dengan draf lokal. Konfirmasikan asal dan revisi secara terpisah.' : 'Periksa kembali paket ekspor.']);
    if (!result.ok) process.exitCode = 1;
  } else {
    throw new Error('Perintah atau argumen tidak sesuai. Lihat node scripts/bim.mjs --help');
  }
}

try {
  await main();
} catch (error) {
  const message = error instanceof SyntaxError ? 'Periksa format JSON paket.' : error.message;
  console.error(json ? JSON.stringify({ ok: false, errors: [message] }) : message);
  process.exitCode = 2;
}
