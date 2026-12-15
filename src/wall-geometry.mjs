// All products use the same XY centreline, millimetres and right-handed, Z-up frame.
export const scaleToMm = Object.freeze({ mm: 1, cm: 10, m: 1000 });
export const hasUnit = unit => typeof unit === 'string' && Object.hasOwn(scaleToMm, unit);
export const mm = (value, unit) => Number((value * scaleToMm[unit]).toPrecision(12));

const label = value => typeof value === 'string' && value.trim() && !/[\p{Cc}\uFFFE\uFFFF]/u.test(value);
const point = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);

export function wallIntent({ wall, frame, type, start, end, width, base, top, units }, is3D) {
  if (![wall, frame, type].every(label) || !hasUnit(units) || !point(start) || !point(end) ||
      !Number.isFinite(width) || width <= 0) return null;
  const convert = n => mm(n, units);
  start = start.map(convert);
  end = end.map(convert);
  width = convert(width);
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length <= 0 || !(width > 0)) return null;

  // Offset half the thickness along the left normal, preserving counterclockwise winding.
  const nx = -dy / length * width / 2, ny = dx / length * width / 2;
  const offset = ([x, y], sign) => [x + sign * nx, y + sign * ny];
  const footprint = [offset(start, -1), offset(end, -1), offset(end, 1), offset(start, 1)];
  if (!footprint.every(point) || new Set(footprint.map(p => p.join(','))).size !== 4) return null;
  const intent = { wall, frame, units: 'mm', start, end, type, width, length, footprint,
    exclusions: ['openings', 'joins', 'other elements'] };
  if (!is3D) return intent;
  if (!Number.isFinite(base) || !Number.isFinite(top)) return null;
  base = convert(base);
  top = convert(top);
  const height = top - base;
  return Number.isFinite(height) && height > 0 ? { ...intent, base, top, height } : null;
}
