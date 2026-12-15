---
name: bim-6d-data-proyek
description: "Tentukan penggunaan 6D menurut EIR atau BEP. Periksa atribut dan sumber per elemen, hitung karbon material dari EPD dan intensitas energi tahunan (EUI) sesuai batas studi."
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

## Hitung karbon atau energi dari data proyek

Gunakan [panduan proyek](../../workflows/proyek-bim.md) dan salin [contoh proyek](../../examples/proyek-bim.json). Dari akar paket dengan Node.js 22+, jalankan perintah ini untuk mencoba tahap 6D.

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap 6D --out ./hasil-6d
```

Di bagian `performance`, tetapkan `purpose` dan `requirementSource` sesuai kunci EIR atau BEP pada proyek. Sertakan `carbon`, `energy` atau keduanya sesuai tujuan. Hapus bagian yang tidak digunakan. Penetapan fungsi 6D mengikuti proyek. Lihat [kajian karbon dan energi](../bim-karbon-energi/SKILL.md) untuk pemeriksaan teknis yang memerlukan penilaian ahli.

### Karbon material

1. Catat batas material di `carbon.boundary` dan satu modul di `carbon.module`. Pilih A1–A3 gabungan (`A1-A3`), satu modul A1 hingga A5, B1 hingga B7, C1 hingga C4, atau D. Pisahkan penilaian tiap modul, termasuk manfaat dan beban di luar batas sistem pada D.
2. Di `entries`, tautkan setiap ID model tepat sekali ke produk homogen. Cantumkan kunci sumber EPD, masa berlaku yang mencakup tanggal data, modul yang sama, satuan deklarasi dan faktor `kgCO2ePerUnit`. Pastikan faktor berlaku untuk **satu** unit produk. Samakan metode dan indikator GWP sebelum agregasi.
3. Pilih `m`, `m2`, `m3` atau `unit` untuk panjang, luas, volume atau jumlah elemen. Untuk `kg`, gunakan volume dikali massa jenis `densityKgM3` dengan bukti `densitySource`. Periksa pemisahan lapisan dan pengurangan bukaan sebelum menghitung. Jika suatu elemen tersusun atas beberapa produk, siapkan kuantitas komponen terpisah dengan ID unik.
4. Periksa `rows` per elemen dan `totalKgCO2e`. Dalam contoh homogen, 3,3696 m³ × 180 kgCO₂e/m³ menghasilkan **606,528 kgCO₂e** pada A1–A3. Total ditahan bila ada pemetaan ganda, produk terlewat, konversi tanpa bukti atau konflik modul.

### Energi operasional

Tetapkan metode `measured` untuk hasil pengukuran atau `modelled` untuk keluaran simulasi. Catat basis `site` atau `source`, batas area dan beban, tanggal awal dan akhir inklusif satu tahun penuh, serta kunci bukti `source` dan `areaSource`. Periode pengukuran tidak boleh melampaui tanggal data. Masukkan konsumsi tahunan dan luas lantai acuan yang melayani lingkup yang sama. Jangan mengambil luas muka dinding sebagai luas lantai.

Periksa `energy.euiKwhM2Year`. Contoh simulasi 27.600 kWh dibagi 240 m² menghasilkan **115 kWh/m² per tahun**. Alat menghitung rasio dari data yang diberikan. Cocokkan hasil dengan laporan simulasi atau meter dan konfirmasikan batas studi bersama pemeriksa. Kesalahan pada salah satu metrik menahan kesiapan tahap 6D. Metrik lain yang valid tetap tersedia untuk penelusuran.

## Kasus uji sintetis

Tautkan atribut, bukti nilai dan kebutuhan proyek melalui [contoh register](assets/register.csv) (`SIM-6D-01` dan `SIM-6D-02`).

Profil contoh memilih 6D untuk kinerja/keberlanjutan. P1 memakai indeks peredaman udara 38 dB dari PERF-01, dengan daftar atribut pada EIR-01. Jalankan `node examples/contractor-package.mjs --stage 6D`.
