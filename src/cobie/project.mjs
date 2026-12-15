import { evaluateProject, projectContext } from '../project/evaluate.mjs';
import { list, positive, text } from '../project/common.mjs';
import { blank, finding, headers, missing, realFields, sheetNames } from './schema.mjs';
import { options } from './validate.mjs';

const record = value => value && typeof value === 'object' && !Array.isArray(value);
const definedTables = ['Company','Facility','Level','SpaceType','Space','Zone','Type','System','Resource','Package','Risk','Coordinate'];
const provided = value => text(value) && !missing(value);
const ready = output => output?.status === 'ready_for_review';

function template(profile, tables, add) {
  for (const [name, rows] of Object.entries(profile.tables ?? {})) {
    if (!definedTables.includes(name) || !Array.isArray(rows)) {
      add('profile_table', name, 'Gunakan daftar baris untuk tabel acuan yang didukung.');
      continue;
    }
    for (const row of rows) {
      if (!record(row) || Object.keys(row).some(key => !headers[name].includes(key))) {
        add('profile_fields', name, 'Periksa nama kolom tabel acuan. Atribut tambahan ditempatkan di tabel Attribute.');
        continue;
      }
      tables[name].push({ ...row });
    }
  }
  const choices = { ...options };
  for (const [key, values] of Object.entries(profile.lists ?? {})) {
    if (!headers.PickList.includes(key) || Object.hasOwn(options, key) || !list(values).length || !values.every(text)) {
      add('profile_list', key, 'Gunakan daftar teks untuk kategori proyek atau mata uang yang disepakati.');
    } else choices[key] = values;
  }
  for (const [key, values] of Object.entries(choices)) {
    for (const [i, choice] of values.entries()) {
      tables.PickList[i] ??= {};
      tables.PickList[i][key] = choice;
    }
  }
}

function addDocuments(rows, assets, source, add) {
  const used = new Set(assets.flatMap(asset => [asset.manualSource, asset.siteSource, asset.commissioningSource,
    asset.warrantySource, asset.serviceSource]).filter(provided));
  const map = new Map(), identities = new Map();
  for (const [i, item] of list(rows).entries()) {
    if (!used.has(item?.source)) {
      add('document_unexpected', 'documents.' + (i + 1), 'Hanya petakan bukti di register aset dalam lingkup penyerahan.');
      continue;
    }
    const evidence = source(item.source);
    if (!evidence || ![item.category, item.stage, item.path, item.file, item.revision, evidence.id].every(provided) ||
        evidence.revision !== item.revision || map.has(item.source)) {
      add('document_source', 'documents.' + (i + 1), 'Periksa kunci unik dokumen, kategori, revisi berlaku, lokasi dan nama berkas.');
      continue;
    }
    const doc = { Name:evidence.id, Description:evidence.locator + ' (rev. ' + evidence.revision + ')', Category:item.category,
      Stage:item.stage, ApprovalBy:'Information Only', Path:item.path, File:item.file, Reference:item.reference ?? 'n/a' };
    const identity = evidence.id.toLowerCase();
    if (identities.has(identity) && identities.get(identity) !== JSON.stringify(doc)) {
      add('document_conflict', item.source, 'Satu ID dokumen mengarah ke bukti, versi atau lokasi yang berbeda.');
      continue;
    }
    identities.set(identity, JSON.stringify(doc));
    map.set(item.source, doc);
  }
  return map;
}

function fill(sheet, item, add) {
  const result = {};
  for (const key of headers[sheet]) {
    let value = item[key];
    if (blank(value)) {
      value = realFields.has(key) ? 0 : 'n/a';
      // A missing required value must stay missing even if a numeric placeholder is normally allowed.
      if (sheet === 'Facility' && ['Latitude','Longitude','Elevation'].includes(key) ||
          sheet === 'Coordinate' && realFields.has(key) || sheet === 'Job' && realFields.has(key)) {
        add('measurement_missing', sheet + '.' + key, 'Isi angka dari sumber yang berlaku. Jangan tafsirkan angka kosong sebagai nol.');
      }
    }
    if (!['string','number'].includes(typeof value) || typeof value === 'number' && !Number.isFinite(value)) {
      add('profile_scalar', sheet + '.' + key, 'Gunakan teks atau angka untuk satu sel.');
      value = '';
    }
    result[key] = value;
  }
  return result;
}

function assemble(profile, assets, source, milestone, add) {
  const tables = Object.fromEntries(sheetNames.map(sheet => [sheet, []]));
  const instruction = profile.instruction;
  const fixed = ['Title','Version','Release','Milestone'];
  if (!record(instruction) || Object.keys(instruction).some(name => !headers.Instruction.includes(name) || fixed.includes(name))) {
    add('instruction_fields', 'instruction', 'Periksa kolom informasi penyerahan. Judul, versi dan milestone diambil dari profil dan MIDP.');
    return tables;
  }
  tables.Instruction.push({ ...instruction, Title:'COBie', Version:3, Release:1, Milestone:milestone });
  template(profile, tables, add);
  const documents = addDocuments(profile.documents, assets.rows, source, add);
  const bindings = new Map(), identifiers = new Set(), tags = new Set();
  for (const [i, link] of list(profile.bindings).entries()) {
    if (![link?.assetId, link?.elementId, link?.assetIdentifier, link?.tagNumber, link?.taskNumber,
      link?.company, link?.resource, link?.jobCategory].every(provided) || !positive(link?.durationMinutes) || bindings.has(link?.assetId)) {
      add('binding_invalid', 'bindings.' + (i + 1), 'Periksa ID aset unik, elemen, tag, identitas AIM, pelaksana, sumber daya, nomor dan durasi tugas.');
    } else {
      const identifier = link.assetIdentifier.toLowerCase(), tag = link.tagNumber.toLowerCase();
      if (identifiers.has(identifier) || tags.has(tag)) {
        add('binding_duplicate', 'bindings.' + (i + 1), 'Gunakan identitas AIM dan tag yang unik untuk setiap aset pada profil ini.');
      }
      identifiers.add(identifier);
      tags.add(tag);
      bindings.set(link.assetId, link);
    }
  }
  const types = new Map(tables.Type.map(t => [t.Name, t]));
  const usedDocs = new Set();
  for (const asset of assets.rows) {
    const { id, elementId, type, room, intervalMonths, nextServiceOn } = asset;
    if (![id, elementId, type, room, asset.task].every(provided)) {
      add('asset_incomplete', id, 'Periksa identitas aset, elemen, tipe, ruang dan tugas pemeliharaan terhadap AIR.');
      continue;
    }
    const link = bindings.get(id);
    bindings.delete(id);
    if (!link || link.elementId !== elementId) {
      add('asset_mapping', id, 'Samakan ID aset dan ID elemen di 7D dengan pemetaan COBie.');
      continue;
    }
    const product = types.get(type);
    tables.Component.push({
      Name:id, Description:product?.Description, AssetIdentifier:link.assetIdentifier, SerialNumber:asset.serial,
      TagNumber:link.tagNumber, 'Type.Name':type, 'Space.Name':room, ExtSystem:'Register-7D', ExtObject:'Element',
      ExtIdentifier:elementId, InstallationDate:asset.installedOn, WarrantyStartDate:asset.warrantyStart,
    });
    const related = { Table:'Component', 'Table.Name':id };
    const job = 'PM-' + id;
    tables.Job.push({ Name:job, Description:asset.task, TaskNumber:link.taskNumber, Category:link.jobCategory,
      Status:'Not Yet Started', ...related, Duration:link.durationMinutes, DurationUnit:'Minute',
      Interval:intervalMonths, IntervalUnit:'Month', 'Resource.Name':link.resource });
    tables.Event.push({ Name:'EV-' + id, Description:asset.task, Category:'Planned',
      'Company.Name':link.company, 'Job.Name':job, ...related, StartDate:nextServiceOn });
    // Keep warranty end and service evidence at instance level. Type durations describe the standard guarantee.
    for (const [Name, Value] of [['WarrantyEndDate', asset.warrantyEnd], ['CommissionedOn', asset.commissionedOn],
      ['LastServiceOn', asset.lastServiceOn]]) {
      if (Value) tables.Attribute.push({ Name, Description:Name, Category:'As Built', ...related, Value, Unit:'ISO 8601' });
    }
    for (const key of [asset.manualSource, asset.siteSource, asset.commissioningSource, asset.warrantySource, asset.serviceSource]) {
      if (key == null) continue;
      const document = documents.get(key);
      if (!document) {
        add('document_unmapped', key, 'Petakan sumber 7D ke lokasi dokumen COBie yang diizinkan.');
        continue;
      }
      const identity = JSON.stringify([document.Name, id]);
      if (usedDocs.has(identity)) continue;
      tables.Document.push({ ...document, ...related });
      usedDocs.add(identity);
    }
  }
  for (const key of bindings.keys()) add('asset_unexpected', key, 'Pemetaan tidak memiliki pasangan pada register aset terpasang.');
  for (const name of sheetNames) {
    if (name !== 'PickList') tables[name] = tables[name].map(row => fill(name, row, add));
  }
  return tables;
}

export async function compileProject(input, { modelFolder } = {}) {
  const issues = [];
  const add = (code, field, message) => issues.push(finding(code, 'Proyek', null, field, message));
  const result = { tables:null, project:null, context:null, sources:[], issues };
  const profile = input?.cobie;
  const summary = await evaluateProject(input, { modelFolder });
  const { '7D': assets, '4D': schedule, MIDP } = summary.stages;
  if (summary.project) {
    const { id, area, asOf, recipient, synthetic } = summary.project;
    result.project = { id, area, asOf, recipient, synthetic };
  }
  if (!ready(assets) || !ready(MIDP) || !ready(schedule)) {
    for (const issue of summary.issues) {
      if (!['5D','6D'].includes(issue.stage)) add(issue.code, issue.id, issue.message);
    }
    add('project_not_ready', '7D', 'Selesaikan pemeriksaan TIDP, MIDP, model, progres pemasangan dan bukti 7D.');
  }
  if (assets.mode === 'planning') add('installed_required', '7D', 'Profil serah terima ini membutuhkan bukti aset terpasang.');
  if (profile?.version !== 3 || profile?.release !== 1) {
    add('profile_required', 'cobie', 'Lengkapi profil COBie V3 Release 1 pada data proyek.');
  }
  if (issues.length) return result;

  const row = MIDP.rows.find(item => item.id === profile.containerId);
  if (!row || row.id !== assets.containerId || row.stage !== '7D' || !/^COBie\s+V?3(?:\.1|\s+Release\s+1)?\s+(?:XLSX|SpreadsheetML)$/i.test(row.format) ||
      profile.modelId !== summary.model.containerId || profile.modelRevision !== summary.model.revision) {
    add('delivery_mismatch', 'containerId', 'Cocokkan format COBie V3, kontainer 7D, ID model dan revisi dengan rencana penyerahan.');
    return result;
  }
  const delivery = new Map(MIDP.rows.map(r => [r.id, r]));
  const linked = new Set([row.id]);
  for (const id of linked) {
    const plan = delivery.get(id);
    if (plan.unconfirmedInputs.length) {
      add('delivery_unconfirmed', id, 'Periksa bukti penyerahan pendahulu di MIDP sebelum memakai data aset.');
    }
    for (const prior of plan.dependsOn) linked.add(prior);
  }
  const related = [...linked].map(id => delivery.get(id));
  const teams = new Set(related.map(r => r.tidpId));
  const registry = projectContext(input, []);
  const metadata = registry.source(profile.metadataSource), air = registry.source(assets.air);
  if (!metadata || metadata.revision !== profile.metadataRevision) {
    add('profile_source', 'metadataSource', 'Periksa ID dan revisi bukti profil COBie terhadap register sumber proyek.');
    return result;
  }
  result.context = { containerId:row.id, tidpId:row.tidpId, tidpRevision:row.tidpRevision, baseline:MIDP.baseline,
    milestone:row.milestone, due:row.due, reviewer:row.reviewer, owner:row.owner, format:row.format,
    modelId:profile.modelId, modelRevision:profile.modelRevision, air:air.id + ' · ' + air.revision,
    profile:metadata.id + ' · ' + metadata.revision, exclusions:assets.exclusions };
  const tables = assemble(profile, assets, registry.source, row.milestone, add);
  if (typeof profile.instruction?.ExportDateTime !== 'string' ||
      profile.instruction.ExportDateTime.slice(0,10) < summary.project.asOf) {
    add('export_before_data', 'ExportDateTime', 'Tanggal ekspor tidak boleh mendahului tanggal data proyek.');
  }
  // Restrict traceability data to the requested exchange. Leave prices and energy registers out.
  for (const key of [summary.model.source, summary.model.qaSource, schedule.source, ...MIDP.teams.filter(t => teams.has(t.tidpId)).map(t => t.source),
    ...related.map(r => r.actualSource), ...schedule.rows.map(r => r.actualSource), ...assets.exclusions.map(r => r.source)]) {
    if (text(key)) registry.source(key);
  }
  result.sources = [...registry.used.values()];
  if (!issues.length) result.tables = tables;
  return result;
}
