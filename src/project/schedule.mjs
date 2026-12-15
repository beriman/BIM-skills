import { date, daysBetween, issue, list, nonnegative, rounded, text } from './common.mjs';
import { dependencyOrder } from './dependencies.mjs';

const known = (ctx, key) => text(key) && typeof ctx?.source === 'function' && Boolean(ctx.source(key));

// A missing snapshot is unknown. Zero percent is an observation and needs evidence.
function snapshot(activity, ctx, asOf, issues) {
  const { id, actualSource, actualPct, actualStart, actualFinish } = activity;
  if ([actualSource, actualPct, actualStart, actualFinish].every(v => v == null)) return null;
  if (!known(ctx, actualSource)) {
    issues.push(issue('progress_source_missing', id, 'Periksa bukti progres aktual untuk aktivitas ini.'));
    return null;
  }
  if (!nonnegative(actualPct) || actualPct > 100 ||
      ((actualStart != null || actualPct > 0) && (!date(actualStart) || actualStart > asOf)) ||
      (actualPct === 100 ? !date(actualFinish) || actualFinish < actualStart || actualFinish > asOf : actualFinish != null)) {
    issues.push(issue('invalid_progress', id, 'Periksa progres 0–100%, tanggal mulai, selesai dan batas tanggal data.'));
    return null;
  }
  return { actualPct, actualStart, actualFinish, actualSource };
}

function checkElements(activity, elements, owners, issues) {
  const { id, elementIds, nonModelReason } = activity;
  if (!Array.isArray(elementIds) || (elementIds.length ? nonModelReason != null : !text(nonModelReason))) {
    issues.push(issue('invalid_activity_scope', id, 'Isi elementIds atau berikan daftar kosong dan alasan pekerjaan tanpa model.'));
  }
  for (const element of list(elementIds)) {
    if (!elements.has(element)) {
      issues.push(issue('unknown_schedule_element', id, 'Periksa ID elemen pada aktivitas ini terhadap model yang berlaku.'));
    } else if (owners.has(element)) {
      issues.push(issue('duplicate_schedule_element', id, 'Elemen ' + element + ' sudah dipetakan pada ' + owners.get(element) + '.'));
    } else {
      owners.set(element, id);
    }
  }
}

function dependencies(activity, activities, issues) {
  const { id, predecessors } = activity;
  const links = new Map();
  if (!Array.isArray(predecessors)) {
    issues.push(issue('missing_predecessors', id, 'Isi predecessors dengan daftar hubungan atau daftar kosong untuk aktivitas awal.'));
  }
  for (const link of list(predecessors)) {
    if (!text(link?.id) || !activities.has(link.id)) {
      issues.push(issue('unknown_predecessor', id, 'Cocokkan ID pendahulu dengan daftar aktivitas baseline.'));
    } else if (links.has(link.id) || !Number.isSafeInteger(link.lagDays) || link.lagDays < 0 ||
        Object.keys(link).some(key => key !== 'id' && key !== 'lagDays')) {
      issues.push(issue('invalid_fs_link', id, 'Gunakan satu hubungan FS per pendahulu dengan id dan lagDays bilangan bulat nonnegatif.'));
    } else {
      links.set(link.id, link.lagDays);
    }
  }
  return links;
}

function checkSequence(row, links, rows, issues) {
  for (const [prior, lag] of links) {
    const previous = rows.get(prior);
    // Both dates are inclusive. FS with no lag allows the next calendar day.
    if (row.start && previous.finish && daysBetween(previous.finish, row.start) <= lag) {
      issues.push(issue('planned_fs_conflict', row.id, 'Periksa rencana mulai setelah ' + prior + ' selesai dan jeda ' + lag + ' hari.'));
    }
    if (row.actualStart && (!previous.actualFinish || daysBetween(previous.actualFinish, row.actualStart) <= lag)) {
      issues.push(issue('actual_fs_conflict', row.id, 'Periksa bukti selesai aktual ' + prior + ' dan jeda sebelum aktivitas ini dimulai.'));
    }
  }
}

export function evaluateSchedule(config, ctx) {
  const issues = [];
  const { baseline, source, calendar, modelRevision, containerId } = config ?? {};
  const asOf = ctx?.project?.asOf;
  const id = text(containerId) ? containerId : '4D';
  const blocked = { issues, rows: [] };
  if (!known(ctx, source)) {
    issues.push(issue('schedule_source_missing', id, 'Periksa sumber dan revisi baseline jadwal untuk tujuan proyek.'));
    return blocked;
  }
  if (!text(baseline)) issues.push(issue('missing_baseline', id, 'Isi ID baseline jadwal.'));
  if (!date(asOf)) issues.push(issue('invalid_data_date', id, 'Periksa tanggal data proyek.'));
  if (calendar !== 'calendar_days') {
    issues.push(issue('unsupported_calendar', id, 'Konfirmasi kalender harian penuh sebelum memakai calendar_days.'));
  }
  const elements = new Set(list(ctx?.elements).map(element => element?.id).filter(text));
  if (!elements.size || elements.size !== ctx.elements.length || !text(modelRevision) || ctx?.model?.revision !== modelRevision) {
    issues.push(issue('schedule_model_mismatch', id, 'Periksa revisi dan keunikan ID elemen model yang dipakai untuk jadwal.'));
  }
  if (!list(config?.activities).length) issues.push(issue('empty_schedule', id, 'Isi aktivitas untuk baseline ini.'));
  if (issues.length) return blocked;

  const activities = new Map();
  for (const [i, activity] of config.activities.entries()) {
    if (!text(activity?.id) || activities.has(activity.id)) {
      issues.push(issue('invalid_activity_id', '4D #' + (i + 1), 'Isi ID aktivitas unik pada baris ini.'));
    } else {
      activities.set(activity.id, activity);
    }
  }

  const graph = new Map(), links = new Map(), owners = new Map(), rows = new Map();
  for (const [id, activity] of activities) {
    const { title, wbs, start, finish } = activity;
    if (!text(title) || !text(wbs)) issues.push(issue('missing_activity_data', id, 'Lengkapi judul dan kode WBS aktivitas.'));
    const validDates = date(start) && date(finish) && start <= finish;
    const durationDays = validDates ? daysBetween(start, finish) + 1 : null;
    if (!validDates || (activity.durationDays !== undefined && activity.durationDays !== durationDays)) {
      issues.push(issue('invalid_activity_dates', id, 'Periksa tanggal rencana dan durasi inklusif dalam hari kalender.'));
    }

    checkElements(activity, elements, owners, issues);
    const edges = dependencies(activity, activities, issues);
    links.set(id, edges);
    graph.set(id, [...edges.keys()]);
    const actual = snapshot(activity, ctx, asOf, issues);
    const elapsed = validDates ? Math.max(0, Math.min(durationDays, daysBetween(start, asOf) + 1)) : null;
    const plannedPct = validDates ? 100 * elapsed / durationDays : null;
    rows.set(id, {
      id, title: text(title) ? title : null, wbs: text(wbs) ? wbs : null, baseline, source, modelRevision, asOf,
      start: validDates ? start : null, finish: validDates ? finish : null, durationDays,
      predecessors: [...edges].map(([prior, lag]) => prior + ' FS+' + lag),
      elementIds: list(activity.elementIds).filter(text),
      nonModelReason: text(activity.nonModelReason) ? activity.nonModelReason : null,
      plannedPct: validDates ? rounded(plannedPct, 4) : null,
      actualPct: actual?.actualPct ?? null,
      variancePctPoints: actual && validDates ? rounded(actual.actualPct - plannedPct, 4) : null,
      actualStart: actual?.actualStart ?? null, actualFinish: actual?.actualFinish ?? null,
      actualSource: actual?.actualSource ?? null,
    });
  }
  for (const element of elements) {
    if (!owners.has(element)) issues.push(issue('unmapped_schedule_element', element, 'Petakan elemen ini ke satu aktivitas pemasangan.'));
  }
  for (const [id, row] of rows) checkSequence(row, links.get(id), rows, issues);
  const { order, unresolved } = dependencyOrder(graph);
  for (const id of unresolved) {
    issues.push(issue('schedule_cycle', id, 'Aktivitas terlibat dalam atau bergantung pada siklus. Periksa jalur pendahulunya.'));
  }
  return { issues, baseline, source, calendar, asOf, rows: [...order, ...unresolved].map(id => rows.get(id)) };
}
