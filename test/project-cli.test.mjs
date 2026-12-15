import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import example from '../examples/proyek-bim.json' with { type: 'json' };
import { evaluateProject, projectStages } from '../src/project/evaluate.mjs';
import { projectView } from '../src/project/view.mjs';
import { readProjectWorkbook, projectFromTables } from '../src/project/workbook.mjs';
import { createWallFiles } from '../src/wall-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = join(root, 'examples/proyek-bim.json');
const excel = join(root, 'templates/Proyek-BIM.xlsx');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => readFileSync(path, 'utf8');
const python = process.platform === 'win32' ? 'py' : 'python3';
const pythonArgs = python === 'py' ? ['-3'] : [];
const havePython = spawnSync(python, [...pythonArgs, '--version']).status === 0;
function work(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bim hasil-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  return dir;
}
function cli(dir, code, ...args) {
  const child = spawnSync(process.execPath, [join(root, 'scripts/bim.mjs'), 'proyek', ...args], { cwd: dir, encoding: 'utf8' });
  assert.equal(child.status, code, [child.error, child.stderr, child.stdout?.slice(0, 250)].join('\n'));
  return code === 2 ? child.stderr : child.stdout;
}

test('an offline report has a complete SHA-256 manifest and never overwrites an earlier result', t => {
  const dir = work(t);
  const out = join(dir, 'tinjauan baru');
  const printed = cli(dir, 0, json, '--out', out);
  assert.match(printed, /tinjauan baru/);
  const name = file => join(out, file);
  const manifest = JSON.parse(read(name('manifest.json')));
  assert.equal(manifest.status, 'ready_for_review');
  assert.deepEqual(manifest.input, { type: 'json', sha256: digest(readFileSync(json)) });
  assert.equal(manifest.files.length, 20);
  assert.deepEqual([...manifest.files.map(f => f.name), 'manifest.json'].sort(), readdirSync(out).sort());
  for (const file of manifest.files) {
    const bytes = readFileSync(name(file.name));
    assert.equal(bytes.byteLength, file.bytes);
    assert.equal(digest(bytes), file.sha256);
  }
  assert.equal(JSON.parse(read(name('laporan.json'))).progressValue.delta, -216000);
  assert.match(cli(dir, 2, json, '--out', out), /kosong/);
  assert.deepEqual(JSON.parse(read(name('manifest.json'))), manifest);
  mkdirSync(join(dir, 'empty'));
  cli(dir, 0, json, '--tahap', 'midp', '--out', 'empty');
  assert.ok(existsSync(join(dir, 'empty/midp.csv')));
  assert.ok(!existsSync(join(dir, 'empty/4d-jadwal.csv')));
});

test('the workbook matches JSON for every scope, including percentages, dates, optional cells and numbers',
  { skip: !havePython }, async t => {
    const dir = work(t);
    const imported = readProjectWorkbook(excel);
    assert.deepEqual(JSON.parse(JSON.stringify(imported)), example);
    for (const stage of projectStages) {
      assert.deepEqual(await evaluateProject(imported, { stage }), await evaluateProject(example, { stage }));
    }
    const report = cli(dir, 0, excel, '--out', 'excel', '--json');
    assert.equal(report, cli(dir, 0, json, '--out', 'json', '--json'));
    for (const file of readdirSync(join(dir, 'excel'))) {
      if (file !== 'manifest.json') assert.equal(read(join(dir, 'excel', file)), read(join(dir, 'json', file)), file);
    }
    const identity = JSON.parse(read(join(dir, 'excel/manifest.json'))).input;
    assert.deepEqual(identity, { type:'xlsx', sha256:digest(readFileSync(excel)) });
  });

test('Excel prevents silent date shifts, duplicate settings, unresolved teams and incorrect input units',
  { skip: !havePython }, () => {
    const reader = spawnSync(python, [...pythonArgs, join(root, 'scripts/read-project-xlsx.py'), excel], { encoding: 'utf8' });
    const raw = JSON.parse(reader.stdout);
    for (const [change, pattern] of [
      [data => data.Proyek.push(data.Proyek[1]), /berulang/],
      [data => data['4D'][3][8] = 40, /4D baris 8.*100%/],
      [data => data.TIDP[1][1] = 'UNK', /TIDP baris 6.*Tim/],
      [data => data['4D'][3][5] = 'A220', /ID\+hari/],
      [data => data.Milestone[1][1] = 60, /tanggal Excel/],
      [data => data.Milestone[1][1] = 100.5, /tanggal Excel/],
      [data => data['5D'][0].reverse(), /5D/],
      [data => data.Sumber[1][7] = 'Mungkin', /Ya atau Tidak/],
    ]) {
      const tables = structuredClone(raw);
      change(tables);
      assert.throws(() => projectFromTables(tables), pattern);
    }
    const tables = structuredClone(raw);
    tables.Milestone[1][1] = 61;
    tables['4D'][3][8] = 0.29;
    const input = projectFromTables(tables);
    assert.equal(input.planning.milestones[0].date, '1900-03-01');
    assert.equal(input.schedule.activities[2].actualPct, 29);
  });

test('diagnostic results identify affected dependencies, omit combined money and retain unaffected activities', t => {
  const dir = work(t);
  const input = structuredClone(example);
  input.cost.items[0].quantity = 22.96;
  writeFileSync(join(dir,'uji.json'), '\ufeff' + JSON.stringify(input));
  const report = JSON.parse(cli(dir, 1, 'uji.json', '--out', 'hasil', '--json'));
  assert.ok(report.issues.some(r => r.code === 'boq_quantity_mismatch'));
  assert.equal(report.stages['5D'].rows[0].delta, -1.36);
  assert.equal(report.stages['5D'].totals, null);
  assert.equal(report.stages['6D'].status, 'blocked');
  for (const key of ['4D', '7D']) assert.equal(report.stages[key].status, 'ready_for_review');
  assert.equal(report.progressValue, undefined);
  assert.ok(!existsSync(join(dir,'hasil/nilai-progres.csv')));
  assert.match(read(join(dir,'hasil/temuan.csv')), /dependency_not_ready/);
  assert.equal(report.status, JSON.parse(read(join(dir,'hasil/manifest.json'))).status);
});

test('errors distinguish malformed input and selection from a valid file with missing evidence', t => {
  const dir = work(t);
  writeFileSync(join(dir,'broken.json'), '{');
  writeFileSync(join(dir,'incomplete.json'), 'null');
  for (const args of [[],['broken.json'], [json,'--tahap','3D'],[json,'--out'], [json,'--bad','a'],
    [json,'--out','a','--out','b'], [json,'--tahap','TIDP','--model','a']]) {
    const result = JSON.parse(cli(dir, 2, ...args, '--json'));
    assert.equal(result.ok, false);
    assert.ok(result.errors.length);
  }
  const result = JSON.parse(cli(dir, 1, 'incomplete.json', '--out', 'issues', '--json'));
  assert.equal(result.issues[0].code, 'project_incomplete');
  assert.ok(existsSync(join(dir, 'issues/ringkasan.html')));
});

test('external geometry must remain intact and outputs must stay outside the verified folder', t => {
  const dir = work(t);
  const input = structuredClone(example);
  const files = createWallFiles(input.model, 'both');
  mkdirSync(join(dir,'ekspor'));
  for (const [name, value] of Object.entries(files)) writeFileSync(join(dir,'ekspor',name), value);
  delete input.model.walls;
  input.model.mode = 'export';
  input.model.sha256 = digest(files['geometri.json']);
  writeFileSync(join(dir,'tautan.json'), JSON.stringify(input));
  const args = ['tautan.json','--model','ekspor'];
  cli(dir, 2, ...args, '--out', 'ekspor/a/b');
  assert.ok(!existsSync(join(dir,'ekspor/a')));
  if (process.platform !== 'win32') {
    symlinkSync('ekspor', join(dir,'alias'));
    cli(dir, 2, ...args, '--out', 'alias/in');
    assert.ok(!existsSync(join(dir,'ekspor/in')));
  }
  const report = JSON.parse(cli(dir, 0, ...args, '--out', 'hasil', '--json'));
  assert.equal(report.model.fingerprint, input.model.sha256);
  assert.equal(report.progressValue.planned, 4320000);
});

test('HTML isolates project data and runs a single hashed script without remote libraries', async () => {
  const input = structuredClone(example);
  const value = '</script><script>globalThis.untrusted=true</script>& "identitas"';
  input.schedule.activities[0].title = value;
  const report = await evaluateProject(input);
  const html = projectView(report);
  assert.equal(html.includes(value), false);
  const content = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
  assert.equal(JSON.parse(content).stages['4D'].rows[0].title, value);
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length, 1);
  const sha = createHash('sha256').update(scripts[0][1]).digest('base64');
  assert.ok(html.includes("script-src 'sha256-" + sha + "'"));
  assert.ok(!/\.innerHTML\b|<script\s+src=|\beval\(/.test(html));
});

test('one input produces 2D, 3D, 4D–7D and a reusable local source with a pinned revision', t => {
  const dir = work(t);
  const options = [havePython ? excel : json, '--gambar', '--out', 'draf', '--json'];
  const original = JSON.parse(cli(dir, 0, ...options));
  const folder = join(dir, 'draf/gambar');
  const source = read(join(folder, 'geometri.json'));
  const trace = JSON.parse(source).informationManagement;
  assert.equal(trace.mode, 'local');
  assert.equal(trace.cdeState, null);
  assert.equal(trace.declaredModel.fingerprint, original.model.fingerprint);
  assert.equal(trace.declaredModel.revision, original.model.revision);
  const manifest = JSON.parse(read(join(dir, 'draf/manifest.json')));
  const drawings = manifest.files.filter(f => f.name.startsWith('gambar/'));
  assert.equal(drawings.length, 6);
  for (const file of drawings) assert.equal(digest(readFileSync(join(dir, 'draf', file.name))), file.sha256);
  const next = structuredClone(example);
  delete next.model.walls;
  Object.assign(next.model, { mode:'export', sha256:digest(source) });
  const rerun = code => {
    writeFileSync(join(dir,'tautan.json'), JSON.stringify(next));
    return JSON.parse(cli(dir, code, 'tautan.json', '--model', 'draf/gambar', '--json'));
  };
  const linked = rerun(0);
  assert.deepEqual(linked.progressValue, original.progressValue);
  assert.deepEqual(linked.links, original.links);
  next.model.revision = 'R03';
  next.sources.find(s => s.key === 'MODEL').revision = 'R03';
  for (const key of ['schedule','cost','performance','assets']) next[key].modelRevision = 'R03';
  const mismatch = rerun(1);
  assert.ok(mismatch.issues.some(r => r.code === 'export_context_mismatch'));
  assert.equal(mismatch.progressValue, undefined);
});

test('drawings require a valid wall model and a destination, independently of downstream BoQ errors', t => {
  const dir = work(t);
  cli(dir, 2, json, '--gambar');
  cli(dir, 2, json, '--gambar', '--tahap', 'MIDP', '--out', 'b');
  cli(dir, 2, json, '--gambar', '--gambar', '--out', 'b');
  cli(dir, 2, join(root,'examples/proyek-aset.json'), '--gambar', '--out', 'b');
  assert.ok(!existsSync(join(dir,'b')));
  const input = structuredClone(example);
  input.cost.items[0].quantity = 22.96;
  writeFileSync(join(dir,'draft.json'), JSON.stringify(input));
  cli(dir, 1, 'draft.json', '--out', 'pricing', '--gambar');
  assert.ok(existsSync(join(dir,'pricing/gambar/model-3d.ifc')));
  input.model.walls[0].width = 0;
  writeFileSync(join(dir,'draft.json'), JSON.stringify(input));
  cli(dir, 1, 'draft.json', '--out', 'not-ready', '--gambar');
  assert.ok(existsSync(join(dir,'not-ready/temuan.csv')));
  assert.ok(!existsSync(join(dir,'not-ready/gambar')));
});
