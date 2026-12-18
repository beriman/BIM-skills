const text = value => typeof value === 'string' && value.trim().length > 0;
const hash = /^[0-9a-f]{64}$/;
const code = /^[A-Z0-9][A-Z0-9-]{0,31}$/;

// Keep only source identity and optional crop provenance, rather than embedded images.
export function drawingReference(ref) {
  const { kind, id, revision, locator, crop } = ref;
  if (!crop) return { kind, id, revision, locator };
  const { sourceHash, cropHash, page, region } = crop;
  return { kind, id, revision, locator, crop: { sourceHash, cropHash, page, region: [...region] } };
}

export function hasValidCrop(crop) {
  return crop == null || (typeof crop.sourceHash === 'string' && typeof crop.cropHash === 'string' &&
    hash.test(crop.sourceHash) && hash.test(crop.cropHash) &&
    Number.isInteger(crop.page) && crop.page > 0 && Array.isArray(crop.region) && crop.region.length === 4 &&
    crop.region.every((number, index) => Number.isInteger(number) && number >= (index > 1 ? 1 : 0)));
}

/** Bind transcribed notation to the approved wall, model grid/level, matching detail and project legend. */
export function resolveWallNotations(wall, snapshot, sourceIsCurrent) {
  const { tag, grid, level, detail, finishes } = wall.notations ?? {};
  const found = note => text(note?.value) && note.source?.kind === 'drawing' && sourceIsCurrent(note.source);
  for (const [key, note] of Object.entries({ tag, grid, level, detail })) {
    if (!found(note)) return { reason: 'wall_notation_evidence_missing', issues: [{ notation: key }] };
  }
  if (tag.value !== wall.key || level.value !== wall.level || !Array.isArray(snapshot.model.gridCodes) ||
      !snapshot.model.gridCodes.includes(grid.value)) return { reason: 'wall_notation_scope_mismatch' };
  const [detailId, sheetId, ...extra] = detail.value.split('/');
  const target = detail.target;
  if (!code.test(detailId) || !code.test(sheetId ?? '') || extra.length ||
      target?.kind !== 'drawing' || !sourceIsCurrent(target) || target.id !== sheetId || target.locator !== detail.value ||
      !wall.views.some(view => view.kind === 'detail' && view.sheet === target.id && view.revision === target.revision &&
        Array.isArray(view.observations) && view.observations.some(row => row?.wall === wall.key && row.detail === target.locator))) {
    return { reason: 'wall_detail_callout_unresolved' };
  }

  if (!Array.isArray(finishes) || !Array.isArray(snapshot.finishLegend) || finishes.some(note => !found(note)) ||
      new Set(finishes.map(note => note.value)).size !== finishes.length) {
    return { reason: 'wall_finish_notation_unverified' };
  }
  const finishRefs = [];
  for (const note of finishes) {
    const entries = snapshot.finishLegend.filter(row => row?.code === note.value);
    if (entries.length !== 1 || !text(entries[0].materialCode) || !sourceIsCurrent(entries[0].source)) {
      return { reason: 'wall_finish_legend_unresolved', issues: [{ finishCode: note.value }] };
    }
    finishRefs.push({ value: note.value, source: drawingReference(note.source), materialCode: entries[0].materialCode,
      legend: drawingReference(entries[0].source) });
  }
  const result = Object.fromEntries(Object.entries({ tag, grid, level, detail }).map(([key, note]) =>
    [key, { value: note.value, source: drawingReference(note.source) }]));
  result.detail.target = drawingReference(target);
  return { ...result, finishes: finishRefs };
}
