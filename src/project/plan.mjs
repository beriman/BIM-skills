import { isDeepStrictEqual } from 'node:util';
import { date, daysBetween, issue, list, text, unique } from './common.mjs';
import { dependencyOrder } from './dependencies.mjs';

const required = ['id', 'title', 'owner', 'reviewer', 'format', 'purpose', 'acceptance', 'milestone'];
const reference = (ctx, key) => text(key) && typeof ctx?.source === 'function' ? ctx.source(key) : null;
const byTeam = (a, b) => a.team < b.team ? -1 : a.team > b.team ? 1 : 0;

function readContainer(row, position, milestones, ctx, issues) {
  const id = text(row?.id) ? row.id : position;
  const missing = required.filter(field => !text(row?.[field]));
  if (missing.length) issues.push(issue('container_fields_missing', id, 'Lengkapi kolom ' + missing.join(', ') + '.'));
  const milestoneDate = milestones.get(row?.milestone);
  if (!milestoneDate) issues.push(issue('milestone_unknown', id, 'Cocokkan milestone kontainer dengan daftar target proyek.'));
  const validDates = [row?.start, row?.check, row?.due].every(date);
  if (!validDates) {
    issues.push(issue('invalid_plan_date', id, 'Isi tanggal mulai, pemeriksaan dan target serah dengan format YYYY-MM-DD.'));
  } else {
    if (row.start > row.check || row.check > row.due) {
      issues.push(issue('review_outside_plan', id, 'Jadwalkan pemeriksaan antara mulai produksi dan target serah.'));
    }
    if (milestoneDate && row.due > milestoneDate) {
      issues.push(issue('milestone_missed', id, 'Target serah melewati milestone ' + row.milestone + ' pada ' + milestoneDate + '.'));
    }
  }
  const dependencies = row?.dependsOn;
  const validDependencies = Array.isArray(dependencies) && dependencies.every(text) && unique(dependencies);
  if (!validDependencies) {
    issues.push(issue('invalid_dependencies', id, 'Gunakan daftar ID pendahulu unik atau daftar kosong bila tidak ada.'));
  }
  const actual = row?.actual ?? null, actualSource = row?.actualSource ?? null;
  const asOf = ctx?.project?.asOf;
  const submitted = date(actual) && date(asOf) && actual <= asOf && !!reference(ctx, actualSource);
  if (actual !== null || actualSource !== null) {
    if (!submitted) {
      issues.push(issue('actual_evidence_missing', id, 'Periksa tanggal serah aktual, tanggal batas dan bukti serah yang berlaku.'));
    } else if (milestoneDate && actual > milestoneDate) {
      issues.push(issue('actual_after_milestone', id, 'Penyerahan aktual melewati milestone. Tinjau dampak dan catat tindak lanjut.'));
    }
  }
  if (missing.length || !milestoneDate || !validDates || !validDependencies) return null;

  const delivery = submitted ? (actual > row.due ? 'submitted_late' : 'submitted_on_time')
    : (date(asOf) && row.due < asOf ? 'past_due_unconfirmed' : 'not_reported');
  return {
    ...Object.fromEntries(required.map(field => [field, row[field]])),
    stage: text(row.stage) ? row.stage : null, start: row.start, check: row.check, due: row.due, milestoneDate,
    durationDays: row.due >= row.start ? daysBetween(row.start, row.due) + 1 : null,
    reviewWindowDays: row.due >= row.check ? daysBetween(row.check, row.due) : null,
    milestoneBufferDays: daysBetween(row.due, milestoneDate),
    dependsOn: [...dependencies].sort(), delivery,
    actual: submitted ? actual : null, actualSource: submitted ? actualSource : null,
    actualVarianceDays: submitted ? daysBetween(row.due, actual) : null,
  };
}

function sortContainers(containers, issues) {
  const graph = new Map();
  for (const row of containers.values()) {
    graph.set(row.id, row.dependsOn);
    row.unconfirmedInputs = row.actual ? row.dependsOn.filter(id => !containers.get(id)?.actual) : [];
    for (const id of row.dependsOn) {
      const parent = containers.get(id);
      if (!parent) {
        issues.push(issue('dependency_missing', row.id, 'Lengkapi atau koreksi pendahulu ' + id + ' pada TIDP sumber.'));
      } else if (parent.due > row.start) {
        issues.push(issue('dependency_after_start', row.id, 'Target serah ' + id + ' melewati awal produksi ' + row.id + '.'));
      } else if (parent.actual && (parent.actual > row.start || (row.actual && parent.actual > row.actual))) {
        issues.push(issue('actual_dependency_late', row.id, 'Periksa dampak serah aktual ' + id + ' terhadap jadwal penerus.'));
      }
    }
  }
  const { order, unresolved } = dependencyOrder(graph);
  for (const id of unresolved) {
    issues.push(issue('dependency_cycle', id, 'Kontainer berada dalam atau bergantung pada siklus. Periksa rantai pendahulunya.'));
  }
  const rows = [...order, ...unresolved].map(id => containers.get(id));
  // Valid predecessors never start later than successors. Preserve the DAG order on the same day.
  if (!issues.length) rows.sort((a, b) => a.start.localeCompare(b.start));
  return rows;
}

export function evaluateTidp(config, ctx) {
  const issues = [], teams = [];
  const expected = list(config?.expectedTeams), requiredTeams = new Set(expected.filter(text));
  const project = ctx?.project;
  if (!date(project?.asOf)) issues.push(issue('cutoff_missing', 'TIDP', 'Tentukan tanggal batas pemeriksaan proyek.'));
  const requirements = reference(ctx, project?.eir) && (project?.bep == null || reference(ctx, project.bep));
  if (!requirements) {
    issues.push(issue('requirements_unavailable', 'TIDP', 'Cocokkan persyaratan EIR dan BEP dengan sumber proyek yang berlaku.'));
  }
  if (!expected.length || !expected.every(text) || !unique(expected)) {
    issues.push(issue('invalid_expected_teams', 'TIDP', 'Tentukan daftar tim wajib dengan ID unik.'));
  }
  const milestones = new Map();
  for (const item of list(config?.milestones)) {
    if (!text(item?.id) || !date(item?.date) || milestones.has(item.id)) {
      issues.push(issue('invalid_milestone', item?.id, 'Gunakan ID milestone unik dan tanggal yang valid.'));
    } else milestones.set(item.id, item.date);
  }
  if (!milestones.size) issues.push(issue('milestones_missing', 'TIDP', 'Isi jadwal milestone proyek.'));

  const seenTeams = new Set(), seenPlans = new Set(), seenIds = new Set(), containers = new Map();
  for (const [i, plan] of list(config?.plans).entries()) {
    const label = text(plan?.id) ? plan.id : 'TIDP-' + (i + 1);
    if (![plan?.id, plan?.team, plan?.revision].every(text) || !list(plan?.rows).length) {
      issues.push(issue('incomplete_tidp', label, 'Lengkapi ID TIDP, revisi, tim dan daftar kontainer.'));
      continue;
    }
    const { id, team, revision, source } = plan;
    if (seenTeams.has(team) || seenPlans.has(id)) {
      issues.push(issue('duplicate_tidp', label, 'Pastikan hanya satu versi TIDP per tim dan ID sumber unik.'));
      continue;
    }
    seenPlans.add(id);
    seenTeams.add(team);
    if (!requiredTeams.has(team)) issues.push(issue('unexpected_team', team, 'Cocokkan tim penyusun dengan lingkup proyek.'));
    const registered = reference(ctx, source);
    if (!registered || registered.id !== id || registered.revision !== revision) {
      issues.push(issue('tidp_source_mismatch', label, 'Periksa izin penggunaan, ID dan revisi TIDP pada register sumber.'));
      continue;
    }
    const origin = { team, tidpId: id, tidpRevision: revision, source };
    teams.push({ ...origin, containers: plan.rows.length });
    for (const [j, row] of plan.rows.entries()) {
      const position = label + ' #' + (j + 1);
      if (text(row?.id) && seenIds.has(row.id)) {
        issues.push(issue('duplicate_container', row.id, 'ID kontainer sudah dipakai. Periksa ' + position + '.'));
        continue;
      }
      if (text(row?.id)) seenIds.add(row.id);
      const data = readContainer(row, position, milestones, ctx, issues);
      if (data && requirements) containers.set(data.id, { ...origin, ...data, eir: project.eir, bep: project.bep ?? null });
    }
  }
  for (const team of requiredTeams) {
    if (!seenTeams.has(team)) issues.push(issue('missing_team', team, 'Minta TIDP dari tim yang belum tercakup.'));
  }
  const rows = sortContainers(containers, issues);
  return { issues, rows, teams: teams.sort(byTeam) };
}

function compareBaseline(midp, rows, issues) {
  const previous = midp.previous;
  if (previous == null) return [];
  const before = new Map(), versions = new Map(), after = new Map(rows.map(row => [row.id, row]));
  if (!text(previous.baseline) || previous.baseline === midp.baseline || !list(previous.rows).length) {
    issues.push(issue('previous_baseline_invalid', midp.baseline, 'Isi ID baseline lama yang berbeda dan daftar kontainer asal.'));
    return [];
  }
  for (const row of previous.rows) {
    if (![row?.id, row?.tidpId, row?.tidpRevision].every(text) || !date(row?.due) || before.has(row.id)) {
      issues.push(issue('previous_row_invalid', previous.baseline, 'Periksa ID kontainer unik, target serta ID dan revisi TIDP lama.'));
      return [];
    }
    if (versions.has(row.tidpId) && versions.get(row.tidpId) !== row.tidpRevision) {
      issues.push(issue('previous_revision_conflict', row.tidpId, 'Cocokkan satu revisi per TIDP pada baseline MIDP lama.'));
    }
    versions.set(row.tidpId, row.tidpRevision);
    before.set(row.id, row);
  }
  const changes = [];
  for (const id of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const old = before.get(id), current = after.get(id);
    if (old && current && old.tidpId === current.tidpId && old.tidpRevision === current.tidpRevision) {
      if (old.due === current.due) continue;
      issues.push(issue('date_changed_without_revision', id, 'Perubahan target merujuk revisi TIDP yang sama. Periksa versi dan keputusan.'));
    }
    changes.push({
      id, previousBaseline: previous.baseline, baseline: midp.baseline,
      change: !old ? 'added' : !current ? 'removed' : 'modified',
      previousDue: old?.due ?? null, due: current?.due ?? null,
      shiftDays: old && current ? daysBetween(old.due, current.due) : null,
      previousTidpId: old?.tidpId ?? null, previousTidpRevision: old?.tidpRevision ?? null,
      tidpId: current?.tidpId ?? null, tidpRevision: current?.tidpRevision ?? null,
      reason: text(midp.changeReason) ? midp.changeReason : null,
    });
  }
  if (changes.length && !text(midp.changeReason)) {
    issues.push(issue('change_reason_missing', midp.baseline, 'Catat alasan perubahan antarbaseline dan rujukan keputusan jika tersedia.'));
  }
  return changes;
}

export function evaluateMidp(config, ctx, tidpResult) {
  const issues = [], midp = config?.midp;
  const baseline = text(midp?.baseline) ? midp.baseline : null;
  const empty = { issues, baseline, rows: [], teams: [], changes: [] };
  if (!baseline) issues.push(issue('midp_baseline_missing', 'MIDP', 'Tentukan ID baseline MIDP yang hendak ditinjau.'));
  // Compare the actual source data again so a stale TIDP result cannot be carried into a new baseline.
  const current = evaluateTidp(config, ctx);
  if (current.issues.length || !current.rows.length || !Array.isArray(tidpResult?.issues) ||
      tidpResult.issues.length || !isDeepStrictEqual(current.rows, tidpResult.rows) ||
      !isDeepStrictEqual(current.teams, tidpResult.teams)) {
    issues.push(issue('tidp_not_ready', 'MIDP', 'Selesaikan temuan TIDP atau hitung ulang TIDP dari data terkini.'));
    return empty;
  }
  const versions = new Map(current.teams.map(team => [team.tidpId, team.tidpRevision]));
  const pinned = new Set();
  for (const source of list(midp?.sources)) {
    if (!text(source?.id) || !text(source?.revision) || pinned.has(source.id) || versions.get(source.id) !== source.revision) {
      issues.push(issue('midp_source_mismatch', source?.id, 'Cocokkan daftar sumber MIDP dengan ID dan revisi unik TIDP terkini.'));
    }
    if (text(source?.id)) pinned.add(source.id);
  }
  for (const id of versions.keys()) {
    if (!pinned.has(id)) issues.push(issue('midp_source_missing', id, 'Tambahkan ID dan revisi TIDP ke daftar sumber MIDP.'));
  }
  if (issues.length) return empty;
  const rows = current.rows.map(row => ({ ...row, baseline }));
  const changes = compareBaseline(midp, rows, issues);
  return { issues, baseline, rows, teams: current.teams, changes };
}
