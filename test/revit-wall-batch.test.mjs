import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { revitBatchFixture, sampleMeasurements } from '../examples/revit-wall-batch.mjs';
import { applyApprovedRevitWallBatch, prepareRevitWallBatch } from '../src/revit-wall-batch.mjs';
import { reviewRevitPerformance } from '../src/revit-performance.mjs';

const preview = ({ input, host }) => prepareRevitWallBatch(input, host);
function cli(scenario, exitCode) {
  const run = spawnSync(process.execPath, ['examples/revit-wall-batch.mjs', scenario],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' });
  assert.equal(run.status, exitCode, run.stderr);
  const result = JSON.parse(run.stdout);
  assert.equal(result.simulated, true);
  return result;
}

test('Revit batch CLI creates two synthetic walls once and reuses their receipts', () => {
  const result = cli('complete', 0);
  assert.equal(result.preview.status, 'preview_only');
  assert.equal(result.preview.payload.operations.length, 2);
  const { geometry, evidence, structural } = result.preview.payload.operations[0];
  assert.equal(structural, false);
  assert.equal(geometry.baseOffsetMm, 100);
  assert.equal(geometry.heightMm, 2700);
  assert.equal(geometry.typeId, 'DEMO-WALL-TYPE');
  assert.equal(geometry.locationLine, 'wall_centerline');
  assert.equal(evidence.type[0].detail, '5/ARS-301');
  assert.equal(result.preview.payload.operations[0].specification.id, 'RKS-09');
  assert.equal(result.preview.payload.evidenceRevision, 'PACKAGE-02');
  assert.equal(result.execution.status, 'committed');
  assert.equal(result.execution.applied.length, 2);
  const actual = result.execution.applied[0];
  assert.deepEqual(actual.layers.map(layer => layer.thicknessMm), [12.5, 75, 12.5]);
  assert.deepEqual(actual.layers.map(layer => layer.materialId), ['DEMO-MAT-GYP-A', 'DEMO-MAT-INS-75', 'DEMO-MAT-GYP-B']);
  assert.equal(actual.exteriorSide, 'left');
  assert.deepEqual(actual.materials[1].properties, { densityKgM3: 40 });
  assert.equal(actual.materials[0].appearance.shadedColor, '#D4C7AD');
  assert.equal(actual.materials[0].appearance.surfacePattern.target, 'model');
  assert.equal(actual.materials[0].appearance.renderTexture.rotationDeg, 90);
  assert.deepEqual(actual.parameters.map(({ scope, unit, value }) => [scope, unit, value]), [
    ['type', null, 'P1'], ['type', 'min', 60], ['instance', null, 'P1-A'],
  ]);
  assert.equal(result.preview.payload.operations[0].specificationChecks.layers[0].sources[0].locator, '5/ARS-301');
  assert.equal(result.repeat.status, 'already_applied');
  assert.deepEqual(result.repeat.applied, result.execution.applied);
  assert.equal(result.replan.status, 'no_changes');
  assert.deepEqual(result.replan.payload.operations, []);
  assert.equal(result.performance.status, 'ready_for_review');
});

test('Revit batch CLI blocks conflicting evidence and stale target snapshots', () => {
  const conflict = cli('conflict', 1);
  assert.equal(conflict.preview.reason, 'drawing_conflict_or_incomplete_wall');
  assert.equal(conflict.execution, undefined);
  const stale = cli('stale', 1);
  assert.equal(stale.execution.reason, 'model_snapshot_changed');
  assert.deepEqual(stale.execution.applied, []);
});

test('a failed read-back rolls back all staged creations in the simulator', async () => {
  for (const [readbackFault, field] of [
    ['geometry', 'geometry'], ['material', 'layers'], ['material_property', 'materialProperties'],
    ['orientation', 'exteriorSide'], ['parameter', 'parameters'],
  ]) {
    const fixture = revitBatchFixture({ readbackFault });
    const plan = await preview(fixture);
    const request = fixture.approve(plan);
    const result = await applyApprovedRevitWallBatch(request, fixture.host);
    assert.equal(result.status, 'rolled_back');
    assert.ok(result.issues.some(issue => issue.field === field));
    assert.deepEqual(result.applied, []);
    assert.deepEqual(fixture.snapshot.existingWalls, []);
    assert.equal(fixture.snapshot.model.revision, plan.payload.model.revision);
  }
});

test('the CLI stops on a material or parameter mismatch after creation', () => {
  for (const [scenario, field] of [['material-mismatch', 'layers'], ['parameter-mismatch', 'parameters']]) {
    const result = cli(scenario, 1);
    assert.equal(result.execution.status, 'rolled_back');
    assert.ok(result.execution.issues.some(issue => issue.field === field));
    assert.deepEqual(result.execution.applied, []);
  }
});

test('the CLI rolls back wrong color and wrong texture scale independently', () => {
  for (const [scenario, property] of [['color-mismatch', 'shadedColor'], ['texture-mismatch', 'renderTexture']]) {
    const result = cli(scenario, 1);
    assert.equal(result.execution.status, 'rolled_back');
    assert.deepEqual(result.execution.issues, [{ field: 'materialAppearance', index: 0, property }]);
    assert.deepEqual(result.execution.applied, []);
  }
});

test('the planner holds a different grid, unresolved callout and unknown finish legend', async () => {
  for (const [change, reason] of [
    [fixture => { fixture.input.walls[0].notations.grid.value = 'C-9'; }, 'wall_notation_scope_mismatch'],
    [fixture => { fixture.input.walls[0].notations.detail.value = '6/ARS-301'; }, 'wall_detail_callout_unresolved'],
    [fixture => { fixture.snapshot.finishLegend.length = 0; }, 'wall_finish_legend_unresolved'],
  ]) {
    const fixture = revitBatchFixture();
    fixture.host.verifyWallEvidence = () => true; // Exercise the planner's own gates.
    change(fixture);
    const result = await preview(fixture);
    assert.equal(result.reason, reason);
    assert.deepEqual(result.operations, []);
  }
});

test('approval requires the specified material finish, pattern type and verified bitmap identity', async () => {
  for (const [change, reason, field] of [
    [fixture => { delete fixture.input.walls[0].requirements.layers[0].appearance.shadedColor; },
      'wall_appearance_evidence_missing', 'shadedColor'],
    [fixture => { fixture.snapshot.materials[0].appearance.surfacePattern.target = 'drafting'; },
      'native_wall_appearance_does_not_match', 'surfacePattern'],
    [fixture => { fixture.snapshot.materials[0].appearance.renderTexture.sha256 = 'c'.repeat(64); },
      'native_wall_appearance_does_not_match', 'renderTexture'],
    [fixture => { fixture.snapshot.finishLegend[0].materialCode = 'GYP-B'; },
      'wall_finish_not_mapped_to_material', undefined],
  ]) {
    const fixture = revitBatchFixture();
    fixture.host.verifyWallEvidence = () => true;
    change(fixture);
    const result = await preview(fixture);
    assert.equal(result.reason, reason);
    assert.equal(result.issues[0].field, field);
  }
});

test('the preview rejects an equal-width assembly with different layers or material properties', async () => {
  const material = revitBatchFixture();
  material.snapshot.materials[1].properties.densityKgM3 = 20;
  assert.equal((await preview(material)).reason, 'native_wall_material_properties_do_not_match');
  const layered = revitBatchFixture();
  layered.snapshot.wallTypes[0].layers.reverse();
  assert.equal((await preview(layered)).reason, 'native_wall_layers_do_not_match');
  const unresolved = revitBatchFixture();
  unresolved.snapshot.materials.shift();
  assert.equal((await preview(unresolved)).reason, 'wall_material_unverified');
});

test('a proposed material substitution still needs evidence from the project sources', async () => {
  const fixture = revitBatchFixture();
  const layer = fixture.input.walls[0].requirements.layers[0];
  layer.materialCode = 'GYP-B';
  layer.materialProperties = { gradeCode: 'GYP-B' };
  fixture.snapshot.wallTypes[0].layers[0].materialId = 'DEMO-MAT-GYP-B';
  const result = await preview(fixture);
  assert.equal(result.reason, 'wall_scope_or_evidence_unverified');
  assert.deepEqual(result.operations, []);
});

test('missing parameters, wrong units, stale evidence and a read-only binding block the preview', async () => {
  for (const [change, reason] of [
    [fixture => { fixture.input.walls[0].requirements.parameters.pop(); }, 'wall_required_parameter_missing'],
    [fixture => { fixture.input.walls[0].requirements.parameters[1].unit = 'h'; }, 'wall_parameter_binding_or_evidence_unverified'],
    [fixture => {
      const sources = fixture.input.walls[0].requirements.parameters[0].sources;
      sources[0] = { ...sources[0], revision: '01' };
    }, 'wall_parameter_binding_or_evidence_unverified'],
    [fixture => { fixture.snapshot.parameterBindings[2].writable = false; }, 'wall_parameter_binding_or_evidence_unverified'],
    [fixture => { fixture.snapshot.wallTypes[0].parameters[1].value = 30; }, 'native_type_parameter_does_not_match'],
  ]) {
    const fixture = revitBatchFixture();
    fixture.host.verifyWallEvidence = () => true; // Exercise adapter gates even after an upstream evidence check.
    change(fixture);
    const result = await preview(fixture);
    assert.equal(result.reason, reason);
    assert.deepEqual(result.operations, []);
  }
});

test('an existing wall with matching geometry and a different parameter needs review', async () => {
  const fixture = revitBatchFixture();
  const request = fixture.approve(await preview(fixture));
  assert.equal((await applyApprovedRevitWallBatch(request, fixture.host)).status, 'committed');
  fixture.snapshot.existingWalls[0].parameters.find(row => row.scope === 'instance').value = 'WRONG';
  const report = await preview(fixture);
  assert.equal(report.reason, 'existing_wall_requires_review');
  assert.deepEqual(report.issues, [{ field: 'parameters', key: 'element_mark' }]);
});

test('approval and digest are checked before invoking the write adapter', async () => {
  const fixture = revitBatchFixture();
  const plan = await preview(fixture);
  const request = fixture.approve(plan);
  fixture.host.commitWallBatch = () => assert.fail('unapproved write');
  const denied = await applyApprovedRevitWallBatch({ ...request, approvalId: 'OTHER' }, fixture.host);
  assert.equal(denied.reason, 'approval_or_batch_not_verified');
  const load = fixture.host.loadApprovedBatch;
  fixture.host.loadApprovedBatch = argument => {
    const payload = load(argument);
    payload.operations[0].geometry.heightMm = 3000;
    return payload;
  };
  const tampered = await applyApprovedRevitWallBatch(request, fixture.host);
  assert.equal(tampered.reason, 'approval_or_batch_not_verified');
});

test('drawing, RKS and project evidence changes block an approved batch with an unchanged model', async () => {
  for (const update of [
    snapshot => { snapshot.currentSheets[0].revision = '03'; },
    snapshot => { snapshot.currentSpecifications[0].revision = '02'; },
    snapshot => { snapshot.evidenceRevision = 'PACKAGE-03'; },
  ]) {
    const fixture = revitBatchFixture();
    const request = fixture.approve(await preview(fixture));
    update(fixture.snapshot);
    const result = await applyApprovedRevitWallBatch(request, fixture.host);
    assert.equal(result.reason, 'source_revision_changed');
    assert.deepEqual(fixture.snapshot.existingWalls, []);
  }
});

test('this pilot gates ownership, coordinate frame and native type match', async () => {
  for (const [change, reason] of [
    [fixture => { fixture.snapshot.model.discipline = 'STR'; }, 'working_model_or_coordinates_unverified'],
    [fixture => { fixture.snapshot.model.workingCopy = false; }, 'working_model_or_coordinates_unverified'],
    [fixture => { fixture.snapshot.model.coordinatesAligned = false; }, 'working_model_or_coordinates_unverified'],
    [fixture => { fixture.snapshot.wallTypes[0].widthMm = 125; }, 'native_wall_type_unverified'],
    [fixture => { fixture.snapshot.projectUnderstanding = 'needs_project_context'; }, 'project_context_not_ready'],
    [fixture => { fixture.snapshot.maxBatchSize = 1; }, 'batch_limit_exceeded_or_unset'],
  ]) {
    const fixture = revitBatchFixture();
    change(fixture);
    const report = await preview(fixture);
    assert.equal(report.reason, reason);
    assert.deepEqual(report.operations, []);
  }
});

test('no model inventory is read outside the authorized scope', async () => {
  const fixture = revitBatchFixture();
  fixture.input.context.scopeId = 'OUTSIDE';
  fixture.host.readModelSnapshot = () => assert.fail('unauthorized inventory access');
  assert.equal((await preview(fixture)).reason, 'model_scope_not_authorized');
});

test('a wall with another key does not duplicate an occupied centerline', async () => {
  const fixture = revitBatchFixture();
  const first = await preview(fixture);
  const { geometry } = first.payload.operations[0];
  fixture.snapshot.existingWalls.push({ key: 'UNCATALOGUED-P1', uniqueId: 'DEMO-EXISTING',
    geometry: { ...geometry, startMm: geometry.endMm, endMm: geometry.startMm } });
  const result = await preview(fixture);
  assert.equal(result.reason, 'wall_centerline_already_occupied');
  assert.equal(result.wallKey, 'P1-A');
  assert.deepEqual(result.operations, []);
});

test('open time can fail while file size remains within its project limit', () => {
  const result = cli('slow', 1);
  assert.equal(result.performance.status, 'needs_optimization');
  assert.deepEqual(result.performance.comparisons.filter(row => row.exceeded).map(row => row.metric), ['openMs']);
});

test('performance requires comparable observations and an explicit project budget', () => {
  const data = sampleMeasurements();
  assert.equal(reviewRevitPerformance({ ...data, candidate: { ...data.candidate, profileId: 'other' } }).reason,
    'measurement_profiles_differ');
  assert.equal(reviewRevitPerformance({ ...data, limits: undefined }).reason, 'measurements_or_limits_missing');
  data.candidate.fileBytes += data.limits.maxGrowthBytes;
  const growth = reviewRevitPerformance(data);
  assert.equal(growth.status, 'needs_optimization');
  assert.ok(growth.comparisons.find(row => row.metric === 'growthBytes').exceeded);
});
