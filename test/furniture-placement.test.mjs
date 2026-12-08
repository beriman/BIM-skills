import test from 'node:test';
import assert from 'node:assert/strict';
import {planFurniture} from '../src/furniture-placement.mjs';
const ref=(sheet,detail)=>({sheet,revision:'02',detail});
const plan={item:'F-01',floor:'Level 02',axisX:'B',axisY:'4',frame:'GRID-A',offsetXmm:450,offsetYmm:300,elevationOffsetMm:0,rotationDeg:90,source:ref('A-101','3/A-101')};
const host={canRead:()=>true,resolveLocation:()=>({projectId:'SYNTH',modelId:'A',modelRevision:'02',levelId:'L2',frame:'GRID-A',gridXId:'gB',gridYId:'g4',pointMm:[3450,4300,3400],planBasisInModel:{x:[1,0],y:[0,1]}})};
const data={projectId:'SYNTH',item:'F-01',detail:ref('F-501','1/F-501'),dimensions:{lengthMm:1200,widthMm:600,heightMm:750}};
const run=extra=>planFurniture({...data,...extra},host);
test('a dimensioned furniture detail without a plan becomes family only',()=>{
 const r=run({});
 assert.equal(r.status,'family_only');assert.equal(r.proposedDeliverable,'new_standalone_revit_family');
 assert.equal(r.target,undefined);assert.deepEqual(r.operations,[]);
});
test('level, axes, offsets and facing support an exact placement proposal',()=>{
 const r=run({placements:[plan]});
 assert.equal(r.status,'placement_proposal');assert.equal(r.target.levelId,'L2');
 assert.equal(r.target.rotationDeg,90);assert.deepEqual(r.target.pointMm,[3450,4300,3400]);
 assert.deepEqual(r.operations,[]);
});
test('ambiguous position, wrong identity, or unknown target floor does not place',()=>{
 assert.equal(run({placements:[plan,{...plan,axisX:'C'}]}).reason,'conflicting_plan_locations');
 assert.equal(run({placements:[{...plan,item:'F-02'}]}).status,'family_only');
 assert.equal(run({placements:[{...plan,rotationDeg:undefined}]}).status,'family_only');
 assert.equal(planFurniture({...data,placements:[plan]},{...host,resolveLocation:()=>null}).status,'family_only');
});
test('unverified furniture size blocks even family modeling',()=>{
 assert.equal(run({dimensions:{lengthMm:1200,widthMm:600}}).status,'needs_clarification');
});
test('reuses only a verified family type on the exact model revision',()=>{
 const existingFamily={verifiedMatch:true,modelId:'A',modelRevision:'02',symbolId:'F01'};
 assert.equal(run({placements:[plan],existingFamily}).proposedDeliverable,'reuse_verified_family_and_place');
 assert.equal(run({placements:[plan],existingFamily:{...existingFamily,modelRevision:'01'}}).proposedDeliverable,'create_family_then_place');
});

test('rotation follows the plan-to-model basis, independent of point translation',()=>{
 const rotated={...host,resolveLocation:()=>({...host.resolveLocation(),pointMm:[9700,20450,3400],planBasisInModel:{x:[0,1],y:[-1,0]}})};
 const r=planFurniture({...data,placements:[plan]},rotated);
 assert.deepEqual(r.target.pointMm,[9700,20450,3400]);
 assert.equal(r.listedLocation.rotationDeg,90);
 assert.equal(r.target.rotationDeg,180);
 for(const planBasisInModel of [undefined,{x:[1,0],y:[0,-1]},{x:[2,0],y:[0,1]}]){
   const w=planFurniture({...data,placements:[plan]},{...host,resolveLocation:()=>({...host.resolveLocation(),planBasisInModel})});
   assert.equal(w.reason,'orientation_transform_not_verified');
   assert.equal(w.target,undefined);
 }
});
