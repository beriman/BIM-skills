import test from 'node:test';
import assert from 'node:assert/strict';
import {planStraightWall} from '../src/drawing-to-3d.mjs';
const view=(sheet,kind,rows)=>({sheet,revision:'02',kind,frame:'GRID-A',units:'mm',observations:rows.map(([field,value])=>({wall:'P1',field,value,detail:'L02/P1'}))});
function demo() {
  const views=[view('A-101','plan',[['start',[0,0]],['end',[3200,0]]]),
    view('A-201','section',[['base',3400],['top',6100]]),
    view('A-301','detail',[['type','P1-100'],['width',100]])];
  return {wall:'P1',views,published:views.map(({sheet,revision})=>({sheet,revision}))};
}
const run=(data=demo(),canRead=()=>true)=>planStraightWall(data,{canRead});
test('denah, potongan, detail combine into traceable Revit proposal; no write',()=>{
  const r=run();assert.equal(r.target,'revit');assert.equal(r.status,'proposal_only');
  assert.equal(r.intent.height,2700);assert.equal(r.evidence.top[0].sheet,'A-201');
  assert.deepEqual(r.operations,[]);
});
test('neutral geometry is identical for Revit, Blender and SketchUp',()=>{
  for(const target of ['blender','sketchup']) assert.deepEqual(run({...demo(),target}).intent,run().intent);
});
test('newer WIP cannot silently override issued proof',()=>{
  const d=demo(),v=view('A-201','section',[['base',3400],['top',6900]]);
  d.views.push({...v,revision:'03'});assert.equal(run(d).intent.height,2700);
});
test('unavailable section is blocked, not filled from plan or defaults',()=>{
  assert.equal(run(demo(),r=>r.sheet!=='A-201').status,'needs_clarification');
});
test('conflicting published elevation identifies both sheets and withholds the proposal',()=>{
  const d=demo(),v=view('A-202','elevation',[['top',6200]]);
  d.views.push(v);d.published.push({sheet:v.sheet,revision:v.revision});
  const r=run(d);assert.equal(r.status,'needs_clarification');
  assert.deepEqual(r.issues[0].values.map(x=>x.sheet),['A-201','A-202']);
});
test('inconsistent grid metadata and impossible geometry are rejected',()=>{
  const d=demo();d.views[0].frame='OTHER';assert.equal(run(d).reason,'coordinate_frame_or_units_unverified');
  const e=demo();e.views[1].observations[1].value=1000;assert.equal(run(e).reason,'invalid_geometry');
});

test('synthetic end-to-end preview creates a closed prism only for valid evidence',async()=>{
  const {trial,neutralMesh}=await import('../examples/drawing-to-3d.mjs');
  const {vertices,faces,obj}=neutralMesh(trial());
  const ranges=[0,1,2].map(i=>Math.max(...vertices.map(v=>v[i]))-Math.min(...vertices.map(v=>v[i])));
  assert.deepEqual(ranges,[3200,100,2700]);
  const edges=new Map();
  for(const face of faces) for(let i=0;i<face.length;i++){
    const k=[face[i],face[(i+1)%face.length]].sort().join(',');
    edges.set(k,(edges.get(k)??0)+1);
  }
  assert.equal(edges.size,12);assert.ok([...edges.values()].every(n=>n===2));assert.match(obj,/Units: mm, Z up/);
  assert.throws(()=>neutralMesh(trial(true)),/No valid drawing conclusion/);
});
