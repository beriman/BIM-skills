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

## Kondisi berhenti

Tahan baseline bila TIDP belum lengkap, versi atau baris MIDP tidak cocok dengan sumbernya, atau dependensi lintas tim dan milestone belum selaras.

## Kasus uji sintetis
TIDP ARS menyerahkan model 12 Mei, MEP menunggu ARS tapi menjadwalkan koordinasi 10 Mei, STR belum menyerahkan TIDP. Tampilkan dua masalah tanpa memajukan tanggal secara diam-diam. Jalankan `node examples/contractor-package.mjs --stage MIDP midp-mismatch` untuk kontrol negatif revisi.

Telusuri versi TIDP dan dependensi yang dibawa ke baseline MIDP pada [contoh register](assets/register.csv) (`SIM-MIDP-01` dan `SIM-MIDP-02`).

## Rujukan
- [Panduan resmi](https://www.ukbimframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf)
