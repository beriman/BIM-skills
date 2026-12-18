import { isDeepStrictEqual } from 'node:util';
import { drawingReference } from './revit-drawing-notes.mjs';
import { resolveLayerAppearance } from './revit-material-appearance.mjs';

const hasText = value => typeof value === 'string' && value.trim().length > 0;
const layerFunctions = new Set(['structure', 'substrate', 'insulation', 'finish1', 'finish2', 'membrane']);
const failed = (reason, issues = []) => ({ reason, issues });
const parameterKey = ({ scope, definitionId }) => JSON.stringify([scope, definitionId]);
const evidenceRefs = sources => sources.map(drawingReference);
const nativeLayers = layers => layers.map(({ sources, materialProperties, appearance, ...layer }) => layer);

function materialPropertiesMatch(required, actual) {
  return Object.entries(required).every(([key, value]) =>
    actual && Object.hasOwn(actual, key) && actual[key] === value);
}

function valueMatchesKind(value, kind) {
  switch (kind) {
    case 'text': return hasText(value);
    case 'integer': return Number.isSafeInteger(value);
    case 'number': return Number.isFinite(value);
    case 'yes_no': return typeof value === 'boolean';
    default: return false;
  }
}

/** Resolve evidenced requirements against the native type and approved bindings. */
export function resolveWallSpecification(requirements, snapshot, nativeType, widthMm, finishes, sourceIsCurrent) {
  const { exteriorSide, layers, parameters } = requirements ?? {};
  const hasSources = sources => Array.isArray(sources) && sources.length > 0 && sources.every(sourceIsCurrent);
  if (!['left', 'right'].includes(exteriorSide?.value) || !hasSources(exteriorSide.sources)) {
    return failed('wall_orientation_evidence_missing');
  }
  if (nativeType.simpleAssembly !== true || !Array.isArray(layers) || !layers.length ||
      !Array.isArray(snapshot.materials) || !Array.isArray(nativeType.layers)) {
    return failed('wall_layer_requirements_missing_or_unsupported');
  }

  const resolvedLayers = [];
  for (const [index, layer] of layers.entries()) {
    if (!layerFunctions.has(layer?.function) || !hasText(layer.materialCode) ||
        !Number.isFinite(layer.thicknessMm) || (layer.function === 'membrane'
          ? layer.thicknessMm !== 0 : layer.thicknessMm <= 0) || !hasSources(layer.sources) ||
        !layer.materialProperties || typeof layer.materialProperties !== 'object' || Array.isArray(layer.materialProperties) ||
        Object.values(layer.materialProperties).some(value => !hasText(value) &&
          !Number.isFinite(value) && typeof value !== 'boolean')) {
      return failed('wall_layer_evidence_missing', [{ index }]);
    }
    const materials = snapshot.materials.filter(material => material?.code === layer.materialCode);
    if (materials.length !== 1 || !hasText(materials[0].uniqueId)) {
      return failed('wall_material_unverified', [{ index, materialCode: layer.materialCode }]);
    }
    if (!materialPropertiesMatch(layer.materialProperties, materials[0].properties)) {
      return failed('native_wall_material_properties_do_not_match', [{ index, materialCode: layer.materialCode }]);
    }
    const appearance = resolveLayerAppearance(layer, materials[0], finishes, sourceIsCurrent);
    if (appearance.reason) return failed(appearance.reason, [{ index, field: appearance.field }]);
    resolvedLayers.push({ function: layer.function, thicknessMm: layer.thicknessMm,
      materialId: materials[0].uniqueId, materialProperties: { ...layer.materialProperties }, sources: evidenceRefs(layer.sources),
      appearance: appearance.checks });
  }
  const totalMm = resolvedLayers.reduce((total, layer) => total + layer.thicknessMm, 0);
  if (Number(totalMm.toPrecision(12)) !== widthMm ||
      !isDeepStrictEqual(nativeLayers(resolvedLayers), nativeType.layers)) {
    return failed('native_wall_layers_do_not_match');
  }

  const requiredKeys = snapshot.requiredParameterKeys;
  if (!Array.isArray(requiredKeys) || !requiredKeys.every(hasText) ||
      !Array.isArray(snapshot.parameterBindings) || !Array.isArray(parameters)) {
    return failed('wall_parameter_profile_or_requirements_missing');
  }
  if (parameters.some(row => !hasText(row?.key)) || new Set(parameters.map(row => row.key)).size !== parameters.length) {
    return failed('wall_parameter_keys_missing_or_conflicting');
  }
  const missingKeys = requiredKeys.filter(key => !parameters.some(row => row.key === key));
  if (missingKeys.length) return failed('wall_required_parameter_missing', missingKeys.map(key => ({ key })));

  const resolvedParameters = [];
  const identities = new Set();
  for (const row of parameters) {
    const bindings = snapshot.parameterBindings.filter(binding => binding?.key === row.key);
    const binding = bindings[0];
    if (bindings.length !== 1 || !hasText(binding.definitionId) || !['type', 'instance'].includes(binding.scope) ||
        (binding.scope === 'instance' && binding.writable !== true) ||
        !valueMatchesKind(row.value, binding.kind) || !Object.hasOwn(row, 'unit') ||
        !Object.hasOwn(binding, 'unit') || (binding.unit !== null && !hasText(binding.unit)) ||
        row.unit !== binding.unit || !hasSources(row.sources)) {
      return failed('wall_parameter_binding_or_evidence_unverified', [{ key: row.key }]);
    }
    const { definitionId, scope, kind, unit } = binding;
    const parameter = { definitionId, scope, kind, unit, value: row.value };
    const identity = parameterKey(parameter);
    if (identities.has(identity)) return failed('wall_parameter_keys_missing_or_conflicting', [{ key: row.key }]);
    identities.add(identity);
    if (scope === 'type' && !matchesParameter(parameter, nativeType.parameters)) {
      return failed('native_type_parameter_does_not_match', [{ key: row.key }]);
    }
    resolvedParameters.push({ ...parameter, key: row.key, sources: evidenceRefs(row.sources) });
  }
  return { exteriorSide: { value: exteriorSide.value, sources: evidenceRefs(exteriorSide.sources) },
    layers: resolvedLayers, parameters: resolvedParameters };
}

function matchesParameter(expected, candidates) {
  if (!Array.isArray(candidates)) return false;
  const { scope, definitionId, kind, unit, value } = expected;
  const hits = candidates.filter(item => item?.scope === scope && item.definitionId === definitionId);
  return hits.length === 1 && hits[0].kind === kind && hits[0].unit === unit && hits[0].value === value;
}

/** Compare normalized native readback before committing or reusing a wall. */
export function reviewRevitWallReadback(operation, actual) {
  const issues = [];
  if (!hasText(actual?.uniqueId) || actual.key !== operation.key) issues.push({ field: 'identity' });
  if (actual?.structural !== operation.structural || !isDeepStrictEqual(actual?.geometry, operation.geometry)) {
    issues.push({ field: 'geometry' });
  }
  const checks = operation.specificationChecks;
  if (actual?.exteriorSide !== checks.exteriorSide.value) issues.push({ field: 'exteriorSide' });
  if (!isDeepStrictEqual(actual?.layers, nativeLayers(checks.layers))) {
    issues.push({ field: 'layers' });
  }
  const materials = Array.isArray(actual?.materials) ? actual.materials : [];
  for (const [index, layer] of checks.layers.entries()) {
    const hits = materials.filter(material => material?.uniqueId === layer.materialId);
    if (hits.length !== 1 || !materialPropertiesMatch(layer.materialProperties, hits[0].properties)) {
      issues.push({ field: 'materialProperties', index });
      continue;
    }
    for (const appearance of layer.appearance) {
      if (!isDeepStrictEqual(hits[0].appearance?.[appearance.field], appearance.value)) {
        issues.push({ field: 'materialAppearance', index, property: appearance.field });
      }
    }
  }
  for (const parameter of checks.parameters) {
    if (!matchesParameter(parameter, actual?.parameters)) issues.push({ field: 'parameters', key: parameter.key });
  }
  return { status: issues.length ? 'qa_failed' : 'qa_passed', issues };
}
