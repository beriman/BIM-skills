# BIM-skills

SOP dan alat BIM kontraktor untuk menggambar denah 2D, membuat model 3D, serta memeriksa paket dari TIDP dan MIDP hingga 4D–7D. Skill dapat dibaca GPT, Qwen, atau LLM lain. Contoh menggunakan data sintetis dan berjalan tanpa CDE atau akun.

## Acuan BIM

[ISO 19650](references/iso-19650-workflow.md) menjadi acuan pengelolaan informasi sejak perencanaan hingga serah terima. Gunakan [skill ISO 19650](skills/bim-iso-19650/SKILL.md) bersama setiap skill teknis. Periksa tujuan, revisi, klasifikasi dan status penggunaan sumber menurut standar informasi proyek.

Coba `node examples/contractor-package.mjs --out ./tinjauan-p1` untuk melihat hubungan denah dan model dengan TIDP, MIDP dan bukti sumber di `geometri.json`. Bandingkan dengan `node examples/contractor-package.mjs wrong-suitability --stage 2D`. Pada contoh kedua, denah Published tertahan karena kode penggunaannya tidak sesuai. Contoh ini menguji sebagian pemeriksaan dan tidak memberikan sertifikasi ISO.

## Buat denah 2D dan model 3D

| Denah 2D | Model 3D |
| --- | --- |
| [![Denah tiga partisi dengan dimensi](examples/preview/denah-2d.svg)](examples/preview/denah-2d.svg) | [![Aksonometri tiga partisi](examples/preview/model-3d.svg)](examples/preview/model-3d.svg) |

Dari akar repo, jalankan contoh tiga partisi lurus dengan Node.js 22+ tanpa instalasi dependensi.

```sh
node examples/drawing-2d-3d.mjs --out ./bim-preview
```

Buka `bim-preview/denah-2d.svg` dan `bim-preview/model-3d.svg` di peramban. Folder yang sama berisi DXF untuk CAD, model IFC4 dan OBJ, serta data geometri dalam mm. Setiap berkas adalah draf lokal. Gunakan folder baru atau kosong.

Untuk memakai ukuran sendiri, salin [contoh JSON](examples/partitions.json), lalu ikuti [panduan 2D dan 3D](workflows/gambar-2d-3d.md). Pilih `--mode 2D` bila data tinggi belum tersedia atau `--mode 3D` untuk model saja. Pilot mendukung dinding lurus tanpa bukaan atau sambungan otomatis.

## Pemeriksaan paket kontraktor

- [Katalog skill dalam urutan kerja](skills/README.md)
- [Subskill Tahap 0 untuk membaca dan memahami proyek](workflows/pemahaman-proyek.md)
- [Workflow, manifest, dan contoh sintetis per tahap](workflows/kontraktor-paket-awal.md)
- [Harness dengan adapter model dan alat](src/harness.mjs)

Jalankan contoh lengkap dengan `node examples/contractor-package.mjs`, atau satu tahap dengan `node examples/contractor-package.mjs --stage 4D`. Jalankan `node --test` untuk seluruh tes. Tes untuk PDF vektor memakai Poppler bila tersedia.

## Integrasi yang belum dipasang

Adapter GPT atau Qwen memetakan tool call ke `{name, args}`. Adapter CDE/MCP mengembalikan identitas proyek, dokumen dan revisi yang terverifikasi. Pemeriksaan izin ini dikerjakan host dari identitas pengguna; jangan isi metadata itu dari jawaban model. Format data contoh bukan API produksi. Harness melampirkan sumber yang lolos pemeriksaan akses, bukan memverifikasi semua klaim dalam teks draf.

Harness proyek hanya membaca sumber. Ekspor draf lokal tidak mengubah gambar asli, RVT atau CDE. Fase berikutnya adalah add-in Revit Windows yang baca model yang diizinkan, lalu perubahan pada salinan dengan persetujuan spesifik, cek ulang revisi serta nilai awal, transaksi, dan jejak perubahan. Tidak ada sync central otomatis.

## Workflow penyerahan BIM v1

Mulai dari contoh **koordinasi dan penyerahan model ARS + MEP satu lantai**, bukan dari merek software. File
[workflows/bim-delivery.v1.json](workflows/bim-delivery.v1.json) adalah peta tahap dan ID skill yang bisa dikonsumsi GPT,
Qwen, atau harness lain. [Baca cara menjalankan dan batasnya](workflows/README.md).

```sh
node examples/bim-delivery.synthetic.mjs
node --test
```
