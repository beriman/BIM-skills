import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDelivery } from '../src/delivery-workflow.mjs';
import { fixture, syntheticHost } from '../examples/bim-delivery.synthetic.mjs';
const run=(edit, overrides={})=>{const data=fixture();edit?.(data);return evaluateDelivery(data,{...syntheticHost,...overrides});};

test('valid working package is ready, but performs no publishing or writes',()=>{
  const result=run();assert.equal(result.status,'ready_for_handoff');assert.deepEqual(result.actions,[]);
});
test('inconsistent TIDP/MIDP blocks planned delivery',()=>{
  assert.equal(run(d=>d.plan.midp[0].due='2099-01-01').reason,'midp_does_not_match_tidp');
});
test('unapproved or inaccessible model cannot enter federation',()=>{
  assert.equal(run(d=>d.sources.find(s=>s.id==='MEP').status='WIP').stage,'model');
  assert.equal(run(null,{canRead:r=>r.id!=='MEP'}).reason,'exact_model_revision_unavailable');
});
test('mismatched coordinates or units block coordination',()=>{
  assert.equal(run(d=>d.models[0].units='ft').reason,'coordinate_frame_or_units_mismatch');
});
test('old clash run cannot be accepted for newer models',()=>{
  assert.equal(run(d=>d.coordination.models=d.models.map(m=>({...m,revision:'01'}))).reason,'stale_or_missing_clash_report');
});
test('RFI remains a draft route and stops handoff',()=>{
  const r=run(d=>d.coordination.issues[0].status='needs_rfi');
  assert.equal(r.status,'needs_human_review');assert.deepEqual(r.issueIds,['CL-17']);assert.equal(r.nextSkill,'bim-clash-rfi-draft');
});
test('claiming a clash resolved without a reviewed decision stops the flow',()=>{
  assert.equal(run(null,{independentlyReviewed:r=>r.kind!=='issue-decision'}).reason,'clashes_need_disposition');
});
test('untraceable quantity or missing approval cannot produce handoff',()=>{
  assert.equal(run(d=>d.quantity.spotCheck='').reason,'takeoff_untraceable_or_stale');
  assert.equal(run(null,{independentlyReviewed:r=>r.kind!=='handoff'}).status,'needs_human_review');
});
