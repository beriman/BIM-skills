---
name: bim-bep-mobilisasi
description: "Susun atau periksa BEP dari respons pengadaan hingga mobilisasi. Rencanakan kemampuan tim, pembagian model, tanggung jawab dan uji pertukaran untuk mobilisasi BIM."
---

# BEP dan mobilisasi tim BIM

Gunakan untuk menyusun rencana pelaksanaan BIM (BEP) saat tim merespons EIR dalam pengadaan, menyelaraskan metode kerja pada tahap penunjukan, atau memeriksa kesiapan produksi. Siapkan EIR dan lingkup penunjukan, standar informasi proyek, daftar tim, survei kemampuan, jadwal keputusan, serta catatan kesiapan CDE dan lingkungan pertukaran. [acuan ISO 19650](../../references/iso-19650-workflow.md)

## Cara kerja

1. **Susun respons sebelum penunjukan.** Tautkan metode, pihak yang diusulkan, perangkat dan format pertukaran ke tiap persyaratan EIR. Periksa kapasitas personel terhadap jadwal, kemampuan menghasilkan dan menerima format, kebutuhan akses, serta pengalaman menggunakan prosedur proyek. Untuk kemampuan yang belum terbukti, catat bukti yang perlu ditunjukkan, rencana pelatihan atau uji dan PIC.
2. **Konfirmasi BEP pada tahap penunjukan.** Rekam perubahan dari usulan dan masukkan BEP yang dikonfirmasi ke dokumen penunjukan. Pelihara riwayat revisi selama pekerjaan berlangsung. Untuk tiap keluaran, sepakati siapa yang menyusun, memeriksa, mengoordinasikan, mengotorisasi penyerahan dan menerima sesuai peran proyek. Tetapkan pemecahan model menurut disiplin, area, lantai dan sistem yang relevan. Catat batas tanggung jawab antarmodel, sumber acuan koordinat serta siapa yang memelihara konfigurasi. Jika satu objek memiliki beberapa representasi, tetapkan sumber untuk tiap penggunaan dan cara menghindari duplikasi.
3. **Hubungkan metode kerja dan rencana penyerahan.** Susun urutan input, produksi, koordinasi, pemeriksaan, perbaikan, dan pertukaran dalam tenggat proyek. Bawa ID EIR dan paket model ke TIDP tiap tim. Gunakan MIDP untuk memeriksa dependensi dan tanggal lintas tim. [TIDP](../tidp-task-information-delivery/SKILL.md) · [MIDP](../midp-master-information-delivery/SKILL.md)
4. **Jalankan pertukaran sampel saat mobilisasi.** Dengan data uji yang diizinkan, periksa pengiriman di ruang uji, penerimaan pada alat tujuan dan pembuktian kriteria EIR. Bandingkan satuan, grid, level, identitas, kelengkapan properti, metadata dan izin terhadap sampel sumber. Rekam versi kedua berkas, hasil per kriteria, penerima dan bukti. Jika alat atau akses uji belum tersedia, catat metode dan PIC yang akan menjalankannya serta tandai belum diuji. Ulangi uji yang terdampak setelah koreksi.

## Keluaran dan verifikasi

Isi register mobilisasi per paket dan skenario sampel. Lampirkan referensi ke BEP, matriks tanggung jawab, pemecahan model, rencana penyerahan dan log uji. Ajukan hasil kepada penanggung jawab mobilisasi untuk tinjauan. [contoh register](assets/register.csv)

## Kriteria lulus

Paket memiliki peran, dependensi, format antara sistem pengirim dan penerima, acuan koordinat serta hasil uji yang dapat ditelusuri ke versi BEP. Tahan produksi atau pertukaran untuk paket yang masih memiliki kegagalan uji yang memengaruhi penggunaannya.

## Kasus uji sintetis

- `SIM-BEP-01` siap ditinjau. Sampel IFC partisi P1 menghasilkan panjang 3200 mm, ID P1 dan GRID-A yang cocok pada alat penerima.
- `SIM-BEP-02` perlu klarifikasi. Sampel MEP masuk ke level L03 saat penerima mengharapkan L02. Tim menahan federasi MEP sampai pemetaan level diperbaiki dan uji diulang.
