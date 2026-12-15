import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeWallFiles } from '../examples/drawing-2d-3d.mjs';
import { measureWallFiles, verifyWallFiles } from '../src/verify-wall-files.mjs';

const files2D = ['denah-2d.svg', 'denah-2d.dxf'];
const files3D = ['model-3d.svg', 'model-3d.obj', 'model-3d.ifc'];
const manifest = 'geometri.json';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const writeManifest = (dir, doc) => writeFileSync(join(dir, manifest), JSON.stringify(doc));
const readManifest = dir => JSON.parse(readFileSync(join(dir, manifest), 'utf8'));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'bim-verify-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (name, script = 'drawing-2d-3d', ...args) => {
    const dir = join(root, name);
    const output = spawnSync(process.execPath, ['examples/' + script + '.mjs', '--out', dir, ...args], {
      cwd: new URL('../', import.meta.url), encoding: 'utf8',
    });
    assert.equal(output.status, 0, output.stderr);
    return dir;
  };
  return { root, run };
}

test('verifies both modes and their combined export from the example CLI', async t => {
  const { run } = setup(t);
  for (const [mode, checked] of [['2D', files2D], ['3D', files3D], ['both', [...files2D, ...files3D]]]) {
    const dir = run(mode, 'drawing-2d-3d', '--mode', mode);
    assert.deepEqual(await verifyWallFiles(dir), { ok: true, mode, checked, errors: [] });
  }
});

test('verifies source-traced contractor exports', async t => {
  const { run } = setup(t);
  const dir = run('contractor', 'contractor-package');
  assert.deepEqual(await verifyWallFiles(dir), {
    ok: true, mode: 'both', checked: [...files2D, ...files3D], errors: [],
  });
});

test('reports altered, missing and extra files without changing the export', async t => {
  const { run } = setup(t);
  const dir = run('both');
  const altered = join(dir, files2D[0]);
  const manifestPath = join(dir, manifest);
  const originalManifest = readFileSync(manifestPath);
  writeFileSync(altered, 'rusak');
  rmSync(join(dir, files3D[0]));
  writeFileSync(join(dir, 'tambahan.txt'), 'tambahan');
  const result = await verifyWallFiles(dir);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /SHA-256.*denah-2d\.svg/);
  assert.match(result.errors.join('\n'), /model-3d\.svg tidak ditemukan/);
  assert.match(result.errors.join('\n'), /tambahan\.txt/);
  assert.deepEqual(result.checked, [files2D[1], files3D[1], files3D[2]]);
  assert.deepEqual(readFileSync(manifestPath), originalManifest);
  assert.equal(readFileSync(altered, 'utf8'), 'rusak');
});

test('rejects malformed manifests, invalid modes and extra or missing digest keys', async t => {
  const { root, run } = setup(t);
  assert.match((await verifyWallFiles()).errors[0], /lokasi folder/);
  assert.match((await verifyWallFiles(join(root, 'hilang'))).errors[0], /Folder ekspor tidak ditemukan/);
  assert.match((await verifyWallFiles(root)).errors[0], /geometri\.json tidak ditemukan/);
  const dir = run('both');
  const original = readManifest(dir);
  writeFileSync(join(dir, manifest), Buffer.from([123, 255, 125]));
  assert.match((await verifyWallFiles(dir)).errors[0], /JSON UTF-8/);
  writeManifest(dir, { ...original, mode: '../2D' });
  assert.match((await verifyWallFiles(dir)).errors[0], /Mode/);
  original.informationManagement.sha256['../rahasia'] = '0'.repeat(64);
  delete original.informationManagement.sha256[files2D[0]];
  writeManifest(dir, original);
  const result = await verifyWallFiles(dir);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\.\.\/rahasia.*tidak diizinkan/);
  assert.match(result.errors.join('\n'), /SHA-256 untuk denah-2d\.svg hilang/);
});

test('rejects non-regular companion files and symlinks even when their targets contain matching bytes', async t => {
  const { root, run } = setup(t);
  const dir = run('both');
  const nonFile = join(dir, files3D[0]);
  rmSync(nonFile);
  mkdirSync(nonFile);
  assert.match((await verifyWallFiles(dir)).errors.join('\n'), /model-3d\.svg harus berupa berkas biasa/);

  const file = join(dir, files2D[0]);
  const external = join(root, 'target.svg');
  writeFileSync(external, readFileSync(file));
  rmSync(file);
  try {
    symlinkSync(external, file, 'file');
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.diagnostic('Izin platform untuk membuat symlink tidak tersedia.');
    return;
  }
  assert.match((await verifyWallFiles(dir)).errors.join('\n'), /denah-2d\.svg harus berupa berkas biasa/);
  const dirLink = join(root, 'tautan');
  symlinkSync(dir, dirLink, 'junction');
  assert.match((await verifyWallFiles(dirLink)).errors.join('\n'), /folder biasa tanpa symlink/);
  const externalManifest = join(root, manifest);
  writeFileSync(externalManifest, readFileSync(join(dir, manifest)));
  rmSync(join(dir, manifest));
  symlinkSync(externalManifest, join(dir, manifest), 'file');
  assert.match((await verifyWallFiles(dir)).errors.join('\n'), /geometri\.json harus berupa berkas biasa/);
});

test('cross-checks regenerated geometry even with valid companion SHA-256 values', async t => {
  const { run } = setup(t);
  const dir = run('both');
  const original = readManifest(dir);
  const changedFrame = { ...original, frame: 'GRID-X', walls: original.walls.map(w => ({ ...w, frame: 'GRID-X' })) };
  writeManifest(dir, changedFrame);
  const changedResult = await verifyWallFiles(dir);
  assert.equal(changedResult.ok, false);
  assert.match(changedResult.errors.join('\n'), /denah-2d\.svg tidak cocok dengan geometri\.json/);
  assert.match(changedResult.errors.join('\n'), /model-3d\.ifc tidak cocok dengan geometri\.json/);

  const alteredIntents = structuredClone(original);
  alteredIntents.walls[0].footprint[0][1] += 5;
  writeManifest(dir, alteredIntents);
  assert.match((await verifyWallFiles(dir)).errors.join('\n'), /Data dinding atau satuan/);

  const ifcPath = join(dir, 'model-3d.ifc');
  const ifc = readFileSync(ifcPath, 'utf8');
  const changedIfc = ifc.replace(/(IFCEXTRUDEDAREASOLID\([^\n]*,)2700\.\);/, (_, prefix) => prefix + '2800.);');
  assert.notEqual(changedIfc, ifc);
  writeFileSync(ifcPath, changedIfc);
  original.informationManagement.sha256['model-3d.ifc'] = hash(changedIfc);
  writeManifest(dir, original);
  const result = await verifyWallFiles(dir);
  assert.deepEqual(result.errors, ['model-3d.ifc tidak cocok dengan geometri.json.']);
});

const diagonal = {
  wall: 'DIAG-01', type: 'P-125', start: [-1000, 500], end: [2000, 4500], width: 125, base: -250, top: 2250,
};
const orthogonal = {
  wall: 'W-02', type: 'P-200', start: [0, -1000], end: [0, 1000], width: 200, base: 3400, top: 6100,
};

function measureExample(root, name, walls, mode) {
  const dir = join(root, name);
  writeWallFiles(dir, { frame: 'GRID-METRIC', units: 'mm', walls }, mode);
  return { dir, report: measureWallFiles(dir) };
}

test('measures gross 3D solids once in 3D and both exports using verified millimetre intents', async t => {
  const { root } = setup(t);
  for (const mode of ['3D', 'both']) {
    const { dir, report } = measureExample(root, mode, [diagonal, orthogonal], mode);
    const result = await report;
    assert.equal(result.ok, true, result.errors.join('\n'));
    assert.equal(result.mode, mode);
    assert.deepEqual(result.source, { file: manifest, sha256: hash(readFileSync(join(dir, manifest))) });
    assert.deepEqual(result.rows[0], {
      id: 'DIAG-01', type: 'P-125', frame: 'GRID-METRIC', length_m: 5, width_m: 0.125,
      height_m: 2.5, area_m2: 12.5, volume_m3: 1.5625,
    });
    assert.equal(result.rows[1].id, 'W-02');
    near(result.rows[1].area_m2, 5.4);
    near(result.rows[1].volume_m3, 1.08);
    assert.equal(result.totals.wall_count, 2);
    assert.equal(result.totals.length_m, 7);
    near(result.totals.area_m2, 17.9);
    near(result.totals.volume_m3, 2.6425);
  }
});

test('returns null 2D height, area and volume even if dimensions were present before export', async t => {
  const { root } = setup(t);
  const { report } = measureExample(root, 'plan', [diagonal], '2D');
  const result = JSON.parse(JSON.stringify(await report));
  assert.equal(result.ok, true);
  assert.deepEqual(result.rows, [{
    id: 'DIAG-01', type: 'P-125', frame: 'GRID-METRIC', length_m: 5, width_m: 0.125,
    height_m: null, area_m2: null, volume_m3: null,
  }]);
  assert.deepEqual(result.totals, { wall_count: 1, length_m: 5, area_m2: null, volume_m3: null });
});

test('measures an intact contractor export and returns no quantities after companion or geometry edits', async t => {
  const { run } = setup(t);
  const dir = run('contractor', 'contractor-package');
  const prior = await measureWallFiles(dir);
  assert.equal(prior.ok, true);
  near(prior.totals.area_m2, 8.64);
  near(prior.totals.volume_m3, 0.864);
  const file = join(dir, 'model-3d.obj');
  const original = readFileSync(file);
  async function assertBlocked(expected) {
    const result = await measureWallFiles(dir);
    assert.equal(result.ok, false);
    assert.deepEqual(result.rows, []);
    assert.equal(result.totals, null);
    assert.equal(result.source, null);
    assert.match(result.errors.join('\n'), expected);
  }
  writeFileSync(file, 'rusak');
  await assertBlocked(/SHA-256/);
  writeFileSync(file, original);
  const modified = readManifest(dir);
  modified.walls[0].width += 10;
  writeManifest(dir, modified);
  await assertBlocked(/Data dinding/);
});

test('rejects exact geometric duplicates despite direction, label, or an alternate axis', async t => {
  const { root } = setup(t);
  const reversed = { ...diagonal, wall: 'COPY-01', type: 'TYPE-LAIN', start: diagonal.end, end: diagonal.start };
  for (const mode of ['2D', 'both']) {
    const { dir, report } = measureExample(root, mode, [diagonal, reversed], mode);
    assert.equal((await verifyWallFiles(dir)).ok, true);
    const result = await report;
    assert.equal(result.ok, false);
    assert.match(result.errors[0], /duplikat.*DIAG-01.*COPY-01/);
    assert.deepEqual(result.rows, []);
    assert.equal(result.totals, null);
    assert.equal(result.source.sha256, hash(readFileSync(join(dir, manifest))));
  }
  const alongX = { ...diagonal, start: [-2000, 0], end: [2000, 0], width: 100 };
  const alongY = { ...reversed, start: [0, -50], end: [0, 50], width: 4000 };
  const { report } = measureExample(root, 'alternate', [alongX, alongY], '3D');
  assert.match((await report).errors[0], /duplikat/);
});

test('allows identical plans at different elevations and reports quantities outside numeric range', async t => {
  const { root } = setup(t);
  const stacked = { ...diagonal, wall: 'L-2', base: 2250, top: 4750 };
  const stack = await measureExample(root, 'stacked', [diagonal, stacked], '3D').report;
  assert.equal(stack.ok, true);
  assert.deepEqual(stack.totals, { wall_count: 2, length_m: 10, area_m2: 25, volume_m3: 3.125 });

  const outlier = { ...diagonal, start: [0, 0], end: [1e153, 0], width: 1e152, base: 0, top: 1e153 };
  const overflow = await measureExample(root, 'overflow', [outlier], 'both').report;
  assert.equal(overflow.ok, false);
  assert.equal(overflow.totals, null);
  assert.match(overflow.errors[0], /di luar rentang angka/);
});
