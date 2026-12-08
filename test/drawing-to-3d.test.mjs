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

test('metric inputs normalize to mm without creating false conflicts',()=>{
  const d=demo(),v=view('A-202','elevation',[['top',6.1]]);v.units='m';
  d.views.push(v);d.published.push({sheet:v.sheet,revision:v.revision});
  assert.equal(run(d).intent.top,6100);
});
function withConflict(){
  const d=demo(),v=view('A-202','elevation',[['top',620]]);v.units='cm';
  d.views.push(v);d.published.push({sheet:v.sheet,revision:v.revision});
  for(const sheet of d.views) for(const row of sheet.observations) if(row.field==='top') row.imageRef=sheet.sheet+'/crop-1';
  return d;
}
test('shows both dated source crops, literal units and normalized values before deciding',()=>{
  const r=run(withConflict()),i=r.issues[0];
  assert.equal(r.status,'needs_clarification');
  assert.deepEqual(i.values.map(x=>[x.value,x.unit,x.normalized,x.imageRef]),[[6100,'mm',6100,'A-201/crop-1'],[620,'cm',6200,'A-202/crop-1']]);
  assert.deepEqual(r.operations,[]);
});
test('authorized choice of source or custom number permits only a new proposal',()=>{
  const d=withConflict(),issue=run(d).issues[0];
  const {sheet,revision,detail,imageRef,value,unit}=issue.values[1];
  d.decisions={top:{token:issue.token,method:'source',sheet,revision,detail,imageRef,value,unit}};
  assert.equal(run(d).status,'needs_clarification','host must confirm');
  const evalUser=()=>planStraightWall(d,{canRead:()=>true,confirmedByUser:()=>true});
  assert.equal(evalUser().intent.height,2800);
  d.decisions.top={token:issue.token,method:'custom',value:6.15,unit:'m',reason:'Confirmed dimension from issued clarification'};
  const r=evalUser();
  assert.equal(r.intent.top,6150);assert.equal(r.resolutions.top.unitInput,'m');
  assert.deepEqual(r.operations,[]);
  delete d.decisions.top.unit;assert.equal(evalUser().status,'needs_clarification');
});
test('decision expires if an option changes or an approved crop is missing',()=>{
  const d=withConflict(),issue=run(d).issues[0];
  d.decisions={top:{token:issue.token,method:'custom',value:615,unit:'cm',reason:'Confirmed'}};
  d.views[3].observations[0].value=630;
  const host={canRead:()=>true,confirmedByUser:()=>true};
  assert.equal(planStraightWall(d,host).status,'needs_clarification');
  delete d.views[3].observations[0].imageRef;
  assert.equal(planStraightWall(d,host).issues[0].needsImages,true);
});

test('zero project tolerance; two independent votes out of three recommend but do not authorize',()=>{
  const d=withConflict();
  const v=view('A-203','section',[['top',6.1]]);v.units='m';v.observations[0].imageRef='A-203/crop-1';
  d.views.push(v);d.published.push({sheet:v.sheet,revision:v.revision});
  const r=run(d);
  assert.deepEqual(r.issues[0].recommendation,{valueMm:6100,support:2,total:3,status:'assumption_needs_confirmation'});
  assert.deepEqual(r.operations,[]);
  v.independentSource='A-201';
  assert.equal(run(d).issues[0].recommendation,undefined,'copied information is not a second vote');
});
