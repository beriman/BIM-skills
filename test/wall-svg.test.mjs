import test from 'node:test';
import assert from 'node:assert/strict';
import {wallIntent} from '../src/wall-geometry.mjs';
import {renderPlanSvg, renderModelSvg} from '../src/wall-svg.mjs';

const sample = {
  wall: 'P1', frame: 'GRID-A', type: 'P-120', units: 'mm',
  start: [0, 0], end: [4800, 0], width: 120, base: 3400, top: 6100
};
const polygons = svg => [...svg.matchAll(/<polygon points="([^"]+)"/g)]
  .map(match => match[1].split(' ').map(point => point.split(',').map(Number)));
const distance = ([x, y], [u, v]) => Math.hypot(x-u, y-v);

test('plan preserves aspect ratio, XY handedness and dimensions without elevation data', () => {
  const start = [-6000000, 9000000], end = [-5996000, 9003000];
  const wall = wallIntent({...sample, start, end, width: 125.5}, false);
  const svg = renderPlanSvg([wall]);
  const [[a,b,c]] = polygons(svg);
  assert.ok(a[0] < b[0] && a[1] > b[1]);
  assert.ok(Math.abs(distance(a,b)/distance(b,c) - 5000/125.5) < 0.01);
  assert.match(svg, /rotate\(-36\.87\)/);
  assert.match(svg, />5000<\/text>/);
  assert.match(svg, /Tebal 125,5/);
  assert.doesNotMatch(svg, /Tinggi|NaN|Infinity|undefined/);
});

test('multiple walls use a common viewport and model shows front faces, caps and Z extents', () => {
  const walls = [
    wallIntent(sample, true),
    wallIntent({...sample, wall:'P2', start:[60,60], end:[60,3260]}, true),
    wallIntent({...sample, wall:'P3', start:[4740,2460], end:[4740,60], top:5900}, true)
  ];
  const outlines = polygons(renderPlanSvg(walls));
  assert.equal(outlines.length, 3);
  assert.deepEqual(outlines[0][3], outlines[1][3]);
  const svg = renderModelSvg(walls);
  assert.match(svg, /Tinggi 2500/);
  assert.match(svg, /3400 → 6100/);
  assert.match(svg, /Panjang 3200/);
  const faces = polygons(svg);
  assert.equal(faces.length, 9);
  for (let i = 0; i < faces.length; i += 3) {
    const cap = faces[i+2];
    for (const [a,b,c,d] of [faces[i],faces[i+1]]) {
      assert.ok(a[0] < b[0] && a[1] > d[1] && b[1] > c[1]);
      assert.equal(a[0],d[0]);
      assert.ok(cap.some(p => distance(p,d) === 0));
    }
  }
  for (const [x,y] of faces.flat()) assert.ok(x > 44 && x < 944 && y > 155 && y < 787);
});

test('wall metadata stays inert XML in both offline sheets', () => {
  const wall = wallIntent({...sample, wall:'<script>&', frame:'"A & B"', type:"</text>'"}, true);
  for (const render of [renderPlanSvg, renderModelSvg]) {
    const svg = render([wall]);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /&lt;script&gt;&amp;/);
    assert.match(svg, /&quot;A &amp; B&quot;/);
    assert.match(svg, /&lt;\/text&gt;&apos;/);
    assert.doesNotMatch(svg, /<script|href=|NaN|Infinity|undefined/);
  }
});
