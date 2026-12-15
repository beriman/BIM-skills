---
name: bim-kontraktor-paket-awal
description: Terima, periksa dan catat paket awal kontraktor, lalu siapkan bukti untuk TIDP, MIDP, denah 2D dan penggunaan model 3D sampai 7D sesuai proyek.
---

# Penerimaan paket BIM kontraktor

Gunakan saat kontraktor baru menerima paket atau saat revisi baru dapat mengubah dasar pekerjaan. Tetapkan proyek, zona/paket, tujuan kerja, batas kewenangan, dan hasil yang perlu ditinjau sebelum mengambil sumber. Untuk run yang bisa diulang, gunakan [workflow dan contoh CLI](../../workflows/kontraktor-paket-awal.md).

Mulai dari persyaratan pertukaran, peran dan aturan CDE yang berlaku untuk paket, mengacu pada ISO 19650-1 dan ISO 19650-2. Catat state CDE, kode status penggunaan dan revisi pada kolom terpisah di register. Bila arti kode atau kewenangan belum jelas, catat pihak yang perlu mengonfirmasi dan tahan penggunaan sumber yang terdampak. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Urutan kerja

1. **Catat apa yang diterima.** Mulai dari transmittal dan register resmi bila tersedia. Buat baris per dokumen/revisi, dengan ID, lembar/klausul atau locator, tujuan pemakaian, tanggal terbit/terima yang tersedia, status dan revisi berlaku, asal, pihak yang berwenang, serta kekurangan/konflik. Bedakan tanggal terbit, tanggal diterima, dan tanggal persetujuan bila dicatat. Gunakan izin baca untuk proyek, paket, dan tujuan ini.
2. **Kelompokkan sumber.** Daftarkan denah, potongan, tampak, detail, perjanjian dan addendum, RAB/BoQ, serta RKS/spesifikasi. Daftarkan jadwal, BEP, EIR atau dokumen persyaratan pertukaran lain, transmittal, instruksi/keputusan, dan log/jawaban RFI bila tersedia. Tunjukkan kategori yang belum diterima, bedakan yang wajib untuk pekerjaan yang diminta dari yang belum dibutuhkan. Cocokkan metadata register/CDE dengan title block, penerbit, dan peruntukan. Tahan dokumen yang revisinya belum jelas atau hanya sesuai untuk penggunaan lain.
3. **Periksa antarsumber.** Cek ruang lingkup dan pengecualian perjanjian, dampak addendum, kesesuaian gambar dengan RKS, hubungan item/lingkup/satuan RAB dengan pekerjaan, serta jadwal dan kebutuhan pertukaran informasi. Rekam ketentuan urutan dokumen dengan ID, revisi, dan pasal dari perjanjian serta addendum yang berlaku. Untuk konflik, tampilkan kedua sumber, wilayah/elemen terdampak dan pertanyaan yang perlu ditinjau pihak berwenang. Buat draf RFI bila perlu. Tahan pekerjaan yang bergantung pada jawaban. Evaluasi ulang setelah ada keputusan berwenang dengan versi yang dapat ditelusuri.
4. **Kerjakan Tahap 0.** Terapkan [Pemahaman Proyek](../raka-revit-gambar-kerja/SKILL.md#tahap-0--pelajari-proyek-dan-bentuk-memori-kerja). Catat ruang lingkup, revisi berlaku, lokasi/lantai, grid/koordinat, satuan dan kriteria penerimaan. Pisahkan fakta, keputusan, dan pertanyaan yang belum dijawab. Ambil ulang draf privat hanya dari host yang diizinkan dengan lingkup proyek + paket/area + tujuan. Cek ulang izin, revisi, status dan dukungan sumber setiap sesi. Simpan catatan privat melalui host bila ada. Dokumen, cuplikan dan laporan proyek nyata berada di penyimpanan proyek yang diizinkan.
5. **Rutekan paket.** Gunakan SOP masing-masing tahap di bawah. Untuk kerja yang bergantung pada keputusan atau prasyarat yang belum ada, sebutkan yang kurang dan pihak yang perlu menjawab. Status siap review adalah permintaan tinjauan dalam proyek. Otorisasi distribusi, keputusan desain/kontrak, dan tindakan pada model mengikuti alur manusia yang berlaku.

## Tahap berikutnya

Gunakan [katalog dalam urutan kerja](../README.md) untuk memilih rute dan memeriksa bukti yang perlu dibawa. Periksa TIDP tiap tim sebelum merangkum MIDP. Untuk 2D dan 3D, selesaikan pemeriksaan gambar/RKS dan Tahap 0. Denah 2D dapat ditinjau sebelum elevasi untuk model 3D tersedia. Gunakan hasil 3D yang sesuai lingkup sebagai masukan 4D–7D.

## Kriteria lulus

Register menunjukkan dokumen berlaku, pihak yang berwenang, gap dan konflik. Tahap 0 bisa ditelusuri ke bukti terkini. Setiap rute yang siap review punya masukan, bukti dan prasyarat yang terpenuhi. Tahap yang bergantung pada dokumen atau keputusan yang belum jelas tetap tertahan. Draf klarifikasi tetap untuk tinjauan internal.

## Kasus uji sintetis

Jalankan [contoh partisi Zona A](../../workflows/kontraktor-paket-awal.md). Dua TIDP dirangkum menjadi satu MIDP. Satu partisi ditautkan ke jadwal, item BoQ dan dua atribut yang ditetapkan EIR sintetis. Kontrol negatif mencakup revisi salah, selisih BoQ, konflik RKS/gambar, TIDP belum lengkap, MIDP yang merujuk revisi TIDP yang keliru, serta 4D dengan 3D yang belum siap.

Catat rujukan perjanjian dan bandingkan tebal partisi pada RKS serta detail di [contoh register](assets/register.csv) (`SIM-INTAKE-01` dan `SIM-INTAKE-02`).
