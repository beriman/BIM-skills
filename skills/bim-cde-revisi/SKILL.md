---
name: bim-cde-revisi
description: "Siapkan atau audit aturan CDE, penamaan, status penggunaan, revisi, log perubahan dan transmittal untuk menentukan versi yang boleh dipakai."
---

# CDE, revisi dan distribusi informasi

Gunakan saat menyiapkan lingkungan data bersama (CDE), menerima dokumen baru, atau memeriksa versi yang berlaku untuk koordinasi, konstruksi, atau serah terima. Minta standar informasi proyek, daftar peran dan izin, matriks tujuan penggunaan, register kontainer, log perubahan dan transmittal. Gunakan sumber CDE yang berwenang untuk proyek dan paket tersebut. [acuan ISO 19650](../../references/iso-19650-workflow.md)

## Cara kerja

1. **Siapkan alur dan aturan penamaan.** Petakan ruang kerja tim, pemeriksaan sebelum berbagi, otorisasi publikasi, penarikan dan pengarsipan. Untuk tiap peralihan, tentukan siapa yang memeriksa, bukti yang diperlukan dan pihak yang menjalankan tindakan. Pakai skema penamaan, klasifikasi, revisi dan kode penggunaan yang disepakati proyek. Uji ID ganda, izin peran, riwayat perubahan serta pemulihan versi di ruang uji bila tersedia.
2. **Verifikasi sumber per tujuan.** Untuk tiap kontainer, cocokkan ID dan revisi persis pada metadata CDE dan isi berkas seperti title block. Catat keadaan WIP, Shared, Published atau Archive bersama kode status penggunaan terpisah. Cocokkan pasangan tersebut dengan tujuan yang diizinkan untuk zona dan penunjukan terkait. Bila terdapat lebih dari satu terbitan, konfirmasi revisi yang berlaku untuk tujuan ini pada register resmi.
3. **Rekam perubahan dan dampak.** Tautkan revisi sebelumnya dan penggantinya, alasan perubahan, referensi keputusan dan tanggal efektif bila tercatat. Identifikasi lembar, model, rencana kerja dan pengguna yang bergantung pada versi terdahulu. Untuk koreksi atau penarikan, minta pengendali dokumen menjalankan prosedur proyek dan rekam bukti pemberitahuan. Pertahankan versi historis melalui alur arsip.
4. **Periksa transmittal.** Cocokkan daftar kontainer dan revisi dengan versi berkas yang dirujuk, tujuan distribusi, penerima, dan waktu pengiriman. Rekam tanda terima dan keputusan penerimaan sesuai bukti masing-masing. Jika berkas, metadata atau transmittal berbeda, tahan pemakaian pada lingkup terdampak dan minta pengendali dokumen mengonfirmasi ketiganya.

## Keluaran dan verifikasi

Buat register versi untuk setiap tujuan pemakaian. Hubungkan baris dengan rekaman CDE dan transmittal. Jika akses metadata resmi atau log distribusi tidak tersedia, tandai pemeriksaan yang tertunda dan minta pengendali dokumen meninjau draf melalui kanal yang ditetapkan proyek. [contoh register](assets/register.csv)

## Kriteria lulus

Identitas, revisi, keadaan CDE, kode penggunaan dan versi terbit yang berlaku cocok untuk tujuan permintaan. Perubahan dan transmittal bisa ditelusuri. Tahan sumber apabila bukti revisi, tujuan, otorisasi atau jangkauan distribusi yang diperlukan belum jelas.

## Kasus uji sintetis

- `SIM-CDE-01` siap ditinjau. Denah ARS-101 R02 menggantikan R01, berstatus Published dan memakai kode sintetis SIM-LAP untuk acuan lapangan. Transmittal SIM-TR-02 mencantumkan R02.
- `SIM-CDE-02` perlu klarifikasi. Revisi R03 pada ARS-102 tercatat Shared dengan kode sintetis SIM-KOORD, sedangkan permintaan untuk lapangan. Minta pengendali dokumen mengonfirmasi revisi yang berlaku untuk tujuan itu.
