# BIM-skills

**40 skill BIM berbahasa Indonesia, 12 alur kerja dan 80 kasus sintetis.** Gunakan [BIM lengkap](skills/bim-lengkap/SKILL.md) untuk memilih pekerjaan, [katalog skill](skills/README.md) untuk membuka satu panduan, atau [alur lintas tim](workflows/bim-lifecycle.md) untuk menyiapkan paket proyek. Setiap panduan memuat masukan, langkah kerja, kriteria lulus dan contoh register.

## Mulai bekerja

| Saya perlu | Buka |
| --- | --- |
| Menetapkan EIR, BEP, akses CDE dan rencana penyerahan | [Kebutuhan pemilik](skills/bim-kebutuhan-informasi/SKILL.md) · [BEP dan mobilisasi](skills/bim-bep-mobilisasi/SKILL.md) · [TIDP dan MIDP](skills/README.md) |
| Mengoordinasikan survei, gedung atau jalan | [Acuan koordinat](skills/bim-survei-koordinat/SKILL.md) · [Arsitektur](skills/bim-arsitektur/SKILL.md) · [Struktur](skills/bim-struktur/SKILL.md) · [MEP](skills/bim-mep/SKILL.md) · [Infrastruktur](skills/bim-infrastruktur/SKILL.md) |
| Menggambar, memodelkan dan memeriksa pertukaran | [2D dan 3D](workflows/gambar-2d-3d.md) · [IFC](skills/bim-openbim-ifc/SKILL.md) · [IDS](skills/bim-ids/SKILL.md) · [BCF](skills/bim-isu-bcf/SKILL.md) |
| Mengolah jadwal, volume, biaya dan kinerja | [4D](skills/bim-4d-konstruksi/SKILL.md) · [Kuantitas](skills/material-quantity-takeoff/SKILL.md) · [5D](skills/bim-5d-kuantitas-biaya/SKILL.md) · [Karbon dan energi](skills/bim-karbon-energi/SKILL.md) |
| Meninjau pelaksanaan dan operasi | [Lapangan](skills/bim-konstruksi-lapangan/SKILL.md) · [K3](skills/bim-k3/SKILL.md) · [As-built](skills/bim-as-built/SKILL.md) · [Commissioning](skills/bim-commissioning/SKILL.md) · [Serah terima](skills/bim-serah-terima/SKILL.md) · [Operasi aset](skills/bim-operasi-aset/SKILL.md) |

**Dengan agen.** Gunakan panduan utama bersama dokumen yang boleh diakses. Contoh permintaan yang dapat diberikan ke agen yang mendukung skill ini.

> Gunakan `$bim-lengkap` untuk koordinasi struktur dan MEP lantai 2. Cocokkan revisi dan koordinat, periksa lintasan DU-01 di dekat balok B-01, lalu susun register isu dan draf RFI jika perlu. Sebutkan bukti yang masih kurang. Jangan mengubah model sumber.

**Dengan Excel.** Unduh [register koordinasi](templates/Register-BIM.xlsx), simpan salinan per proyek, lalu isi kode proyek di G5. Gunakan baris 9–108 untuk 100 temuan. Pilih skill dan status dari daftar. Kolom terakhir menandai isian yang harus diperiksa. Lembar Katalog dan Contoh terpisah dari penghitungan. Gunakan ID yang sama dalam CSV teknis. Excel dan CSV tidak tersinkronisasi otomatis.

**Dengan terminal.** Jalankan dari akar paket menggunakan Node.js 22+. Alat ini bekerja lokal tanpa akun atau dependensi npm.

```sh
node scripts/bim.mjs cari "benturan"
node scripts/bim.mjs alur
node scripts/bim.mjs mulai koordinasi --out ./koordinasi-l02
```

Baca `koordinasi-l02/MULAI.md`, isi `register/` dan jalankan `node scripts/bim.mjs periksa ./koordinasi-l02`. Register kosong dan klarifikasi yang masih terbuka akan ditandai. Pilih ID satu skill, satu alur, atau `semua`. [Panduan register dan contoh koordinasi](workflows/bim-lifecycle.md) menjelaskan cara membaca hasilnya. Simpan data proyek di lokasi yang diizinkan, di luar repositori publik.

## Memasang skill

Untuk Codex, gunakan ZIP portabel atau buat sendiri dari salinan repositori sumber yang bersih dengan Python 3.10+.

```sh
python3 scripts/package-skill.py --out bim-lengkap.zip
```

Ekstrak folder `bim-lengkap` ke `.agents/skills/` pada proyek tujuan atau ke `$HOME/.agents/skills/` untuk pemakaian pribadi. Pastikan terdapat `bim-lengkap/SKILL.md`. Panggil `$bim-lengkap` dari proyek tersebut. Lihat [dokumentasi skill Codex](https://developers.openai.com/codex/skills/) untuk lokasi dan penemuan skill. Agen lain dapat membaca panduan utama dan mengikuti tautan relatif.

ZIP mempunyai satu titik masuk. Seluruh panduan teknis disertakan sebagai `panduan.md`, bersama contoh, alat, buku kerja dan 40 CSV kosong di `templates/register-kosong/`. Jalankan perintah contoh dari folder `bim-lengkap` hasil ekstraksi. Gunakan repositori sumber untuk membuat ZIP baru atau menjalankan seluruh tes.

## Acuan BIM

[ISO 19650](references/iso-19650-workflow.md) menjadi acuan pengelolaan informasi sejak perencanaan hingga operasi aset. Gunakan [skill ISO 19650](skills/bim-iso-19650/SKILL.md) bersama setiap skill teknis. Periksa tujuan, revisi, klasifikasi dan status penggunaan sumber menurut standar informasi proyek.

Coba `node examples/contractor-package.mjs --out ./tinjauan-p1` untuk melihat hubungan denah dan model dengan TIDP, MIDP dan bukti sumber di `geometri.json`. Bandingkan dengan `node examples/contractor-package.mjs wrong-suitability --stage 2D`. Pada contoh kedua, denah Published tertahan karena kode penggunaannya tidak sesuai. Contoh ini menguji sebagian pemeriksaan dan tidak memberikan sertifikasi ISO.

## Buat denah 2D dan model 3D

| Denah 2D | Model 3D |
| --- | --- |
| [![Denah tiga partisi dengan dimensi](examples/preview/denah-2d.svg)](examples/preview/denah-2d.svg) | [![Aksonometri tiga partisi](examples/preview/model-3d.svg)](examples/preview/model-3d.svg) |

Dari akar repo, jalankan contoh tiga partisi lurus dengan Node.js 22+ tanpa instalasi dependensi.

```sh
node examples/drawing-2d-3d.mjs --out ./bim-preview
node scripts/bim.mjs verifikasi ./bim-preview
node scripts/bim.mjs kuantitas ./bim-preview --out ./kuantitas.csv
```

Buka `bim-preview/denah-2d.svg` dan `bim-preview/model-3d.svg` di peramban. Folder yang sama berisi DXF untuk CAD, model IFC4 dan OBJ, serta data geometri dalam mm. Setiap berkas adalah draf lokal. Gunakan folder baru atau kosong.

Untuk memakai ukuran sendiri, salin [contoh JSON](examples/partitions.json), lalu ikuti [panduan 2D dan 3D](workflows/gambar-2d-3d.md). Pilih `--mode 2D` bila data tinggi belum tersedia atau `--mode 3D` untuk model saja. Pilot mendukung dinding lurus tanpa bukaan atau sambungan otomatis. [Rekap kuantitas](skills/material-quantity-takeoff/SKILL.md) menghitung panjang sumbu serta luas bruto satu sisi dan volume bila tinggi tersedia.

## Pemeriksaan paket kontraktor

- [Katalog skill dalam urutan kerja](skills/README.md)
- [Workflow, manifest, dan contoh sintetis per tahap](workflows/kontraktor-paket-awal.md)
- [Harness dengan adapter model dan alat](src/harness.mjs)

Jalankan contoh lengkap dengan `node examples/contractor-package.mjs`, atau satu tahap dengan `node examples/contractor-package.mjs --stage 4D`. Jalankan `node --test` untuk seluruh tes. Tes untuk PDF vektor memakai Poppler bila tersedia.

## Cakupan otomatisasi

Perintah `verifikasi` membandingkan isi berkas dengan hash dan geometri draf. [Latihan openBIM](workflows/bim-lifecycle.md) menambahkan uji IDS dan pembuatan isu BCF dengan Python opsional. Kedua contoh menggunakan data sintetis. Pemeriksaan register menilai struktur data dan kesiapan internal. Gunakan prosedur proyek untuk keputusan teknis, pemeriksaan independen, otorisasi dan penerimaan.

### Uji integrasi openBIM opsional

Untuk memeriksa IFC terhadap IDS milik proyek, ikuti [pemeriksa IDS lokal](skills/bim-ids/SKILL.md). Gunakan berkas yang diizinkan. Laporan JSON mencatat versi, hash, jumlah objek dan temuan. Pemeriksaan IDS terbatas pada aturan yang dibaca. Contoh BCF hanya menyiapkan topik P2 pada model sintetis.

Untuk mengulang tes integrasi dari repositori sumber, gunakan Python 3.12 dan Node.js 22+. Instalasi pertama memerlukan akses ke paket Python.

```sh
python3 -m venv .venv-ids
.venv-ids/bin/python -m pip install ifctester==0.9.0 ifcopenshell==0.9.0.post1 bcf-client==0.9.0
.venv-ids/bin/python test/openbim.py -v
```

Di Windows gunakan `py -3.12` dan `.venv-ids\Scripts\python.exe`. Tes menghasilkan model di folder sementara, memeriksa kasus IDS valid dan gagal, lalu membuka arsip BCF untuk mencocokkan GUID P2.

### Integrasi yang belum dipasang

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
