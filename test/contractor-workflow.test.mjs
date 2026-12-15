import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { syntheticPackage } from '../examples/contractor-package.mjs';
import { evaluateContractorWorkflow } from '../src/contractor-workflow.mjs';
import manifest from '../workflows/kontraktor-paket-awal.v1.json' with { type: 'json' };

const run = ({ input, host }) => evaluateContractorWorkflow(input, host);

function cli(scenario, exitCode, ...options) {
  const root = new URL('../', import.meta.url);
  const child = spawnSync(process.execPath, ['examples/contractor-package.mjs', scenario, ...options],
    { encoding: 'utf8', cwd: root });
  assert.equal(child.error, undefined);
  assert.equal(child.status, exitCode, child.stderr);
  const report = JSON.parse(child.stdout);
  assert.deepEqual(report.operations, []);
  return report;
}

test('contractor CLI produces traceable outputs for all routes', () => {
  const report = cli('complete', 0);
  const { intake, stages } = report;
  assert.equal(report.status, 'ready_for_review');
  assert.deepEqual(Object.keys(stages), ['TIDP', 'MIDP', '2D', '3D', '4D', '5D', '6D', '7D']);
  assert.ok(Object.values(stages).every(stage => stage.status === 'ready_for_review'));
  assert.ok(intake.register.every(row => row.state === 'current' && row.revision && row.authority && row.issuedOn));
  assert.equal(intake.register.find(row => row.category === 'transmittal').receivedOn, '2026-10-03');
  assert.equal(intake.understanding.storage, 'saved_private_draft');
  assert.deepEqual(intake.rfis, []);
  assert.equal(stages.TIDP.output.plans.length, 2);
  assert.deepEqual(stages.MIDP.output.rows.find(row => row.team === 'KOORD').tidp, { id: 'TIDP-KOORD', revision: '01' });
  for (const stage of ['2D', '3D']) {
    const row = stages.MIDP.output.rows.find(row => row.id === stages[stage].output.containerId);
    assert.deepEqual(row.tidp, { id: 'TIDP-ARS', revision: '01' });
    assert.equal(row.format, stage === '2D' ? 'DXF' : 'IFC4');
  }
  assert.equal(stages['2D'].output.proposal.intent.width, 100);
  assert.equal(stages['3D'].output.proposal.target, 'revit');
  assert.equal(stages['3D'].output.proposal.intent.height, 2700);
  assert.deepEqual(stages['4D'].output.links, [{ elementId: 'P1', activityId: 'A220', wbs: 'L02.PARTISI' }]);
  assert.equal(stages['4D'].output.baseline, 'BL-L2-R02');
  assert.equal(stages['5D'].output.quantity, 8.64);
  assert.equal(stages['5D'].output.estimate.value, 2_160_000);
  assert.equal(stages['5D'].output.contract.contractValue, 1_900_000);
  assert.equal(stages['6D'].output.attributes[0].value, 38);
  assert.equal(stages['7D'].output.attributes[0].source.id, 'OM-01');
});

test('contractor CLI prepares a reviewable 2D plan without sections or elevations', () => {
  const { intake, stages } = cli('2d-only', 0);
  for (const category of ['section', 'elevation']) {
    assert.ok(intake.register.some(row => row.category === category && row.state === 'not_received'));
  }
  const level = intake.understanding.draft.facts.find(fact => fact.topic === 'location_and_levels');
  assert.equal(level.sources[0].id, 'ARS-101');
  assert.deepEqual(Object.keys(stages), ['2D']);
  const { proposal, level: drawingLevel, sources } = stages['2D'].output;
  assert.equal(drawingLevel, 'Lantai 02');
  assert.deepEqual(sources.map(ref => ref.id), ['ARS-101', 'ARS-301', 'RKS-09']);
  assert.equal(proposal.status, 'proposal_only');
  assert.equal(proposal.intent.units, 'mm');
  assert.deepEqual(proposal.intent.footprint, [[0, -50], [3200, -50], [3200, 50], [0, 50]]);
  assert.equal(proposal.intent.height, undefined);
  assert.deepEqual(proposal.operations, []);
});

test('a legacy contractor package defaults to its original stages', async () => {
  const fixture = syntheticPackage();
  delete fixture.input.deliverables['2D'];
  const report = await run(fixture);
  assert.equal(report.status, 'ready_for_review');
  assert.deepEqual(Object.keys(report.stages), ['TIDP', 'MIDP', '3D', '4D', '5D', '6D', '7D']);
  fixture.input.requestedStages = ['2D'];
  const explicit = await run(fixture);
  assert.equal(explicit.stages['2D'].reason, 'stage_evidence_missing_or_unverified');
});

test('contractor CLI holds a stale received drawing revision', () => {
  const report = cli('wrong-revision', 1);
  const plan = report.intake.register.find(row => row.category === 'plan');
  assert.equal(plan.revision, '01');
  assert.equal(plan.state, 'revision_or_status_not_applicable');
  assert.equal(report.intake.understanding.status, 'needs_project_context');
  assert.equal(report.stages['2D'].reason, 'project_context_incomplete');
  assert.equal(report.stages['3D'].reason, 'project_context_incomplete');
});

test('contractor CLI records the BoQ variance and holds the estimate', () => {
  const report = cli('boq-mismatch', 1);
  const cost = report.stages['5D'];
  assert.equal(cost.reason, 'boq_quantity_mismatch');
  assert.equal(cost.delta, -1.36);
  assert.equal(cost.rfi.status, 'draft');
  assert.equal(cost.rfi.sources[0].id, 'BQ-01');
  assert.equal(cost.output, undefined);
  assert.equal(report.stages['4D'].status, 'ready_for_review');
});

test('contractor CLI keeps both sides of an RKS and drawing conflict', () => {
  const report = cli('spec-conflict', 1);
  assert.equal(report.stages['2D'].reason, 'initial_package_needs_clarification');
  assert.equal(report.stages['3D'].reason, 'initial_package_needs_clarification');
  assert.equal(report.stages['4D'].reason, 'prerequisite_not_ready');
  assert.deepEqual(report.intake.comparisons[0].sides.map(side => side.value), ['125 mm', '100 mm']);
  assert.deepEqual(report.intake.rfis[0].sources.map(source => source.id), ['RKS-09', 'ARS-301']);
  assert.equal(report.intake.rfis[0].status, 'draft');
  assert.ok(report.intake.agreement.provision.includes('AD-01'));
});

test('contractor CLI holds MIDP when a TIDP lacks an owner', () => {
  const { stages } = cli('incomplete-tidp', 1);
  assert.equal(stages.TIDP.reason, 'incomplete_tidp');
  assert.equal(stages.MIDP.reason, 'prerequisite_not_ready');
  assert.equal(stages.MIDP.prerequisite, 'TIDP');
});

test('contractor CLI detects a MIDP referring to the wrong TIDP revision', () => {
  const { stages } = cli('midp-mismatch', 1);
  assert.equal(stages.TIDP.status, 'ready_for_review');
  assert.equal(stages.MIDP.reason, 'midp_does_not_match_tidp');
});

test('contractor CLI checks the 3D prerequisite when only 4D is requested', () => {
  const { stages } = cli('missing-prerequisite', 1);
  assert.deepEqual(Object.keys(stages), ['3D', '4D']);
  assert.equal(stages['3D'].reason, 'stage_evidence_missing_or_unverified');
  assert.equal(stages['4D'].reason, 'prerequisite_not_ready');
  assert.equal(stages['4D'].prerequisite, '3D');
});

test('the contractor manifest exposes the linked skill and resolvable prerequisites', () => {
  const found = new Set();
  assert.equal(manifest.mode, 'read-only');
  assert.ok(existsSync(new URL('../' + manifest.skill, import.meta.url)));
  for (const { id, skill, prerequisite } of manifest.stages) {
    assert.ok(!found.has(id));
    assert.equal(typeof skill, 'string');
    assert.ok(existsSync(new URL('../' + skill, import.meta.url)));
    if (prerequisite) assert.ok(found.has(prerequisite));
    found.add(id);
  }
});

test('contractor CLI can be run one stage at a time with its prerequisites', () => {
  for (const { id, prerequisite } of manifest.stages) {
    const report = cli('complete', 0, '--stage', id);
    assert.deepEqual(Object.keys(report.stages), prerequisite ? [prerequisite, id] : [id]);
    assert.equal(report.stages[id].status, 'ready_for_review');
  }
  const { stages } = cli('boq-mismatch', 1, '--stage', '5D');
  assert.deepEqual(Object.keys(stages), ['3D', '5D']);
  assert.equal(stages['5D'].reason, 'boq_quantity_mismatch');
});

test('an unauthorized package stops before opening metadata or private memory', async () => {
  const fixture = syntheticPackage();
  fixture.input.context.scopeId = 'OUTSIDE';
  fixture.host.readAuthorizedMetadata = () => assert.fail('read outside the allowed context');
  fixture.host.loadPrivateDraft = () => assert.fail('loaded memory outside the allowed context');
  const report = await run(fixture);
  assert.equal(report.reason, 'project_context_not_authorized');
  assert.deepEqual(fixture.memory, []);
});

test('a new session rechecks private memory and excludes newly unreadable metadata', async () => {
  const fixture = syntheticPackage();
  await run(fixture);
  assert.equal(fixture.memory.length, 1);
  fixture.metadata.delete('ARS-101');
  fixture.input.understanding.proposals = [];
  const report = await run(fixture);
  const plan = report.intake.register.find(row => row.category === 'plan');
  assert.deepEqual(plan, { category: 'plan', state: 'unverified' });
  assert.equal(report.stages['3D'].reason, 'project_context_incomplete');
  const draft = fixture.memory[1];
  assert.deepEqual(draft.context, fixture.input.context);
  assert.ok(draft.open.some(issue => issue.topic === 'grid_and_frame'));
  assert.ok(!draft.sources.some(source => source.id === 'ARS-101'));
});

test('the agreement and reviewed RKS coverage cannot be inferred when evidence is missing', async () => {
  const fixture = syntheticPackage();
  fixture.input.precedence = undefined;
  fixture.input.comparisons = [];
  fixture.input.documents.decision = [];
  const report = await run(fixture);
  assert.equal(report.intake.agreement, null);
  assert.ok(report.intake.rfis.some(issue => issue.topic === 'document_precedence' && issue.status === 'draft'));
  assert.ok(report.intake.questions.some(issue => issue.reason === 'comparison_evidence_missing'));
  assert.ok(report.intake.register.some(row => row.category === 'decision' && row.state === 'not_received'));
  assert.equal(report.stages.TIDP.status, 'ready_for_review');
  assert.equal(report.stages['2D'].reason, 'initial_package_needs_clarification');
  assert.equal(report.stages['3D'].reason, 'initial_package_needs_clarification');
});

test('a selected use must have an evidenced project definition and evidenced attribute values', async () => {
  const fixture = syntheticPackage();
  delete fixture.input.profile.uses['6D'];
  fixture.input.deliverables['7D'].attributes[0].value = 'Tidak didukung';
  const { stages } = await run(fixture);
  assert.equal(stages['6D'].reason, 'project_use_undefined');
  assert.equal(stages['7D'].reason, 'stage_evidence_missing_or_unverified');
  assert.equal(stages['7D'].output, undefined);
});

test('2D and 3D require Published drawings even when Shared drawings are readable', async () => {
  const fixture = syntheticPackage();
  // Even if the general review policy allows Shared, wall geometry still needs Published.
  fixture.host.informationProfile.purposes[fixture.input.context.purpose].allowed
    .push({ informationState: 'Shared', suitabilityCode: 'SIM-REVIEW' });
  fixture.metadata.get('ARS-101').informationState = 'Shared';
  const { stages } = await run(fixture);
  assert.equal(stages['2D'].reason, 'view_revision_grid_or_level_unverified');
  assert.equal(stages['3D'].reason, 'view_revision_grid_or_level_unverified');
});

test('2D rejects unverified plan observations', async () => {
  const fixture = syntheticPackage();
  const end = fixture.input.deliverables['2D'].views[0].observations.find(row => row.field === 'end');
  end.value = [3100, 0];
  const { stages } = await run(fixture);
  assert.equal(stages['2D'].reason, 'stage_evidence_missing_or_unverified');
  assert.equal(stages['3D'].status, 'ready_for_review');
  assert.equal(stages['5D'].status, 'ready_for_review');
});

test('2D checks its view revision, frame and level against package evidence', async t => {
  for (const [field, value] of [['revision', '01'], ['frame', 'GRID-B'], ['level', 'Lantai 03']]) {
    await t.test(field, async () => {
      const fixture = syntheticPackage('2d-only');
      fixture.input.deliverables['2D'].views[0][field] = value;
      const verify = fixture.host.verifyRecord;
      fixture.host.verifyRecord = request => request.kind === '2D' || verify(request);
      const { stages } = await run(fixture);
      assert.equal(stages['2D'].reason, 'view_revision_grid_or_level_unverified');
    });
  }
});

test('an evidenced 2D and 3D geometry mismatch holds both outputs and dependent stages', async () => {
  const fixture = syntheticPackage();
  const end = fixture.input.deliverables['2D'].views[0].observations.find(row => row.field === 'end');
  end.value = [3100, 0];
  const verify = fixture.host.verifyRecord;
  fixture.host.verifyRecord = request => request.kind === '2D' || verify(request);
  const { status, stages } = await run(fixture);
  assert.equal(status, 'needs_clarification');
  for (const id of ['2D', '3D']) {
    assert.equal(stages[id].reason, 'drawing_model_geometry_mismatch');
    assert.equal(stages[id].output, undefined);
  }
  for (const id of ['4D', '5D', '6D', '7D']) {
    assert.equal(stages[id].reason, 'prerequisite_not_ready');
    assert.equal(stages[id].prerequisite, '3D');
  }
  fixture.input.requestedStages = ['2D'];
  const independent = await run(fixture);
  assert.equal(independent.status, 'ready_for_review');
  assert.deepEqual(independent.stages['2D'].output.proposal.intent.end, [3100, 0]);
});

test('joint geometry checks accept equivalent units and reversed centerlines', async () => {
  const fixture = syntheticPackage();
  const plan = fixture.input.deliverables['2D'].views[0];
  plan.units = 'm';
  plan.observations[0].value = [3.2, 0];
  plan.observations[1].value = [0, 0];
  const verify = fixture.host.verifyRecord;
  fixture.host.verifyRecord = request => request.kind === '2D' || verify(request);
  fixture.input.requestedStages = ['3D', '2D'];
  const { status, stages } = await run(fixture);
  assert.equal(status, 'ready_for_review');
  assert.equal(stages['2D'].status, 'ready_for_review');
  assert.equal(stages['3D'].status, 'ready_for_review');
});

test('3D accepts an evidenced alternate tool while still producing a proposal only', async () => {
  const fixture = syntheticPackage();
  fixture.input.requestedStages = ['3D'];
  const verify = fixture.host.verifyRecord;
  fixture.input.deliverables['3D'].target = 'blender';
  fixture.host.verifyRecord = request => {
    if (request.kind !== '3D') return verify(request);
    const { target, ...record } = request.record;
    return target === 'blender' && verify({ ...request, record });
  };
  const { stages } = await run(fixture);
  assert.equal(stages['3D'].output.proposal.target, 'blender');
  assert.deepEqual(stages['3D'].output.proposal.operations, []);
});

test('4D rejects a link whose WBS disagrees with the baseline activity', async () => {
  const fixture = syntheticPackage();
  fixture.input.deliverables['4D'].links[0].wbs = 'OUTSIDE';
  const verify = fixture.host.verifyRecord;
  fixture.host.verifyRecord = request => request.kind === '4D' || verify(request);
  const { stages } = await run(fixture);
  assert.equal(stages['4D'].reason, 'unmapped_model_element_or_activity');
});

test('profiled outputs need separate IDs matching the TIDP when present', async () => {
  for (const [id, reason] of [['', 'missing_information_container_id'], ['OTHER', 'unplanned_information_container'],
    ['ARS-P1-DRW', 'duplicate_information_container']]) {
    const fixture = syntheticPackage();
    fixture.input.deliverables['3D'].containerId = id;
    const verify = fixture.host.verifyRecord;
    fixture.host.verifyRecord = request => request.kind === '3D' || verify(request);
    const { stages } = await run(fixture);
    assert.equal(stages['3D'].reason, reason);
    assert.equal(stages['4D'].reason, 'prerequisite_not_ready');
  }
});

test('Published does not override a suitability code for another use', () => {
  const report = cli('wrong-suitability', 1);
  const row = report.intake.register.find(row => row.id === 'ARS-101');
  assert.equal(row.informationState, 'Published');
  assert.equal(row.state, 'state_or_suitability_not_permitted');
  for (const id of ['2D', '3D']) assert.equal(report.stages[id].status, 'blocked');
});
