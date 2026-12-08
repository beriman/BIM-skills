---
name: bim-3d-notasi-gambar
description: Baca notasi gambar teknik dari area yang tepat, cocokkan rujukannya dengan detail dan legenda, serta siapkan bukti warna, pola dan tekstur untuk model 3D.
---

# 3D · Baca notasi dan tampilan dari gambar

## Masukan

Gambar dan revisi yang berlaku, denah/potongan/tampak/detail, title block, legend dan jadwal material/finishing. Siapkan RKS atau sampel yang disetujui jika spesifikasi visual merujuk ke sana.

## Langkah kerja

1. Pilih area kecil yang memperlihatkan tag elemen, garis penunjuk, dimensi dan tanda grid/level. Untuk notasi vektor berteks, ambil kandidat teks dan crop dengan ID/revisi, halaman, region dan hash. Tinjau glyph, simbol grafis, teks scan atau resolusi rendah lewat crop yang terbaca dan legenda proyek.
2. Cocokkan nomor callout dengan lembar, nomor detail dan revisi tujuan. Periksa bahwa detail itu memang berlaku pada tag dan lokasi yang sedang dimodelkan. Cek tanda elevasi, satuan, arah potongan/tampak, level, offset, batas pengukuran dan acuan jejak elemen.
3. Bacakan simbol material, arsiran, tipe garis dan tanda warna melalui legenda. Bedakan garis eksisting, tersembunyi, proyeksi, potong atau demolisi menurut konvensi proyek. Jangan ubah setiap garis atau arsiran PDF menjadi elemen 3D.
4. Cocokkan kode finish ke material, sisi pemasangan dan jadwal/sampel yang disetujui. Catat warna shading, pola permukaan/potongan, warna render dan tekstur secara terpisah sesuai kebutuhan. Jika tekstur diwajibkan, catat aset berizin, skala pengulangan dan rotasinya.
5. Siapkan QA penampang dan tampilan. Overlay pratinjau dengan denah dan potongan pada grid yang sama, periksa sambungan/bukaan dan clearance bila termasuk lingkup, lalu cek view realistis untuk warna, arah pola, skala tekstur dan sisi penerapan. Catat view dan kondisi tampilan yang dipakai supaya reviewer bisa mengulang pemeriksaan.

## Keluaran dan kriteria lulus

Peta tag → lokasi → callout → detail aktif → finish/material berizin. Setiap nilai yang dipakai punya lokasi bukti. Tinjauan model dapat menghubungkan perbedaan geometri atau tampilan kembali ke notasi, detail dan keputusan yang relevan.

## Kondisi berhenti

Tahan elemen jika tag, leader, satuan, detail tujuan atau arti legenda belum jelas. Warna dari cuplikan tanpa definisi hanya petunjuk telaah. Minta sumber yang menyelesaikan ambiguitas sebelum memakai warna, arsiran atau tekstur sebagai spesifikasi.

## Kasus uji sintetis

`node examples/revit-drawing-notation.mjs` membaca tag P1-A, grid B-4, level L02 dan rujukan detail 5/ARS-301 dari bagian PDF vektor yang dipilih. Kode F-01 ditautkan ke jadwal, warna shading dan identitas tekstur terdaftar. Coba juga skenario `color-mismatch` dan `texture-mismatch` pada contoh batch.
