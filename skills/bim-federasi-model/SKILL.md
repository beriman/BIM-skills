---
name: bim-federasi-model
description: "Gabungkan model arsitektur, struktur, MEP dan sipil untuk peninjauan lintas disiplin. Hasilkan manifest federasi, pemeriksaan link dan koordinat, serta keputusan kesiapan sebelum menjalankan clash detection."
---

# Federasi model lintas disiplin

Gunakan saat menyiapkan satu snapshot koordinasi. Minta BEP, pembagian model, matriks penyerahan, register kontainer, konfigurasi tautan, bukti survei serta zona dan fase pemeriksaan. Pastikan identitas, revisi, keadaan CDE dan izin penggunaan tiap kontainer sesuai tujuan [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Cara kerja

1. Susun struktur federasi per disiplin, bangunan, zona dan fase. Tetapkan model otoritatif per lingkup bersama penanggung jawabnya. Catat ID kontainer, revisi, format, ID ekspor atau checksum bila tersedia, dependensi, cakupan, pemilik dan waktu snapshot. Tandai area kosong dengan penjelasan dan PIC. Bila versi beberapa disiplin berbeda jadwal, minta koordinator menetapkan baseline pertukaran yang dapat dipakai bersama.
2. Sambungkan sumber sebagai tautan pada salinan atau ruang peninjauan sesuai alat yang tersedia. Periksa tautan hilang, duplikasi antar model, tautan bertingkat dan objek salinan. Ikat setiap set model pada transformasi yang tercatat. Baca kembali posisi dan skala dari federasi setelah impor. Cocokkan satuan, orientasi, level, grid dan titik kontrol yang disepakati bersama [skill survei dan koordinat](../bim-survei-koordinat/SKILL.md). Catat per tautan selisih horizontal dan vertikal terhadap batas proyek.
3. Uji ruang lingkup dengan filter fase, opsi desain, bangunan dan zona yang ditetapkan. Periksa jumlah atau ID sampel dari tiap disiplin serta perpotongan grid lintas model. Deteksi kategori atau sistem yang hilang akibat pengaturan ekspor dan referensi ulang yang membuat objek ganda. Simpan bukti lokasi dengan ID elemen, revisi dan konfigurasi tampilan yang dapat diulang.
4. Rekam hasil pada [contoh register](assets/register.csv). Jika alat tidak tersedia, minta manifest ekspor, daftar tautan beserta transformasi dan XYZ titik sampel yang dapat dihitung ulang. Tahan zona terdampak jika revisi, transformasi, cakupan atau izin penggunaan belum terverifikasi. Minta pemilik model membetulkan link atau sumber dan periksa ulang snapshot setelah perubahan.
5. Serahkan manifest, tampilan tinjauan, register dan pengecualian yang tercatat kepada koordinator. Pakai snapshot yang ditinjau untuk menyusun pasangan uji pada [skill clash detection](../navisworks-clash-detection/SKILL.md) jika itu alat yang dipilih proyek.

## Kriteria lulus

Seluruh tautan wajib dan cakupan zona tersedia dalam baseline. Uji posisi memenuhi toleransi untuk arah horizontal dan vertikal. Kepemilikan model dan filter peninjauan jelas, revisi dapat ditelusuri dan hasil dapat diulang. `siap_ditinjau` berlaku pada tautan yang telah diperiksa. Koordinator memutuskan kesiapan snapshot untuk clash.

## Kasus uji sintetis

- `SIM-FED-01`. Link struktur STR-MDL-02 R02 menunjukkan selisih `8 mm` horizontal dan `4 mm` vertikal pada titik kontrol CP-03 yang memenuhi batas `15 mm` dan `10 mm`. Cakupan L02-A serta fase cocok. Hasil link `siap_ditinjau`.
- `SIM-FED-02`. Link MEP-MDL-02 R02 memakai transformasi yang sama dalam konfigurasi, tetapi setelah impor CP-03 berbeda `8 mm` horizontal dan `120 mm` vertikal. Hasil `perlu_klarifikasi`. Pemilik model memeriksa acuan elevasi ekspor sebelum clash dijalankan di zona itu.
