import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { createWallFiles } from './wall-files.mjs';

const manifestName = 'geometri.json';
const planNames = ['denah-2d.svg', 'denah-2d.dxf'];
const modelNames = ['model-3d.svg', 'model-3d.obj', 'model-3d.ifc'];
const namesByMode = { '2D': planNames, '3D': modelNames, both: [...planNames, ...modelNames] };
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonFile = name => name + ' harus berupa berkas biasa tanpa symlink.';

async function readRegularFile(folder, name, errors) {
  try {
    const path = join(folder, name);
    const original = await lstat(path);
    if (original.isFile()) {
      const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
      try {
        const opened = await file.stat();
        if (opened.isFile() && opened.dev === original.dev && opened.ino === original.ino) {
          return await file.readFile();
        }
      } finally {
        await file.close();
      }
    }
    errors.push(nonFile(name));
  } catch (error) {
    if (error.code === 'ENOENT') errors.push(name + ' tidak ditemukan.');
    else if (error.code === 'ELOOP') errors.push(nonFile(name));
    else errors.push(name + ' tidak dapat dibaca.');
  }
  return null;
}

function stableIfc(text) {
  // IFC export creates fresh GUIDs and a new timestamp. Keep all other bytes significant.
  const seen = new Set();
  return text
    .replace(/^FILE_NAME\('model-3d\.ifc','\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z',/m,
      "FILE_NAME('model-3d.ifc','<timestamp>',")
    .replace(/^(#\d+=IFC(?:PROJECT|BUILDING|RELAGGREGATES|WALL|RELCONTAINEDINSPATIALSTRUCTURE)\()'([0-3][0-9A-Za-z_$]{21})'(?=,)/gm,
      (match, prefix, guid) => {
        if (seen.has(guid)) return match;
        seen.add(guid);
        return prefix + "'<guid>'";
      });
}

function regenerate(geometry, errors) {
  try {
    const files = createWallFiles(geometry, geometry.mode);
    const draft = JSON.parse(files[manifestName]);
    if (geometry.status === draft.status && geometry.units === draft.units &&
        isDeepStrictEqual(geometry.walls, draft.walls)) return files;
  } catch {
    // Invalid geometry cannot be checked against the companion files.
  }
  errors.push('Data dinding atau satuan dalam geometri.json tidak cocok dengan format ekspor.');
  return null;
}

export async function inspectWallFiles(dir) {
  const report = { ok: false, mode: null, checked: [], errors: [] };
  const { errors, checked } = report;
  if (typeof dir !== 'string' || !dir.trim()) {
    errors.push('Isi lokasi folder ekspor.');
    return report;
  }
  let folder;
  let entries;
  try {
    folder = resolve(dir);
    if (!(await lstat(folder)).isDirectory()) {
      errors.push('Lokasi ekspor harus berupa folder biasa tanpa symlink.');
      return report;
    }
    entries = await readdir(folder);
  } catch (error) {
    errors.push(error.code === 'ENOENT' ? 'Folder ekspor tidak ditemukan.' : 'Folder ekspor tidak dapat dibaca.');
    return report;
  }

  const manifestBytes = await readRegularFile(folder, manifestName, errors);
  if (!manifestBytes) return report;
  let geometry;
  try {
    geometry = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes));
  } catch {
    errors.push('geometri.json harus berisi JSON UTF-8 yang valid.');
    return report;
  }
  const mode = geometry?.mode;
  if (typeof mode !== 'string' || !Object.hasOwn(namesByMode, mode)) {
    errors.push('Mode dalam geometri.json harus 2D, 3D atau both.');
    return report;
  }
  report.mode = mode;
  const names = namesByMode[mode];
  for (const name of entries.sort()) {
    if (name !== manifestName && !names.includes(name)) {
      errors.push('Berkas ' + JSON.stringify(name) + ' di luar daftar untuk mode ' + mode + '.');
    }
  }
  const hashes = geometry.informationManagement?.sha256;
  if (!isRecord(hashes)) errors.push('Daftar SHA-256 dalam geometri.json tidak valid.');
  for (const name of Object.keys(isRecord(hashes) ? hashes : {}).sort()) {
    if (!names.includes(name)) errors.push('Nama ' + JSON.stringify(name) + ' dalam daftar SHA-256 tidak diizinkan.');
  }
  const regenerated = regenerate(geometry, errors);
  for (const name of names) {
    const bytes = await readRegularFile(folder, name, errors);
    if (typeof hashes?.[name] !== 'string' || !/^[a-f0-9]{64}$/.test(hashes[name])) {
      errors.push('SHA-256 untuk ' + name + ' hilang atau tidak valid.');
    } else if (bytes) {
      if (createHash('sha256').update(bytes).digest('hex') !== hashes[name]) {
        errors.push('SHA-256 tidak cocok untuk ' + name + '.');
        continue;
      }
      if (regenerated) {
        const same = name === 'model-3d.ifc'
          ? stableIfc(bytes.toString('utf8')) === stableIfc(regenerated[name])
          : bytes.equals(Buffer.from(regenerated[name]));
        if (!same) {
          errors.push(name + ' tidak cocok dengan geometri.json.');
          continue;
        }
      }
      checked.push(name);
    }
  }
  report.ok = errors.length === 0;
  if (!report.ok) return report;
  return { ...report, geometry, manifestHash: createHash('sha256').update(manifestBytes).digest('hex') };
}

// Verify internal consistency of a local draft. The manifest itself has no trusted signature.
export async function verifyWallFiles(dir) {
  const { ok, mode, checked, errors } = await inspectWallFiles(dir);
  return { ok, mode, checked, errors };
}

function footprintKey(wall, hasHeight) {
  const corners = [...wall.footprint].sort(([x, y], [u, v]) => (x - u) || (y - v));
  const elevations = hasHeight ? [wall.base, wall.top] : [];
  return JSON.stringify([wall.frame, corners, elevations]);
}

export async function measureWallFiles(dir) {
  return measureInspectedWalls(await inspectWallFiles(dir));
}

// Reuse the same in-memory geometry when evaluating quantities for a project.
export function measureInspectedWalls({ ok, mode, errors, geometry, manifestHash }) {
  const result = {
    ok: false, mode, errors, rows: [], totals: null,
    source: ok ? { file: manifestName, sha256: manifestHash } : null,
    scope: 'Dinding lurus berpenampang persegi panjang. Panjang mengikuti sumbu dinding. Luas bruto satu sisi adalah panjang × tinggi. Volume bruto adalah luas × tebal.',
    exclusions: ['Pengurangan bukaan', 'Penggabungan sambungan', 'Rincian lapisan material', 'Waste',
      'Tumpang tindih selain duplikat identik'],
    caveat: 'Pemeriksaan berlaku untuk konsistensi ekspor lokal. Provenans dan persetujuan proyek memerlukan bukti terpisah.',
  };
  if (!ok) return result;

  const hasHeight = mode !== '2D';
  const totals = { wall_count: geometry.walls.length, length_m: 0, area_m2: hasHeight ? 0 : null,
    volume_m3: hasHeight ? 0 : null };
  const seen = new Map();
  const rows = [];
  for (const wall of geometry.walls) {
    const key = footprintKey(wall, hasHeight);
    if (seen.has(key)) {
      errors.push('Geometri dinding duplikat pada ID ' + JSON.stringify(seen.get(key)) + ' dan ' +
        JSON.stringify(wall.wall) + '.');
      return result;
    }
    seen.set(key, wall.wall);
    const length_m = wall.length / 1000;
    const width_m = wall.width / 1000;
    const height_m = hasHeight ? wall.height / 1000 : null;
    const area_m2 = hasHeight ? length_m * height_m : null;
    const volume_m3 = hasHeight ? area_m2 * width_m : null;
    if (![length_m, width_m, height_m, area_m2, volume_m3].every(n => n === null || (Number.isFinite(n) && n > 0))) {
      errors.push('Kuantitas di luar rentang angka untuk dinding ' + JSON.stringify(wall.wall) + '.');
      return result;
    }
    rows.push({ id: wall.wall, type: wall.type, frame: wall.frame, length_m, width_m, height_m, area_m2, volume_m3 });
    totals.length_m += length_m;
    if (hasHeight) {
      totals.area_m2 += area_m2;
      totals.volume_m3 += volume_m3;
    }
  }
  if (!Object.values(totals).every(n => n === null || Number.isFinite(n))) {
    errors.push('Jumlah kuantitas di luar rentang angka.');
    return result;
  }
  return { ...result, ok: true, rows, totals };
}
