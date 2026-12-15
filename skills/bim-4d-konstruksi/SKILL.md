---
name: bim-4d-konstruksi
description: Tautkan elemen model BIM ke WBS dan aktivitas pada baseline jadwal yang berlaku. Gunakan untuk memeriksa urutan pekerjaan, cakupan dan perubahan jadwal.
---

# 4D · Model dan jadwal konstruksi

## Masukan

Hasil 3D dan QA untuk zona/paket yang sama, daftar ID elemen dan revisi model, WBS, jadwal baseline berversi, kalender, milestone dan logika aktivitas yang dikonfirmasi planner. Jika meninjau progres, siapkan juga update aktual dan tanggal data.

Ikuti persyaratan pertukaran proyek untuk memastikan revisi model dan baseline jadwal boleh dipakai bersama untuk tujuan 4D yang diminta. Bila lingkup proyek mencakup informasi K3 menurut ISO 19650-6, tautkan ID, lokasi, status dan penanggung jawab risiko ke aktivitas terkait agar konteksnya terbawa saat urutan ditinjau. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Tetapkan area dan periode yang diperiksa. Catat ID/versi baseline, tanggal data, kalender, serta sumber status dan persetujuan.
2. Catat pasangan ID elemen, kode WBS dan ID aktivitas. Untuk pekerjaan bertahap, nyatakan pembagian elemen atau kelompok, cakupan tiap hubungan, dan alasan. Catat pekerjaan tanpa elemen model, seperti inspeksi atau pengadaan, agar tetap terlihat dalam urutan.
3. Periksa setiap pasangan terhadap jadwal dan revisi model. Cek durasi, milestone, hubungan pendahulu/penerus, jeda dan overlap sesuai logika yang disetujui. Untuk pilot, periksa hubungan finish-to-start pada tingkat tanggal.
4. Tunjukkan urutan dan daftar ketidaksesuaian kepada planner. Saat merekonsiliasi update, simpan perbandingan baseline dan aktual dengan tanggal data serta dampak perubahan.

## Keluaran dan kriteria lulus

Satu register berisi ID elemen dan revisi model, WBS, ID aktivitas, nomor baseline, tanggal rencana dan aktual bila tersedia, status pemetaan serta referensi pemeriksaan. Cakupan dan urutan bisa ditelusuri, termasuk aktivitas tanpa model dan elemen yang belum terpetakan.

## Kondisi berhenti

Tahan pemetaan atau kesimpulan urutan bila model/QA belum siap, revisi model atau baseline tak cocok, aktivitas atau WBS tidak ditemukan, atau logika jadwal belum terverifikasi. Minta konfirmasi planner untuk bagian yang terdampak.

## Kasus uji sintetis

Rekam pemetaan elemen ke aktivitas dan status prasyarat 3D pada [contoh register](assets/register.csv) (`SIM-4D-01` dan `SIM-4D-02`).

P1 → `L02.PARTISI` → `A220` pada baseline `BL-L2-R02`, setelah `A210`. Jika 3D belum siap, tahap 4D tetap tertahan. Jalankan `node examples/contractor-package.mjs --stage 4D`.
