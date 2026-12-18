import { isDeepStrictEqual } from 'node:util';
import { drawingReference } from './revit-drawing-notes.mjs';

const positive = value => Number.isFinite(value) && value > 0;
const text = value => typeof value === 'string' && value.trim().length > 0;
const rgb = /^#[0-9A-F]{6}$/;
const validColor = value => typeof value === 'string' && rgb.test(value);
const validPattern = value => text(value?.id) && ['model', 'drafting'].includes(value.target) && validColor(value.color);
const validTexture = value => text(value?.assetId) && typeof value.sha256 === 'string' && /^[0-9a-f]{64}$/.test(value.sha256) &&
  positive(value.repeatWidthMm) && positive(value.repeatHeightMm) &&
  Number.isFinite(value.rotationDeg) && value.rotationDeg >= 0 && value.rotationDeg < 360;
const validators = new Map([
  ['shadedColor', validColor],
  ['renderColor', validColor],
  ['surfacePattern', validPattern],
  ['cutPattern', validPattern],
  ['renderTexture', validTexture],
]);

export function resolveLayerAppearance(layer, material, finishes, sourceIsCurrent) {
  const required = material.requiredAppearance;
  const requested = layer.appearance ?? {};
  if (!Array.isArray(required) || !required.every(field => validators.has(field)) ||
      !requested || typeof requested !== 'object' || Array.isArray(requested)) {
    return { reason: 'wall_appearance_profile_unverified' };
  }
  const fields = new Set([...required, ...Object.keys(requested)]);
  if (fields.size && !finishes.some(ref => ref.value === layer.finishCode && ref.materialCode === material.code)) {
    return { reason: 'wall_finish_not_mapped_to_material' };
  }

  const checks = [];
  for (const field of fields) {
    const expected = Object.hasOwn(requested, field) ? requested[field] : undefined;
    if (!validators.get(field)?.(expected?.value) || !Array.isArray(expected.sources) ||
        !expected.sources.length || !expected.sources.every(sourceIsCurrent)) {
      return { reason: 'wall_appearance_evidence_missing', field };
    }
    if (!isDeepStrictEqual(material.appearance?.[field], expected.value)) {
      return { reason: 'native_wall_appearance_does_not_match', field };
    }
    checks.push({ field, value: expected.value, sources: expected.sources.map(drawingReference) });
  }
  return { checks };
}
