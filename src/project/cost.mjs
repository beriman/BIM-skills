import { date, daysBetween, issue, list, nonnegative, positive, rounded, text, unique } from './common.mjs';

const units = new Map([['length_m', 'm'], ['area_m2', 'm²'], ['volume_m3', 'm³'], ['count', 'unit']]);
const label = value => text(value) ? value : null;
const canonicalUnit = unit => unit === 'm2' ? 'm²' : unit === 'm3' ? 'm³' : label(unit);
const amount = (value, decimals = 9) => nonnegative(value) && value <= Number.MAX_SAFE_INTEGER &&
  rounded(value, decimals) === value;
const precision = digits => Number.isInteger(digits) && digits >= 0 && digits <= 6;

// Scale the shortest decimal spelling. A shift of -2 turns a percentage into an exact fraction.
function fraction(value, digits) {
  const [coefficient, exponent] = value.toExponential().split('e');
  const raw = coefficient.replace('.', '');
  const shift = digits + Number(exponent) + 1 - raw.length;
  return shift >= 0 ? [BigInt(raw) * 10n ** BigInt(shift), 1n] : [BigInt(raw), 10n ** BigInt(-shift)];
}

// Quantities and rates use up to nine decimals. All operands are nonnegative.
function fixed(value, digits = 9) {
  const [numerator, divisor] = fraction(value, digits);
  return (numerator + divisor / 2n) / divisor;
}
const decimal = (value, digits = 9) => Number(String(value) + 'e-' + digits);
function safeMoney(minor, digits) {
  const absolute = minor < 0n ? -minor : minor;
  return absolute <= BigInt(Number.MAX_SAFE_INTEGER) && fixed(decimal(absolute, digits), digits) === absolute;
}

function price(parts, rate, digits) {
  const divisor = 10n ** BigInt(18 - digits);
  const factor = fixed(rate);
  let total = 0n, distributed = 0n;
  for (const part of parts) {
    const product = part.quantity * factor;
    part.minor = product / divisor;
    part.remainder = product % divisor;
    distributed += part.minor;
    total += product;
  }
  const minor = (total + divisor / 2n) / divisor;
  // Largest remainders first, breaking equal shares by ID, independent of input order.
  const ranked = [...parts].sort((a, b) => Number(b.remainder - a.remainder) ||
    (a.elementId < b.elementId ? -1 : a.elementId > b.elementId ? 1 : 0));
  for (let i = 0; distributed < minor; i++, distributed++) ranked[i].minor++;
  return minor;
}

function minorByElement(cost, digits) {
  if (!precision(digits)) return null;
  const groups = new Map();
  for (const { elementId, itemId, estimate } of cost.allocations) {
    if (!amount(estimate, digits)) return null;
    const group = groups.get(elementId) ?? { estimate: 0n, ids: [] };
    group.estimate += fixed(estimate, digits);
    group.ids.push(itemId);
    groups.set(elementId, group);
  }
  for (const group of groups.values()) if (!safeMoney(group.estimate, digits)) return null;
  return groups;
}

export function costByElement(cost, digits) {
  const groups = minorByElement(cost, digits);
  if (!groups) return null;
  for (const group of groups.values()) group.estimate = decimal(group.estimate, digits);
  return groups;
}

function addWeight(groups, minor, numerator, divisor) {
  if (minor === 0n || numerator === 0n) return;
  groups.set(divisor, (groups.get(divisor) ?? 0n) + minor * numerator);
}

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

// Combine equal durations first, then use a common denominator. Round once for the whole project.
function totalWeighted(groups) {
  let numerator = 0n, divisor = 1n;
  for (const [duration, subtotal] of groups) {
    if (subtotal % duration === 0n) {
      numerator += subtotal / duration * divisor;
      continue;
    }
    const common = gcd(divisor, duration);
    numerator = numerator * (duration / common) + subtotal * (divisor / common);
    divisor *= duration / common;
  }
  return (numerator + divisor / 2n) / divisor;
}

export function valueProgress(cost, schedule, digits) {
  const amounts = minorByElement(cost, digits);
  if (!amounts) return null;
  const plan = new Map(), actual = new Map();
  let known = true;
  for (const row of schedule.rows) {
    let subtotal = 0n, priced = false;
    for (const id of row.elementIds) {
      const group = amounts.get(id);
      if (!group) continue;
      priced = true;
      subtotal += group.estimate;
      amounts.delete(id);
    }
    if (!priced) continue;
    // The 4D display percentage is rounded. Use the inclusive calendar days for financial weights.
    const elapsed = Math.min(row.durationDays, Math.max(0, daysBetween(row.start, schedule.asOf) + 1));
    addWeight(plan, subtotal, BigInt(elapsed), BigInt(row.durationDays));
    if (row.actualPct == null) known = false;
    else addWeight(actual, subtotal, ...fraction(row.actualPct, -2));
  }
  if (amounts.size) return null;
  const planned = totalWeighted(plan);
  if (!safeMoney(planned, digits)) return null;
  const result = { currency: cost.totals.currency, planned: decimal(planned, digits), recorded: null, delta: null };
  if (!known) return result;
  const recorded = totalWeighted(actual), delta = recorded - planned;
  if (!safeMoney(recorded, digits) || !safeMoney(delta, digits)) return null;
  result.recorded = decimal(recorded, digits);
  result.delta = decimal(delta, digits);
  return result;
}

export function evaluateCost(config, ctx) {
  const issues = [], rows = [], allocations = [], exclusions = [];
  const { currency, moneyDecimals, measurementSource, boqSource } = config ?? {};
  const asOf = ctx?.project?.asOf;
  const elements = list(ctx?.elements);
  const model = new Map(elements.map(e => [e?.id, e]));
  const items = list(config?.items);
  const validSource = key => text(key) && typeof ctx?.source === 'function' && Boolean(ctx.source(key));
  const add = (code, message, id = '5D') => issues.push(issue(code, id, message));
  const blocked = () => ({ issues, rows, exclusions, allocations: [], totals: null });

  if (!text(config?.modelRevision) || config.modelRevision !== ctx?.model?.revision ||
      !model.size || model.size !== elements.length || !elements.every(e => text(e?.id))) {
    add('invalid_cost_model', 'Periksa revisi model, daftar elemen dan keunikan ID sebelum mengukur.');
  }
  if (!date(asOf) || !text(currency) || !/^[A-Z]{3}$/.test(currency) || !precision(moneyDecimals)) {
    add('invalid_cost_basis', 'Isi tanggal data, kode mata uang tiga huruf dan presisi uang 0–6 desimal.');
  }
  if (!validSource(boqSource)) add('invalid_boq_source', 'Konfirmasi sumber dan revisi BoQ yang berlaku.');
  if (!validSource(measurementSource)) add('invalid_measurement_source', 'Konfirmasi sumber aturan ukur yang berlaku.');
  if (!items.length) add('missing_cost_items', 'Isi daftar item BoQ dan pemetaan elemen.');
  if (issues.length) return blocked();

  const covered = new Set(), excluded = new Set();
  const itemCodes = new Map(), assignments = new Map();
  const counts = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  const chargeKey = (scope, id) => JSON.stringify([scope, id]);
  for (const item of items) {
    if (text(item?.id)) counts(itemCodes, item.id);
    if (!text(item?.scope)) continue;
    for (const id of list(item.elementIds)) {
      if (text(id)) {
        counts(assignments, chargeKey(item.scope, id));
        covered.add(id);
      }
    }
  }
  if (config.exclusions !== undefined && !Array.isArray(config.exclusions)) {
    add('invalid_cost_exclusion', 'Susun pengecualian sebagai daftar elemen dengan alasan dan sumber.');
  }
  for (const entry of list(config.exclusions)) {
    const id = entry?.elementId;
    if (!model.has(id) || covered.has(id) || excluded.has(id) || !text(entry.reason) || !validSource(entry.source)) {
      add('invalid_cost_exclusion', 'Periksa elemen, duplikasi, alasan dan sumber pengecualian dari BoQ.', id);
    } else {
      excluded.add(id);
      exclusions.push({ elementId: id, reason: entry.reason, source: entry.source });
    }
  }
  for (const id of model.keys()) {
    if (!covered.has(id) && !excluded.has(id)) {
      add('unmapped_cost_element', 'Petakan elemen ke item BoQ atau catat alasan dan sumber pengecualian.', id);
    }
  }

  let totalEstimate = 0n, totalContract = 0n;
  for (const [index, raw] of items.entries()) {
    const item = raw ?? {};
    const id = label(item.id) ?? 'Baris ' + (index + 1);
    const before = issues.length;
    const { rule, rate, scope, quantity, tolerance, contractValue } = item;
    const unit = canonicalUnit(item.unit);
    const ids = list(item.elementIds);
    if (![item.id, item.title, scope].every(text) || itemCodes.get(id) !== 1) {
      add('invalid_cost_item', 'Isi kode BoQ unik, judul dan lingkup penagihan.', id);
    }
    const mapped = ids.length && ids.every(key => model.has(key)) && unique(ids);
    if (!mapped) add('invalid_cost_mapping', 'Cocokkan ID elemen ke model tanpa pengulangan dalam item.', id);
    else if (text(scope) && ids.some(key => assignments.get(chargeKey(scope, key)) > 1)) {
      add('duplicate_cost_scope', 'Satu elemen dihitung berulang dalam lingkup yang sama. Periksa pemetaan BoQ.', id);
    }
    const compatible = units.has(rule) && units.get(rule) === unit;
    if (!compatible) add('invalid_measurement_unit', 'Samakan aturan ukur, unit model dan unit BoQ.', id);
    const boqValid = amount(quantity) && amount(tolerance) && (rule !== 'count' || Number.isInteger(quantity));
    if (!boqValid) add('invalid_boq_quantity', 'Isi kuantitas dan toleransi absolut nonnegatif sesuai unit BoQ.', id);
    const contractValid = amount(contractValue, moneyDecimals);
    if (!contractValid) add('invalid_contract_value', 'Periksa nilai kontrak dan presisi mata uang.', id);
    const rateValid = validSource(rate?.source) && unit && canonicalUnit(rate.unit) === unit && rate.currency === currency &&
      amount(rate.value) && date(rate.asOf) && rate.asOf <= asOf;
    if (!rateValid) add('invalid_cost_rate', 'Periksa sumber tarif, unit, mata uang, nilai dan tanggal hingga tanggal data.', id);

    const row = {
      id, title: label(item.title), scope: label(scope), rule: label(rule), unit,
      elementIds: ids.filter(text), modelQuantity: null, boqQuantity: boqValid ? quantity : null,
      delta: null, tolerance: boqValid ? tolerance : null, rate: rateValid ? rate.value : null,
      rateDate: rateValid ? rate.asOf : null, rateSource: label(rate?.source), measurementSource, boqSource,
      currency, contractValue: contractValid ? contractValue : null, estimate: null, variance: null,
    };
    rows.push(row);
    if (!mapped || !compatible) continue;
    const parts = [];
    let measured = 0n;
    for (const elementId of ids) {
      const value = rule === 'count' ? 1 : model.get(elementId)[rule];
      if (!positive(value) || value > Number.MAX_SAFE_INTEGER || fixed(value) === 0n) {
        add('missing_cost_measure', 'Konfirmasi ukuran ' + rule + ' pada elemen ' + elementId + '.', id);
      } else {
        const measure = fixed(value);
        measured += measure;
        parts.push({ elementId, quantity: measure });
      }
    }
    if (parts.length !== ids.length) continue;
    if (decimal(measured) > Number.MAX_SAFE_INTEGER) {
      add('cost_out_of_range', 'Kuantitas di luar jangkauan. Periksa satuan dan ukuran.', id);
      continue;
    }
    row.modelQuantity = decimal(measured);
    if (boqValid) {
      const delta = measured - fixed(quantity);
      row.delta = decimal(delta);
      if ((delta < 0n ? -delta : delta) > fixed(tolerance)) {
        add('boq_quantity_mismatch', 'Selisih ' + row.delta + ' ' + unit + ' melampaui toleransi ' + tolerance +
          '. Minta QS mencocokkan cakupan, revisi dan dasar ukur sebelum memakai estimasi.', id);
      }
    }
    if (issues.length !== before) continue;
    const estimate = price(parts, rate.value, moneyDecimals);
    const contract = fixed(contractValue, moneyDecimals);
    if (![estimate, contract, estimate - contract].every(n => safeMoney(n, moneyDecimals)) ||
        !parts.every(p => safeMoney(p.minor, moneyDecimals))) {
      add('cost_out_of_range', 'Periksa besaran tarif, kuantitas dan presisi uang sebelum menghitung biaya.', id);
      continue;
    }
    totalEstimate += estimate;
    totalContract += contract;
    row.estimate = decimal(estimate, moneyDecimals);
    row.variance = decimal(estimate - contract, moneyDecimals);
    for (const part of parts) {
      allocations.push({ itemId: id, elementId: part.elementId, quantity: decimal(part.quantity), unit,
        currency, estimate: decimal(part.minor, moneyDecimals) });
    }
  }
  if (issues.length) return blocked();
  if (![totalEstimate, totalContract, totalEstimate - totalContract].every(n => safeMoney(n, moneyDecimals))) {
    add('cost_out_of_range', 'Total biaya di luar presisi yang aman. Periksa nilai dan satuan tiap item.');
    return blocked();
  }
  return { issues, rows, exclusions, allocations, totals: { currency, estimate: decimal(totalEstimate, moneyDecimals),
    contractValue: decimal(totalContract, moneyDecimals), variance: decimal(totalEstimate - totalContract, moneyDecimals) } };
}
