---
name: bim-5d-kuantitas-biaya
description: "Rekonsiliasi kuantitas model dengan RAB atau BoQ untuk BIM 5D. Hitung estimasi bertanggal, selisih kontrak dan alokasi biaya per elemen. Gunakan saat QS perlu mengaudit satuan, toleransi, pemetaan dan tarif."
---

# 5D · Kuantitas dan biaya

## Masukan

Paket 3D dan QA berversi, RAB/BoQ dan addendum yang berlaku, RKS atau aturan pengukuran, batas cakupan paket, serta sumber tarif, mata uang dan tanggal. Ambil hasil ukur melalui [Material Takeoff](../material-quantity-takeoff/SKILL.md).

## Langkah kerja

1. Sepakati objek ukur, versi model dan BoQ, unit, bruto/neto, penanganan bukaan, waste, pembulatan dan toleransi dengan QS. Catat pengecualian dan sampel cek gambar.
2. Hubungkan kuantitas per elemen atau kelompok ke kode BoQ, lingkup dan unit. Dokumentasikan konversi atau pembagian kuantitas, item belum dimodelkan, dan pemeriksaan duplikasi. Tandai basis ukur yang berbeda.
3. Rekonsiliasi kuantitas model dan BoQ. Tampilkan delta, toleransi, sumber dan dugaan penyebab untuk diperiksa. Buat draf klarifikasi jika dasar atau selisih belum dapat dikonfirmasi.
4. Untuk baris yang lolos, dokumentasikan perhitungan kuantitas × tarif, sumber tarif, tanggal dan mata uang. Catat nilai item kontrak dalam kolom tersendiri dan rujuk versi BoQ/perjanjian yang berlaku.

## Hitung paket proyek

Jalankan dari akar paket dengan Node.js 22+ dan folder baru. Untuk memakai data sendiri, salin [contoh proyek](../../examples/proyek-bim.json) dan ikuti [panduan proyek](../../workflows/proyek-bim.md).

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap 5D --out ./hasil-5d
```

1. Isi `cost.containerId`, `modelRevision`, `boqSource` dan `measurementSource`. Cocokkan setiap kunci sumber dengan revisi dan lokasi bukti yang berlaku. Tetapkan `currency` serta `moneyDecimals` sesuai dasar estimasi.
2. Untuk tiap baris `items`, isi kode unik `id`, judul, lingkup `scope` dan daftar `elementIds`. Gunakan satu kode lingkup yang konsisten untuk pekerjaan yang sama. Satu elemen dapat muncul di beberapa lingkup berbeda jika QS memastikan pekerjaan terpisah. Untuk elemen di luar paket, cantumkan `elementId`, `reason` dan `source` di `cost.exclusions`.
3. Pilih `rule` beserta `unit`. Isi `quantity` BoQ, `tolerance` absolut dalam satuan tersebut dan `contractValue` sesuai kontrak. Isi `rate` dengan nilai, satuan yang sama, mata uang, tanggal tarif sampai dengan `project.asOf` dan kunci sumber. Periksa kembali tarif terhadap tanggal keputusan.

| Aturan | Unit | Dasar hitung |
| --- | --- | --- |
| `length_m` | m | Panjang terukur |
| `area_m2` | m² atau m2 | Luas sesuai aturan sumber, untuk dinding lokal berupa luas bruto satu sisi |
| `volume_m3` | m³ atau m3 | Volume terukur, untuk dinding lokal berupa volume bruto |
| `count` | unit | Satu unit per ID elemen |

Baca `delta` sebagai kuantitas model dikurangi BoQ. Hasil ukur tiap elemen dibulatkan ke sembilan desimal sebelum dijumlahkan. Kuantitas BoQ, toleransi dan tarif mendukung hingga sembilan desimal. Batas toleransi bersifat inklusif. Nilai `estimate` memakai kuantitas model dikali tarif dan dibulatkan per item ke 0–6 desimal uang sesuai pengaturan. Nilai tepat di tengah dibulatkan ke atas. Selisih biaya `variance` adalah estimasi dikurangi nilai kontrak.

Periksa `allocations` untuk menautkan biaya ke elemen [4D](../bim-4d-konstruksi/SKILL.md). Sisa pembulatan dialokasikan ke pecahan terbesar, dengan urutan ID sebagai pemutus seri. Bila ada temuan, total paket dan alokasi ditahan. Periksa baris terdampak bersama QS dan hitung ulang setelah koreksi. Periksa irisan parsial, bukaan, lapisan, waste dan komponen harga lain secara terpisah.

## Keluaran dan kriteria lulus

Register berisi ID elemen, versi model, metode ukur dan pengecualian, item serta versi BoQ, unit, kuantitas model dan BoQ, delta, tarif bertanggal, estimasi dan nilai item kontrak. QS dapat menelusuri serta menghitung ulang setiap baris sebelum penggunaan berikutnya.

Catat tujuan dan penerima register, misalnya tinjauan estimasi internal oleh QS, serta periksa keberlakuan model, BoQ dan tarif untuk tujuan itu. Kaitkan pemeriksaan QS dengan versi register dan sumber yang digunakan sesuai proses pertukaran proyek. Batasi akses tarif dan nilai kontrak mengikuti aturan proyek. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Kondisi berhenti

Tahan estimasi baris terkait bila model atau sumber belum sah untuk tujuan ini, lingkup/unit tidak sepadan, tarif belum didukung, atau delta melewati toleransi yang disepakati. Ajukan pemeriksaan QS dan simpan rekonsiliasi sebagai draf.

## Kasus uji sintetis

Catat basis ukur, selisih dan nilai yang dapat ditinjau QS pada [contoh register](assets/register.csv) (`SIM-5D-01` dan `SIM-5D-02`).

Pada contoh proyek, AR-014 mengelompokkan P1 dan P2 seluas 21,60 m². AR-015 mencakup P3 seluas 6,48 m². Pada Rp250.000/m², estimasi Rp7.020.000 melampaui kontrak Rp6.739.200 sebesar Rp280.800. Ubah kuantitas AR-014 menjadi 22,96 m² pada salinan. Selisih −1,36 m² melebihi toleransi 0,01 m² dan menahan estimasi item serta total.

Pada latihan kontraktor satu elemen, partisi berukuran 3,20 × 2,70 m memiliki luas kotor satu sisi 8,64 m². Item AR-014 menggunakan estimasi Rp2.160.000 pada tarif Rp250.000/m². BoQ pembanding 10 m² menghasilkan delta −1,36 m² dan tahap 5D menahan estimasi. Jalankan `node examples/contractor-package.mjs --stage 5D boq-mismatch` untuk kontrol negatif.
