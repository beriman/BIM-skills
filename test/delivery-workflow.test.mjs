import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDelivery } from '../src/delivery-workflow.mjs';
import { fixture, syntheticHost } from '../examples/bim-delivery.synthetic.mjs';
const run=(edit, overrides={})=>{const data=fixture();edit?.(data);return evaluateDelivery(data,{...syntheticHost,...overrides});};

test('valid working package is ready, but performs no publishing or writes',()=>{
  const result=run();assert.equal(result.status,'ready_for_handoff');assert.deepEqual(result.actions,[]);
  assert.deepEqual(result.informationManagement, {
    mode: 'profiled',
    profile: { id: 'DEMO-CDE', revision: '01' },
    policyRef: 'DEMO-CDE-RULES/01',
  });
  assert.deepEqual(result.sources, fixture().handoff.sources);
});
test('legacy exchange still takes its original inputs and review callback shape', () => {
  const data = fixture();
  delete data.purpose;
  delete data.plan.bep;
  delete data.plan.tidpSources;
  delete data.plan.midpSource;
  data.informationProfile = syntheticHost.informationProfile;
  data.sources = data.sources.filter(({ id }) => !['BEP', 'TIDP', 'MIDP'].includes(id));
  data.handoff.sources = data.sources.map(({ id, revision }) => ({ id, revision }));
  const reviewKinds = [];
  const result = evaluateDelivery(data, {
    canRead: () => true,
    independentlyReviewed(request) {
      assert.deepEqual(Object.keys(request), ['kind', 'projectId', 'refs']);
      reviewKinds.push(request.kind);
      return true;
    },
  });
  assert.equal(result.status, 'ready_for_handoff');
  assert.deepEqual(result.informationManagement, { mode: 'legacy' });
  assert.deepEqual(reviewKinds, ['model-qa', 'issue-decision', 'clash-review', 'quantity-review', 'handoff']);
});
test('configured information profiles cannot fall back to legacy', () => {
  for (const informationProfile of [null, undefined, {}, { ...syntheticHost.informationProfile, revision: '' }]) {
    assert.equal(run(null, { informationProfile }).reason, 'information_management_profile_unavailable');
  }
  assert.equal(run(data => { data.purpose = 'design'; }).reason, 'information_management_profile_unavailable');
  assert.equal(run(null, { readAuthorizedMetadata: undefined }).reason, 'information_management_profile_unavailable');
});
test('inconsistent TIDP/MIDP blocks planned delivery',()=>{
  assert.equal(run(d=>d.plan.midp[0].due='2099-01-01').reason,'midp_does_not_match_tidp');
});
test('profiled plans require dates and a review of what the exact plans say', () => {
  const invalid = run(data => { data.plan.tidp[0].due = data.plan.midp[0].due = '2027-02-29'; });
  assert.equal(invalid.reason, 'incomplete_delivery_plan');

  const changed = run(data => { data.plan.tidp[0].owner = data.plan.midp[0].owner = 'Other team'; });
  assert.equal(changed.status, 'needs_human_review');
  assert.equal(changed.reason, 'delivery_plan_review_missing');
});
test('profiled planning and handoff need exact published BEP, TIDP and MIDP revisions', () => {
  const noBep = run(data => { delete data.plan.bep; });
  assert.equal(noBep.reason, 'planning_evidence_unavailable');
  const wrongPlanRevision = run(data => { data.plan.midpSource = { id: 'MIDP', revision: '01' }; });
  assert.equal(wrongPlanRevision.reason, 'planning_evidence_unavailable');
  const missingHandoffSource = run(data => { data.handoff.sources = data.handoff.sources.filter(ref => ref.id !== 'TIDP'); });
  assert.equal(missingHandoffSource.reason, 'handoff_package_or_approval_missing');
});
test('unapproved or inaccessible model cannot enter federation',()=>{
  assert.equal(run(d=>d.sources.find(s=>s.id==='MEP').status='WIP').stage,'model');
  assert.equal(run(null,{canRead:r=>r.id!=='MEP'}).reason,'exact_model_revision_unavailable');
});
test('profiled evidence must be current, applicable and published in authoritative metadata', async t => {
  const invalidMetadata = {
    'wrong state': { informationState: 'Shared' },
    'wrong suitability': { suitabilityCode: 'SIM-DRAFT' },
    'missing classification': { classification: '' },
    'not current for purpose': { currentForPurpose: false },
    'wrong revision': { revision: '01' },
    'wrong project': { projectId: 'OUTSIDE' },
  };
  for (const [label, change] of Object.entries(invalidMetadata)) {
    await t.test(label, () => {
      const result = run(null, {
        readAuthorizedMetadata(request) {
          const metadata = syntheticHost.readAuthorizedMetadata(request);
          return request.id === 'MEP' ? { ...metadata, ...change } : metadata;
        },
      });
      assert.equal(result.reason, 'exact_model_revision_unavailable');
    });
  }
  assert.equal(run(null, {
    readAuthorizedMetadata: async request => syntheticHost.readAuthorizedMetadata(request),
  }).reason, 'requirements_unavailable');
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
test('reviewed revisions alone cannot approve changes to candidate records', async t => {
  const changes = [
    ['QA', data => { data.qa.openBlocking = 1; }, 'qa_evidence_or_review_missing'],
    ['issue disposition', data => { data.coordination.issues[0].decisionBasis = 'Different resolution'; }, 'clashes_need_disposition'],
    ['clash report', data => { data.coordination.issues = []; }, 'clash_review_missing'],
    ['takeoff', data => { data.quantity.measurementRule = 'Different rule'; }, 'quantity_review_missing'],
    ['handoff', data => { data.handoff.recipient = 'Different recipient'; }, 'handoff_package_or_approval_missing'],
  ];
  for (const [label, edit, reason] of changes) {
    await t.test(label, () => assert.equal(run(edit).reason, reason));
  }
});

test('review must bind the active policy revision and exchange requires a recipient and milestone', () => {
  const profile = { ...syntheticHost.informationProfile, revision: '02' };
  assert.equal(run(null, { informationProfile: profile }).reason, 'delivery_plan_review_missing');
  for (const field of ['recipient', 'milestone']) {
    assert.equal(run(input => { delete input.handoff[field]; }).reason, 'exchange_recipient_or_milestone_missing');
  }
  assert.equal(run(input => { input.plan.bep.projectId = 'OTHER'; }).reason, 'planning_evidence_unavailable');
});
