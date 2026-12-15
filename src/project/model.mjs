import { createHash } from 'node:crypto';
import { normalizeWalls } from '../wall-files.mjs';
import { inspectWallFiles, measureInspectedWalls } from '../verify-wall-files.mjs';
import { issue, list, positive, text } from './common.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fields = ['length_m', 'width_m', 'height_m', 'area_m2', 'volume_m3'];

// A measured schedule is also usable for equipment or non-wall elements.
// Keep unknown dimensions empty. Do not infer quantities from an element type.
function fromRegister(input, issues) {
  const elements = [];
  const seen = new Set();
  for (const [i, row] of list(input.elements).entries()) {
    if (!text(row?.id) || !text(row?.type) || !text(row?.locator) || seen.has(row.id)) {
      issues.push(issue('invalid_element_id', row?.id ?? '#' + (i + 1), 'Periksa ID unik, tipe dan lokasi bukti pada daftar elemen.'));
      continue;
    }
    seen.add(row.id);
    if (fields.some(key => row[key] != null && !positive(row[key]))) {
      issues.push(issue('invalid_element_measure', row.id, 'Isi ukuran metrik positif atau biarkan kosong untuk ukuran yang belum diketahui.'));
      continue;
    }
    elements.push({ id: row.id, type: row.type, frame: input.frame, locator: row.locator,
      ...Object.fromEntries(fields.map(k => [k, row[k] ?? null])) });
  }
  if (!elements.length) issues.push(issue('empty_elements', '3D', 'Isi daftar elemen terukur dan rujukan buktinya.'));
  return { elements, fingerprint: hash(elements) };
}

async function fromExport(input, folder, project, issues) {
  if (!folder || !text(input.sha256) || !/^[0-9a-f]{64}$/.test(input.sha256)) {
    issues.push(issue('export_link_missing', '3D', 'Isi SHA-256 geometri.json dan pilih folder melalui --model.'));
    return;
  }
  const snapshot = await inspectWallFiles(folder);
  if (!snapshot.ok) {
    for (const message of snapshot.errors) issues.push(issue('export_invalid', '3D', message));
    return;
  }
  const { geometry, manifestHash, mode } = snapshot;
  if (mode === '2D' || geometry.frame !== input.frame || manifestHash !== input.sha256) {
    issues.push(issue('export_mismatch', '3D', 'Cocokkan mode 3D, acuan koordinat dan SHA-256 dengan ekspor yang ditinjau.'));
    return;
  }
  const { mode: origin, containers, context, declaredModel } = geometry.informationManagement;
  if (origin === 'local' && declaredModel !== undefined &&
      (context?.projectId !== project.id || context.scopeId !== project.area || context.purpose !== project.purpose ||
       declaredModel?.containerId !== input.containerId || declaredModel.revision !== input.revision ||
       declaredModel.fingerprint !== hash(geometry.walls))) {
    issues.push(issue('export_context_mismatch', '3D', 'Cocokkan konteks, ID, revisi dan sidik geometri draf lokal dengan sumber 3D.'));
    return;
  }
  if (origin !== 'local' && (!['legacy', 'profiled'].includes(origin) ||
      context?.projectId !== project.id || context.scopeId !== project.area || context.purpose !== project.purpose ||
      !list(containers).some(c => c?.stage === '3D' && c.containerId === input.containerId))) {
    issues.push(issue('export_context_mismatch', '3D', 'Proyek, paket, tujuan atau kontainer model tidak sesuai dengan ekspor.'));
    return;
  }
  return snapshot;
}

export async function projectModel(input, ctx, folder) {
  const issues = [];
  const fail = (code, message) => issues.push(issue(code, input?.containerId ?? '3D', message));
  const source = ctx.source(input?.source);
  if (!source || ![input?.containerId, input?.revision, input?.frame].every(text) ||
      source.id !== input.containerId || source.revision !== input.revision) {
    fail('model_revision_unverified', 'Cocokkan ID kontainer 3D, revisi, acuan dan sumber model dengan register.');
  }
  const qa = ctx.source(input?.qaSource);
  if (!qa || qa.id === source?.id) {
    fail('model_qa_unavailable', 'Rujuk bukti QA terpisah untuk versi model ini.');
  }
  const mode = input?.mode;
  if (!['walls', 'quantities', 'export'].includes(mode) ||
      (mode !== 'export' && (folder || input?.sha256 != null)) ||
      (mode !== 'walls' && input?.walls != null) || (mode !== 'quantities' && input?.elements != null)) {
    fail('model_mode_conflict', 'Pilih satu sumber model. Gunakan walls, quantities atau export dengan --model.');
  }
  if (issues.length) return { issues };

  let data;
  if (mode === 'quantities') {
    data = fromRegister(input, issues);
  } else {
    let snapshot;
    if (mode === 'export') {
      snapshot = await fromExport(input, folder, ctx.project, issues);
      if (!snapshot) return { issues };
    } else {
      try {
        const walls = normalizeWalls(input, '3D');
        snapshot = { ok: true, mode: '3D', geometry: { walls }, manifestHash: hash(walls), errors: [] };
      } catch (error) {
        fail('invalid_wall_model', error.message);
        return { issues };
      }
    }
    const measured = measureInspectedWalls(snapshot);
    for (const error of measured.errors) fail('model_measurement_failed', error);
    for (const row of measured.rows) {
      if (!text(row.id) || !text(row.type)) fail('invalid_model_label', 'Hilangkan spasi di awal atau akhir ID dan tipe elemen.');
    }
    const geometry = snapshot.geometry.walls.map(({ wall, footprint, base, top }) => ({ id: wall, footprint, base, top }));
    data = { elements: measured.rows, geometry, fingerprint: snapshot.manifestHash };
  }
  if (issues.length) return { issues };
  const { containerId, revision, frame, qaSource } = input;
  return { issues, mode, containerId, revision, frame, source: source.key, qaSource, ...data };
}
