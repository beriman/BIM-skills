import { lstat, mkdir, readdir, realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

// Resolve the nearest existing parent first so a new subdirectory cannot alter the model under review.
async function canonical(folder) {
  let cursor = resolve(folder);
  const rest = [];
  for (;;) {
    try {
      return join(await realpath(cursor), ...rest.reverse());
    } catch (e) {
      if (e.code !== 'ENOENT' || dirname(cursor) === cursor) throw e;
      rest.push(basename(cursor));
      cursor = dirname(cursor);
    }
  }
}

export async function destination(folder, ...inputs) {
  const directory = resolve(folder);
  for (const modelFolder of inputs.filter(Boolean)) {
    const path = relative(await canonical(modelFolder), await canonical(directory));
    if (!path || (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep))) {
      throw new Error('Simpan hasil proyek di luar folder ekspor model atau tabel masukan.');
    }
  }
  await mkdir(directory, { recursive: true });
  if (!(await lstat(directory)).isDirectory() || (await readdir(directory)).length) {
    throw new Error('Gunakan folder keluaran baru atau kosong tanpa tautan simbolik.');
  }
  return directory;
}
