import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../src/bim-registers.mjs';
import { inputTables } from '../src/cobie/input.mjs';
import { sheetNames } from '../src/cobie/schema.mjs';

const file = path => fileURLToPath(new URL('../' + path, import.meta.url));
const cli = file('scripts/bim.mjs'), project = file('examples/proyek-aset.json'), template = file('templates/COBie-V3.xlsx');
const python = process.platform === 'win32' ? spawnSync('py',['-3','--version']) : spawnSync('python3',['--version']);
const canRead = python.status === 0;
const canWrite = Boolean(process.env.CODEX_PRIMARY_RUNTIME_NODE && process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES);
const read = path => readFileSync(path, 'utf8');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
function session(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'bim-cobie-test-'));
  t.after(() => rmSync(cwd, { recursive:true, force:true }));
  const path = name => join(cwd, name);
  function run(args, status = 0, env = process.env) {
    const r = spawnSync(process.execPath,[cli,'cobie',...args,'--json'],{ cwd, encoding:'utf8', env, timeout:210000 });
    assert.equal(r.status, status, String(r.error ?? '') + (r.stderr + r.stdout).slice(0,500));
    return JSON.parse(status === 2 ? r.stderr : r.stdout);
  }
  return { path, run };
}

function verify(folder) {
  const manifest = JSON.parse(read(join(folder, 'manifest.json')));
  for (const item of manifest.files) {
    const output = join(folder,item.name);
    assert.equal(hash(output), item.sha256);
    assert.equal(readFileSync(output).length, item.bytes);
  }
  return manifest;
}

test('COBie CLI runs outside the repo, hashes the local exchange and never writes into its inputs', t => {
  const { path, run } = session(t);
  const report = run([project,'--out','out']);
  assert.equal(report.status,'ready_for_review');
  assert.equal(report.source, 'project');
  const manifest = verify(path('out'));
  assert.equal(manifest.input.project.sha256,hash(project));
  assert.equal(manifest.files.length,23);
  assert.equal(readdirSync(path('out/tabel')).length,19);
  assert.deepEqual(JSON.parse(read(path('out/laporan.json'))),report);
  assert.equal(parseCsv(read(path('out/aset.csv'))).length,3);
  assert.equal(parseCsv(read(path('out/temuan.csv'))).length,1);
  assert.ok(read(path('out/ringkasan.html')).includes('FCU-02'));
  assert.ok(!existsSync(path('out/COBie-V3.xlsx')));
  const replay = run(['out/tabel','--proyek',project,'--out','reviewed']);
  assert.equal(replay.comparison,true);
  assert.deepEqual(replay.assets,report.assets);
  assert.equal(verify(path('reviewed')).input.exchange.files['Component.csv'],hash(path('out/tabel/Component.csv')));
  run([project,'--out','out'],2);
  run(['out/tabel','--out','out/tabel/nested/new'],2);
  assert.ok(!existsSync(path('out/tabel/nested')));
  if (process.platform !== 'win32') {
    symlinkSync(path('out/tabel'),path('via'));
    run(['out/tabel','--out','via/new'],2);
    symlinkSync(path('out/tabel/Company.csv'),path('out/tabel/Unsafe.csv'));
    run(['out/tabel'],2);
  }
  verify(path('out'));
});

test('CSV round-trip preserves international phones, coordinates, leading zeroes, quoting and semicolon import', t => {
  const { run, path } = session(t);
  const data = JSON.parse(read(project));
  data.cobie.tables.Company[0].Phone = '+62 812-000-000';
  data.cobie.tables.Company[1].Phone = "'+123";
  data.cobie.tables.Facility[0].Description = 'Contoh, "A"; B';
  data.assets.rows[0].serial = '000712';
  writeFileSync(path('in.json'),JSON.stringify(data));
  const initial = run(['in.json','--out','a']);
  assert.match(read(path('a/tabel/Company.csv')),/,'\+62 812-000-000,/);
  assert.match(read(path('a/tabel/Facility.csv')),/,-6\.2,106\.8,/);
  const sheet = path('a/tabel/Component.csv');
  const rows = parseCsv(read(sheet));
  assert.equal(rows[1][4],'000712');
  writeFileSync(sheet,rows.map(row => row.join(';')).join('\r\n'));
  const checked = run(['a/tabel','--proyek','in.json','--out','b']);
  assert.equal(checked.status,'ready_for_review');
  assert.deepEqual(checked.assets,initial.assets);
  for (const name of sheetNames) assert.equal(hash(path('a/tabel/' + name + '.csv')) === hash(path('b/tabel/' + name + '.csv')),name !== 'Component');
});

test('an invalid exchange produces diagnostics without releasing tables or XLSX', t => {
  const { run,path } = session(t);
  run([project,'--out','a']);
  const input = path('a/tabel/Component.csv');
  writeFileSync(input,read(input).replace('R-102','R-999').replace('SIM-FCU-502','=1+1'));
  const failed = run(['a/tabel','--proyek',project,'--out','bad','--xlsx'],1);
  assert.ok(failed.issues.some(e => e.code === 'reference_missing' && e.row === 3 && e.field === 'Space.Name'));
  assert.ok(failed.issues.some(e => e.code === 'invalid_value' && e.row === 3 && e.field === 'SerialNumber'));
  assert.ok(!existsSync(path('bad/tabel')));
  assert.ok(!existsSync(path('bad/COBie-V3.xlsx')));
  assert.match(read(path('bad/aset.csv')),/,'=1\+1,/);
  assert.equal(verify(path('bad')).files.length,4);
  const source = path('a/tabel/Instruction.csv');
  writeFileSync(source,read(source).replace('Version,3','Version,2.4'));
  const parsed = run(['a/tabel','--versi','3'],1);
  assert.ok(parsed.issues.some(e => e.field === 'Version'));
});

test('2.4 needs a confirmed version and always produces a limited relation report without conversion', t => {
  const { run,path } = session(t);
  mkdirSync(path('old'));
  const sheets = { Contact:'Email\nfm@example.org', Facility:'Name\nBuilding1', Floor:'Name\nF1',
    Space:'Name,FloorName\nS1,F1', Type:'Name\nT001', Component:'Name,TypeName,Space\nC01,T001,S1' };
  for (const [name,csv] of Object.entries(sheets)) writeFileSync(path('old/' + name + '.csv'),csv);
  assert.equal(run(['old'],1).issues[0].code, 'legacy_unconfirmed');
  const r = run(['old','--versi','2.4','--out','r']);
  assert.equal(r.assets[0].level,'F1');
  assert.equal(r.version,'2.4');
  assert.match(r.profile,/terbatas/);
  assert.equal(verify(path('r')).files.length,4);
  assert.ok(!existsSync(path('r/tabel')));
  assert.ok(run(['old','--versi','3'],1).issues.some(e => e.code === 'version_mismatch'));
  writeFileSync(path('old/Instruction.csv'),'Title,COBie\nVersion,2.3');
  assert.ok(run(['old','--versi','2.4'],1).issues.some(e => e.code === 'version_mismatch'));
  writeFileSync(path('old/Instruction.csv'),'Title,COBie\nVersion,2.4');
  assert.equal(run(['old']).status,'ready_for_review');
});

test('COBie CLI explains invalid options and an unavailable optional renderer without partial files', t => {
  const { run,path } = session(t);
  for (const args of [[], [project,'--versi','4'], [project,'--out'], [project,'--xlsx'], [project,'--versi','2.4'],
    [project,'--proyek',project], [project,'--out','a','--out','b'], [template,'--model','overlap'], [project,'--bad','x']]) {
    assert.equal(run(args,2).ok,false);
  }
  const err = run([project,'--out','unavailable','--xlsx'],2,{...process.env,CODEX_PRIMARY_RUNTIME_NODE:''});
  assert.match(err.errors[0],/tanpa --xlsx/);
  assert.ok(!existsSync(path('unavailable')));
});

test('the shipped workbook matches the JSON project including all V3 column names and all component evidence',
  {skip: !canRead && 'Excel input needs Python 3.10+'}, async t => {
    const { run } = session(t);
    const report = run([template,'--proyek',project]);
    assert.equal(report.comparison,true);
    assert.equal(report.source,'xlsx');
    assert.equal(report.status,'ready_for_review');
    assert.deepEqual(report.assets, run([project]).assets);
    const { grids } = await inputTables(template);
    assert.deepEqual(Object.keys(grids),sheetNames);
    assert.deepEqual(grids.Instruction.slice(0,4).map(row => row.slice(0,2)),[['Title','COBie'],['Version',3],['Release',1],['Status','IFC4']]);
    assert.equal(grids.Component[1][4],'SIM-FCU-501');
    assert.equal(typeof grids.Component[1][12],'number');
    assert.equal(grids.Company[1][1],'000-000-0001');
  });

test('Codex optional V3 writer exports an edited project to XLSX that reopens against that same revision',
  {skip: !(canRead && canWrite) && 'Excel writer needs the Codex spreadsheet runtime and Python 3.10+'}, t => {
    const { path,run } = session(t);
    const p = JSON.parse(read(project));
    p.assets.rows[0].serial = '00000077';
    p.cobie.tables.Company[0].Phone = '+62 000 000';
    p.cobie.tables.Facility[0].Latitude = '6°12′00″S';
    writeFileSync(path('edited.json'),JSON.stringify(p));
    const draft = run(['edited.json','--out','export','--xlsx']);
    assert.ok(verify(path('export')).files.some(r => r.name === 'COBie-V3.xlsx'));
    const check = run(['export/COBie-V3.xlsx','--proyek','edited.json']);
    assert.deepEqual(check.assets, draft.assets);
    assert.equal(check.assets[0].serial,'00000077');
    assert.equal(check.status,'ready_for_review');
  });

test('reconciles mapped post-import CMMS data by component, even when total counts agree', t => {
  const { path,run } = session(t);
  const example = file('examples/hasil-impor-fm.csv');
  const result = run([project,'--hasil-impor',example,'--out','review'],1);
  assert.deepEqual(result.importCheck,{ expected:2, received:2, matched:1 });
  assert.deepEqual(result.issues.map(i => [i.table,i.field,i.row,i.code]),[
    ['Hasil impor','Ruang',3,'import_changed'],['Hasil impor','Dokumen',3,'import_changed'],
  ]);
  assert.equal(verify(path('review')).input.receipt.sha256,hash(example));
  assert.equal(result.informationManagement.accepted,false);
  assert.equal(existsSync(path('review/tabel')),false);
  const [header,one,two] = parseCsv(read(path('review/aset.csv')));
  two[14] = two[14].split(' | ').reverse().join(' | ');
  const check = (rows,status=1) => {
    writeFileSync(path('after.csv'),rows.map(r => r.toReversed().join(';')).join('\n'));
    return run([project,'--hasil-impor','after.csv'],status);
  };
  assert.deepEqual(check([header,two,one],0).importCheck,{ expected:2,received:2,matched:2 });
  const dupe = check([header,one,one]);
  assert.equal(dupe.importCheck.matched,0);
  assert.deepEqual(dupe.issues.map(i => i.code),['import_duplicate','import_missing']);
  assert.equal(check([header,[...one,'extra'],two]).issues[0].code,'import_width');
  assert.equal(check([header,one,['',...two.slice(1)]]).issues[0].code,'import_key');
  assert.equal(check([header,one,['X',...two.slice(1)]]).issues[0].code,'import_extra');
  assert.equal(check([header.slice(0,-1),one,two]).issues[0].code,'import_header');
});
