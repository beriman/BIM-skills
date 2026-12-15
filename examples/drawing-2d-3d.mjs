import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createWallFiles } from '../src/wall-files.mjs';

// Validate and render the complete batch before creating an output directory.
export function writeWallFiles(out, input, mode, trace) {
  const files = createWallFiles(input, mode, trace);
  const folder = resolve(out);
  mkdirSync(folder, { recursive: true });
  if (readdirSync(folder).length) throw new Error('Pilih folder keluaran baru atau kosong agar hasil tidak bercampur.');
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(folder, name), content, { flag: 'wx' });
  }
  return { folder, files: Object.keys(files) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({ options: {
      mode: { type: 'string', default: 'both' },
      input: { type: 'string' },
      out: { type: 'string', default: 'bim-preview' },
      help: { type: 'boolean', short: 'h' },
    } });
    if (values.help) {
      console.log('node examples/drawing-2d-3d.mjs [--mode 2D|3D|both] [--input ukuran.json] [--out folder-baru]');
    } else {
      const source = values.input ?? new URL('./partitions.json', import.meta.url);
      const input = JSON.parse(readFileSync(source, 'utf8'));
      console.log(JSON.stringify(writeWallFiles(values.out, input, values.mode), null, 2));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
