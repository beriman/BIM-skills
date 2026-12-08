# BIM-skills

SOP dan harness read-only untuk workflow BIM kontraktor, dari penerimaan paket sampai TIDP, MIDP, dan 3D–7D. Skill dapat dibaca GPT, Qwen, atau LLM lain. Contoh menggunakan data sintetis dan berjalan tanpa CDE atau akun.

- [Katalog skill dalam urutan kerja](skills/README.md)
- [Subskill Tahap 0 untuk membaca dan memahami proyek](workflows/pemahaman-proyek.md)
- [Workflow, manifest, dan contoh sintetis per tahap](workflows/kontraktor-paket-awal.md)
- [Harness dengan adapter model dan alat](src/harness.mjs)

Jalankan contoh lengkap dengan `node examples/contractor-package.mjs`, atau satu tahap dengan `node examples/contractor-package.mjs --stage 4D`. Jalankan `node --test` untuk seluruh tes. Contoh dan tes memakai Node.js 22+ tanpa instalasi dependensi.

## Integrasi yang belum dipasang

Adapter GPT atau Qwen memetakan tool call ke `{name, args}`. Adapter CDE/MCP mengembalikan identitas proyek, dokumen dan revisi yang terverifikasi. Pemeriksaan izin ini dikerjakan host dari identitas pengguna; jangan isi metadata itu dari jawaban model. Format data contoh bukan API produksi. Harness melampirkan sumber yang lolos pemeriksaan akses, bukan memverifikasi semua klaim dalam teks draf.

Versi ini tidak menyediakan aksi edit. Fase berikutnya adalah add-in Revit Windows yang baca model yang diizinkan, lalu perubahan pada salinan dengan persetujuan spesifik, cek ulang revisi serta nilai awal, transaksi, dan jejak perubahan. Tidak ada sync central otomatis.

## Workflow penyerahan BIM v1

Mulai dari contoh **koordinasi dan penyerahan model ARS + MEP satu lantai**, bukan dari merek software. File
[workflows/bim-delivery.v1.json](workflows/bim-delivery.v1.json) adalah peta tahap dan ID skill yang bisa dikonsumsi GPT,
Qwen, atau harness lain. [Baca cara menjalankan dan batasnya](workflows/README.md).

```sh
node examples/bim-delivery.synthetic.mjs
node --test
```
