import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv, skills } from '../src/bim-registers.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(path, 'utf8');
function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bim-skill-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function run(cwd, cmd, args, status = 0) {
  const res = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  assert.equal(res.status, status, [res.error, res.stdout, res.stderr].join('\n'));
  return res.stdout;
}

const python = process.platform === 'win32' ? 'python' : 'python3';
const hasPython = spawnSync(python, ['--version']).status === 0;

test('portable bundle resolves references and runs offline independently of the checkout',
  { skip: !hasPython && 'Python is required only for packaging' }, t => {
    const dir = scratch(t);
    const out = join(dir, 'bim-lengkap.zip');
    const build = [join(root, 'scripts/package-skill.py'), '--out', out];
    run(dir, python, build);
    run(dir, python, build, 2);
    run(dir, python, ['-m', 'zipfile', '-e', out, dir]);
    const installed = join(dir, 'bim-lengkap');
    const files = readdirSync(installed, { recursive: true });
    assert.deepEqual(files.filter(f => f.endsWith('SKILL.md')), ['SKILL.md']);
    assert.ok(!files.some(f => f.includes('.git') || f.endsWith('.test.mjs')));
    assert.ok(read(join(installed, 'SKILL.md')).includes('(skills/README.md)'));
    assert.ok(read(join(installed, 'README.md')).includes('`bim-lengkap/SKILL.md`'));
    for (const json of ['bim-delivery.v1.json', 'bim-lifecycle.v1.json', 'kontraktor-paket-awal.v1.json']) {
      const manifest = JSON.parse(read(join(installed, 'workflows', json)));
      assert.ok(existsSync(join(installed, manifest.informationManagement.skill)));
      for (const stage of manifest.stages ?? []) {
        if (stage.skill) assert.ok(existsSync(join(installed, stage.skill)));
      }
    }
    assert.ok(readFileSync(join(installed, 'templates/Register-BIM.xlsx')).equals(readFileSync(join(root, 'templates/Register-BIM.xlsx'))));
    for (const { id } of skills) {
      assert.ok(read(join(installed, 'skills', id, 'panduan.md')).includes('name: ' + id + '\n'));
      const blank = parseCsv(read(join(installed, 'templates/register-kosong', id + '.csv')));
      assert.deepEqual(blank, [parseCsv(read(join(installed, 'skills', id, 'assets/register.csv')))[0]]);
    }
    const runCli = (...args) => run(dir, process.execPath, [join(installed, 'scripts/bim.mjs'), ...args]);
    assert.equal(JSON.parse(runCli('cari', '--json')).length, skills.length);
    const set = JSON.parse(runCli('mulai', 'gambar', '--out', 'register-gambar', '--json'));
    assert.equal(set.registers, 5);
    run(dir, process.execPath, [join(installed, 'examples/drawing-2d-3d.mjs'), '--out', 'hasil']);
    assert.equal(JSON.parse(runCli('verifikasi', 'hasil', '--json')).ok, true);
    assert.equal(JSON.parse(runCli('kuantitas', 'hasil', '--json')).rows.length, 3);
    const project = JSON.parse(runCli('proyek', join(installed, 'examples/proyek-bim.json'), '--out', 'proyek', '--json'));
    assert.equal(project.status, 'ready_for_review');
    assert.equal(project.progressValue.delta, -216000);
    assert.match(read(join(dir, 'proyek/ringkasan.html')), /Tinjauan proyek BIM/);
    assert.equal(JSON.parse(runCli('proyek', join(installed, 'examples/proyek-aset.json'), '--json'))
      .stages['7D'].summary.overdueCount, 1);
    assert.ok(readFileSync(join(installed, 'templates/Proyek-BIM.xlsx')).equals(readFileSync(join(root, 'templates/Proyek-BIM.xlsx'))));
    const facility = join(installed, 'examples/proyek-aset.json');
    const exchange = JSON.parse(runCli('cobie', facility, '--out', 'hasil-cobie', '--json'));
    assert.equal(exchange.status, 'ready_for_review');
    assert.equal(exchange.assets.length, 2);
    const checked = JSON.parse(runCli('cobie', 'hasil-cobie/tabel', '--proyek', facility, '--json'));
    assert.deepEqual(checked.assets, exchange.assets);
    assert.equal(checked.comparison, true);
    assert.equal(checked.status, 'ready_for_review');
    const mismatch = JSON.parse(run(dir,process.execPath,[join(installed,'scripts/bim.mjs'),'cobie','hasil-cobie/tabel',
      '--hasil-impor',join(installed,'examples/hasil-impor-fm.csv'),'--json'],1));
    assert.deepEqual(mismatch.importCheck, { expected:2, received:2, matched:1 });
    if (process.platform !== 'win32' || spawnSync('py', ['-3', '--version']).status === 0) {
      const xlsx = JSON.parse(runCli('cobie', join(installed,'templates/COBie-V3.xlsx'), '--proyek', facility, '--json'));
      assert.deepEqual(xlsx.assets, exchange.assets);
      assert.equal(xlsx.status, 'ready_for_review');
      const workbook = JSON.parse(runCli('proyek', join(installed, 'templates/Proyek-BIM.xlsx'), '--gambar', '--out', 'excel', '--json'));
      assert.deepEqual(workbook, project);
      assert.equal(JSON.parse(runCli('verifikasi', 'excel/gambar', '--json')).ok, true);
    }
    run(installed, process.execPath, ['examples/contractor-package.mjs', '--stage', '3D']);
    run(installed, process.execPath, ['examples/bim-delivery.synthetic.mjs']);
  });

test('quantity CSV is traceable to the verified bytes and remains outside the export', t => {
  const dir = scratch(t);
  const cli = join(root, 'scripts/bim.mjs');
  run(dir, process.execPath, [join(root, 'examples/drawing-2d-3d.mjs'), '--out', 'draf']);
  const exportArgs = [cli, 'kuantitas', 'draf', '--out'];
  run(dir, process.execPath, [...exportArgs, 'draf/rekap.csv'], 2);
  run(dir, process.execPath, [...exportArgs, 'rekap.csv']);
  const [header, ...rows] = parseCsv(read(join(dir, 'rekap.csv')));
  const sha = createHash('sha256').update(readFileSync(join(dir, 'draf/geometri.json'))).digest('hex');
  assert.equal(header.length, 10);
  assert.deepEqual(rows.map(r => [r[0], r[6], r[7]]),
    [['P1', '12.96', '1.5552'], ['P2', '8.64', '1.0368'], ['P3', '6.48', '0.7776']]);
  assert.ok(rows.every(row => row[8] === sha && row[9] === 'proposal_only'));
  run(dir, process.execPath, [...exportArgs, 'rekap.csv'], 2);
  writeFileSync(join(dir, 'draf/model-3d.ifc'), 'changed');
  run(dir, process.execPath, [...exportArgs, 'gagal.csv'], 1);
  assert.equal(existsSync(join(dir, 'gagal.csv')), false);
});

test('2D CSV leaves height and derived measures empty and rejects formula labels', t => {
  const dir = scratch(t);
  const input = JSON.parse(read(join(root, 'examples/partitions.json')));
  input.walls[0].type = 'Tipe "A", 120';
  for (const [name, type] of [['plan', input.walls[0].type], ['unsafe', ' =1+2']]) {
    input.walls[0].type = type;
    writeFileSync(join(dir, name + '.json'), JSON.stringify(input));
    run(dir, process.execPath, [join(root, 'examples/drawing-2d-3d.mjs'),
      '--mode', '2D', '--input', name + '.json', '--out', name]);
    run(dir, process.execPath, [join(root, 'scripts/bim.mjs'), 'kuantitas', name, '--out', name + '.csv'],
      name === 'unsafe' ? 2 : 0);
  }
  const [, row] = parseCsv(read(join(dir, 'plan.csv')));
  assert.equal(row[1], 'Tipe "A", 120');
  assert.deepEqual(row.slice(5, 8), ['', '', '']);
  assert.equal(existsSync(join(dir, 'unsafe.csv')), false);
});
