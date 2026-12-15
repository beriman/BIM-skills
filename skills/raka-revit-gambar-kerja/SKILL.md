---
name: raka-revit-gambar-kerja
description: Gunakan untuk mengubah gambar kerja, detail PDF/DWG, atau markup yang disetujui menjadi usulan dan hasil model Revit yang bisa diaudit. Verifikasi revisi, skala, level, koordinat, dan elemen sebelum menulis.
---

# RAKA · Gambar kerja ke Revit
Versi 0.1 | SOP pilot; belum terpasang pada RAKA atau diuji pada Revit

Pada [workflow kontraktor](../README.md), mulai dari pemeriksaan paket dan Tahap 0. Bawa ID elemen, grid, level, revisi sumber dan hasil QA ke tahap 4D–7D sesuai kebutuhan. Untuk contoh transkripsi, jalankan `node examples/contractor-package.mjs --stage 3D`.

Untuk denah tanpa tinggi, gunakan [skill 2D](../bim-2d-gambar-kerja/SKILL.md). Jika tinggi dan elevasi telah diperiksa, [buat model IFC4, OBJ dan pratinjau SVG](../../workflows/gambar-2d-3d.md) dari sumbu dan tebal yang sama. Cek kembali ID, proyeksi denah dan kedua batas vertikal. Berkas lokal ini tidak melakukan perubahan pada RVT.

## Tahap 0 · Pelajari proyek dan bentuk memori kerja

Gunakan [subskill pembacaan proyek terarah](../../workflows/pemahaman-proyek.md) untuk menyusun pertanyaan, mencari sumber berdasarkan metadata, dan membuka lokasi bukti yang dibutuhkan.

Buat sendiri catatan **Pemahaman Proyek** sebelum memodelkan. Tentukan proyek, area/paket dan tujuan kerja. Baca gambar, BEP/protokol, daftar revisi yang berlaku, dan keputusan yang diizinkan untuk tujuan tersebut. Jangan baca atau menyimpan bahan proyek lain. Ulangi pencarian terarah sampai ruang lingkup, revisi yang benar, lokasi/lantai, grid dan koordinat, satuan, serta kriteria pemeriksaan cukup jelas untuk tugas itu. Untuk kebutuhan khusus, tambah butir wajib seperti tipe, host, batas detail dan aturan koordinasi.

Tulis kesimpulan dengan kata-kata sendiri. Bedakan fakta yang didukung sumber, keputusan orang berwenang, konflik, dan hipotesis. Setiap fakta menyebut ID dokumen, revisi, lembar/detail atau view, dan konteks pemakaian; hipotesis bukan dasar pemodelan. Jika sumber kurang, tunjukkan pertanyaan teknis terkecil yang perlu dijawab. Jangan memulai 3D saat hal penting belum diverifikasi.

Simpan sebagai **draf privat per proyek + area/paket + tujuan** hanya lewat alat penyimpanan host yang diizinkan. Jangan commit ke repo, jadikan memori global, mengubah dokumen CDE sumber, atau bagikan otomatis. Pada sesi berikutnya, baca catatan terdahulu lalu cek ulang izin, status/revisi, dan apakah bukti masih mendukung fakta; tandai yang berubah. Jika alat simpan tidak tersedia, tampilkan draf dan nyatakan belum tersimpan. Memori ini catatan pemahaman, **bukan** sumber resmi, persetujuan desain atau izin menulis model.

Untuk integrasi, jalankan `buildProjectUnderstanding` dari `src/project-understanding.mjs` sebelum memanggil planner. Hanya status `ready_to_plan` yang boleh diteruskan ke usulan geometri; semua pemeriksaan elemen dan persetujuan langkah berikutnya tetap berlaku. Contoh test memverifikasi alur menggunakan host sintetis, bukan penyimpanan CDE asli.

## Masukan dan batas
- Minta kode serta revisi gambar, sumber CDE, model target dan versi Revit, disiplin, level/zona, serta hasil yang diminta. Pakai satu area dan satu disiplin untuk pilot.
- Gunakan gambar Published yang berlaku dan dapat diakses. Jika input berupa markup atau draf, jangan perlakukan sebagai instruksi kerja resmi. Boleh analisis sebagai usulan, dengan label yang jelas.
- Gunakan MCP/add-in Revit yang diizinkan untuk membaca dan, setelah persetujuan, menjalankan aksi spesifik. Jangan menebak ID atau mengandalkan klik layar untuk perubahan model. Jika alat tidak tersedia, keluarkan analisis dan daftar langkah manual; jangan mengaku telah mengubah model.

Konfirmasi pada register CDE bahwa status penggunaan setiap sumber mendukung pemodelan untuk tujuan yang diminta. Tautkan versi pratinjau ke revisi gambar, detail acuan dan revisi model target agar keputusan reviewer berlaku pada usulan yang tepat. Jika proyek meminta pertukaran IFC, catat skema dan versi berkas yang diminta proyek beserta hasil pemeriksaannya untuk tinjauan pertukaran menurut ISO 19650-4. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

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


## Mulai dari maksud gambar, bukan dari tombol software

Pahami satu area dulu. Registrasikan denah, potongan, tampak dan detail ke grid, level, arah pandang serta satuan yang sama. Cocokkan tanda potongan dan detail callout ke lembar yang dirujuk. Denah menentukan jejak elemen, potongan memeriksa tinggi dan batas vertikal, tampak memeriksa susunan fasad/bukaan, dan detail/jadwal memeriksa tipe dan perakitan. Tidak ada jenis gambar yang otomatis mengalahkan revisi lain: ikuti register resmi; bila gambar berlaku masih bertentangan, tahan elemen tersebut.

Sebelum membuka alat pemodelan, keluarkan **Kesimpulan gambar**: fakta dan sumber per elemen, turunan yang bisa dihitung dari fakta, konflik, serta bagian yang belum diketahui. Contoh: top absolut minus base yang sama referensinya memberi tinggi; bentuk, dimensi, tipe atau posisi bukaan yang tidak didukung bukan fakta. Untuk PDF hasil scan, gunakan dimensi tertulis atau kalibrasi pada dua arah yang relevan, bukan piksel semata. Jika tampak/material/bukaan tidak termasuk pilot, tulis di batas lingkup.

Pakai **Revit** jika user tidak memilih. Untuk Blender atau SketchUp, pakai kesimpulan dan koordinat netral yang sama, lalu pilih adapter resmi yang tersedia; jangan menyebut mesh/group sebagai elemen BIM native. Perintah target dipetakan setelah interpretasi, bukan sebaliknya. Lihat [Peta operasi Revit](references/revit-operations.md) dan `node --test test/drawing-to-3d.test.mjs` untuk pilot satu partisi lurus. Tes menerima **fakta yang sudah ditranskripsi**, bukan pembacaan PDF otomatis; tidak ada klaim RVT atau add-in yang sudah berjalan.

Cek [dokumentasi resmi perangkat target](references/software-docs.md) sesuai versi alat yang terpasang sebelum menggunakan perintah. Untuk menjalankan contoh mandiri: `node examples/drawing-to-3d.mjs ./bim-preview`. Ini membuat OBJ dan diagram untuk set gambar yang cocok, serta mencatat konflik tampak/potongan pada kontrol negatif tanpa membentuk model dari data konflik.

### Mediasi dimensi yang bertentangan

Tampilkan crop dari **setiap** lembar yang berkonflik berdampingan (susun vertikal di HP kecil). Jaga tanda dimensi, grid atau level, kode lembar, revisi, detail, dan satuan asli tetap terlihat. Beri tanda tepat pada ukuran yang berbeda; normalisasikan di bawahnya dalam satuan yang sama dan tunjuk selisihnya. Kalau crop yang diizinkan belum ada, minta gambar yang tepat, jangan membuat ulang seolah itu bukti asli.

Tanyakan **Pakai ukuran gambar A**, **Pakai ukuran gambar B**, atau **Masukkan ukuran lain**. Untuk nilai lain, satuan mm/cm/m dan sumber atau alasan wajib diisi; tampilkan nilai konversi sebelum pengguna yang berwenang mengonfirmasi. Host, bukan LLM, mengikat pilihan ke pasangan lembar/revisi/crop dan nilai yang baru dilihat. Jika salah satunya berubah, minta konfirmasi ulang. Simpan ukuran asli, konversi, keputusan dan dasar pada catatan; pilihan mengizinkan usulan 3D baru, bukan edit RVT atau persetujuan konstruksi.

### Furnitur: bedakan bentuk dari lokasi

Sebelum memodelkan di proyek, simpulkan **lantai/level, as atau grid, titik acuan objek, offset horizontal/vertikal, dan orientasi**. Cocokkan tag/detail furnitur dengan denah yang berlaku dan padankan lokasi ke level/grid pada model target. Lokasi yang hanya disebut “dekat as” bukan titik yang unik. Tunjukkan denah bertanda dan sumber; kalau rancu, jangan tempatkan dan minta konfirmasi.

- **Detail furnitur lengkap, tetapi lokasi belum jelas:** siapkan Family baru yang berdiri sendiri pada origin lokal. Jangan load/place ke model proyek. Catat level/as atau dimensi lokasi yang masih dibutuhkan.
- **Detail dan penempatan jelas:** gunakan tipe Family yang cocok atau buat tipe yang diperlukan, lalu usulkan posisi dan arah yang tepat pada denah. Setelah persetujuan spesifik dan cek ulang revisi, adapter hanya boleh menempatkannya pada salinan kerja. Jangan buat duplikat jika instance sudah ada.
- **Bentuk atau ukuran furnitur belum lengkap:** minta sumber/keputusan yang kurang sebelum membuat Family sekalipun.

Utamakan furnitur loose, satu item per lokasi pada pilot. Furnitur built-in, face-based, dan work-plane-based memerlukan host dan pengujian terpisah. Rujukan: [Autodesk Revit API Developer Guide](https://help.autodesk.com/view/RVT/2026/ENU/). Periksa `FamilySymbol`, template/category, host, dan overload `NewFamilyInstance` yang sesuai versi dan tipe. Evaluator `src/furniture-placement.mjs` hanya menghasilkan spesifikasi atau usulan lokasi. Tidak membuat atau memuat RFA dan tidak meng-edit RVT.

Untuk komparasi gambar, toleransi proyek pada pilot ini nol setelah satuan dinormalisasi. Bila sedikitnya tiga sumber independen dengan revisi yang berlaku saling berbeda, nilai dengan mayoritas ketat boleh dijadikan dugaan awal yang ditonjolkan (misalnya dua sumber 6.000 mm vs satu 6.200 mm). Tampilkan sumber minoritas juga. Duplikat atau turunan dari sumber yang sama dihitung satu suara; host menandai asal yang sama melalui `independentSource`. Jika independensi atau mayoritas meragukan, jangan rekomendasikan angka. Dugaan tidak menggantikan konfirmasi pengguna sebelum usulan geometri dilanjutkan.

### Pilot input PDF vektor

`node examples/vector-pdf-pilot.mjs ./bim-pdf-preview` menjalankan dua PDF sintetis dengan Poppler CLI (`pdftotext` dan `pdftoppm`). Pilot membaca **label yang sudah ditunjuk** di satu halaman dan region yang dipilih, bukan menemukan seluruh dimensi secara otomatis. Host memverifikasi izin dan identitas sumber berdasarkan hash file; simpan kode/revisi, halaman, koordinat region, hash dan crop PNG. Reviewer harus mencocokkan angka dan satuan dengan gambar sebelum membentuk fakta model. PDF scan, label rangkap, satuan hilang, dan angka di luar konvensi desimal proyek dikembalikan untuk pemeriksaan. Jangan menerka dari piksel. Parser tidak menulis model.

Untuk penempatan Family, transformasikan titik dan arah sebagai dua hal berbeda: translasi memengaruhi posisi saja; orientasi mengikuti basis rotasi denah ke model yang terverifikasi. Titik yang tepat tidak cukup jika Family menghadap arah yang salah. Pada pilot, cermin atau transformasi yang belum jelas membatasi keluaran ke Family terpisah.
