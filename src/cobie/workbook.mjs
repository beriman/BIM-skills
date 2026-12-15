import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dateFields, gridOf, headers, pickColumn, realFields, required } from './schema.mjs';
import { keyFields } from './relations.mjs';

export function workbookInput(tables, project) {
  const pick = Object.fromEntries(Object.entries(headers).map(([sheet, fields]) =>
    [sheet, fields.map(field => pickColumn(sheet, field))]));
  return { grids:gridOf(tables), required, pick, keyFields, realFields:[...realFields], dateFields:[...dateFields],
    synthetic:project?.synthetic ?? tables.Facility?.some(row => /^SIM-/.test(row.Name)) };
}

// The Node CLI, CSV exchange and reports work without the optional spreadsheet runtime.
export async function makeWorkbook(tables, project) {
  const { CODEX_PRIMARY_RUNTIME_NODE: executable, CODEX_PRIMARY_RUNTIME_NODE_MODULES: modules } = process.env;
  if (!executable || !modules) {
    throw new Error('Opsi --xlsx memerlukan runtime spreadsheet Codex. Jalankan --out tanpa --xlsx untuk tabel CSV dan laporan.');
  }
  const work = await mkdtemp(join(tmpdir(), 'bim-cobie-'));
  try {
    await symlink(modules, join(work,'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    await copyFile(new URL('../../scripts/write-cobie-xlsx.mjs', import.meta.url), join(work,'builder.mjs'));
    const result = spawnSync(executable, ['builder.mjs'], {
      cwd:work, input:JSON.stringify(workbookInput(tables, project)), encoding:'utf8', timeout:180000, maxBuffer:2*1024*1024,
    });
    if (result.status !== 0) throw new Error('Buku kerja gagal dibuat. Periksa runtime spreadsheet atau gunakan --out tanpa --xlsx.');
    return await readFile(join(work,'COBie-V3.xlsx'));
  } finally {
    await rm(work, { recursive:true, force:true });
  }
}
