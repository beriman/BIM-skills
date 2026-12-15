import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planStraightWall, planStraightWall2D } from '../src/drawing-to-3d.mjs';
import { createWallFiles } from '../src/wall-files.mjs';
import { syntheticPackage } from '../examples/contractor-package.mjs';

const example = {
  frame: 'GRID-B', units: 'm',
  walls: [{ wall: 'L1', type: 'P-100', start: [-1, 1], end: [2, 5], width: 0.1 }],
};
const read = (folder, name) => readFileSync(join(folder, name), 'utf8');
const host = { canRead: () => true };

test('2D needs no vertical facts but still checks plan, detail, access and conflicts', () => {
  const record = syntheticPackage('2d-only').input.deliverables['2D'];
  record.published = record.views.map(({ sheet, revision }) => ({ sheet, revision }));
  assert.equal(planStraightWall2D(record).reason, 'missing_scope');
  const plan = planStraightWall2D(record, host);
  assert.equal(plan.status, 'proposal_only');
  assert.deepEqual(Object.keys(plan.evidence), ['start', 'end', 'type', 'width']);
  assert.equal(plan.evidence.width[0].sheet, 'ARS-301');
  assert.equal(planStraightWall(record, host).status, 'needs_clarification');
  assert.equal(planStraightWall2D(record, { canRead: r => r.sheet === 'ARS-101' }).intent, undefined);
  record.views[0].observations.push({ wall: 'P1', field: 'width', value: 120, detail: 'B' });
  const disputed = planStraightWall2D(record, host);
  assert.equal(disputed.issues[0].kind, 'conflict');
  assert.equal(disputed.intent, undefined);
  assert.deepEqual(disputed.operations, []);
});

test('metric diagonal centreline gives the same plan, OBJ base and IFC dimensions', () => {
  const files = createWallFiles({ ...example, walls: [{ ...example.walls[0], base: -0.25, top: 2.45 }] });
  const plan = createWallFiles(example, '2D');
  assert.equal(files['denah-2d.dxf'], plan['denah-2d.dxf']);
  assert.equal(files['denah-2d.svg'], plan['denah-2d.svg']);
  const [wall] = JSON.parse(files['geometri.json']).walls;
  assert.equal(wall.length, 5000);
  assert.equal(wall.height, 2700);
  assert.deepEqual(wall.footprint, [[-960, 970], [2040, 4970], [1960, 5030], [-1040, 1030]]);
  const vertices = files['model-3d.obj'].split('\n').filter(l => l.startsWith('v ')).map(l => l.slice(2).split(' ').map(Number));
  assert.deepEqual(vertices, [-250, 2450].flatMap(z => wall.footprint.map(p => [...p, z])));
  assert.match(files['model-3d.ifc'], /IFCRECTANGLEPROFILEDEF\(\.AREA\.,\$,\$,5000\.,100\.\)/);
});

test('invalid units, mixed frames, degenerate geometry and ambiguous IDs cannot produce a batch', () => {
  const wall = example.walls[0];
  for (const change of [{ frame: 'OTHER' }, { units: 'mm' }, { start: wall.end }, { type: '' },
    { width: 0 }, { width: Infinity }, { end: [1, null] }, { end: [Number.MAX_VALUE, 0] }]) {
    assert.throws(() => createWallFiles({ ...example, walls: [{ ...wall, ...change }] }, '2D'));
  }
  assert.throws(() => createWallFiles({ ...example, units: 'ft' }, '2D'));
  assert.throws(() => createWallFiles({ ...example, walls: [wall, wall] }, '2D'), /ID/);
  assert.throws(() => createWallFiles(example, '3D'), /base/);
  assert.throws(() => createWallFiles({ ...example, walls: [{ ...wall, base: 1, top: 1 }] }), /base/);
});

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bim-skills-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (script, ...args) => spawnSync(process.execPath, ['examples/' + script + '.mjs', ...args], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8',
  });
  return { dir, run };
}

test('CLI exports three separate objects with valid face offsets and no silent overwrite', t => {
  const { dir, run } = setup(t);
  const first = run('drawing-2d-3d', '--out', dir);
  assert.equal(first.status, 0, first.stderr);
  assert.deepEqual(readdirSync(dir).sort(), JSON.parse(first.stdout).files.sort());
  for (const file of ['denah-2d.svg', 'model-3d.svg']) {
    const preview = new URL('../examples/preview/' + file, import.meta.url);
    assert.equal(read(dir, file), readFileSync(preview, 'utf8'), 'Refresh the README preview for ' + file);
  }
  const obj = read(dir, 'model-3d.obj');
  const faces = [...obj.matchAll(/^f (.*)$/gm)].map(m => m[1].split(' ').map(Number));
  assert.equal(faces.length, 18);
  for (let i = 0; i < 3; i++) {
    const indices = faces.slice(i * 6, i * 6 + 6).flat();
    assert.equal(Math.min(...indices), i * 8 + 1);
    assert.equal(Math.max(...indices), i * 8 + 8);
  }
  assert.equal(read(dir, 'model-3d.ifc').match(/=IFCWALL\(/g).length, 3);
  const next = run('drawing-2d-3d', '--out', dir, '--mode', '2D');
  assert.equal(next.status, 1);
  assert.match(next.stderr, /folder/);
  assert.equal(read(dir, 'model-3d.obj'), obj);
});

test('CLI accepts a local 2D layout without inventing heights or partially exporting 3D', t => {
  const { dir, run } = setup(t);
  const path = join(dir, 'input.json'), folder = join(dir, 'result');
  writeFileSync(path, JSON.stringify(example));
  const draw = mode => run('drawing-2d-3d', '--input', path, '--out', folder, '--mode', mode);
  for (const mode of ['3D', 'both', 'unknown']) {
    assert.equal(draw(mode).status, 1);
    assert.ok(!existsSync(folder));
  }
  const plan = draw('2D');
  assert.equal(plan.status, 0, plan.stderr);
  assert.deepEqual(readdirSync(folder).sort(), ['denah-2d.dxf', 'denah-2d.svg', 'geometri.json']);
  assert.equal(JSON.parse(read(folder, 'geometri.json')).walls[0].height, undefined);
});

test('contractor CLI exports only requested, ready drawings and leaves blocked packages untouched', t => {
  const { dir, run } = setup(t);
  const draw = (...args) => run('contractor-package', '--out', dir, ...args);
  assert.equal(draw('spec-conflict', '--stage', '2D').status, 1);
  assert.deepEqual(readdirSync(dir), []);
  const model = draw('--stage', '3D');
  assert.equal(model.status, 0, model.stderr);
  assert.deepEqual(readdirSync(dir).sort(), ['geometri.json', 'model-3d.ifc', 'model-3d.obj', 'model-3d.svg']);
  const report = JSON.parse(model.stdout);
  assert.deepEqual(JSON.parse(read(dir, 'geometri.json')).walls, [report.stages['3D'].output.proposal.intent]);
  assert.deepEqual(report.operations, []);
});

test('local drafts cannot supply project trace and contractor exports bind source and plan to actual files', t => {
  const local = createWallFiles({ ...example, informationManagement: { mode: 'profiled' } }, '2D');
  const localTrace = JSON.parse(local['geometri.json']).informationManagement;
  assert.equal(localTrace.mode, 'local');
  assert.equal(localTrace.cdeState, null);
  const { dir, run } = setup(t);
  const denied = run('contractor-package', 'wrong-suitability', '--out', dir);
  assert.equal(denied.status, 1);
  assert.deepEqual(readdirSync(dir), []);
  const result = run('contractor-package', '--out', dir);
  assert.equal(result.status, 0, result.stderr);
  const trace = JSON.parse(read(dir, 'geometri.json')).informationManagement;
  assert.equal(trace.cdeState, null);
  assert.equal(trace.mode, 'profiled');
  assert.deepEqual(trace.profile, { id: 'SIM-STD', revision: '02' });
  assert.deepEqual(trace.containers.map(row => row.containerId), ['ARS-P1-DRW', 'ARS-P1-MDL']);
  assert.ok(trace.containers.every(row => row.midp === 'MIDP-L02-R01' && row.tidp.revision === '01'));
  assert.equal(trace.containers[0].sources[0].id, 'ARS-101');
  assert.equal(trace.containers[0].sources[0].revision, '02');
  assert.equal(trace.containers[0].sources[0].classification, 'SIM-PLAN');
  assert.equal(trace.containers[0].sources[0].suitabilityCode, 'SIM-REVIEW');
  assert.equal(trace.containers[0].sources[0].informationState, 'Published');
  for (const file of readdirSync(dir).filter(name => name !== 'geometri.json')) {
    assert.equal(trace.sha256[file], createHash('sha256').update(read(dir, file)).digest('hex'));
  }
});
