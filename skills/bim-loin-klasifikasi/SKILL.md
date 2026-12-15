---
name: bim-loin-klasifikasi
description: "Tentukan tingkat kebutuhan informasi per objek dan milestone. Rinci geometri, atribut, dokumen, kamus data, pemetaan parameter dan klasifikasi untuk pertukaran BIM."
---

# Tingkat kebutuhan informasi dan klasifikasi

Gunakan ketika kebutuhan pertukaran masih umum, ketika berbagai disiplin menamai parameter serupa, atau saat menyiapkan validasi IFC. Minta persyaratan pertukaran, maksud keputusan, objek dan milestone yang dicakup, ketentuan satuan, serta skema klasifikasi dan format yang diadopsi proyek. [acuan ISO 19650](../../references/iso-19650-workflow.md)

## Cara kerja

1. **Tetapkan tingkat kebutuhan untuk tiap pertukaran.** Uraikan *level of information need* per kelompok objek dan milestone dalam kebutuhan geometri, informasi alfanumerik dan dokumentasi. Untuk geometri, pilih representasi, dimensi, lokasi, acuan koordinat serta toleransi yang relevan. Untuk data, tentukan identitas dan atribut yang akan dipakai. Untuk dokumen, tentukan bukti dan revisi atau tahap yang sesuai. Jika proyek memakai label LOD, minta definisi dan pemetaan proyek agar geometri, atribut dan dokumen dapat diperiksa secara eksplisit.
2. **Buat kamus data.** Catat identitas properti, definisi, tipe data, satuan, nilai yang diizinkan, sifat wajib atau bersyarat, penerima, sumber dan metode pemeriksaan. Tentukan apakah nilai berlaku pada tipe atau instans dan bagaimana data kosong dilaporkan. Misalnya, interval penggantian filter memerlukan unit, sumber teknis dan konteks jam operasi atau periode kalender. Catat kepemilikan definisi dan versi kamus.
3. **Petakan parameter dan klasifikasi.** Hubungkan nama parameter pada alat sumber ke nama properti pada format pertukaran, termasuk konversi satuan atau nilai enumerasi. Rekam nama dan versi sistem klasifikasi serta kode yang dipilih untuk objek. Simpan ID objek yang stabil dan gunakan kode klasifikasi untuk kategori. Jika kode, unit atau cakupan properti belum jelas, minta pengelola kamus atau pemberi persyaratan mengonfirmasi pemetaan.
4. **Uji pada sampel yang representatif.** Untuk tiap kebutuhan wajib, baca satu sampel pada sumber dan hasil pertukaran, lalu bandingkan nilai, tipe, unit, lokasi serta tautan bukti. Catat pemeriksaan manual dan, bila proyek mengadopsi IDS, uji aturan data yang dapat diperiksa oleh alat. Jika ekspor atau pemeriksa tidak tersedia, tandai bagian belum diuji dan siapkan langkah untuk pengelola alat. [Pemeriksaan IDS](../bim-ids/SKILL.md)

## Keluaran dan verifikasi

Isi matriks kebutuhan per tipe objek dan milestone. Lampirkan versi kamus dan bukti bahwa alat penerima membaca nilai yang dimaksud. [contoh register](assets/register.csv)

## Kriteria lulus

Kebutuhan geometri, atribut dan dokumen memiliki kriteria yang dapat diuji. Pemetaan menyimpan lingkup properti, tipe data, satuan dan klasifikasi yang disepakati. Tahan pengesahan baris ketika tafsir label LOD, definisi atribut wajib atau sumber bukti belum disepakati.

## Kasus uji sintetis

- `SIM-LOIN-01` siap ditinjau. Untuk koordinasi P1, sumbu berada di GRID-A, tebal 100 mm, tipe P1-100 dan detail mengacu pada RKS-09 R02.
- `SIM-LOIN-02` perlu klarifikasi. Interval penggantian filter AHU-01 tertulis 6 tanpa satuan. Minta pengelola aset mengonfirmasi definisi dan bukti sebelum pemetaan final.
