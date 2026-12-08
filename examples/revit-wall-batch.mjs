import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { applyApprovedRevitWallBatch, prepareRevitWallBatch } from '../src/revit-wall-batch.mjs';
import { reviewRevitPerformance } from '../src/revit-performance.mjs';

export function revitBatchFixture({ conflict = false, rollback = false } = {}) {
  const context = { projectId: 'DEMO-TOWER', scopeId: 'LEVEL02-ZONEA', purpose: '3D fit-out P1' };
  const level = { code: 'L02', uniqueId: 'DEMO-LEVEL-02', elevationMm: 3400 };
  const model = { id: 'DEMO-ARS-COPY', revitBuild: '2026-fixture', revision: '08', level,
    discipline: 'ARS', frame: 'DEMO-GRID-A', coordinatesAligned: true, workingCopy: true };
  const currentSheets = ['ARS-101', 'ARS-201', 'ARS-202', 'ARS-301'].map(sheet => ({ sheet, revision: '02' }));
  const currentSpecifications = [{ id: 'RKS-09', revision: '01' }];
  const snapshot = { context, model, projectUnderstanding: 'ready_to_plan', evidenceRevision: 'PACKAGE-02', maxBatchSize: 4,
    wallTypes: [{ code: 'P1-100', uniqueId: 'DEMO-WALL-TYPE', widthMm: 100, kind: 'basic' }],
    currentSheets, currentSpecifications, existingWalls: [] };

  function partition(key, y) {
    const observation = (kind, index, detail, fields) => ({
      ...currentSheets[index], kind, frame: model.frame, units: 'mm',
      observations: Object.entries(fields).map(([field, value]) => ({ wall: key, field, value, detail })),
    });
    return { key, kind: 'nonstructural_partition', level: level.code, locationLine: 'wall_centerline',
      specification: { ...currentSpecifications[0], locator: 'Partisi P1 §2' }, views: [
      observation('plan', 0, '2/ARS-101', { start: [0, y], end: [3200, y] }),
      observation('section', 1, 'A/ARS-201', { base: 3500, top: 6200 }),
      observation('elevation', 2, '1/ARS-202', { top: conflict ? 6250 : 6200 }),
      observation('detail', 3, '5/ARS-301', { type: 'P1-100', width: 100 }),
    ] };
  }

  const walls = [partition('P1-A', 0), partition('P1-B', 4500)];
  const evidence = structuredClone(walls);
  const approved = new Map();
  const applied = new Map();
  const allowed = (candidate, modelId) => isDeepStrictEqual(candidate, context) && modelId === model.id;
  const stopped = reason => ({ status: 'blocked', reason, applied: [] });
  const host = {
    authorizeModel: ({ context: candidate, modelId }) => allowed(candidate, modelId),
    readModelSnapshot: ({ context: candidate, modelId }) =>
      allowed(candidate, modelId) ? structuredClone(snapshot) : null,
    verifyWallEvidence: ({ context: candidate, modelId, wall }) =>
      allowed(candidate, modelId) && evidence.some(record => isDeepStrictEqual(record, wall)),
    loadApprovedBatch: ({ context: candidate, modelId, approvalId, id }) =>
      allowed(candidate, modelId) && approved.get(id)?.approvalId === approvalId
        ? structuredClone(approved.get(id).batch) : null,
    commitWallBatch({ context: candidate, approvalId, id, batch }) {
      if (!allowed(candidate, batch.model.id) || approved.get(id)?.approvalId !== approvalId ||
          !isDeepStrictEqual(batch, approved.get(id).batch)) return stopped('approval_or_batch_not_verified');
      if (applied.has(id)) return { ...structuredClone(applied.get(id)), status: 'already_applied' };
      if (model.revision !== batch.model.revision || model.workingCopy !== true) return stopped('model_snapshot_changed');
      const sources = batch.operations.flatMap(operation => Object.values(operation.evidence).flat());
      const specifications = batch.operations.map(operation => operation.specification);
      if (snapshot.evidenceRevision !== batch.evidenceRevision ||
          sources.some(ref => !currentSheets.some(sheet => sheet.sheet === ref.sheet && sheet.revision === ref.revision)) ||
          specifications.some(spec => !currentSpecifications.some(ref => ref.id === spec.id && ref.revision === spec.revision))) {
        return stopped('source_revision_changed');
      }
      // Simulate staging native writes and read-back checks before committing.
      const staged = [...snapshot.existingWalls];
      const created = [];
      for (const operation of batch.operations) {
        if (staged.some(wall => wall.key === operation.key)) return stopped('existing_wall_requires_review');
        const uniqueId = 'DEMO-CREATED-' + operation.key;
        staged.push({ key: operation.key, uniqueId, geometry: structuredClone(operation.geometry) });
        if (rollback && created.length) return { status: 'rolled_back', reason: 'qa_failed', applied: [] };
        created.push({ key: operation.key, uniqueId });
      }
      snapshot.existingWalls = staged;
      model.revision = String(Number(model.revision) + 1).padStart(2, '0');
      const receipt = { status: 'committed', modelId: model.id, revision: model.revision, applied: created };
      applied.set(id, receipt);
      return structuredClone(receipt);
    },
  };

  return {
    input: { context: structuredClone(context), modelId: model.id, walls },
    host,
    snapshot,
    approve(preview) {
      const approvalId = 'DEMO-APPROVAL';
      approved.set(preview.id, { approvalId, batch: structuredClone(preview.payload) });
      return { context: structuredClone(context), modelId: model.id, approvalId, id: preview.id };
    },
  };
}

export function sampleMeasurements() {
  const profileId = 'DEMO-RVT26-OPEN-SAVE-REGEN';
  return {
    baseline: { profileId, fileBytes: 48_000_000, openMs: 18_000, saveMs: 10_000, regenerateMs: 1800, criticalWarnings: 0 },
    candidate: { profileId, fileBytes: 48_650_000, openMs: 19_000, saveMs: 10_500, regenerateMs: 2000, criticalWarnings: 0 },
    limits: { maxFileBytes: 55_000_000, maxGrowthBytes: 2_000_000, maxOpenMs: 22_000,
      maxSaveMs: 12_000, maxRegenerateMs: 2500, maxCriticalWarnings: 0 },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const scenario = process.argv[2] ?? 'complete';
  if (!['complete', 'conflict', 'stale', 'rollback', 'slow'].includes(scenario)) throw new Error('Skenario tidak dikenal');
  const fixture = revitBatchFixture({ conflict: scenario === 'conflict', rollback: scenario === 'rollback' });
  const { input, host } = fixture;
  const preview = await prepareRevitWallBatch(input, host);
  const result = { simulated: true, preview };
  if (preview.status === 'preview_only') {
    const approval = fixture.approve(preview);
    if (scenario === 'stale') fixture.snapshot.model.revision = '09';
    result.execution = await applyApprovedRevitWallBatch(approval, host);
    if (result.execution.status === 'committed') {
      result.repeat = await applyApprovedRevitWallBatch(approval, host);
      result.replan = await prepareRevitWallBatch(input, host);
      const measurements = sampleMeasurements();
      if (scenario === 'slow') measurements.candidate.openMs = 28_000;
      result.performance = reviewRevitPerformance(measurements);
    }
  }
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.execution?.status === 'committed' &&
    result.replan?.status === 'no_changes' && result.performance?.status === 'ready_for_review' ? 0 : 1;
}
