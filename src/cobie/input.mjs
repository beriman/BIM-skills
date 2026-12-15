import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../bim-registers.mjs';
import { blank, dateFields, finding, headers, sheetNames, timestampFields } from './schema.mjs';

const MiB = 1024 * 1024;
const decoder = new TextDecoder('utf-8', { fatal:true });
export const sha256 = value => createHash('sha256').update(value).digest('hex');

async function bytes(file) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 16 * MiB) throw new Error('Pilih berkas biasa berukuran maksimal 16 MiB tanpa tautan simbolik.');
  return readFile(file);
}

export async function projectFile(file) {
  if (extname(file).toLowerCase() !== '.json') throw new Error('Pilih data proyek JSON yang menyertakan profil cobie.');
  const content = await bytes(file);
  const input = JSON.parse(decoder.decode(content));
  if (input?.Instructions || input?.Component) {
    throw new Error('JSON yang dibaca adalah data proyek 7D. Gunakan XLSX atau folder tabel CSV untuk pemeriksaan COBie.');
  }
  return { input, hash:sha256(content) };
}

function csvGrid(content) {
  const source = decoder.decode(content);
  const header = source.split(/\r?\n/,1)[0];
  const grid = parseCsv(source, header.includes(';') && !header.includes(',') ? ';' : ',');
  if (grid.length > 10001 || grid.some(row => row.length > 64) ||
      grid.reduce((n,row) => n + row.length, 0) > 500000) {
    throw new Error('Batas CSV adalah 10.000 baris data per lembar, 64 kolom dan 500.000 sel total.');
  }
  // The CSV writer prefixes formula-like text with an apostrophe, including international phone numbers.
  for (const row of grid) {
    for (let i = 0; i < row.length; i++) {
      if (/^'+[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(row[i])) row[i] = row[i].slice(1);
    }
  }
  return grid;
}

export async function importFile(file) {
  if (extname(file).toLowerCase() !== '.csv') throw new Error('Gunakan hasil impor CSV sesuai kolom aset.csv.');
  const content = await bytes(file);
  return { grid:csvGrid(content), hash:sha256(content) };
}

async function readCSV(folder) {
  const files = (await readdir(folder)).filter(name => /\.csv$/i.test(name)).sort();
  if (!files.length || files.length > 32) throw new Error('Pilih satu folder berisi tabel CSV COBie.');
  const rows = new Map(), hashes = new Map();
  let budget = 16 * MiB, cells = 500000;
  for (const file of files) {
    const content = await bytes(join(folder, file));
    budget -= content.length;
    if (budget < 0) throw new Error('Ukuran seluruh CSV melebihi 16 MiB.');
    const name = file.slice(0, -4);
    if (rows.has(name)) throw new Error('Nama tabel CSV berulang.');
    const grid = csvGrid(content);
    cells -= grid.reduce((n, row) => n + row.length, 0);
    if (cells < 0) throw new Error('Paket melebihi 500.000 sel.');
    rows.set(name, grid);
    hashes.set(file, sha256(content));
  }
  return { grids:Object.fromEntries(rows), identity:{ type:'csv', files:Object.fromEntries(hashes) } };
}

export async function inputTables(path) {
  if ((await lstat(path)).isDirectory()) return readCSV(path);
  if (extname(path).toLowerCase() !== '.xlsx') throw new Error('Pilih XLSX, folder tabel CSV atau JSON proyek 7D.');
  const hash = sha256(await bytes(path));
  const program = fileURLToPath(new URL('../../scripts/read-project-xlsx.py', import.meta.url));
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? 'py' : 'python3',
    [...(windows ? ['-3'] : []), '-I', '-X', 'utf8', program, '--cobie', path],
    { encoding:'utf8', timeout:60000, maxBuffer:32 * MiB });
  if (result.error?.code === 'ENOENT') throw new Error('Sediakan Python 3.10+ untuk membaca XLSX atau pilih folder CSV.');
  if (result.status !== 0) throw new Error(result.stderr.trim() || 'Gagal membaca buku kerja COBie.');
  if (sha256(await bytes(path)) !== hash) throw new Error('Buku kerja berubah saat dibaca.');
  return { grids:JSON.parse(result.stdout), identity:{ type:'xlsx', sha256:hash } };
}

function valueOf(field, value) {
  if (blank(value)) return '';
  if (!dateFields.has(field)) return value;
  const timestamp = timestampFields.has(field);
  if (typeof value === 'string') {
    return timestamp ? value : value.replace(/T00:00:00(?:\.0+)?Z?$/, '');
  }
  // The 1900 calendar contains a fictitious day at serial number 60.
  const day = Math.floor(value);
  if (!Number.isFinite(value) || day < 1 || day === 60 || day > 2958465 ||
      (!timestamp && day !== value)) return value;
  const ms = Math.round((value - day) * 86400000);
  if (ms >= 86400000) return value;
  const iso = new Date(Date.UTC(1899,11,day < 60 ? 31 : 30) + day * 86400000 + ms).toISOString();
  return ms ? iso.slice(0, -1) : iso.slice(0,10);
}

function instruction(grid, issues) {
  const pairs = new Map();
  for (const [i, row] of grid.entries()) {
    const [name, value] = row;
    if (name === 'Legend' && i >= headers.Instruction.length) break;
    if (blank(name) && blank(value)) continue;
    if (!headers.Instruction.includes(name) || pairs.has(name)) {
      issues.push(finding('instruction_key', 'Instruction', i+1, 'A', 'Periksa nama parameter dan duplikasi di kolom A.'));
      continue;
    }
    if (headers.Instruction[i] !== name) {
      issues.push(finding('instruction_order','Instruction',i+1,'A','Sesuaikan urutan parameter dengan templat V3 Release 1.'));
    }
    pairs.set(name, valueOf(name,value));
  }
  return [Object.fromEntries(pairs)];
}

export function parseGrids(grids, requested) {
  const issues = [];
  if (requested != null && !['3','2.4'].includes(requested)) throw new Error('Pilih versi 3 atau 2.4 dalam bentuk teks.');
  if (!grids || typeof grids !== 'object' || Array.isArray(grids) ||
      Object.values(grids).some(grid => !Array.isArray(grid) || grid.some(row => !Array.isArray(row) ||
        row.some(cell => cell != null && !['string','number','boolean'].includes(typeof cell))))) {
    throw new Error('Periksa struktur baris dan sel pada tabel masukan COBie.');
  }
  const legacyNames = ['Contact','Floor'].some(key => Object.hasOwn(grids, key));
  const v3Names = ['Company','Level','SpaceType'].some(key => Object.hasOwn(grids, key));
  const value = grids.Instruction?.find(row => row[0] === 'Version')?.[1];
  const version = requested ?? (legacyNames && !v3Names ? '2.4' : '3');
  if (legacyNames && version !== '2.4' || v3Names && version !== '3' || version === '2.4' && !blank(value) && String(value) !== '2.4') {
    issues.push(finding('version_mismatch', 'Instruction', 2, 'Version',
      'Cocokkan edisi dengan penerima. Pisahkan Company dan Level (V3) dari Contact dan Floor (2.4).'));
  }
  if (version === '2.4' && !requested && String(value) !== '2.4') {
    issues.push(finding('legacy_unconfirmed','Instruction',2,'Version',
      'Templat lama terdeteksi. Konfirmasikan versi dengan penerima lalu gunakan --versi 2.4 untuk pemeriksaan relasi terbatas.'));
  }
  const tables = new Map();
  for (const [table, grid] of Object.entries(grids)) {
    if (version === '3' && !sheetNames.includes(table)) {
      issues.push(finding('unknown_sheet', table, 1, '', 'Periksa nama lembar sesuai profil COBie V3.'));
      continue;
    }
    if (table === 'Instruction') {
      if (version === '3') tables.set(table, instruction(grid, issues));
      continue;
    }
    if (version === '2.4' && ['PickLists','PickList'].includes(table)) continue;
    const [labels = [], ...body] = grid;
    if (!labels.length || labels.some(label => typeof label !== 'string' || !label.trim()) ||
        new Set(labels.map(label => label.toLowerCase())).size !== labels.length) {
      issues.push(finding('invalid_header',table,1,'','Isi nama kolom unik pada baris pertama.'));
      continue;
    }
    if (version === '3') {
      for (const field of headers[table]) {
        if (!labels.includes(field)) issues.push(finding('missing_column', table, 1, field, 'Kembalikan kolom standar pada templat.'));
      }
      for (const field of labels) {
        if (!headers[table].includes(field)) issues.push(finding('extra_column', table, 1, field, 'Tempatkan data tambahan pada Attribute.'));
      }
    }
    tables.set(table, body.map((row, i) => {
      if (row.every(blank)) return {};
      if (row.slice(labels.length).some(cell => !blank(cell))) {
        issues.push(finding('extra_value', table, i+2, '', 'Terdapat nilai tanpa judul kolom.'));
      }
      return Object.fromEntries(labels.map((key, j) => [key, valueOf(key, row[j])]));
    }));
  }
  return { tables:Object.fromEntries(tables), issues, version };
}
