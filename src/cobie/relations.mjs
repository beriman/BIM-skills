// COBie V3 SpreadsheetML, sections 4.1 and 4.3. Names are local to a table.
const simple = Object.freeze(['Name']);
const related = Object.freeze(['Name', 'Table', 'Table.Name']);
export const keyFields = Object.freeze({
  Company: simple, Facility: simple, Level: simple, SpaceType: simple, Space: simple, Zone: simple,
  Type: simple, Component: simple, System: simple, Resource: simple, Job: related,
  Event: Object.freeze(['Name', 'Job.Name']), Package: simple, Risk: simple,
  Document: related, Attribute: related, Coordinate: related,
});

const references = {
  Instruction: { OriginatingCompany: 'Company' },
  Level: { PartOf: 'Level' },
  Space: { 'SpaceType.Name': 'SpaceType', 'Level.Name': 'Level', PartOf: 'Space' },
  Zone: { 'Space.Name': 'Space', PartOf: 'Zone' },
  Type: { Manufacturer: 'Company', WarrantyGuarantorParts: 'Company', WarrantyGuarantorLabor: 'Company' },
  Component: { 'Type.Name': 'Type', 'Space.Name': 'Space', 'Space.SecondaryName': 'Space' },
  System: { PartOf: 'System', 'Component.Name': 'Component' },
  Job: { PartOf: 'Job', 'Resource.Name': 'Resource', Priors: 'Job' },
  Event: { 'Company.Name': 'Company', 'Job.Name': 'Job' },
  Package: { 'Company.Name': 'Company', 'Event.Name': 'Event' },
  Risk: { 'Company.Name': 'Company' },
  Coordinate: { RelativeTo: 'Coordinate' },
};

export const listFields = Object.freeze([
  'Zone.Space.Name', 'Component.Space.SecondaryName', 'System.Component.Name',
  'Job.Priors', 'Job.Resource.Name', 'Package.Event.Name',
]);

// Coordinate combines the V3 field description and the SpreadsheetML template.
// A supplied PickList may further constrain target tables.
export const targetTables = Object.freeze({
  SpatialTable: Object.freeze(['Facility', 'Space', 'Zone']),
  PhysicalTable: Object.freeze(['Facility', 'Type', 'Component', 'System']),
  ProcessTable: Object.freeze(['Facility', 'Job', 'Event', 'Package']),
  Coordinate: Object.freeze(['Facility', 'Level', 'Space', 'Type', 'Coordinate', 'Component']),
});

const blank = value => value == null || (typeof value === 'string' && !value.trim());
const absent = value => blank(value) || (typeof value === 'string' && /^n\/a$/i.test(value.trim()));
const records = value => Array.isArray(value) ? value : [];
const taskKey = (data, number) => JSON.stringify([data.Table, data['Table.Name'], number]);

// An ambiguous name is never resolved by taking the first matching row.
function index(map, key, entry) {
  map.set(key, map.has(key) ? null : entry);
}

function checkKey(entry, exact, folded, report) {
  const { table, data, row } = entry;
  const fields = keyFields[table];
  for (const field of fields) {
    if (absent(data[field])) report(entry, field, 'key_missing', 'Lengkapi bagian kunci ini.');
    else if (typeof data[field] !== 'string') report(entry, field, 'key_type', 'Simpan kunci sebagai teks.');
  }
  if (fields.some(field => absent(data[field]) || typeof data[field] !== 'string')) return false;
  if (['Space', 'Component', 'Resource', 'Event'].includes(table) && data.Name.includes(',')) {
    report(entry, 'Name', 'key_comma', 'Hilangkan koma dari nama karena dipakai sebagai pemisah daftar.');
    return false;
  }
  // Underscores inside values can also cause collisions in a COBie compound key.
  const key = fields.map(field => data[field]).join('_');
  const lower = key.toLowerCase();
  if (exact.has(key)) {
    report(entry, 'Name', 'key_duplicate', 'Kunci sama dengan kunci pada baris ' + exact.get(key) + '.');
  } else if (folded.has(lower)) {
    report(entry, 'Name', 'key_case_ambiguous', 'Kunci hanya berbeda kapitalisasi dari baris ' + folded.get(lower) + '.');
  }
  if (!exact.has(key)) exact.set(key, row);
  if (!folded.has(lower)) folded.set(lower, row);
  return true;
}

// Use an explicit stack for deep hierarchies. Only flag an edge closing a cycle,
// so a row outside the cycle can point to a member without being called cyclic.
function checkCycles(field, graph, report) {
  const done = new Set();
  for (const root of graph.keys()) {
    if (done.has(root)) continue;
    const stack = [{ node: root, i: 0 }], active = new Set([root]);
    while (stack.length) {
      const head = stack.at(-1);
      const next = graph.get(head.node)?.[head.i++];
      if (!next) {
        done.add(head.node);
        active.delete(head.node);
        stack.pop();
      } else if (active.has(next)) {
        report(head.node, field, 'reference_cycle', 'Rujukan ke baris ' + next.row + ' membentuk siklus.');
      } else if (!done.has(next)) {
        active.add(next);
        stack.push({ node: next, i: 0 });
      }
    }
  }
}

function checkTarget(entry, field, names, report) {
  const { data, table } = entry;
  const nameField = field + '.Name';
  const target = data[field], name = data[nameField];
  if (absent(target) && absent(name)) return;
  // The three-part key already reports missing and non-text fields.
  for (const key of [field, nameField]) {
    if (absent(data[key]) || typeof data[key] !== 'string') {
      if (!keyFields[table].includes(key)) {
        if (absent(data[key])) report(entry, key, 'reference_incomplete', 'Lengkapi pasangan tabel dan nama rujukan.');
        else report(entry, key, 'reference_type', 'Simpan nama rujukan sebagai teks.');
      }
      return;
    }
  }
  const allowed = table === 'Coordinate' ? targetTables.Coordinate : targetTables[field];
  if (!names.has(target) || (allowed && !allowed.includes(target))) {
    report(entry, field, 'reference_table_invalid', 'Pilih nama tabel COBie yang sesuai untuk rujukan ini.');
  } else {
    return resolve(entry, nameField, target + '.Name', names.get(target).get(name), report);
  }
}

// A direct Component can supply the rest of a Job's compound key. A type-level
// Job may also apply to that component, so mixed scopes cannot use this shortcut.
function indexJob(groups, entry) {
  const { data } = entry;
  if (data.Table !== 'Component') {
    groups.set(data.Name, null);
    return;
  }
  if (!groups.has(data.Name)) groups.set(data.Name, new Map());
  const group = groups.get(data.Name);
  if (group) index(group, data['Table.Name'], entry);
}

function eventJob(entry, target, job, groups, report) {
  if (!target) return job;
  const { data } = entry;
  if (job === null && data.Table === 'Component') {
    return groups.get(data['Job.Name'])?.get(data['Table.Name']) ?? null;
  }
  if (!job) return job;
  if (data.Table === 'Job' && job !== target) {
    report(entry, 'Table.Name', 'event_job_conflict', 'Samakan rujukan ke Job dengan pekerjaan pada Job.Name.');
  } else if (data.Table === 'Component' && job.data.Table === 'Component' && data['Table.Name'] !== job.data['Table.Name']) {
    report(entry, 'Table.Name', 'event_job_conflict', 'Komponen pada Event berbeda dari komponen pada Job baris ' + job.row + '.');
  }
  return job;
}

function resolve(entry, field, target, match, report, item = '') {
  if (match === undefined) {
    report(entry, field, 'reference_missing', 'Rujukan' + item + ' tidak ditemukan. Periksa ejaan dan kapitalisasi di ' + target + '.');
  } else if (match === null) {
    report(entry, field, 'reference_ambiguous', 'Rujukan' + item + ' cocok dengan beberapa baris ' + target + '.');
  }
  return match;
}

export function validateRelations(tables) {
  const issues = [], rows = [], names = new Map(), tasks = new Map(), localTasks = new Map();
  const componentJobs = new Map();
  const report = ({ table, row }, field, code, message) => issues.push({ code, table, row, field, message });
  const instruction = records(tables?.Instruction)[0];
  // The vertical Instruction sheet stores OriginatingCompany in B8.
  if (instruction) rows.push({ table: 'Instruction', row: 8, data: instruction });
  for (const table of Object.keys(keyFields)) {
    const exact = new Map(), folded = new Map(), byName = new Map();
    names.set(table, byName);
    for (const [i, data] of records(tables?.[table]).entries()) {
      if (!data || Object.values(data).every(blank)) continue;
      const entry = { table, row: i + 2, data };
      rows.push(entry);
      if (!checkKey(entry, exact, folded, report)) continue;
      index(byName, data.Name, entry);
      if (table === 'Job') indexJob(componentJobs, entry);
      if (table === 'Job' && !absent(data.TaskNumber)) {
        const number = data.TaskNumber;
        if ((typeof number === 'string' && /^\d+$/.test(number)) || (Number.isSafeInteger(number) && number >= 0)) {
          index(tasks, String(number), entry);
          index(localTasks, taskKey(data, String(number)), entry);
        } else report(entry, 'TaskNumber', 'task_number_invalid', 'Gunakan nomor langkah berupa bilangan bulat mulai dari nol.');
      }
    }
  }

  const graphs = new Map(['PartOf', 'RelativeTo', 'Priors'].map(field => [field, new Map()]));
  for (const entry of rows) {
    const { table, data } = entry;
    let relatedRow;
    if (table === 'Risk') {
      for (const field of ['SpatialTable', 'PhysicalTable', 'ProcessTable']) checkTarget(entry, field, names, report);
    } else if (keyFields[table]?.includes('Table') || table === 'Event') {
      relatedRow = checkTarget(entry, 'Table', names, report);
    }
    for (const [field, target] of Object.entries(references[table] ?? {})) {
      const value = data[field];
      if (absent(value)) continue;
      const prior = field === 'Priors';
      if (typeof value !== 'string' && !(prior && Number.isSafeInteger(value))) {
        if (!keyFields[table]?.includes(field)) report(entry, field, 'reference_type', 'Simpan nama rujukan sebagai teks.');
        continue;
      }
      const list = listFields.includes(table + '.' + field);
      const values = list ? String(value).split(',').map(v => v.trim()) : [value];
      // Section 4.3 allows 0 at the start of a series. Only a lone zero on
      // step zero is the start marker. Later steps still need a real task 0.
      if (prior && (data.TaskNumber === 0 || data.TaskNumber === '0') && values.length === 1 && values[0] === '0') continue;
      const seen = new Set(), links = [];
      if (field === 'Space.SecondaryName') seen.add(data['Space.Name']);
      for (const [i, name] of values.entries()) {
        const position = list ? ' ke-' + (i + 1) : '';
        if (absent(name) || seen.has(name)) {
          report(entry, field, 'reference_list_invalid', 'Rujukan' + position + ' kosong, berisi n/a atau berulang.');
          continue;
        }
        seen.add(name);
        // V3 Priors points to TaskNumber. A repeated number is resolvable
        // only when the same Table/Table.Name pair yields a unique match.
        let match = prior ? tasks.get(name) : names.get(target).get(name);
        if (table === 'Event' && field === 'Job.Name') match = eventJob(entry, relatedRow, match, componentJobs, report);
        if (prior && match === null) {
          const local = localTasks.get(taskKey(data, name));
          if (local) match = local;
        }
        const label = prior ? 'Job.TaskNumber' : target + '.Name';
        if (resolve(entry, field, label, match, report, position)) links.push(match);
      }
      if (links.length) graphs.get(field)?.set(entry, links);
    }
  }
  for (const [field, graph] of graphs) checkCycles(field, graph, report);
  return issues;
}
