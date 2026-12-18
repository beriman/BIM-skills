import { readVectorPdfRegion, reviewPdfRegion } from './pdf-region-evidence.mjs';

// Explicit text formats for the pilot. Raster symbols and arbitrary graphic
// conventions need a witnessed crop and the project's own legend.
const code = /^[A-Z0-9][A-Z0-9-]{0,31}$/;
const callout = /^[A-Z0-9-]{1,12}\/[A-Z0-9][A-Z0-9-]{0,31}$/;
const formats = new Map([
  ['tag', { prefix: 'WALL', format: code }],
  ['detail', { prefix: 'DETAIL', format: callout }],
  ['section', { prefix: 'SECTION', format: callout }],
  ['detail_heading', { prefix: 'DETAIL ID', format: code }],
  ['grid', { prefix: 'GRID', format: code }],
  ['level', { prefix: 'LEVEL', format: code }],
  ['finish', { prefix: 'FINISH', format: code }],
  ['hatch', { prefix: 'HATCH', format: code }],
  ['graphics_color', { prefix: 'SHADE', format: /^#[0-9A-F]{6}$/ }],
  ['texture', { prefix: 'TEXTURE', format: code }],
]);

export function readVectorNotation(req, host) {
  const { kind, layout = 'labelled', label } = req ?? {};
  const rule = formats.get(kind);
  if (!rule) return reviewPdfRegion('unknown_notation_kind');
  if (!['labelled', 'bare', 'stacked'].includes(layout) ||
      (layout === 'stacked' && !['detail', 'section'].includes(kind)) ||
      (label !== undefined && (layout !== 'labelled' || typeof label !== 'string' ||
        !/^[A-Z][A-Z0-9 ]{0,31}$/.test(label)))) return reviewPdfRegion('unsupported_notation_layout');
  const starts = new RegExp('^' + (label ?? rule.prefix) + '(?:\\s+|$)');
  return readVectorPdfRegion(req, host, allLines => {
    const lines = allLines.filter(Boolean);
    const candidates = layout === 'labelled' ? lines.filter(line => starts.test(line)) : lines;
    const count = layout === 'stacked' ? 2 : 1;
    if (!candidates.length) return reviewPdfRegion('notation_label_not_found');
    if (candidates.length > count) return reviewPdfRegion('multiple_candidate_notations');
    if (candidates.length < count) return reviewPdfRegion('ambiguous_notation');
    const literal = candidates.join('\n');
    const value = layout === 'labelled' ? literal.replace(starts, '') : candidates.join('/');
    if (!rule.format.test(value)) return reviewPdfRegion('ambiguous_notation');
    return { status: 'candidate_for_review', kind, value, literal };
  });
}
