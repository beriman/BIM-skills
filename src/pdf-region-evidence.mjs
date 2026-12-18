// Read one selected region from an authorized vector PDF. All interpretations remain candidates.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, sep } from 'node:path';

const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = data => createHash('sha256').update(data).digest('hex');
export const reviewPdfRegion = reason => ({ status: 'needs_review', reason, operations: [] });

export function readVectorPdfRegion(req, host, interpret) {
  const { file, source, page, region } = req ?? {};
  const { allowedRoot, verifyAuthorizedSource } = host ?? {};
  if (!text(file) || !text(allowedRoot) || !text(source?.id) || !text(source?.revision) ||
      !text(source?.projectId) || !Number.isInteger(page) || page < 1 || page > 1000 ||
      !Array.isArray(region) || region.length !== 4 || region.some(n => !Number.isInteger(n) || n < 0 || n > 2400) ||
      !region[2] || !region[3]) return reviewPdfRegion('incomplete_crop_binding_or_unit_convention');
  if (typeof verifyAuthorizedSource !== 'function') return reviewPdfRegion('source_not_authorized');
  try {
    const full = realpathSync(file);
    const rel = relative(realpathSync(allowedRoot), full);
    if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
      return reviewPdfRegion('source_outside_workspace');
    }
    const info = statSync(full);
    if (!info.isFile() || info.size > 20 * 1024 * 1024) return reviewPdfRegion('source_file_not_supported');
    const sourceHash = sha(readFileSync(full));
    if (verifyAuthorizedSource({ ...source, sourceHash }) !== true) return reviewPdfRegion('source_not_authorized');
    const [x, y, w, h] = region.map(String);
    const args = ['-f', String(page), '-l', String(page), '-r', '72', '-x', x, '-y', y, '-W', w, '-H', h, '-cropbox'];
    const options = { timeout: 5000, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] };
    const cropText = execFileSync('pdftotext', [...args, '-layout', full, '-'], options).toString('utf8').trim();
    if (!cropText) return reviewPdfRegion('no_vector_text_in_crop');
    const candidate = interpret(cropText.split(/\r?\n/).map(line => line.trim()));
    if (candidate.status !== 'candidate_for_review') return candidate;
    const cropPng = execFileSync('pdftoppm', [...args, '-singlefile', '-png', full], options);
    if (cropPng.subarray(1, 4).toString() !== 'PNG' || cropPng.readUInt32BE(16) !== region[2] ||
        cropPng.readUInt32BE(20) !== region[3]) return reviewPdfRegion('invalid_crop_bounds_or_render');
    if (sha(readFileSync(full)) !== sourceHash) return reviewPdfRegion('source_changed_during_read');
    return { ...candidate,
      evidence: { source, page, region, coordinates: 'cropbox top-left at 72 dpi', sourceHash, cropHash: sha(cropPng) },
      cropPng, operations: [] };
  } catch {
    return reviewPdfRegion('pdf_tool_or_source_unavailable');
  }
}
