import { createHash } from 'node:crypto';
import { planStraightWall } from './drawing-to-3d.mjs';
import { hasValidCrop, resolveWallNotations } from './revit-drawing-notes.mjs';
import { resolveWallSpecification, reviewRevitWallReadback } from './revit-wall-specification.mjs';

const hasText = value => typeof value === 'string' && value.trim().length > 0;
const finite = value => typeof value === 'number' && Number.isFinite(value);
const blocked = (reason, details = {}) => ({ status: 'blocked', reason, ...details, operations: [] });
const scopeFields = ['projectId', 'scopeId', 'purpose'];
const schemaVersion = 3;
const isScope = scope => scopeFields.every(field => hasText(scope?.[field]));
const sameScope = (a, b) => scopeFields.every(field => a?.[field] === b?.[field]);
const revisionKey = ({ sheet, revision }) => JSON.stringify([sheet, revision]);
const batchId = payload => createHash('sha256').update(JSON.stringify(payload)).digest('hex');
const uniqueBy = (rows, key) => new Set(rows.map(row => row?.[key])).size === rows.length;
const centersKey = ({ levelId, startMm, endMm, baseOffsetMm }) =>
  JSON.stringify([levelId, baseOffsetMm, [JSON.stringify(startMm), JSON.stringify(endMm)].sort()]);

/**
 * Preview one package of straight, nonstructural centerline walls in a verified
 * working copy. The host supplies authoritative ownership, Revit inventory,
 * current drawing references and whole-record support for the transcribed facts.
 */
export async function prepareRevitWallBatch(request, host) {
  const { context, modelId, walls } = request ?? {};
  if (!isScope(context) || !hasText(modelId) || !Array.isArray(walls) || !walls.length ||
      !host || ['authorizeModel', 'readModelSnapshot', 'verifyWallEvidence'].some(key => typeof host[key] !== 'function')) {
    return blocked('missing_scope_or_host_controls');
  }
  const scope = Object.fromEntries(scopeFields.map(field => [field, context[field]]));
  if (await host.authorizeModel({ context: scope, modelId, action: 'preview' }) !== true) {
    return blocked('model_scope_not_authorized');
  }
  const snapshot = await host.readModelSnapshot({ context: scope, modelId });
  const model = snapshot?.model;
  if (!model || !sameScope(snapshot.context, scope) || model.id !== modelId || model.workingCopy !== true ||
      !['ARS', 'INT'].includes(model.discipline) || ![model.revision, model.revitBuild, model.frame].every(hasText) ||
      model.coordinatesAligned !== true || !hasText(model.level?.uniqueId) || !hasText(model.level?.code) ||
      !finite(model.level.elevationMm)) return blocked('working_model_or_coordinates_unverified');
  if (snapshot.projectUnderstanding !== 'ready_to_plan' || !hasText(snapshot.evidenceRevision)) {
    return blocked('project_context_not_ready');
  }
  if (!Number.isSafeInteger(snapshot.maxBatchSize) || snapshot.maxBatchSize < 1 || walls.length > snapshot.maxBatchSize) {
    return blocked('batch_limit_exceeded_or_unset');
  }
  if (!Array.isArray(snapshot.wallTypes) || !uniqueBy(snapshot.wallTypes, 'code') ||
      !Array.isArray(snapshot.currentSheets) || snapshot.currentSheets.some(ref =>
        !hasText(ref?.sheet) || !hasText(ref?.revision)) || !Array.isArray(snapshot.currentSpecifications) ||
      !Array.isArray(snapshot.existingWalls) ||
      !uniqueBy(snapshot.existingWalls, 'key')) return blocked('model_inventory_unverified');
  if (!uniqueBy(walls, 'key') || walls.some(wall => !hasText(wall?.key))) return blocked('wall_keys_missing_or_duplicate');

  const registered = new Set(snapshot.currentSheets.map(revisionKey));
  const isCurrentSpecification = source => snapshot.currentSpecifications.some(ref =>
    ref?.id === source.id && ref.revision === source.revision);
  const sourceIsCurrent = source => [source?.id, source?.revision, source?.locator].every(hasText) && hasValidCrop(source.crop) &&
    ((source.kind === 'drawing' && registered.has(revisionKey({ sheet: source.id, revision: source.revision }))) ||
      (source.kind === 'specification' && isCurrentSpecification(source)));
  const seenPositions = new Set();
  const operations = [];
  const unchanged = [];
  for (const wall of walls) {
    const specification = wall.specification;
    if (wall.kind !== 'nonstructural_partition' || wall.level !== model.level.code ||
        wall.locationLine !== 'wall_centerline' || !Array.isArray(wall.views) || !wall.views.length ||
        wall.views.some(view => !view || view.frame !== model.frame || !registered.has(revisionKey(view))) ||
        ![specification?.id, specification?.revision, specification?.locator].every(hasText) ||
        !isCurrentSpecification(specification) ||
        await host.verifyWallEvidence({ context: scope, modelId, wall }) !== true) {
      return blocked('wall_scope_or_evidence_unverified', { wallKey: wall.key });
    }
    const proposal = planStraightWall({
      wall: wall.key, published: snapshot.currentSheets, views: wall.views,
    }, { canRead: ref => registered.has(revisionKey(ref)) });
    if (proposal.status !== 'proposal_only') {
      return blocked('drawing_conflict_or_incomplete_wall', { wallKey: wall.key, issues: proposal.issues });
    }
    const { type, width, start, end, base, height } = proposal.intent;
    const resolvedType = snapshot.wallTypes.find(item => item?.code === type);
    if (resolvedType?.kind !== 'basic' || !hasText(resolvedType.uniqueId) || resolvedType.widthMm !== width) {
      return blocked('native_wall_type_unverified', { wallKey: wall.key });
    }
    const geometry = {
      typeId: resolvedType.uniqueId, levelId: model.level.uniqueId, startMm: start, endMm: end,
      baseOffsetMm: base - model.level.elevationMm, heightMm: height, widthMm: width,
      locationLine: 'wall_centerline',
    };
    if (![...start, ...end, geometry.baseOffsetMm, geometry.heightMm, geometry.widthMm].every(finite)) {
      return blocked('native_wall_dimensions_unverified', { wallKey: wall.key });
    }
    const notations = resolveWallNotations(wall, snapshot, sourceIsCurrent);
    if (notations.reason) return blocked(notations.reason, { wallKey: wall.key, issues: notations.issues });
    const specificationChecks = resolveWallSpecification(wall.requirements, snapshot, resolvedType, width,
      notations.finishes, sourceIsCurrent);
    if (specificationChecks.reason) {
      return blocked(specificationChecks.reason, { wallKey: wall.key, issues: specificationChecks.issues });
    }
    const { id, revision, locator } = specification;
    const operation = { action: 'wall.create', key: wall.key, structural: false, geometry, evidence: proposal.evidence,
      specification: { id, revision, locator }, notations, specificationChecks };
    const position = centersKey(geometry);
    if (seenPositions.has(position)) return blocked('duplicate_wall_centerline', { wallKey: wall.key });
    seenPositions.add(position);
    const existing = snapshot.existingWalls.find(item => item?.key === wall.key);
    if (existing) {
      const check = reviewRevitWallReadback(operation, existing);
      if (check.status !== 'qa_passed') {
        return blocked('existing_wall_requires_review', { wallKey: wall.key, issues: check.issues });
      }
      unchanged.push({ key: wall.key, uniqueId: existing.uniqueId });
      continue;
    }
    if (snapshot.existingWalls.some(item => item?.geometry && centersKey(item.geometry) === position)) {
      return blocked('wall_centerline_already_occupied', { wallKey: wall.key });
    }
    operations.push(operation);
  }

  const payload = {
    schemaVersion,
    context: scope,
    evidenceRevision: snapshot.evidenceRevision,
    model: { id: modelId, revision: model.revision, revitBuild: model.revitBuild,
      discipline: model.discipline, frame: model.frame },
    operations, unchanged,
  };
  return { status: operations.length ? 'preview_only' : 'no_changes', id: batchId(payload), payload };
}

/**
 * The approval store loads an immutable prepared batch for this principal.
 * The native adapter must recheck approval, snapshot, provenance and duplicate
 * geometry under its document lock and run pre-commit QA in one transaction.
 */
export async function applyApprovedRevitWallBatch(request, host) {
  const { context, modelId, id, approvalId } = request ?? {};
  if (!isScope(context) || ![modelId, id, approvalId].every(hasText) ||
      !host || ['authorizeModel', 'loadApprovedBatch', 'commitWallBatch'].some(key => typeof host[key] !== 'function')) {
    return blocked('missing_scope_or_host_controls');
  }
  const scope = Object.fromEntries(scopeFields.map(field => [field, context[field]]));
  if (await host.authorizeModel({ context: scope, modelId, action: 'apply' }) !== true) {
    return blocked('model_scope_not_authorized');
  }
  const approved = await host.loadApprovedBatch({ context: scope, modelId, id, approvalId });
  if (approved?.schemaVersion !== schemaVersion || approved.model?.id !== modelId ||
      !sameScope(approved.context, scope) || batchId(approved) !== id ||
      !Array.isArray(approved.operations) || !approved.operations.length ||
      approved.operations.some(operation => operation?.action !== 'wall.create' || operation.structural !== false ||
        !operation.notations || !operation.specificationChecks)) {
    return blocked('approval_or_batch_not_verified');
  }
  // This response is issued by the adapter after it proves a committed,
  // rolled-back, or already applied result. Uncertain outcomes need lookup before retry.
  return host.commitWallBatch({ context: scope, approvalId, id, batch: approved });
}
