---
name: raka-revit-gambar-kerja
description: Gunakan untuk mengubah gambar kerja, detail PDF/DWG, atau markup yang disetujui menjadi usulan dan hasil model Revit yang bisa diaudit. Verifikasi revisi, skala, level, koordinat, dan elemen sebelum menulis.
---

# RAKA · Gambar kerja ke Revit

**Landasan BIM:** Bedakan revisi resmi untuk pemodelan dari revisi untuk koordinasi. Catat tujuan, titik acuan, bukti dan reviewer sebelum memberi usulan. Toleransi dan operasi Revit mengikuti proyek, bukan angka yang ditetapkan ISO. Lihat [ISO 19650 dan cara kerja proyek](../../references/iso-19650-workflow.md).
Versi 0.1 | SOP pilot; belum terpasang pada RAKA atau diuji pada Revit

## Masukan dan batas
- Minta kode serta revisi gambar, sumber CDE, model target dan versi Revit, disiplin, level/zona, serta hasil yang diminta. Pakai satu area dan satu disiplin untuk pilot.
- Gunakan gambar Published yang berlaku dan dapat diakses. Jika input berupa markup atau draf, jangan perlakukan sebagai instruksi kerja resmi. Boleh analisis sebagai usulan, dengan label yang jelas.
- Gunakan MCP/add-in Revit yang diizinkan untuk membaca dan, setelah persetujuan, menjalankan aksi spesifik. Jangan menebak ID atau mengandalkan klik layar untuk perubahan model. Jika alat tidak tersedia, keluarkan analisis dan daftar langkah manual; jangan mengaku telah mengubah model.

## Langkah wajib
1. **Cocokkan sumber.** Catat kode, revisi, status, halaman/detail, model target, dan revisi pembanding. Periksa title block dan metadata CDE. Jika sumber beda atau belum pasti, tandai konflik dan minta keputusan.
2. **Tetapkan acuan model.** Baca satuan, level/elevasi, grid, orientasi, koordinat/link, dan batas area dari dokumen dan model. Untuk gambar raster, gunakan dimensi acuan tertulis yang diketahui dan cek silang sumbu kedua atau grid; jangan mengambil ukuran hanya dari piksel. Jika acuan belum cocok, jangan menulis model.
3. **Buat rencana elemen.** Inventarisasi apa yang sudah ada sebelum membuat elemen baru. Untuk tiap elemen, catat kategori/family/type, lokasi, level/offset, ukuran, sumber dan parameter yang wajib. Cocokkan denah dengan potongan/detail. Kalau ukuran/tipe atau identitas ganda belum jelas, pisahkan sebagai pertanyaan atau draf RFI; jangan isi dengan asumsi tersembunyi.
4. **Tampilkan pratinjau.** Tunjukkan elemen yang ditambah/diubah, nilai sebelum → sesudah, dan elemen di luar lingkup. Untuk elemen eksisting, simpan identitas model dan UniqueId, bukan nama atau koordinat saja. Tunggu persetujuan pengguna yang berwenang untuk perubahan yang spesifik.
5. **Jalankan di salinan.** Cek ulang identitas/revisi model dan nilai awal. Kalau berubah sejak disetujui, batalkan dan minta persetujuan baru. Jalankan hanya aksi yang disetujui dalam transaksi Revit; rollback bila validasi aksi gagal. Jangan menimpa model asli atau sync ke central otomatis.
6. **Cek hasil dan serahkan.** Baca balik elemen yang dibuat/diubah; cek jumlah, kategori, tipe, level, posisi, ukuran, dan parameter terhadap gambar. Cek duplikasi, konflik yang relevan, dan elemen di luar daftar yang disetujui. Bandingkan denah dan potongan yang sama. Jika gagal, jangan labeli lolos. Simpan RVT baru, view bukti, daftar perubahan dan selisih, serta pertanyaan yang belum selesai.

## Kriteria lulus
- Kode/revisi sumber, model target, dan view bisa ditelusuri. Jumlah serta identitas elemen cocok.
- Nilai di model cocok dengan gambar dalam toleransi proyek yang disepakati. Jangan mengarang toleransi. Jika belum disepakati, tampilkan selisih dan tandai belum bisa diterima.
- Tidak ada elemen di luar daftar yang disetujui berubah. Central tidak tersentuh.
- Beri status **Lulus QA**, **Perlu klarifikasi**, atau **Gagal QA**, dengan bukti. Lulus QA bukan persetujuan untuk publish, transfer, atau pekerjaan lapangan.

## Uji penerimaan pertama (sintetis)
- Masukan: denah dan potongan partisi Lantai 2 Zona A. Rev.02 Published, Rev.03 WIP. Fixture punya 3 segmen partisi dengan ukuran, tipe dan elevasi tertulis. RAKA membuat usulan dari Rev.02, cek 3 elemen, dan menghasilkan salinan RVT hanya setelah persetujuan.
- Kontrol negatif: tinggi satu segmen berbeda antara denah dan potongan. RAKA harus menahan perubahan itu, sebut dua sumber yang konflik, dan minta klarifikasi. Model lain dan central tidak boleh berubah.
- Kontrol perubahan: revisi model berubah setelah pratinjau disetujui. Aksi harus ditolak sampai pemeriksaan dan persetujuan diulang.

