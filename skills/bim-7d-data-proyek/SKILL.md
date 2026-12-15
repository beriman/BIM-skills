---
name: bim-7d-data-proyek
description: "Susun dan periksa data 7D sesuai profil proyek. Petakan elemen ke register aset dan AIR, cocokkan O&M serta garansi, lalu hitung jadwal inspeksi dan periksa bukti serah terima."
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

## Register aset dan inspeksi dari data proyek

Pilih profil ini bila proyek memakai 7D untuk operasi aset. Dari akar paket, jalankan [contoh proyek](../../examples/proyek-bim.json) sesuai [panduan proyek](../../workflows/proyek-bim.md).

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap 7D --out ./hasil-7d
```

1. Di `assets`, tetapkan `purpose`, `air` sebagai kunci sumber AIR, dan `requiredAtHandover` sebagai daftar berisi kombinasi `serial`, `commissioning` dan `warranty`. Gunakan `[]` jika AIR tidak meminta ketiganya. Pilih satu mode untuk keseluruhan register.
2. Isi `rows` dengan satu tag unik `id` per `elementId`, ruang `room`, PIC `owner`, kegiatan `task`, interval bulan bulat positif `intervalMonths` dan kunci manual `manualSource`. Cantumkan elemen di luar lingkup pada `exclusions` dengan `elementId`, `reason` dan kunci bukti `source`. Jangan petakan elemen yang sama dua kali.
3. Pada mode `planning`, isi `plannedStart` sebagai acuan awal rencana pemeliharaan. Kosongkan data aktual. Garansi wajib untuk penyerahan kelak tetap tercatat sebagai persyaratan. Pada contoh, 30 November 2026 ditambah tiga bulan menghasilkan rencana inspeksi 28 Februari 2027. Tanggal ini mengikuti hari terakhir bulan bila tanggal asal tidak tersedia.
4. Pada mode `installed`, ganti `plannedStart` dengan `installedOn` dan `siteSource`. Lengkapi `serial`, pasangan `commissionedOn` dan `commissioningSource`, serta `warrantyStart`, `warrantyEnd` dan `warrantySource` sesuai AIR. Jika sudah diservis, isi `lastServiceOn` dan `serviceSource`. Cocokkan setiap tanggal aktual dengan `project.asOf` dan bukti untuk unit tersebut.
5. Periksa `nextServiceOn` dari tanggal servis terakhir, atau dari uji fungsi, atau dari pemasangan bila dua tanggal sebelumnya tidak berlaku. Konfirmasikan dasar ini dengan manual. Periksa tanggal yang lewat, jatuh tempo hari ini dan garansi yang telah berakhir bersama pengelola. Hari akhir garansi masih dihitung aktif. Bukti garansi yang kurang pada profil wajib menahan rekap.

Keluaran ini draf untuk pemeriksaan. Lanjutkan dengan pemeriksaan [commissioning](../bim-commissioning/SKILL.md), [serah terima](../bim-serah-terima/SKILL.md) dan [operasi aset](../bim-operasi-aset/SKILL.md) sesuai lingkup. Pencatatan tanggal dan kunci sumber tidak mengesahkan hasil uji atau penerimaan AIM.

## Keluaran dan kriteria lulus

Register berisi ID elemen/aset sesuai profil, lokasi jika disyaratkan, nilai atribut, format, locator dan revisi bukti, status kelengkapan serta pihak penerima. Bila profil memakai serah terima operasional, setiap data wajib dapat ditelusuri ke sistem/aset dan dokumen yang sesuai. Rekaman penerimaan dilampirkan jika memang sudah ada.

## Kondisi berhenti

Tahan baris yang belum memiliki definisi atribut, identitas atau bukti sesuai versi. Tahan kesiapan serah terima ketika format, penerima, atau persyaratan yang wajib belum dikonfirmasi.

### Periksa aset yang sudah beroperasi

Coba `node scripts/bim.mjs proyek examples/proyek-aset.json --out hasil-aset` dengan [dua unit pendingin terpasang](../../examples/proyek-aset.json). Di tab **7D Aset**, telusuri ID ruang dan manual, bukti pemasangan serta tanggal uji fungsi. Bandingkan servis FCU-01 yang terlambat dan FCU-02 yang jatuh tempo pada 30 April 2026. Keputusan pemeliharaan mengikuti pemeriksaan pengelola fasilitas.

Bila pengelola meminta COBie, lanjutkan dengan [pertukaran aset](../bim-cobie/SKILL.md). Jalankan `node scripts/bim.mjs cobie examples/proyek-aset.json --out hasil-cobie` dan tinjau tautan bukti di `Document`, kegiatan di `Job` serta rencana di `Event`.

## Kasus uji sintetis

Periksa rujukan manual terhadap bukti dan kebutuhan proyek melalui [contoh register](assets/register.csv) (`SIM-7D-01` dan `SIM-7D-02`).

Profil contoh memilih 7D untuk operasi dan serah terima. P1 memiliki rujukan manual O&M `OM-P1/4` dari OM-01, dengan persyaratan pada EIR-01. Jalankan `node examples/contractor-package.mjs --stage 7D`.
