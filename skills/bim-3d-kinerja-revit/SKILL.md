---
name: bim-3d-kinerja-revit
description: Ukur ukuran RVT dan performa operasi, audit sumber pertumbuhan dan terapkan optimasi yang menjaga kebutuhan informasi proyek.
---

# 3D · Ukuran file dan performa Revit

## Masukan

RVT baseline dan kandidat, profil pengukuran, ambang proyek, konfigurasi link dan workset, versi Revit, serta kebutuhan detail dan informasi deliverable.

## Langkah kerja

1. Ukur baseline dan kandidat dengan perangkat/build, skenario, kondisi link/workset, view uji, cache/jaringan dan cara penyimpanan yang sama. Gunakan pengulangan sebanding bila waktunya bervariasi. Catat ukuran file setelah disimpan, durasi buka/simpan/regenerate, dan warning kritis. Bila relevan, ukur sync pada lingkungan workshared yang diizinkan.
2. Pakai elemen native dan family/type yang disetujui. Modelkan detail sesuai kebutuhan koordinasi, kuantitas atau serah terima. Pakai anotasi/detail 2D untuk informasi yang hanya dibutuhkan pada lembar.
3. Telaah family bertingkat atau berat, array, detail geometri, tekstur/gambar besar, CAD embed/explode, jumlah view dan model link. Gunakan link CAD yang diperlukan dan unload link/workset yang aman untuk sesi itu.
4. Uji perubahan satu kelompok pada salinan. Tinjau kandidat Purge Unused dan Compact terhadap template, tipe cadangan, link serta kebutuhan penerima. Minta persetujuan BIM lead untuk perubahan yang menghapus konten atau mengubah model kerja.
5. Ulangi pengukuran. Bila bottleneck masih terlihat, uji pemisahan model pada batas kepemilikan yang stabil dan ukur juga performa membuka federasi serta biaya koordinasi link.

## Keluaran dan kriteria lulus

Laporan baseline → kandidat, konfigurasi uji, selisih ukuran, ambang proyek, operasi yang melambat, warning prioritas dan riwayat perubahan. Ukuran file dan waktu operasi harus memenuhi ambang yang disepakati.

## Kondisi berhenti

Tahan pelepasan kandidat bila belum ada pengukuran sebanding, kebutuhan informasi hilang, atau salah satu ambang terlampaui. Tunda purge atau perubahan link yang belum diperiksa.

## Kasus uji sintetis

File kandidat 48,65 MB berada di bawah ambang contoh 55 MB. Bila waktu buka menjadi 28 detik dan ambang 22 detik, kandidat tetap perlu optimasi. Jalankan `node examples/revit-wall-batch.mjs slow`.
