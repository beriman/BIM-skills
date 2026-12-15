import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPlanDxf} from '../src/wall-dxf.mjs';

const diagonal = {
  wall: 'W-01', type: 'P100', frame: 'GRID-A', units: 'mm', width: 100,
  start: [-100, -100], end: [300, 200],
  footprint: [[-130, -60], [270, 240], [330, 160], [-70, -140]],
};

function readGroups(dxf) {
  const lines = dxf.trimEnd().split('\r\n');
  assert.equal(lines.length % 2, 0);
  return lines.filter((_, index) => index % 2 === 0).map((code, index) => [Number(code), lines[index * 2 + 1]]);
}

function readEntities(groups) {
  const first = groups.findIndex(([code, value]) => code === 2 && value === 'ENTITIES');
  const entities = [];
  for (const [code, value] of groups.slice(first + 1)) {
    if (code === 0 && value === 'ENDSEC') break;
    if (code === 0) entities.push({type: value, groups: []});
    else entities.at(-1).groups.push([code, value]);
  }
  return entities;
}

const lookup = (entity, code) => entity.groups.find(([key]) => key === code)?.[1];

test('DXF declares millimeters and preserves closed outlines and axes on dedicated layers', () => {
  const second = {
    ...diagonal, wall: 'W-02', width: 50,
    start: [-250.25, 400.5], end: [650.125, 400.5],
    footprint: [[-250.25, 425.5], [650.125, 425.5], [650.125, 375.5], [-250.25, 375.5]],
  };
  const inputs = [diagonal, second];
  const groups = readGroups(renderPlanDxf(inputs));
  const units = groups.findIndex(([code, value]) => code === 9 && value === '$INSUNITS');
  assert.deepEqual(groups[units + 1], [70, '4']);
  assert.deepEqual(groups.at(-1), [0, 'EOF']);

  const entities = readEntities(groups);
  assert.equal(entities.length, inputs.length * 3);
  for (const [index, wall] of inputs.entries()) {
    const [outline, axis, label] = entities.slice(index * 3, index * 3 + 3);
    assert.equal(outline.type, 'LWPOLYLINE');
    assert.equal(lookup(outline, 8), 'WALL_OUTLINE');
    assert.equal(lookup(outline, 70), '1');
    assert.equal(lookup(outline, 90), '4');
    assert.deepEqual(outline.groups.filter(([code]) => code === 10 || code === 20)
      .map(([, value]) => Number(value)), wall.footprint.flat());
    assert.equal(axis.type, 'LINE');
    assert.equal(lookup(axis, 8), 'WALL_AXIS');
    assert.deepEqual([10, 20, 30, 11, 21, 31].map(code => Number(lookup(axis, code))),
      [...wall.start, 0, ...wall.end, 0]);
    assert.equal(label.type, 'TEXT');
    assert.equal(lookup(label, 8), 'WALL_ID');
    assert.equal(lookup(label, 1), wall.wall);
    assert.ok(Number(lookup(label, 40)) > 0);
  }
});

test('IDs stay inside a single ASCII text value and cannot supply DXF group codes or formatting', () => {
  const dxf = renderPlanDxf([{...diagonal, wall: 'Dinding é\r\n0\nEOF\0%%d\\U+000A'}]);
  assert.match(dxf, /^[\x00-\x7f]+$/);
  const entities = readEntities(readGroups(dxf));
  assert.equal(entities.length, 3);
  assert.equal(lookup(entities[2], 1), 'Dinding \\U+00E9 0 EOF __d_U+000A');
  const long = readEntities(readGroups(renderPlanDxf([{...diagonal, wall: 'é'.repeat(255)}])));
  assert.match(lookup(long[2], 1), /^(?:\\U\+00E9){35}\.\.\.$/);
});

test('colliding CAD labels map to distinct numbers from the SVG schedule', () => {
  const prefix = 'A'.repeat(260);
  const walls = ['P%1', 'P_1', prefix+'1', prefix+'2'].map(wall => ({ ...diagonal, wall }));
  const labels = readEntities(readGroups(renderPlanDxf(walls)))
    .filter(entity => entity.type === 'TEXT').map(entity => lookup(entity, 1));
  assert.deepEqual(labels.map(value => value.slice(0, 5)), ['01 - ', '02 - ', '03 - ', '04 - ']);
});
