---
name: midp-master-information-delivery
description: "Gabungkan TIDP lintas tim menjadi Master Information Delivery Plan (MIDP), audit dependensi dan milestone, dan lacak perubahan antar baseline."
---

# MIDP · Rencana induk penyerahan informasi

## Masukan

[TIDP](../tidp-task-information-delivery/SKILL.md) tiap tim yang sudah diperiksa beserta ID, revisi dan barisnya, daftar tim yang wajib menyumbang, serta jadwal milestone proyek.

## Cara kerja
Jika akses atau alat tidak tersedia, sebutkan batasnya dan berikan daftar pemeriksaan manual. Bedakan observasi, usulan, dan hasil terverifikasi.

1. Kumpulkan TIDP terkini per task team dan jadwal milestone. Simpan ID/revisi tiap sumber dan tanggal batas rekap. Jangan perlakukan TIDP yang belum diperiksa sebagai komitmen final.
2. Satukan ke master tanpa kehilangan task team, ID kontainer asal, pemilik, format, milestone, dependensi, dan tanggal target/aktual. Normalisasi kode dengan pemetaan eksplisit; jangan otomatis gabung ID mirip.
3. Audit deliverable duplikat, tim yang belum submit, dependensi hilang atau melingkar, tanggal serah yang mendahului input, dan tanggal yang melewati milestone. Tampilkan siapa yang harus memutuskan.
4. Buat baseline awal untuk review lead appointed party sesuai pengaturan proyek. Catat perubahan sumber/tanggal/alasan dan dampak setiap pembaruan. Jangan mengganti baseline lama tanpa rekam versi atau keputusan.

## Hasil dan kriteria lulus
Master berisi tautan ke TIDP asal, milestone, rencana/aktual, dan daftar konflik/PIC. Perubahan versi bisa ditelusuri, dan kesenjangan dicatat.

Dalam konsolidasi menurut ISO 19650-2, telusuri setiap milestone penyerahan di MIDP ke ID dan revisi TIDP beserta baris kontainer yang mendukungnya. Jika target berubah, catat dampaknya pada tim yang menunggu masukan dan tautkan keputusan pihak berwenang ke versi baseline yang ditinjau. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Jalankan konsolidasi lintas tim

Ikuti [panduan proyek](../../workflows/proyek-bim.md) dan salin [contoh proyek](../../examples/proyek-bim.json). Jalankan dari akar paket dengan Node.js 22+ dan pilih folder hasil baru.

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap MIDP --out ./hasil-midp
```

- Tetapkan `planning.midp.baseline` dan isi `planning.midp.sources` dengan tepat satu pasangan `id` dan `revision` untuk setiap TIDP. Perintah memeriksa ulang TIDP dan menyusun master dari baris asal. Jika satu sumber hilang, ganda atau berbeda versi, perbaiki referensinya sebelum melakukan konsolidasi.
- Untuk pembandingan, isi `planning.midp.previous` dengan ID `baseline` lama serta daftar lengkap `rows` dari master terdahulu. Setiap baris memerlukan `id`, `due`, `tidpId` dan `tidpRevision`. Arsipkan master lama. Isi `changeReason` pada `planning.midp` bila tanggal, versi sumber atau cakupan berubah. Periksa bukti keputusan secara terpisah.
- Baca `changes` untuk melihat penambahan, penghapusan dan perubahan sumber atau target. Nilai `shiftDays` positif berarti mundur. Nilai kosong pada baris baru atau dihapus berarti tidak ada pasangan tanggal. Pastikan perubahan target memakai revisi TIDP yang dapat ditelusuri. Telusuri pengaruhnya terhadap tim penerus dan milestone sebelum mengusulkan baseline kepada koordinator.

Pada contoh, `MIDP-R02` merangkum enam kontainer. Dua kontainer ARS berpindah revisi dengan tanggal tetap. Target `FM-7D` bergeser dari 26 ke 28 Oktober 2026 sehingga `shiftDays` bernilai 2. Tinjau alasan perubahan pada risalah yang dirujuk.

## Kondisi berhenti

Tahan baseline bila TIDP belum lengkap, versi atau baris MIDP tidak cocok dengan sumbernya, atau dependensi lintas tim dan milestone belum selaras.

## Kasus uji sintetis
TIDP ARS menyerahkan model 12 Mei, MEP menunggu ARS tapi menjadwalkan koordinasi 10 Mei, STR belum menyerahkan TIDP. Tampilkan dua masalah tanpa memajukan tanggal secara diam-diam. Jalankan `node examples/contractor-package.mjs --stage MIDP midp-mismatch` untuk kontrol negatif revisi.

Telusuri versi TIDP dan dependensi yang dibawa ke baseline MIDP pada [contoh register](assets/register.csv) (`SIM-MIDP-01` dan `SIM-MIDP-02`).

## Rujukan
- [Panduan resmi](https://www.ukbimframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf)
