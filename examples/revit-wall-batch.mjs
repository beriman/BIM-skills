import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { applyApprovedRevitWallBatch, prepareRevitWallBatch } from '../src/revit-wall-batch.mjs';
import { reviewRevitPerformance } from '../src/revit-performance.mjs';
import { reviewRevitWallReadback } from '../src/revit-wall-specification.mjs';

export function revitBatchFixture({ conflict = false, readbackFault } = {}) {
  const context = { projectId: 'DEMO-TOWER', scopeId: 'LEVEL02-ZONEA', purpose: '3D fit-out P1' };
  const level = { code: 'L02', uniqueId: 'DEMO-LEVEL-02', elevationMm: 3400 };
  const model = { id: 'DEMO-ARS-COPY', revitBuild: '2026-fixture', revision: '08', level,
    discipline: 'ARS', frame: 'DEMO-GRID-A', gridCodes: ['B-4'], coordinatesAligned: true, workingCopy: true };
  const currentSheets = ['ARS-101', 'ARS-201', 'ARS-202', 'ARS-301'].map(sheet => ({ sheet, revision: '02' }));
  const currentSpecifications = [{ id: 'RKS-09', revision: '01' }];
  const layers = [
    { materialCode: 'GYP-A', function: 'finish1', thicknessMm: 12.5, materialProperties: { gradeCode: 'GYP-A' } },
    { materialCode: 'INS-75', function: 'insulation', thicknessMm: 75, materialProperties: { densityKgM3: 40 } },
    { materialCode: 'GYP-B', function: 'finish2', thicknessMm: 12.5, materialProperties: { gradeCode: 'GYP-B' } },
  ];
  const finishLegend = [{ code: 'F-01', materialCode: 'GYP-A',
    source: { kind: 'drawing', id: 'ARS-301', revision: '02', locator: '5/ARS-301 / jadwal F-01' } }];
  const finishAppearance = {
    shadedColor: '#D4C7AD',
    surfacePattern: { id: 'DEMO-HATCH-H-01', target: 'model', color: '#8C8071' },
    renderTexture: { assetId: 'TX-P1', sha256: 'b'.repeat(64), repeatWidthMm: 600, repeatHeightMm: 300, rotationDeg: 90 },
  };
  const materials = layers.map(({ materialCode: code, materialProperties }) =>
    ({ code, uniqueId: 'DEMO-MAT-' + code, properties: { ...materialProperties },
      requiredAppearance: code === 'GYP-A' ? Object.keys(finishAppearance) : [],
      appearance: code === 'GYP-A' ? structuredClone(finishAppearance) : {},
    }));
  const parameterBindings = [
    { key: 'assembly_code', definitionId: 'DEMO-TYPE-ASSEMBLY', scope: 'type', kind: 'text', unit: null },
    { key: 'fire_rating', definitionId: 'DEMO-TYPE-FIRE-RATING', scope: 'type', kind: 'integer', unit: 'min' },
    { key: 'element_mark', definitionId: 'DEMO-WALL-MARK', scope: 'instance', kind: 'text', unit: null, writable: true },
  ];
  const typeValues = ['P1', 60];
  const snapshot = { context, model, projectUnderstanding: 'ready_to_plan', evidenceRevision: 'PACKAGE-02', maxBatchSize: 4,
    wallTypes: [{ code: 'P1-100', uniqueId: 'DEMO-WALL-TYPE', widthMm: 100, kind: 'basic', simpleAssembly: true,
      layers: layers.map(({ materialCode, materialProperties, ...layer }) => ({
        ...layer, materialId: materials.find(material => material.code === materialCode).uniqueId,
      })),
      parameters: parameterBindings.slice(0, 2).map(({ definitionId, scope, kind, unit }, index) =>
        ({ definitionId, scope, kind, unit, value: typeValues[index] })),
    }],
    currentSheets, currentSpecifications, existingWalls: [], materials, finishLegend, parameterBindings,
    requiredParameterKeys: parameterBindings.map(binding => binding.key) };

  function partition(key, y) {
    const observation = (kind, index, detail, fields) => ({
      ...currentSheets[index], kind, frame: model.frame, units: 'mm',
      observations: Object.entries(fields).map(([field, value]) => ({ wall: key, field, value, detail })),
    });
    const drawingRef = (index, locator) => ({
      kind: 'drawing', id: currentSheets[index].sheet, revision: currentSheets[index].revision, locator,
    });
    const detail = drawingRef(3, '5/ARS-301');
    const specification = { ...currentSpecifications[0], locator: 'Partisi P1 §2' };
    const specRef = { kind: 'specification', ...specification };
    return {
      key, kind: 'nonstructural_partition', level: level.code, locationLine: 'wall_centerline', specification,
      views: [
        observation('plan', 0, '2/ARS-101', { start: [0, y], end: [3200, y] }),
        observation('section', 1, 'A/ARS-201', { base: 3500, top: 6200 }),
        observation('elevation', 2, '1/ARS-202', { top: conflict ? 6250 : 6200 }),
        observation('detail', 3, detail.locator, { type: 'P1-100', width: 100 }),
      ],
      notations: {
        tag: { value: key, source: drawingRef(0, '2/ARS-101 / tag ' + key) },
        grid: { value: 'B-4', source: drawingRef(0, '2/ARS-101 / grid B-4') },
        level: { value: 'L02', source: drawingRef(0, '2/ARS-101 / level L02') },
        detail: { value: detail.locator, source: drawingRef(0, '2/ARS-101 / callout'), target: detail },
        finishes: [{ value: 'F-01', source: drawingRef(0, '2/ARS-101 / finish F-01') }],
      },
      requirements: {
        exteriorSide: { value: 'left', sources: [drawingRef(0, '2/ARS-101 / panah sisi A'), detail] },
        layers: layers.map(layer => ({
          ...layer, materialProperties: { ...layer.materialProperties }, sources: [detail, specRef],
          finishCode: layer.materialCode === 'GYP-A' ? 'F-01' : undefined,
          appearance: layer.materialCode === 'GYP-A' ? Object.fromEntries(Object.entries(finishAppearance)
            .map(([key, value]) => [key, { value: structuredClone(value), sources: [finishLegend[0].source, specRef] }])) : {},
        })),
        parameters: [
          { key: 'assembly_code', value: 'P1', unit: null, sources: [detail] },
          { key: 'fire_rating', value: 60, unit: 'min', sources: [detail, specRef] },
          { key: 'element_mark', value: key, unit: null, sources: [drawingRef(0, '2/ARS-101 / tag ' + key)] },
        ],
      },
    };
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
      const requirementSources = batch.operations.flatMap(({ specificationChecks: checks }) => [
        ...checks.exteriorSide.sources, ...checks.layers.flatMap(layer => layer.sources),
        ...checks.layers.flatMap(layer => layer.appearance.flatMap(appearance => appearance.sources)),
        ...checks.parameters.flatMap(parameter => parameter.sources),
      ]);
      const notationSources = batch.operations.flatMap(({ notations }) => [
        notations.tag.source, notations.grid.source, notations.level.source, notations.detail.source, notations.detail.target,
        ...notations.finishes.flatMap(note => [note.source, note.legend]),
      ]);
      const currentDocument = (registry, ref) => registry.some(document => document.id === ref.id &&
        document.revision === ref.revision);
      if (snapshot.evidenceRevision !== batch.evidenceRevision ||
          sources.some(ref => !currentSheets.some(sheet => sheet.sheet === ref.sheet && sheet.revision === ref.revision)) ||
          specifications.some(spec => !currentDocument(currentSpecifications, spec)) ||
          [...requirementSources, ...notationSources].some(ref => ref.kind === 'specification' ? !currentDocument(currentSpecifications, ref)
            : !currentSheets.some(sheet => sheet.sheet === ref.id && sheet.revision === ref.revision))) {
        return stopped('source_revision_changed');
      }
      // Simulate staging native writes and read-back checks before committing.
      const staged = [...snapshot.existingWalls];
      const created = [];
      for (const operation of batch.operations) {
        if (staged.some(wall => wall.key === operation.key)) return stopped('existing_wall_requires_review');
        const { key, geometry, structural, specificationChecks: checks } = operation;
        const wallType = snapshot.wallTypes.find(type => type.uniqueId === geometry.typeId);
        if (!wallType) return stopped('model_snapshot_changed');
        const actual = { key, uniqueId: 'DEMO-CREATED-' + key, structural, geometry: structuredClone(geometry),
          exteriorSide: checks.exteriorSide.value, layers: structuredClone(wallType.layers),
          materials: structuredClone(materials.filter(material => wallType.layers.some(layer => layer.materialId === material.uniqueId))),
          parameters: [...structuredClone(wallType.parameters), ...checks.parameters
            .filter(parameter => parameter.scope === 'instance')
            .map(({ definitionId, scope, kind, unit, value }) => ({ definitionId, scope, kind, unit, value }))],
        };
        if (created.length && readbackFault === 'geometry') actual.geometry.heightMm += 5;
        if (created.length && readbackFault === 'material') actual.layers[0].materialId = 'DEMO-MAT-SUBSTITUTED';
        if (created.length && readbackFault === 'material_property') actual.materials[1].properties.densityKgM3 = 20;
        if (created.length && readbackFault === 'color') actual.materials[0].appearance.shadedColor = '#FFFFFF';
        if (created.length && readbackFault === 'texture') actual.materials[0].appearance.renderTexture.repeatWidthMm = 200;
        if (created.length && readbackFault === 'orientation') actual.exteriorSide = 'right';
        if (created.length && readbackFault === 'parameter') actual.parameters.find(value => value.scope === 'instance').value = 'DEFAULT';
        const review = reviewRevitWallReadback(operation, actual);
        if (review.status !== 'qa_passed') {
          return { status: 'rolled_back', reason: 'qa_failed', wallKey: key, issues: review.issues, applied: [] };
        }
        staged.push(actual);
        created.push(actual);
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
  if (!['complete', 'conflict', 'stale', 'rollback', 'slow', 'material-mismatch', 'parameter-mismatch',
    'color-mismatch', 'texture-mismatch'].includes(scenario)) {
    throw new Error('Skenario tidak dikenal');
  }
  const faults = { rollback: 'geometry', 'material-mismatch': 'material', 'parameter-mismatch': 'parameter',
    'color-mismatch': 'color', 'texture-mismatch': 'texture' };
  const fixture = revitBatchFixture({ conflict: scenario === 'conflict', readbackFault: faults[scenario] });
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
