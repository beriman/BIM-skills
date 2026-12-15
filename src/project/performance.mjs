import { date, issue, list, nonnegative, positive, rounded, text } from './common.mjs';

// The EPD factor is per one declared unit. A single run never adds unlike life-cycle modules.
const moduleName = value => text(value) && /^(A1-A3|A[1-5]|B[1-7]|C[1-4]|D)$/.test(value);
const units = new Set(['m', 'm2', 'm3', 'kg', 'unit']);
const display = value => rounded(value) || value;

function quantity(element, unit, density) {
  switch (unit) {
    case 'm': return element.length_m;
    case 'm2': return element.area_m2;
    case 'm3': return element.volume_m3;
    case 'kg': return positive(element.volume_m3) ? element.volume_m3 * density : null;
    case 'unit': return 1;
  }
}

function carbonRows(carbon, ctx, available, result) {
  const { issues, rows } = result;
  const firstIssue = issues.length;
  if (!moduleName(carbon?.module) || !text(carbon?.boundary) || !list(carbon?.entries).length) {
    issues.push(issue('carbon_scope_missing', '6D', 'Tetapkan satu modul, batas material dan daftar produk yang akan dihitung.'));
    return;
  }
  result.boundary = carbon.boundary;
  result.module = carbon.module;

  const elements = new Map();
  for (const element of list(ctx.elements)) {
    if (!text(element?.id) || elements.has(element.id)) {
      issues.push(issue('carbon_element_invalid', element?.id, 'Periksa identitas elemen model yang kosong atau ganda.'));
    } else elements.set(element.id, element);
  }
  if (!elements.size) {
    issues.push(issue('carbon_model_empty', '6D', 'Tetapkan elemen dalam lingkup perhitungan karbon.'));
    return;
  }

  const seen = new Set();
  const factors = new Map();
  let total = 0;
  for (const [index, entry] of carbon.entries.entries()) {
    const ref = 'EPD-' + (index + 1);
    const before = issues.length;
    if (!text(entry?.product) || !list(entry?.elementIds).length || !available(entry?.source)) {
      issues.push(issue('epd_missing', ref, 'Lengkapi produk, ID elemen dan rujukan EPD yang berlaku.'));
      continue;
    }
    const { elementIds, product, source, validFrom, validUntil, module, kgCO2ePerUnit } = entry;
    const unit = entry.unit === 'm³' ? 'm3' : entry.unit === 'm²' ? 'm2' : entry.unit;
    if (!date(validFrom) || !date(validUntil) || validFrom > ctx.project.asOf || validUntil < ctx.project.asOf) {
      issues.push(issue('epd_out_of_date', ref, 'Cocokkan masa berlaku EPD dengan tanggal data proyek.'));
    }
    if (module !== carbon.module) {
      issues.push(issue('epd_module_mismatch', ref, 'Gunakan faktor untuk modul yang sama. Hitung modul lain secara terpisah.'));
    }
    if (!units.has(unit) || !Number.isFinite(kgCO2ePerUnit)) {
      issues.push(issue('epd_factor_invalid', ref, 'Periksa nilai GWP per satuan deklarasi m, m2, m3, kg atau unit.'));
    }
    const densityKgM3 = unit === 'kg' ? entry.densityKgM3 : null;
    const densitySource = unit === 'kg' ? entry.densitySource : null;
    if (unit === 'kg' && (!positive(densityKgM3) || !available(densitySource))) {
      issues.push(issue('epd_density_missing', ref, 'Konfirmasi massa jenis produk dalam kg/m³ dan sumbernya sebelum konversi ke kg.'));
    }
    if (issues.length !== before) continue;

    // A second register key pointing to the same EPD entry does not define
    // a second factor for the product. Different evidence locations can.
    const evidence = ctx.source(source);
    const key = JSON.stringify([evidence.id ?? source, evidence.revision, evidence.locator, product]);
    const definition = JSON.stringify([validFrom, validUntil, unit, kgCO2ePerUnit, densityKgM3, densitySource]);
    if (factors.has(key) && factors.get(key) !== definition) {
      issues.push(issue('epd_factor_conflict', ref, 'Samakan faktor, satuan, masa berlaku dan konversi untuk produk dan EPD yang sama.'));
      continue;
    }
    factors.set(key, definition);
    for (const elementId of elementIds) {
      const element = elements.get(elementId);
      if (!element || seen.has(elementId)) {
        issues.push(issue('carbon_mapping_invalid', text(elementId) ? elementId : ref,
          'Gunakan tepat satu produk per elemen yang dikenal dalam lingkup ini.'));
        continue;
      }
      seen.add(elementId);
      const value = quantity(element, unit, densityKgM3);
      if (!positive(value)) {
        issues.push(issue('carbon_measure_missing', elementId, 'Lengkapi kuantitas positif sesuai satuan produk atau periksa konversi.'));
        continue;
      }
      const gwp = value * kgCO2ePerUnit;
      if (!Number.isFinite(gwp) || (gwp === 0 && kgCO2ePerUnit !== 0)) {
        issues.push(issue('carbon_value_out_of_range', elementId, 'Periksa besaran kuantitas dan faktor GWP.'));
        continue;
      }
      total += gwp;
      rows.push({ elementId, product, source, validFrom, validUntil, module, unit, quantity: display(value),
        kgCO2ePerUnit, densityKgM3, densitySource, kgCO2e: display(gwp) });
    }
  }
  for (const id of elements.keys()) {
    if (!seen.has(id)) issues.push(issue('carbon_unmapped', id, 'Tautkan elemen ke produk dan EPD untuk modul yang diperiksa.'));
  }
  if (!Number.isFinite(total)) {
    issues.push(issue('carbon_total_out_of_range', '6D', 'Periksa rentang nilai GWP sebelum menjumlahkan.'));
  }
  if (issues.length === firstIssue) result.totalKgCO2e = display(total);
}

// Inclusive dates allow calendar and fiscal years, including an intervening leap day.
function annualPeriod(start, end) {
  if (!date(start) || !date(end)) return false;
  const lastDay = new Date(start);
  lastDay.setUTCFullYear(lastDay.getUTCFullYear() + 1);
  lastDay.setUTCDate(lastDay.getUTCDate() - 1);
  return lastDay.toISOString().slice(0, 10) === end;
}

function annualEnergy(input, asOf, available, issues) {
  const { method, basis, boundary, start, end, source, areaSource, energyKwh, areaM2 } = input ?? {};
  const before = issues.length;
  if (!['measured', 'modelled'].includes(method) || !['site', 'source'].includes(basis) || !text(boundary)) {
    issues.push(issue('energy_boundary_missing', '6D', 'Konfirmasi metode, basis energi dan batas area yang dilayani.'));
  }
  if (!available(source) || !available(areaSource)) {
    issues.push(issue('energy_evidence_missing', '6D', 'Sertakan bukti energi dan luas lantai acuan pada lingkup yang sama.'));
  }
  if (!annualPeriod(start, end) || (method === 'measured' && end > asOf)) {
    issues.push(issue('energy_period_invalid', '6D', 'Gunakan satu tahun penuh. Data terukur harus berakhir paling lambat pada tanggal data.'));
  }
  if (!nonnegative(energyKwh) || !positive(areaM2) || !Number.isFinite(energyKwh / areaM2) ||
      (energyKwh > 0 && energyKwh / areaM2 === 0)) {
    issues.push(issue('energy_value_invalid', '6D', 'Periksa konsumsi tahunan dalam kWh dan luas lantai acuan positif dalam m².'));
  }
  if (issues.length !== before) return null;
  return { method, basis, boundary, start, end, source, areaSource, energyKwh, areaM2,
    euiKwhM2Year: display(energyKwh / areaM2) };
}

export function evaluatePerformance(config, ctx) {
  const result = { issues: [], purpose: null, requirementSource: null, boundary: null, module: null,
    rows: [], totalKgCO2e: null, energy: null };
  const available = key => text(key) && typeof ctx?.source === 'function' && Boolean(ctx.source(key));
  const { project } = ctx ?? {};
  const { purpose, requirementSource } = config ?? {};
  if (!date(project?.asOf) || !text(purpose) || ![project.eir, project.bep].includes(requirementSource) ||
      !available(requirementSource)) {
    result.issues.push(issue('performance_profile_missing', '6D', 'Konfirmasi tanggal data, tujuan 6D serta rujukan EIR atau BEP yang berlaku.'));
    return result;
  }
  if (!text(config.modelRevision) || config.modelRevision !== ctx.model?.revision) {
    result.issues.push(issue('performance_model_mismatch', '6D', 'Cocokkan revisi model dengan versi yang dipakai dalam studi kinerja.'));
    return result;
  }
  result.purpose = purpose;
  result.requirementSource = requirementSource;
  if (!Object.hasOwn(config, 'carbon') && !Object.hasOwn(config, 'energy')) {
    result.issues.push(issue('performance_metric_missing', '6D', 'Tetapkan lingkup karbon material, energi tahunan atau keduanya.'));
  }
  if (Object.hasOwn(config, 'carbon')) carbonRows(config.carbon, ctx, available, result);
  if (Object.hasOwn(config, 'energy')) result.energy = annualEnergy(config.energy, project.asOf, available, result.issues);
  return result;
}
