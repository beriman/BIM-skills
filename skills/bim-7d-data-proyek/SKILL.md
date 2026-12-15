---
name: bim-7d-data-proyek
description: Susun dan periksa atribut untuk penggunaan 7D yang ditetapkan proyek, dengan tautan antara elemen atau aset, data, dokumen, dan pihak penerima.
---

# 7D · Data sesuai profil proyek

## Masukan

Tujuan dan atribut 7D yang ditetapkan proyek, identitas model/elemen, format pertukaran, kriteria kelengkapan dan pihak penerima. Jika profil memilih operasi atau serah terima, gunakan daftar aset, data as-built yang berlaku, manual O&M, hasil commissioning, garansi atau jadwal pemeliharaan sesuai persyaratan untuk tipe aset.

Untuk penggunaan operasional, turunkan atribut dan bukti wajib dari kebutuhan informasi aset (AIR) yang berlaku. Jika proyek memindahkan data ke model informasi aset (AIM), cocokkan ID aset, versi paket dan hasil verifikasi pemindahan dengan rekaman penerimaan pengelola sesuai alur proyek dan ISO 19650-3. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Konfirmasi cakupan 7D dan tandai persyaratan wajib serta milestone penerimaan. Bila terkait operasi, selaraskan daftar aset dan kebutuhan informasi dengan pengelola.
2. Petakan ID elemen ke ID aset, tipe atau lokasi yang berlaku untuk penggunaan tersebut. Untuk setiap atribut, rujuk bukti yang cocok dengan unit terpasang atau sistem yang memang dicakup sumber.
3. Periksa identitas dan versi, kelengkapan data, duplikasi, akses penerima pada dokumen dan format penyerahan. Rekam pengecualian, item tanpa bukti, dan keputusan yang ditinjau manusia.
4. Siapkan register untuk review internal dan catat pihak yang berwenang menerima. Jika paket sudah diserahkan melalui alur proyek, cocokkan versi paket dengan rekaman penerimaan dari pihak tujuan.

## Keluaran dan kriteria lulus

Register berisi ID elemen/aset sesuai profil, lokasi jika disyaratkan, nilai atribut, format, locator dan revisi bukti, status kelengkapan serta pihak penerima. Bila profil memakai serah terima operasional, setiap data wajib dapat ditelusuri ke sistem/aset dan dokumen yang sesuai. Rekaman penerimaan dilampirkan jika memang sudah ada.

## Kondisi berhenti

Tahan baris yang belum memiliki definisi atribut, identitas atau bukti sesuai versi. Tahan kesiapan serah terima ketika format, penerima, atau persyaratan yang wajib belum dikonfirmasi.

## Kasus uji sintetis

Periksa rujukan manual terhadap bukti dan kebutuhan proyek melalui [contoh register](assets/register.csv) (`SIM-7D-01` dan `SIM-7D-02`).

Profil contoh memilih 7D untuk operasi dan serah terima. P1 memiliki rujukan manual O&M `OM-P1/4` dari OM-01, dengan persyaratan pada EIR-01. Jalankan `node examples/contractor-package.mjs --stage 7D`.
