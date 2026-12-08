import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createReadingFixture } from '../examples/project-reading.mjs';
import { readProjectContext } from '../src/project-reading.mjs';

function cli(args, status) {
  const run = spawnSync(process.execPath, ['examples/project-reading.mjs', ...args],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' });
  assert.equal(run.status, status, run.stderr);
  return JSON.parse(run.stdout);
}

test('CLI reads four regions for six questions, reuses memory, then rereads just the revised BEP', () => {
  const { initial, resumed, revised } = cli([], 0);
  assert.equal(initial.status, 'ready_to_plan');
  assert.equal(initial.draft.facts.length, 6);
  assert.equal(initial.reading.regionsRead, 4);
  assert.equal(initial.reading.topicLookups, 6);
  assert.equal(initial.storage, 'saved_private_draft');
  assert.equal(resumed.reading.reusedTopics.length, 6);
  assert.equal(resumed.reading.regionsRead, 0);
  assert.equal(resumed.reading.topicLookups, 0);
  assert.equal(revised.reading.regionsRead, 1);
  assert.equal(revised.reading.topicLookups, 1);
  assert.equal(revised.draft.facts.find(row => row.topic === 'acceptance_criteria').sources[0].revision, '02');
  assert.deepEqual(revised.operations, []);
});

test('budget exhaustion leaves an actionable gap without opening more regions', () => {
  const result = cli(['--budget', '2'], 1);
  assert.equal(result.status, 'needs_project_context');
  assert.equal(result.reading.regionsRead, 2);
  assert.ok(result.reading.followUp.some(row => row.reason === 'read_budget_exhausted' && row.question));
});

test('contradictory sources remain visible with their locators', () => {
  const result = cli(['--conflict'], 1);
  assert.equal(result.status, 'needs_project_context');
  const grid = result.draft.open.find(row => row.topic === 'grid_and_frame');
  assert.equal(grid.reason, 'sources_disagree');
  assert.deepEqual(grid.options.map(row => row.sources[0].id), ['ARS-201', 'ARS-101']);
});

test('a new conflicting source triggers targeted reading even when the original stays current', async () => {
  const fixture = createReadingFixture();
  await readProjectContext(fixture.input, fixture.host);
  fixture.addGridConflict();
  const result = await readProjectContext(fixture.input, fixture.host);
  assert.equal(result.reading.topicLookups, 1);
  assert.equal(result.reading.regionsRead, 2);
  assert.equal(result.draft.open.find(row => row.topic === 'grid_and_frame').reason, 'sources_disagree');
  const resumed = await readProjectContext(fixture.input, fixture.host);
  assert.equal(resumed.reading.regionsRead, 0);
  assert.equal(resumed.status, 'needs_project_context');
});

test('authorization is checked before reading the index, private memory or any region', async () => {
  const { input, host } = createReadingFixture();
  const unexpected = () => assert.fail('read outside the authorized context');
  const result = await readProjectContext({ ...input, context: { ...input.context, scopeId: 'OUTSIDE' } }, {
    ...host, loadPrivateDraft: unexpected, findTopicSources: unexpected, readTopicEvidence: unexpected,
  });
  assert.equal(result.reason, 'project_context_not_authorized');
});

test('incomplete lookup is held even when the first available source could answer', async () => {
  const { input, host } = createReadingFixture({ conflict: true });
  const result = await readProjectContext({ ...input, maxSourcesPerTopic: 1 }, host);
  assert.equal(result.status, 'needs_project_context');
  assert.equal(result.reading.followUp.find(row => row.topic === 'grid_and_frame').reason, 'source_lookup_incomplete');
  assert.equal(result.draft.facts.some(row => row.topic === 'grid_and_frame'), false);
});

test('a foreign project source from the index is rejected before a body read', async () => {
  const { input, host, trace } = createReadingFixture();
  const find = host.findTopicSources;
  host.findTopicSources = request => request.topic === 'work_scope'
    ? { complete: true, sources: [{ projectId: 'OTHER', id: 'KON-01', revision: '01', locator: 'Butir 2' }] }
    : find(request);
  const result = await readProjectContext(input, host);
  assert.equal(result.reading.followUp[0].reason, 'source_lookup_incomplete');
  assert.ok(trace.reads.every(ref => ref.projectId !== 'OTHER'));
});

test('read failure or unsupported extraction cannot fill a mandatory topic', async () => {
  for (const [rows, reason] of [
    [null, 'source_region_unavailable'],
    [[{ topic: 'work_scope', basis: 'observed', value: 'Not supported' }], 'claim_needs_verification'],
  ]) {
    const { input, host } = createReadingFixture();
    const read = host.readTopicEvidence;
    host.readTopicEvidence = request => request.source.id === 'KON-01' ? rows : read(request);
    const result = await readProjectContext(input, host);
    assert.equal(result.status, 'needs_project_context');
    assert.equal(result.reading.followUp[0].reason, reason);
  }
});

test('task-specific questions are mandatory and report a missing source', async () => {
  const { input, host } = createReadingFixture();
  const result = await readProjectContext({ ...input, requiredTopics: ['boq_measurement_rule'] }, host);
  assert.equal(result.status, 'needs_project_context');
  assert.equal(result.reading.followUp[0].topic, 'boq_measurement_rule');
  assert.equal(result.reading.followUp[0].reason, 'no_relevant_source');
});

test('unknown coverage from the memory adapter triggers a fresh lookup', async () => {
  const { input, host } = createReadingFixture();
  await readProjectContext(input, host);
  const result = await readProjectContext(input, { ...host, canReuseTopic: undefined });
  assert.equal(result.status, 'ready_to_plan');
  assert.equal(result.reading.regionsRead, 4);
  assert.deepEqual(result.reading.reusedTopics, []);
});
