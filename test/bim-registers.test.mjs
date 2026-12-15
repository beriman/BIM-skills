import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPackage, parseCsv, routes, searchSkills, selectScope, skills, startPackage } from '../src/bim-registers.mjs';
import lifecycle from '../workflows/bim-lifecycle.v1.json' with { type: 'json' };
import delivery from '../workflows/bim-delivery.v1.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(path, 'utf8');
const columns = ['id', 'proyek', 'area', 'sumber', 'revisi', 'lokasi_bukti'];
const tail = ['pic', 'status', 'tindak_lanjut'];
const command = (...args) => spawnSync(process.execPath, [join(root, 'scripts/bim.mjs'), ...args],
  { encoding: 'utf8', cwd: tmpdir() });

function workingDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bim-registers-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function register(t, id = 'bim-ids') {
  const dir = workingDir(t);
  startPackage(id, dir);
  const path = join(dir, 'register', id + '.csv');
  const [header, good, bad] = read(join(dir, 'contoh', id + '.csv'))
    .replaceAll('SIM-', 'TEST-').split('\r\n');
  return { dir, path, header, good, bad, save: (...rows) => writeFileSync(path, [header, ...rows].join('\n') + '\n') };
}

test('lifecycle covers the catalog exactly and keeps routes, evidence, docs and delivery aligned', () => {
  const folders = readdirSync(join(root, 'skills'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const ids = skills.map(s => s.id);
  assert.deepEqual([...ids].sort(), folders.sort());
  assert.equal(skills.length, 41);
  assert.deepEqual(lifecycle.informationManagement, delivery.informationManagement);
  assert.equal(routes.length, 13);
  assert.equal(new Set([...ids, ...routes.map(r => r.id), 'semua']).size, ids.length + routes.length + 1);
  assert.deepEqual(new Set(routes.flatMap(r => r.steps)), new Set(ids));
  assert.ok(delivery.stages.flatMap(s => s.skills).every(id => ids.includes(id)));
  const doc = read(join(root, 'workflows/bim-lifecycle.md'));
  for (const { id, goal, steps } of routes) {
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(new Set(steps).size, steps.length);
    const row = doc.split('\n').find(line => line.startsWith('| `' + id + '` |'));
    assert.ok(row.includes(goal), id);
    assert.deepEqual([...row.matchAll(/skills\/([\w-]+)\/SKILL.md/g)].map(m => m[1]), steps, id);
  }
});

test('technical templates have the same evidence fields and two distinct synthetic decisions', () => {
  const used = new Set();
  for (const { id, title, output, keywords } of skills) {
    const dir = join(root, 'skills', id);
    const guide = read(join(dir, 'SKILL.md'));
    assert.ok(id.length <= 64 && title && output && keywords);
    assert.ok(guide.includes('(assets/register.csv)'), id);
    const [header, ...rows] = parseCsv(read(join(dir, 'assets/register.csv')));
    assert.ok(header.length > columns.length + tail.length, id);
    assert.ok(header.every(name => /^[a-z][a-z0-9_]*$/.test(name)));
    assert.equal(new Set(header).size, header.length);
    assert.deepEqual(header.slice(0, 6), columns);
    assert.deepEqual(header.slice(-3), tail);
    assert.deepEqual(rows.map(r => r.at(-2)), ['siap_ditinjau', 'perlu_klarifikasi']);
    for (const row of rows) {
      assert.equal(row.length, header.length, id);
      assert.match(row[0], /^SIM-/);
      assert.ok(!used.has(row[0]), row[0]);
      used.add(row[0]);
      assert.ok([...row.slice(0, 6), ...row.slice(-3)].every(s => s.trim()));
      assert.ok(guide.includes(row[0]), row[0]);
    }
  }
});

test('all relative documentation links resolve without leaving the package', () => {
  const manuals = ['skills', 'references', 'workflows'].flatMap(dir =>
    readdirSync(join(root, dir), { recursive: true }).filter(file => file.endsWith('.md')).map(file => join(dir, file)));
  for (const name of ['README.md', ...manuals]) {
    const path = join(root, name);
    for (const [, link] of read(path).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:https?:|#)/.test(link)) continue;
      const target = resolve(dirname(path), link.split('#')[0]);
      assert.ok(target.startsWith(root) && existsSync(target), name + ' → ' + link);
    }
  }
});

test('the search recognizes domain terms and ranks exact intents first', () => {
  for (const [query, expected] of [['buat denah 2D', 'bim-2d-gambar-kerja'], ['RAB', 'bim-5d-kuantitas-biaya'],
    ['BCF', 'bim-isu-bcf'], ['COBie', 'bim-cobie'], ['ISO 19650', 'bim-iso-19650'], ['CMMS', 'bim-operasi-aset']]) {
    assert.equal(searchSkills(query)[0].id, expected);
  }
  assert.deepEqual(searchSkills('tidakadahasil'), []);
  assert.equal(searchSkills('').length, skills.length);
  assert.throws(() => selectScope('../'), /ID/);
});

test('every skill and route generates independently usable register templates', t => {
  const base = workingDir(t);
  for (const id of [...skills.map(s => s.id), ...routes.map(r => r.id), 'semua']) {
    const dir = join(base, 'ruang bersama', id);
    const { steps } = selectScope(id);
    assert.equal(startPackage(id, dir).registers, steps.length);
    const outline = read(join(dir, 'MULAI.md'));
    const blank = checkPackage(dir);
    assert.equal(blank.ok, false);
    assert.equal(blank.errors.length, steps.length);
    for (const [index, step] of steps.entries()) {
      const file = step + '.csv';
      const path = join(dir, 'register', file);
      const [header, good] = read(join(dir, 'contoh', file)).split('\r\n');
      assert.equal(read(path), header + '\r\n');
      assert.ok(outline.includes('(register/' + file + ')'));
      const projectRow = good.replace(/^[^,]+,[^,]+,/, 'UJI-' + index + ',PROYEK-X,');
      writeFileSync(path, '\ufeff' + header + '\r\n' + projectRow + '\r\n');
    }
    const report = checkPackage(dir);
    assert.deepEqual(report.errors, [], id);
    assert.equal(report.counts.siap_ditinjau, steps.length);
    assert.equal(report.ok, true);
  }
});

test('CSV handles commas, quotes, BOM, CRLF and quoted paragraphs, and refuses malformed quoting', () => {
  assert.deepEqual(parseCsv('\ufeffa,"b,c","""d"""\r\n"e\nf",,g'), [['a', 'b,c', '"d"'], ['e\nf', '', 'g']]);
  assert.deepEqual(parseCsv('a,\r\nb,""'), [['a', ''], ['b', '']]);
  for (const invalid of ['a,"b', 'a,b"c', 'a,"b"c']) assert.throws(() => parseCsv(invalid), /kutip/);
});

test('Excel CSV in decimal-comma locales preserves quoted semicolons, decimals and evidence', t => {
  const { dir, path, good, header } = register(t);
  const text = good.replaceAll(',', ';').replace('GRID-A / P1 P2 P3', '"GRID-A; 1,25 m"');
  writeFileSync(path, '\ufeff' + header.replaceAll(',', ';') + '\r\n' + text + '\r\n');
  assert.equal(checkPackage(dir).ok, true);
  writeFileSync(path, header.replaceAll(',', ';') + '\n' + text.replace('TEST-GEDUNG', 'SINT-PARTISI'));
  assert.match(checkPackage(dir).errors[0], /contoh/);
});

test('register check distinguishes clarification, missing evidence, duplicates and mixed projects', t => {
  const { dir, save, good, bad } = register(t);
  save(good, bad);
  let report = checkPackage(dir);
  assert.deepEqual(report.counts, { siap_ditinjau: 1, perlu_klarifikasi: 1, invalid: 0 });
  assert.equal(report.ok, false);
  assert.match(report.errors[0], /#3/);
  save(good, good.replace('TEST-GEDUNG', 'LAIN'));
  assert.match(checkPackage(dir).errors[0], /proyek.*ID/);
  save(good.replace('R02', ''), bad.replace('perlu_klarifikasi', 'Published'));
  report = checkPackage(dir);
  assert.match(report.errors[0], /revisi/);
  assert.match(report.errors[1], /status/);
  assert.equal(report.counts.invalid, 2);
  save(good.replace('TEST-', 'SIM-'));
  assert.match(checkPackage(dir).errors[0], /contoh/);
});

test('technical omissions, unexpected columns and spreadsheet formula cells cannot pass as ready', t => {
  const { dir, path, save, good } = register(t);
  for (const [value, reason] of [['', /temuan/], [' =HYPERLINK(A1)', /formula/], ['+cmd', /formula/], ['@data', /formula/]]) {
    save(good.replace('Seluruh Tag terisi dan ObjectType P-120', value));
    const report = checkPackage(dir);
    assert.match(report.errors[0], reason);
    assert.equal(report.ok, false);
  }
  save(good + ',lain');
  assert.match(checkPackage(dir).errors[0], /jumlah kolom/);
  writeFileSync(path, 'id;proyek\nA;B\n');
  assert.match(checkPackage(dir).errors[0], /pemisah/);
});

test('only expected local files are read and packages cannot overwrite prior work', t => {
  const { dir, path } = register(t);
  const before = read(path);
  assert.throws(() => startPackage('gambar', dir), /kosong/);
  assert.equal(read(path), before);
  renameSync(path, join(dir, 'copy.csv'));
  assert.match(checkPackage(dir).errors[0], /berkas/i);
  symlinkSync(join(dir, 'copy.csv'), path);
  assert.equal(checkPackage(dir).ok, false);
  writeFileSync(join(dir, 'paket.json'), JSON.stringify({ version: 1, scope: 'bim-ids', skills: ['../copy'] }));
  assert.throws(() => checkPackage(dir), /daftar/);
});

test('CLI works outside the repository and returns machine-readable reports and exit codes', t => {
  const dir = join(workingDir(t), 'proyek');
  assert.equal(command('--help').status, 0);
  assert.equal(JSON.parse(command('alur', '--json').stdout).length, routes.length);
  assert.equal(command('cari', 'zxqtidakdikenal').status, 1);
  assert.equal(command('mulai', '../', '--out', dir).status, 2);
  assert.equal(existsSync(dir), false);
  assert.equal(command('mulai', 'bim-ids', '--out', dir).status, 0);
  const first = command('periksa', dir, '--json');
  assert.equal(first.status, 1);
  assert.match(JSON.parse(first.stdout).errors[0], /kosong/);
  const [header, sample] = read(join(dir, 'contoh/bim-ids.csv')).split('\r\n');
  writeFileSync(join(dir, 'register/bim-ids.csv'), header + '\n' + sample.replaceAll('SIM-', 'QA-'));
  assert.equal(command('periksa', dir).status, 0);
  assert.equal(command('verifikasi', dir).status, 1);
  assert.equal(command('mulai', 'semua', '--out', dir).status, 2);
});
