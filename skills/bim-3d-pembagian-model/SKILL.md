---
name: bim-3d-pembagian-model
description: Rancang pembagian model Revit, kepemilikan elemen dan link koordinasi berdasarkan disiplin, paket, bangunan dan kebutuhan kerja.
---

# 3D · Pembagian dan kepemilikan model

## Masukan

Paket yang sudah diperiksa, daftar tim dan deliverable, batas bangunan/zona, serta acuan grid, level dan koordinat. Periksa ketentuan federasi, waktu pertukaran, dan pemilik model di proyek.

## Langkah kerja

1. Tetapkan satu pemilik untuk setiap kategori dan batas elemen. Catat file authoring yang memegang elemen dan file lain yang menggunakannya sebagai referensi.
2. Pada proyek lintas tim, pertimbangkan ARS, STR dan MEP sebagai file authoring terpisah. Pisahkan INT jika paket fit-out, penanggung jawab atau jadwalnya berbeda. Pisahkan MEP menjadi sistem seperti mekanikal, elektrikal, plumbing dan proteksi kebakaran bila kepemilikan, penerbitan atau hasil pengukuran performa memerlukannya.
3. Untuk proyek kecil yang dikerjakan satu tim, pertimbangkan satu file. Gunakan pemisahan bangunan/zona atau workset ketika kebutuhan kerja dan data pengukuran mendukung keputusan itu.
4. Tetapkan satu sumber koordinat, pemilik grid/level, file referensi dan versi link. Periksa orientasi, elevasi dan titik kontrol setelah link masuk. Untuk Copy/Monitor, batasi kategori yang diperlukan dan tinjau perubahan melalui koordinasi.
5. Susun model koordinasi yang menautkan revisi terdaftar. Catat identitas instance link dan pilih link yang perlu dimuat pada tiap sesi.

## Keluaran dan kriteria lulus

Matriks kategori × pemilik × file × paket/level, serta daftar link, revisi, acuan koordinat dan bukti kontrol posisi. Satu elemen punya satu pemilik authoring. Bila ARS dan INT membedakan partisi dasar dan finishing, catat batasnya agar kuantitas dapat direkonsiliasi.

## Kondisi berhenti

Tahan pembuatan elemen ketika kepemilikan tumpang tindih, file target salah disiplin, atau grid/level/transform belum diperiksa.

## Kasus uji sintetis

STR memiliki slab, INT memiliki partisi fit-out L02, MEP menautkan keduanya untuk koordinasi. Laporan clash mengusulkan kebutuhan bukaan ke pemilik slab. Penerapan bukaan menunggu keputusan proyek yang berwenang.
