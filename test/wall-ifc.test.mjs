import test from 'node:test';
import assert from 'node:assert/strict';
import { wallIntent } from '../src/wall-geometry.mjs';
import { renderModelIfc } from '../src/wall-ifc.mjs';

const source = {
  wall: 'D1', frame: 'GRID-A', type: 'P-120', units: 'mm',
  start: [100, -200], end: [-2900, 3800], width: 120, base: -50.5, top: 2699.5
};
const first = wallIntent(source, true);

test('IFC4 preview places centred, rotated extrusions in one metric building', () => {
  const second = wallIntent({ ...source, wall: 'D2', end: [100, 3800] }, true);
  const file = renderModelIfc([first, second]);
  assert.ok(file.startsWith('ISO-10303-21;\n'));
  assert.ok(file.includes("FILE_SCHEMA(('IFC4'));"));
  assert.ok(file.endsWith('END-ISO-10303-21;\n'));
  assert.ok(file.includes('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)'));
  assert.ok(file.includes('IFCCARTESIANPOINT((-1400.,1800.,-50.5))'));
  assert.ok(file.includes('IFCDIRECTION((-0.6,0.8,0.))'));
  assert.ok(file.includes('IFCRECTANGLEPROFILEDEF(.AREA.,$,$,5000.,120.)'));
  assert.equal(file.match(/=IFCEXTRUDEDAREASOLID\(#\d+,\$,#\d+,2750\.\)/g).length, 2);

  const ids = [...file.matchAll(/=IFC\w+\('([0-3][\w$]{21})',/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, 6); // Project, building, two walls and two relationships.
  const building = file.match(/(#\d+)=IFCBUILDING\('[^']+',\$,'GRID-A'/)[1];
  const walls = [...file.matchAll(/(#\d+)=IFCWALL\('[^']+',\$,'(D\d)',\$,'P-120',#\d+,#\d+,'\2'/g)];
  assert.deepEqual(walls.map(m => m[2]), ['D1', 'D2']);
  const containment = file.split('\n').find(line => line.includes('=IFCRELCONTAINEDINSPATIALSTRUCTURE('));
  assert.ok(containment.endsWith('(' + walls.map(m => m[1]) + '),' + building + ');'));
});

test('STEP labels escape quotes, backslashes and Unicode and retain oversized source data', () => {
  const file = renderModelIfc([{ ...first, wall: "D'\\é😃", type: 'P'.repeat(256) }]);
  assert.doesNotMatch(file, /[^\x20-\x7E\n]/);
  assert.ok(file.includes("'D''\\\\\\X2\\00E9\\X0\\\\X4\\0001F603\\X0\\'"));
  assert.ok(file.includes("'" + 'P'.repeat(255) + "'"));
  assert.ok(file.includes('"type":"' + 'P'.repeat(256) + '"'));
});

test('IFC rejects empty, 2D and mixed-frame inputs', () => {
  assert.throws(() => renderModelIfc([]), RangeError);
  assert.throws(() => renderModelIfc([wallIntent(source, false)]), RangeError);
  assert.throws(() => renderModelIfc([first, { ...first, frame: 'GRID-B' }]), RangeError);
});
