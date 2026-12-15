---
name: bim-kebutuhan-informasi
description: "Susun atau audit kebutuhan informasi BIM untuk pengadaan dan penunjukan. Telusuri keputusan bisnis, proyek dan aset dari OIR, PIR serta AIR ke EIR dan kriteria penerimaan."
---

# Kebutuhan informasi untuk keputusan dan pengadaan

Gunakan saat pemilik menyiapkan pengadaan, konsultan merinci kebutuhan desain, atau kontraktor memeriksa kewajiban informasi dalam penunjukan. Mulai dengan sasaran organisasi, keputusan proyek, kebutuhan pengelola aset, lingkup tiap penunjukan, jadwal keputusan, dan dokumen kontrak atau draf yang boleh dibaca. Gunakan istilah dan edisi standar yang diadopsi proyek. [acuan ISO 19650](../../references/iso-19650-workflow.md)

## Cara kerja

1. **Ambil keputusan sebagai titik awal.** Wawancarai penanggung jawab keputusan atau baca catatan yang telah disetujui. Catat keputusan, siapa yang mengambilnya, opsi yang perlu dinilai, akibat jika datanya terlambat, dan batas waktu. Misalnya, koordinator desain perlu memutuskan apakah posisi partisi dapat dipakai untuk koordinasi MEP sebelum tinjauan L02.
2. **Telusuri asal kebutuhan.** Rujuk kebutuhan informasi organisasi (OIR) untuk sasaran organisasi, kebutuhan informasi proyek (PIR) untuk keputusan dalam penyediaan proyek, dan kebutuhan informasi aset (AIR) untuk pengelolaan aset. Pilih kebutuhan yang relevan untuk penunjukan tersebut. Jika satu keluaran melayani beberapa keputusan, simpan semua referensi yang relevan beserta revisinya. Catat konflik antara kebutuhan pemilik, proyek dan pengelola aset untuk dibahas bersama.
3. **Rinci persyaratan pertukaran informasi (EIR).** Untuk tiap kebutuhan, catat lingkup objek atau zona, kontainer dan format, penerima, milestone, kebutuhan geometri, data dan dokumen, serta cara pemeriksa membuktikan penerimaan. Tentukan waktu penyerahan yang memberi ruang untuk pemeriksaan dan perbaikan sebelum keputusan. Rujuk tingkat kebutuhan dan definisi properti ketika syarat seperti satuan, toleransi atau lampiran memengaruhi penerimaan. [Tingkat kebutuhan informasi dan klasifikasi](../bim-loin-klasifikasi/SKILL.md)
4. **Periksa cakupan pengadaan.** Tempatkan setiap pertukaran pada penunjukan yang memiliki lingkup dan kapasitas untuk menghasilkannya. Tandai kebutuhan yang belum tercakup, penerima yang belum ditunjuk atau data dari tim lain yang masih menjadi dependensi. Catat versi usulan perubahan dan dampaknya pada tenggat dan keluaran. Bawa EIR yang telah dikonfirmasi ke penyusunan BEP dan mobilisasi. [BEP dan mobilisasi](../bim-bep-mobilisasi/SKILL.md)

## Keluaran dan verifikasi

Isi satu baris per pertukaran yang dapat diperiksa. Bila dokumen belum dapat diakses, tandai sumber atau bagian yang diperlukan, pemilik keputusan, dan pertanyaan spesifik. Simpan matriks sebagai draf internal untuk pihak pemberi tugas. [contoh register](assets/register.csv)

## Kriteria lulus

Setiap pertukaran punya keputusan dan asal kebutuhan yang dapat ditelusuri, lingkup penunjukan, penerima, milestone, serta kriteria yang dapat diuji. Tahan baris apabila kebutuhan wajib, kewenangan penerima atau waktu penyerahan belum ditetapkan.

## Kasus uji sintetis

- `SIM-REQ-01` siap ditinjau. PIR untuk koordinasi L02 terhubung ke denah P1 dan kriteria panjang 3200 mm dengan toleransi sintetis ±5 mm sebelum milestone M02.
- `SIM-REQ-02` perlu klarifikasi. AIR meminta data filter AHU-01 untuk operasi. Penerima dan format pertukaran masih terbuka sehingga baris belum siap ditetapkan dalam EIR.
