import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProjectUnderstanding} from '../src/project-understanding.mjs';

const context={projectId:'SYNTH-A',scopeId:'L2-FURNITURE',purpose:'model_planning'};
const facts={
 work_scope:'Satu partisi dan furnitur loose zona A',applicable_revision:'Paket Rev.02',
 location_and_levels:'Level 02 +3400 mm',grid_and_frame:'GRID A, sumbu B/4',units:'mm',
 acceptance_criteria:'Cocokkan denah, potongan, dimensi dan sumber',
};
const ref=(id='A-101',revision='02',projectId=context.projectId)=>({projectId,id,revision,locator:'L2/A'});
const data=Object.entries(facts).map(([topic,value])=>({topic,value,basis:'observed',sources:[ref()]}));
const host={authorizeContext:async()=>true,evidenceSupports:async()=>true};
const run=(proposals=data,extra={})=>buildProjectUnderstanding({context,proposals},{...host,...extra});

test('AI drafts project understanding before planning; no model action is authorized',async()=>{
 let saved;const r=await run(data,{appendPrivateDraft:async x=>{saved=x;return true;}});
 assert.equal(r.status,'ready_to_plan');assert.equal(r.storage,'saved_private_draft');
 assert.equal(saved.draft.facts.length,6);assert.equal(saved.context.scopeId,context.scopeId);assert.deepEqual(r.operations,[]);
});
test('unclear level and inferred location stop planning',async()=>{
 const d=data.map(f=>f.topic==='location_and_levels'?{...f,basis:'assumption'}:f);
 const r=await run(d);assert.equal(r.status,'needs_project_context');
 assert.deepEqual(r.draft.open,[{topic:'location_and_levels',reason:'needs_current_supported_evidence'}]);
});
test('contradictory verified sources keep both alternatives and do not select one',async()=>{
 const r=await run([...data,{topic:'location_and_levels',value:'Level 03 +7100 mm',basis:'observed',sources:[ref('A-201')]}]);
 assert.equal(r.status,'needs_project_context');assert.equal(r.draft.open[0].options.length,2);
 assert.ok(!r.draft.facts.some(f=>f.topic==='location_and_levels'));
});
test('same-project notes are reusable only after rechecking authorization and revision',async()=>{
 const old=(await run()).draft;
 const r=await run([],{loadPrivateDraft:async()=>old,evidenceSupports:async({topic})=>topic!=='applicable_revision'});
 assert.equal(r.status,'needs_project_context');assert.equal(r.draft.facts.length,5);
 assert.equal(r.draft.open[0].topic,'applicable_revision');
});
test('other scopes or projects and unreadable facts never leak into a new note',async()=>{
 const old={...(await run()).draft,context:{...context,scopeId:'OTHER'}};
 const r=await run([{...data[0],value:'Restricted material',sources:[ref('SECRET','01','OTHER')]}],
  {loadPrivateDraft:async()=>old});
 assert.equal(r.draft.facts.length,0);assert.ok(!JSON.stringify(r).includes('Restricted material'));
});
test('authorization happens before storage or evidence is read, and absent storage is reported honestly',async()=>{
 let calls=0;
 const r=await run(data,{authorizeContext:async()=>false,loadPrivateDraft:async()=>{calls++;},appendPrivateDraft:async()=>{calls++;}});
 assert.equal(r.status,'blocked');assert.equal(calls,0);
 assert.equal((await run()).storage,'not_saved');
});

test('one repeated value cannot make a previous unresolved conflict disappear',async()=>{
 const other={topic:'location_and_levels',value:'Level 03',basis:'observed',sources:[ref('A-201')]};
 const old=(await run([...data,other])).draft;
 const next=await run(data,{loadPrivateDraft:async()=>old});
 assert.equal(next.status,'needs_project_context');
 assert.equal(next.draft.open[0].options.length,2);
});
