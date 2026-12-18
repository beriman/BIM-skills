import { readVectorPdfRegion, reviewPdfRegion } from './pdf-region-evidence.mjs';

export function readVectorDimension(req, host) {
  const { tag, decimal } = req ?? {};
  if (!/^[A-Za-z0-9 -]{2,40}$/.test(tag ?? '') || !['.', ','].includes(decimal)) {
    return reviewPdfRegion('incomplete_crop_binding_or_unit_convention');
  }
  return readVectorPdfRegion(req, host, lines => {
    const escaped = tag.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
    const mark = decimal === '.' ? '\\.' : ',';
    const label = new RegExp('^' + escaped + '\\s+([+-]?\\d+(?:' + mark + '\\d+)?)\\s+(mm|cm|m)$');
    const candidates = lines.filter(line => line === tag || line.startsWith(tag + ' '));
    if (candidates.length !== 1) {
      return reviewPdfRegion(candidates.length ? 'multiple_candidate_dimensions' : 'dimension_label_not_found');
    }
    const match = candidates[0].match(label);
    if (!match) return reviewPdfRegion('ambiguous_number_or_missing_unit');
    const value = Number(match[1].replace(decimal, '.'));
    if (!Number.isFinite(value)) return reviewPdfRegion('unsupported_number');
    return { status: 'candidate_for_review', value, unit: match[2], literal: candidates[0] };
  });
}
