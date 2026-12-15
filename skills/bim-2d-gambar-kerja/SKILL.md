---
name: bim-2d-gambar-kerja
description: Buat atau periksa denah 2D dinding dan partisi dari ukuran, gambar kerja atau data model. Gunakan untuk menyiapkan gambar berdimensi, DXF, daftar elemen, serta pemeriksaan denah terhadap model 3D.
---

# 2D · Denah dinding dan partisi

Gunakan untuk menyusun denah satu lantai dalam satu sistem koordinat. Pilih keluaran sesuai kebutuhan. SVG menampilkan ukuran untuk ditinjau, DXF menyimpan garis yang bisa diedit di CAD. Jika pengguna juga meminta model, teruskan data yang sama ke [alur 3D](../raka-revit-gambar-kerja/SKILL.md).

## Masukan

- **Sketsa dari ukuran pengguna** menggunakan ID dan tipe tiap dinding, dua ujung sumbu, tebal, satuan dan acuan koordinat. Simpan sebagai usulan lokal. Jangan mengarang nomor gambar, revisi atau status persetujuan.
- **Gambar proyek** mengikuti [pemeriksaan paket dan Tahap 0](../bim-kontraktor-paket-awal/SKILL.md). Catat proyek, area, tujuan, lantai, grid, arah sumbu, satuan, sumber yang boleh dibaca, revisi berlaku dan lokasi tiap bukti. Cocokkan denah dan detail Published dengan RKS yang berlaku untuk paket itu.

Periksa status penggunaan denah dan detail di register CDE untuk tujuan yang diminta. Jika proyek meminta pertukaran DXF, tautkan versi draf ke revisi dan lembar sumber serta hasil cek titik acuan, satuan dan ukuran. Ajukan versi itu untuk ditinjau menurut kriteria pertukaran proyek yang mengacu pada ISO 19650-4. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Identifikasi tiap partisi. Cocokkan tag pada denah dengan tipe dan tebal pada detail. Bedakan sumbu dari muka dinding. Ubah ukuran muka menjadi sumbu hanya bila sisi acuan dan offset diketahui.
2. Tetapkan titik awal dan akhir sumbu XY. Pertahankan arah dan titik asal grid. Gunakan dimensi tertulis atau koordinat yang terverifikasi. Jika hanya tersedia raster, periksa skala kedua sumbu dengan acuan yang diketahui sebelum membuat transkripsi. Jangan mengukur dari piksel saja.
3. Samakan satuan ke mm. Untuk setiap segmen lurus, geser sumbu setengah tebal ke kiri dan kanan secara tegak lurus. Tutup empat sudut denah. Periksa panjang, tebal dan jarak ke grid. Laporkan posisi yang ambigu dan dua sumber untuk tiap konflik.
4. Buat [berkas 2D](../../workflows/gambar-2d-3d.md) dan daftar ID, tipe, panjang, tebal, sumber serta pengecualian. Tinjau SVG dan buka DXF di CAD dengan satuan mm. Cek arah sumbu, posisi, jumlah objek dan ukuran pada dua arah. Laporkan label yang bertumpuk dan sambungan yang masih memerlukan detail.
5. Untuk 3D, cocokkan juga elevasi bawah dan atas terhadap potongan dan tampak pada acuan yang sama. Bandingkan proyeksi model dengan jejak 2D per ID. Jika tinggi belum terbukti, serahkan hanya denah yang memenuhi syarat dan sebutkan bukti vertikal yang kurang.

## Kriteria lulus

Setiap ID unik, tipe dan posisi bisa ditelusuri, panjang serta tebal positif, dan kontur tertutup. Hasil 2D dan 3D yang diminta bersama harus sesuai pada grid, lantai, sumbu, tipe dan tebal. Bila ada perbedaan, tahan bagian yang terdampak dan minta klarifikasi dengan sumbernya. Keluaran lokal tetap draf untuk ditinjau. Jangan menimpa gambar asli atau menerbitkan ke CDE.

## Kasus uji sintetis

Catat sumbu, tebal dan perbedaan sumber pada [contoh register](assets/register.csv) (`SIM-2D-01` dan `SIM-2D-02`).

Jalankan `node examples/contractor-package.mjs 2d-only --out ./uji-denah`. Denah P1 pada Lantai 02 mempunyai sumbu dari (0, 0) ke (3200, 0) mm dan tebal 100 mm. Kedua muka berada pada Y = −50 dan +50 mm. Tidak ada data tinggi atau berkas 3D. Pada `node examples/contractor-package.mjs spec-conflict --stage 2D`, perbedaan tebal 125 dan 100 mm menahan usulan sampai ada klarifikasi.
