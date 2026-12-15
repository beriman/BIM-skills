import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mountScene } from './scene.mjs';
import { mountReport } from './dashboard.mjs';

const css = readFileSync(new URL('./view.css', import.meta.url), 'utf8');

// Embed only our own functions as executable code. Treat all project fields as data.
export function projectView(report) {
  const application = ('(' + mountReport + ')(JSON.parse(document.getElementById("data").textContent),' +
    mountScene + ');').replace(/\r\n?/g, '\n');
  const hash = createHash('sha256').update(application).digest('base64');
  const serialized = JSON.stringify(report).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
  return `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Tinjauan proyek BIM</title>
<style>${css}</style>
</head><body>
<header>
  <div class="wrap">
    <div class="brand">
      <svg viewBox="0 0 44 44" role="img" aria-label="BIM" width="42" height="42">
        <path d="M3 12 22 2l19 10-19 10Z" fill="#70d8cb"/>
        <path d="M3 17 19.5 26v16L3 33Z" fill="#d6eeff"/>
        <path d="M24.5 26 41 17v16l-16.5 9Z" fill="#74a9f4"/>
      </svg>
      <div><small id="mode">TINJAUAN BIM</small><h1 id="project">Proyek</h1></div>
    </div>
    <div class="meta"><span id="asOf"></span><span id="verdict"></span></div>
  </div>
</header>
<nav aria-label="Bagian laporan"><div id="nav" class="wrap"></div></nav>
<main class="wrap" id="page"></main>
<noscript>Aktifkan JavaScript lokal untuk membuka tinjauan interaktif atau gunakan laporan.json dan tabel CSV.</noscript>
<footer class="wrap">Draf lokal dengan acuan ISO 19650. Pemeriksaan memakai sumber yang dinyatakan dalam masukan. Verifikasi bukti dan kewenangan CDE tetap dilakukan tim proyek.</footer>
<script type="application/json" id="data">${serialized}</script>
<script>${application}</script>
</body></html>
`;
}
