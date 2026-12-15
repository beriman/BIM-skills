---
name: bim-6d-data-proyek
description: Isi dan periksa atribut untuk penggunaan 6D yang ditetapkan proyek, dengan sumber per elemen, satuan dan metode yang dapat ditelusuri.
---

# 6D · Data sesuai profil proyek

## Masukan

Tujuan 6D, penerima/pemeriksa, serta daftar atribut dan format yang ditetapkan proyek, dengan versi EIR/BEP atau ketentuan yang berlaku. Siapkan ID dan versi model/elemen serta bukti yang sesuai dengan kebutuhan, misalnya laporan teknis, data pabrikan atau hasil pengujian yang berlaku untuk sistem tersebut.

## Langkah kerja

1. Baca definisi 6D pada profil proyek. Untuk tiap atribut, catat batas cakupan, objek yang wajib diisi, tipe data, satuan atau metode, kondisi referensi, serta syarat penerimaan.
2. Hubungkan sumber ke objek dengan mencocokkan sistem/tipe, konfigurasi dan versi. Catat revisi dan locator sumber per nilai. Jika nilai dihitung, simpan masukan, rumus/metode, asumsi dan unit yang bisa diperiksa ulang.
3. Uji kelengkapan dari daftar atribut yang dipilih. Bila atribut relevan tetapi buktinya belum tersedia, beri status belum didukung dan tulis bukti yang perlu diminta. Jika atribut dikecualikan oleh ketentuan proyek, catat sumber pengecualiannya.
4. Siapkan register untuk reviewer proyek. Bila profil memilih pertukaran IFC dan pemeriksaan IDS, ikuti versi/skema yang disyaratkan dan lampirkan hasil pemeriksaan dari alat yang tersedia.

## Keluaran dan kriteria lulus

Register atribut berisi ID elemen, nama atribut, nilai dan unit, kondisi/metode bila berlaku, bukti nilai, referensi kebutuhan, dan status pemeriksaan. Reviewer dapat memastikan bahwa setiap nilai berasal dari sistem/elemen yang tepat.

Tautkan setiap aturan cek atribut ke ID dan revisi persyaratan pertukaran proyek menurut ISO 19650-2. Untuk paket yang akan ditukar, catat versi model atau register yang diperiksa dan hasil cek per aturan agar reviewer dapat menilai isi serta format paket sesuai kriteria proyek dan ISO 19650-4. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Kondisi berhenti

Tahan pengisian jika proyek belum mendefinisikan penggunaan atau atribut wajib, identitas elemen belum terverifikasi, atau sumber nilai dan metode belum cukup.

## Kasus uji sintetis

Tautkan atribut, bukti nilai dan kebutuhan proyek melalui [contoh register](assets/register.csv) (`SIM-6D-01` dan `SIM-6D-02`).

Profil contoh memilih 6D untuk kinerja/keberlanjutan. P1 memakai indeks peredaman udara 38 dB dari PERF-01, dengan daftar atribut pada EIR-01. Jalankan `node examples/contractor-package.mjs --stage 6D`.
