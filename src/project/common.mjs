// Shared checks for local project drafts. Dates represent whole calendar days, UTC.
export const text = value => typeof value === 'string' && value.length > 0 &&
  value.trim() === value && !/[\p{Cc}\uFFFE\uFFFF]/u.test(value);
export function date(value) {
  if (!text(value) || !/^\d{4}-\d\d-\d\d$/.test(value) || value.startsWith('0000')) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}
export const list = value => Array.isArray(value) ? value : [];
export const unique = items => new Set(items).size === items.length;
export const nonnegative = value => Number.isFinite(value) && value >= 0;
export const positive = value => Number.isFinite(value) && value > 0;
export const daysBetween = (start, end) => (Date.parse(end) - Date.parse(start)) / 86400000;
export const rounded = (number, decimals = 9) => Number(number.toFixed(decimals));
export const issue = (code, id, message) => ({ code, id: text(id) ? id : '—', message });
