---
name: bim-5d-kuantitas-biaya
description: Rekonsiliasi kuantitas BIM dengan item RAB atau BoQ dan susun estimasi bertanggal. Gunakan ketika QS perlu melacak selisih kuantitas, basis ukur, dan tarif.
---

# 5D · Kuantitas dan biaya

## Masukan

Paket 3D dan QA berversi, RAB/BoQ dan addendum yang berlaku, RKS atau aturan pengukuran, batas cakupan paket, serta sumber tarif, mata uang dan tanggal. Ambil hasil ukur melalui [Material Takeoff](../material-quantity-takeoff/SKILL.md).

## Langkah kerja

1. Sepakati objek ukur, versi model dan BoQ, unit, bruto/neto, penanganan bukaan, waste, pembulatan dan toleransi dengan QS. Catat pengecualian dan sampel cek gambar.
2. Hubungkan kuantitas per elemen atau kelompok ke kode BoQ, lingkup dan unit. Dokumentasikan konversi atau pembagian kuantitas, item belum dimodelkan, dan pemeriksaan duplikasi. Tandai basis ukur yang berbeda.
3. Rekonsiliasi kuantitas model dan BoQ. Tampilkan delta, toleransi, sumber dan dugaan penyebab untuk diperiksa. Buat draf klarifikasi jika dasar atau selisih belum dapat dikonfirmasi.
4. Untuk baris yang lolos, dokumentasikan perhitungan kuantitas × tarif, sumber tarif, tanggal dan mata uang. Catat nilai item kontrak dalam kolom tersendiri dan rujuk versi BoQ/perjanjian yang berlaku.

## Keluaran dan kriteria lulus

Register berisi ID elemen, versi model, metode ukur dan pengecualian, item serta versi BoQ, unit, kuantitas model dan BoQ, delta, tarif bertanggal, estimasi dan nilai item kontrak. QS dapat menelusuri serta menghitung ulang setiap baris sebelum penggunaan berikutnya.

Catat tujuan dan penerima register, misalnya tinjauan estimasi internal oleh QS, serta periksa keberlakuan model, BoQ dan tarif untuk tujuan itu. Kaitkan pemeriksaan QS dengan versi register dan sumber yang digunakan sesuai proses pertukaran proyek. Batasi akses tarif dan nilai kontrak mengikuti aturan proyek. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Kondisi berhenti

Tahan estimasi baris terkait bila model atau sumber belum sah untuk tujuan ini, lingkup/unit tidak sepadan, tarif belum didukung, atau delta melewati toleransi yang disepakati. Ajukan pemeriksaan QS dan simpan rekonsiliasi sebagai draf.

## Kasus uji sintetis

Catat basis ukur, selisih dan nilai yang dapat ditinjau QS pada [contoh register](assets/register.csv) (`SIM-5D-01` dan `SIM-5D-02`).

Partisi berukuran 3,20 × 2,70 m memiliki luas kotor satu sisi 8,64 m². Item AR-014 menggunakan estimasi Rp2.160.000 pada tarif Rp250.000/m². BoQ pembanding 10 m² menghasilkan delta −1,36 m² dan tahap 5D menahan estimasi. Jalankan `node examples/contractor-package.mjs --stage 5D boq-mismatch` untuk kontrol negatif.
