import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateInformationUse } from '../src/information-use.mjs';
import { syntheticPackage } from '../examples/contractor-package.mjs';
import { evaluateContractorWorkflow } from '../src/contractor-workflow.mjs';

const projectId = 'SIM-1';
const request = { projectId, purpose: 'coordination', scopeId: 'L02', source: { id: 'A-101', revision: '02' } };
const profile = { projectId, id: 'SIM-RULES', revision: '03', purposes: {
  coordination: { policyRef: 'SIM-BEP-02 §3', allowed: [
    { informationState: 'Shared', suitabilityCode: 'SIM-CHECK' },
    { informationState: 'Published', suitabilityCode: 'SIM-COORD' },
  ] },
  construction: { policyRef: 'SIM-BEP-02 §4', allowed: [
    { informationState: 'Published', suitabilityCode: 'SIM-BUILD' },
  ] },
} };
const metadata = { ...request.source, projectId, informationState: 'Shared', suitabilityCode: 'SIM-CHECK',
  currentForPurpose: true, classification: 'SIM-DRAWING', privateContent: 'host only' };
const host = { informationProfile: profile, authorizeContext: async () => true,
  readAuthorizedMetadata: async () => metadata };
const check = (updates = {}, patch = {}) => evaluateInformationUse({ ...request, ...updates },
  { ...host, readAuthorizedMetadata: () => ({ ...metadata, ...patch }) });

test('the same revision may be used only for the exact state, suitability and purpose allowed by the host', async () => {
  const result = await check();
  assert.equal(result.status, 'source_eligible');
  assert.deepEqual(result.operations, []);
  assert.equal(result.informationManagement.policyRef, 'SIM-BEP-02 §3');
  assert.equal(result.source.privateContent, undefined);
  assert.equal((await check({ purpose: 'construction' })).status, 'blocked');
  assert.equal((await check({}, { informationState: 'Published' })).reason, 'state_or_suitability_not_permitted');
  assert.equal((await check({ purpose: 'construction' }, { informationState: 'Published', suitabilityCode: 'SIM-BUILD' })).status,
    'source_eligible');
});

test('missing controls, invalid profiles and cross-project requests fail before a metadata read', async () => {
  const never = () => assert.fail('unexpected metadata read');
  for (const override of [{ authorizeContext: () => 'yes' }, { informationProfile: null },
    { informationProfile: { ...profile, projectId: 'OTHER' } }, { informationProfile: { ...profile, revision: '' } },
    { informationProfile: { ...profile, purposes: {} } }]) {
    const result = await evaluateInformationUse({ ...request, informationProfile: profile },
      { ...host, ...override, readAuthorizedMetadata: never });
    assert.equal(result.status, 'blocked');
  }
  assert.equal((await evaluateInformationUse({ ...request, source: { ...request.source, projectId: 'OTHER' } },
    { ...host, readAuthorizedMetadata: never })).status, 'blocked');
});

test('unavailable, stale or mismatched records never return evidence', async () => {
  for (const patch of [{ id: 'OTHER' }, { projectId: 'OTHER' }, { revision: '03' }, { currentForPurpose: false },
    { currentForPurpose: 'true' }, { classification: ' ' }, { informationState: 'WIP' }, { informationState: 'Archive' }]) {
    const result = await check({}, patch);
    assert.equal(result.status, 'blocked');
    assert.equal(result.source, undefined);
  }
  assert.equal((await evaluateInformationUse(request, { ...host, readAuthorizedMetadata: () => null })).status, 'blocked');
});

test('contractor checks the approved host profile before register and storage, even if input offers a replacement', async () => {
  const { input, host, memory } = syntheticPackage();
  input.informationProfile = host.informationProfile;
  host.informationProfile = null;
  host.readAuthorizedMetadata = () => assert.fail('invalid policy');
  const report = await evaluateContractorWorkflow(input, host);
  assert.equal(report.reason, 'information_profile_or_purpose_unavailable');
  assert.deepEqual(memory, []);
});

test('WIP requirements invalidate previously saved evidence and dependent stages', async () => {
  const { input, host, metadata } = syntheticPackage();
  const first = await evaluateContractorWorkflow(input, host);
  assert.equal(first.informationManagement.mode, 'profiled');
  metadata.get('EIR-01').informationState = 'WIP';
  const result = await evaluateContractorWorkflow(input, host);
  assert.equal(result.intake.register.find(r => r.id === 'EIR-01').state, 'state_or_suitability_not_permitted');
  assert.ok(result.intake.understanding.draft.open.some(r => r.topic === 'acceptance_criteria'));
  assert.ok(Object.values(result.stages).every(s => s.status === 'blocked'));
});

test('missing classification blocks a required source and legacy hosts do not claim a profile check', async () => {
  const { input, host, metadata } = syntheticPackage();
  metadata.get('SCH-01').classification = '';
  const report = await evaluateContractorWorkflow(input, host);
  assert.equal(report.intake.register.find(r => r.id === 'SCH-01').state, 'classification_missing');
  assert.equal(report.stages.TIDP.status, 'blocked');
  assert.equal(report.stages['3D'].status, 'ready_for_review');
  delete host.informationProfile;
  const legacy = await evaluateContractorWorkflow(input, host);
  assert.equal(legacy.status, 'ready_for_review');
  assert.deepEqual(legacy.informationManagement, { mode: 'legacy' });
});
