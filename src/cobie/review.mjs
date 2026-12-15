import { validateLegacy } from './legacy.mjs';
import { keyFields, listFields } from './relations.mjs';
import { headers, finding, missing, numeric, realFields, rowOf, populated } from './schema.mjs';
import { timeValue, validateV3 } from './validate.mjs';
import { compileProject } from './project.mjs';
import { parseGrids } from './input.mjs';

const label = val => missing(val) ? null : String(val);
const split = val => label(val)?.split(',').map(v => v.trim()) ?? [];
const key = (sheet, row) => JSON.stringify((keyFields[sheet] ?? []).map(field => row[field]));
const named = rows => new Map((rows ?? []).filter(populated).map(row => [row.Name, row]));

function same(sheet, field, a, b) {
  if (missing(a) || missing(b)) return missing(a) && missing(b);
  if (listFields.includes(sheet + '.' + field)) return JSON.stringify(split(a).sort()) === JSON.stringify(split(b).sort());
  if (realFields.has(field) && numeric(a) && numeric(b)) return Number(a) === Number(b);
  return String(a) === String(b);
}

// Compare by business key, never by the spreadsheet sort order or local row number.
export function reconcile(tables, expected) {
  const issues = [];
  for (const sheet of Object.keys(headers)) {
    if (sheet === 'PickList') continue;
    const reference = new Map(expected[sheet].map(row => [key(sheet, row), row]));
    for (const [index, row] of (tables[sheet] ?? []).entries()) {
      if (!populated(row)) continue;
      const id = key(sheet, row);
      const target = reference.get(id);
      if (!target) {
        issues.push(finding('unplanned_row', sheet, index + 2, 'Name', 'Baris ini tidak memiliki pasangan pada lingkup proyek yang diperiksa.'));
        continue;
      }
      reference.delete(id);
      for (const field of headers[sheet]) {
        if (!same(sheet, field, row[field], target[field])) {
          issues.push(finding('project_mismatch', sheet, rowOf(sheet, index, field), field,
            'Nilai berbeda dari profil dan bukti 7D. Periksa revisi serta pemetaan sebelum impor.'));
        }
      }
    }
    for (const row of reference.values()) {
      const ref = (keyFields[sheet] ?? []).map(k => row[k]).join(' / ');
      issues.push(finding('project_row_missing', sheet, 1, sheet === 'Instruction' ? 'Title' : 'Name',
        'Lengkapi baris yang tercantum pada proyek' + (ref ? ' · ' + ref : '') + '.'));
    }
  }
  return issues;
}

function indexBy(entries, ids) {
  const groups = new Map();
  for (const row of entries ?? []) {
    if (!populated(row)) continue;
    for (const id of ids(row)) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(row);
    }
  }
  return groups;
}

export function assetSummary(tables, version, issues = []) {
  const invalid = new Map();
  for (const issue of issues) {
    if (!invalid.has(issue.table)) invalid.set(issue.table, new Set());
    invalid.get(issue.table).add(issue.row);
  }
  // Show component identity for diagnosis. Do not assign an unverified date to a different unit.
  const usable = sheet => (tables[sheet] ?? []).filter((_, i) => !invalid.get(sheet)?.has(i+2));
  const legacy = version === '2.4';
  const spaces = named(tables.Space);
  const systems = indexBy(tables.System, row => split(legacy ? row.ComponentNames : row['Component.Name']));
  const targets = row => {
    const table = legacy ? row.SheetName : row.Table;
    const id = legacy ? row.RowName : row['Table.Name'];
    return [JSON.stringify([table, id])];
  };
  const docs = indexBy(tables.Document, targets);
  const jobs = indexBy(tables.Job, row => legacy ? [JSON.stringify(['Type', row.TypeName])] : targets(row));
  const attributes = indexBy(usable('Attribute'), targets);
  const byJob = indexBy(tables.Job, row => [row.Name]);
  const events = indexBy(usable('Event'), row => {
    if (row.Table !== 'Job') return targets(row);
    const job = byJob.get(row['Job.Name']);
    return job?.length === 1 && row['Table.Name'] === row['Job.Name'] ? targets(job[0]) : [];
  });
  return (tables.Component ?? []).filter(populated).map(row => {
    const id = label(row.Name), type = label(legacy ? row.TypeName : row['Type.Name']);
    const room = label(legacy ? row.Space : row['Space.Name']);
    const level = [...new Set(split(room).map(key => {
      const space = spaces.get(key);
      return label(legacy ? space?.FloorName : space?.['Level.Name']);
    }).filter(Boolean))].join(', ') || null;
    const comp = JSON.stringify(['Component', id]), product = JSON.stringify(['Type', type]);
    const related = index => [...new Set([...(index.get(comp) ?? []), ...(index.get(product) ?? [])].map(r => label(r.Name)).filter(Boolean))];
    const next = [comp, product].flatMap(key => events.get(key) ?? [])
      .filter(e => e.Category === 'Planned' && !missing(e.StartDate)).map(e => e.StartDate)
      .sort((a,b) => timeValue(a) - timeValue(b));
    const warranty = (attributes.get(comp) ?? []).find(r => r.Name === 'WarrantyEndDate');
    return { id, elementId:label(row.ExtIdentifier), assetIdentifier:label(row.AssetIdentifier), tagNumber:label(row.TagNumber),
      type, room, level,
      systems:(systems.get(id) ?? []).map(r => label(r.Name)).filter(Boolean), serial:label(row.SerialNumber),
      installedOn:label(row.InstallationDate), warrantyStart:label(row.WarrantyStartDate), warrantyEnd:label(warranty?.Value),
      jobs:related(jobs), nextServiceOn:label(next[0]), documents:related(docs) };
  });
}

export async function reviewExchange({ grids, projectInput, version, source, modelFolder }) {
  const issues = [];
  const append = entries => { for (const item of entries) issues.push(item); };
  let compiled = null, compared = false, tables, edition = version ?? '3';
  if (!['3','2.4'].includes(edition)) throw new Error('Pilih versi 3 atau 2.4 dalam bentuk teks.');
  if (grids) {
    const parsed = parseGrids(grids, version);
    tables = parsed.tables;
    edition = parsed.version;
    append(parsed.issues);
  }
  if (projectInput !== undefined) {
    if (edition === '2.4') {
      issues.push(finding('legacy_project', 'Instruction', 2, 'Version', 'Pemetaan otomatis proyek hanya tersedia untuk COBie V3 Release 1.'));
    } else {
      compiled = await compileProject(projectInput, { modelFolder });
      append(compiled.issues);
      if (!grids) tables = compiled.tables;
    }
  }
  if (tables) {
    append(edition === '2.4' ? validateLegacy(tables) : validateV3(tables));
    if (grids && compiled?.tables) {
      const prior = validateV3(compiled.tables);
      if (prior.length) append(prior.map(row => ({ ...row, table:'Proyek/' + row.table })));
      else {
        append(reconcile(tables, compiled.tables));
        compared = true;
      }
    }
  } else if (!issues.length) issues.push(finding('data_missing', 'Instruction', 1, '', 'Sediakan pertukaran COBie atau masukan proyek 7D.'));
  const counts = Object.fromEntries(Object.entries(tables ?? {}).map(([name, rows]) => [name, rows.filter(populated).length]));
  const report = { status:issues.length ? 'needs_clarification' : 'ready_for_review', version:edition,
    release:edition === '3' ? 1 : null, source, project:compiled?.project ?? null, context:compiled?.context ?? null,
    sources:compiled?.sources ?? [], counts, issues, assets:tables ? assetSummary(tables, edition, issues) : [],
    profile:edition === '3' ? 'COBie V3 Release 1 SpreadsheetML' : 'COBie 2.4 · pemeriksaan relasi terbatas',
    comparison:compared, informationManagement:{ reference:'ISO 19650',
      mode:'local_declaration', cdeState:null, accepted:false }, operations:[] };
  return { report, tables:!issues.length && edition === '3' ? tables : null };
}
