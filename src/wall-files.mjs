import { createHash } from 'node:crypto';
import { wallIntent, hasUnit } from './wall-geometry.mjs';
import { renderPlanSvg, renderModelSvg } from './wall-svg.mjs';
import { renderPlanDxf } from './wall-dxf.mjs';
import { wallMesh } from './wall-obj.mjs';
import { renderModelIfc } from './wall-ifc.mjs';

export function normalizeWalls(input, mode) {
  if (!['2D', '3D', 'both'].includes(mode)) throw new Error('Pilih mode 2D, 3D atau both.');
  const { frame, units, walls } = input ?? {};
  if (typeof frame !== 'string' || !frame.trim() || !hasUnit(units) || !Array.isArray(walls) || !walls.length) {
    throw new Error('Isi frame, units (mm, cm atau m) dan daftar walls.');
  }
  const ids = new Set();
  return walls.map((row, index) => {
    const label = 'Dinding ' + (index + 1);
    if ((row?.frame !== undefined && row.frame !== frame) || (row?.units !== undefined && row.units !== units)) {
      throw new Error(label + ' harus memakai frame dan units yang sama dengan dokumen.');
    }
    const intent = wallIntent({ ...row, frame, units }, mode !== '2D');
    if (!intent) {
      const fields = 'wall, type, start, end dan width positif';
      const extra = mode === '2D' ? '' : '. Untuk 3D, isi base dan top dengan top lebih tinggi dari base';
      throw new Error(label + ' tidak valid. Periksa ' + fields + extra + '.');
    }
    if (ids.has(intent.wall.trim())) throw new Error(label + ' memakai ID yang sama dengan dinding lain.');
    ids.add(intent.wall.trim());
    return intent;
  });
}

// Local drafting only. Never treat dimensions supplied here as reviewed project evidence.
export function createWallFiles(input, mode = 'both', trace) {
  const intents = normalizeWalls(input, mode);
  const { frame } = input;
  const files = {};
  if (mode !== '3D') {
    files['denah-2d.svg'] = renderPlanSvg(intents);
    files['denah-2d.dxf'] = renderPlanDxf(intents);
  }
  if (mode !== '2D') {
    files['model-3d.svg'] = renderModelSvg(intents);
    files['model-3d.obj'] = wallMesh(intents).obj;
    files['model-3d.ifc'] = renderModelIfc(intents);
  }
  // A digest identifies these exact draft bytes. It does not attest a CDE revision or approval.
  const sha256 = Object.fromEntries(Object.entries(files).map(([name, content]) =>
    [name, createHash('sha256').update(content).digest('hex')]));
  files['geometri.json'] = JSON.stringify({ status: 'proposal_only', mode, frame, units: 'mm', walls: intents,
    informationManagement: { ...(trace ?? { mode: 'local' }), cdeState: null, sha256 } }, null, 2) + '\n';
  return files;
}
