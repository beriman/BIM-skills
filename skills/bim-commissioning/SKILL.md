---
name: bim-commissioning
description: "Siapkan atau audit commissioning sistem BIM dari rencana uji hingga bukti fungsi, daftar defek, hasil uji ulang dan kesiapan aset untuk serah terima."
---

# Commissioning dan kesiapan fungsi aset

Gunakan saat instalasi siap diperiksa, setelah tindakan korektif, atau saat tim serah terima meminta bukti bahwa sistem memenuhi fungsi yang disyaratkan. Baca [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk memeriksa revisi, tujuan penggunaan dan pertukaran bukti.

## Masukan

Siapkan rencana commissioning, kriteria penerimaan, spesifikasi dan urutan operasi yang berlaku, daftar aset as-built, serta catatan pemeriksaan instalasi. Konfirmasi batas sistem, skenario operasi, pihak pelaksana dan saksi, serta alat ukur dan kalibrasi yang disyaratkan. Ambil toleransi dari dokumen yang berlaku untuk aset dan kondisi uji.

## Langkah kerja

1. Petakan ID sistem, tag peralatan, lokasi dan elemen model ke setiap skenario uji. Tautkan ID, revisi dan lokasi kriteria ke setiap langkah. Pisahkan prasyarat pemasangan, penyetelan atau balancing, pengujian fungsi dan uji antarsistem sesuai rencana.
2. Periksa kesiapan uji bersama tim lapangan. Catat kondisi beban, mode kendali, setpoint, unit, instrumen, tanggal dan saksi pada lembar uji. Untuk AHU, skenario dapat mencakup debit pada mode operasi yang ditentukan, perintah hidup/mati, alarm dan interlock yang relevan. Perlakukan setiap skenario sebagai bukti terpisah. Jadwalkan pengujian dengan pengendalian keselamatan dan izin proyek yang sesuai.
3. Bandingkan angka ukur dan respons aktual dengan kriteria. Simpan log, foto label atau tren kendali yang dapat ditelusuri ke aset dan waktu uji. Jika data alat atau izin tidak tersedia, tandai uji belum terverifikasi dan minta lembar uji atau rekaman yang sah kepada PIC.
4. Untuk kegagalan, catat ID defek, dampak, aset atau skenario yang terpengaruh, pemilik tindakan dan bukti koreksi. Pertahankan hasil awal. Uji ulang dengan kriteria, kondisi dan unit yang sebanding. Periksa lagi skenario lain yang terpengaruh oleh koreksi dan tautkan hasil uji ulang ke defek.
5. Rangkum kesiapan per aset dengan hasil setiap skenario wajib, pekerjaan tertunda yang disepakati, kebutuhan pelatihan dan referensi dokumentasi operasi. Bawa daftar ini ke [serah terima BIM](../bim-serah-terima/SKILL.md). Pihak yang ditunjuk meninjau bukti dan mencatat keputusan penerimaan sesuai proses proyek.

## Kriteria lulus

Gunakan [contoh register](assets/register.csv) untuk menautkan aset, kriteria, hasil aktual, defek dan tindak lanjut. Status `siap_ditinjau` berlaku untuk baris uji yang buktinya lengkap. Tahan rekomendasi kesiapan aset jika ada uji wajib yang belum dilakukan, kriteria tidak pasti, atau defek yang belum memenuhi kriteria setelah uji ulang.

## Kasus uji sintetis

- `SIM-CX-01` mencatat uji ulang debit AHU-01 sebesar 2,85 m³/s pada rentang 2,70–3,30 m³/s. Bukti `CX-AHU-01` revisi R02 memuat kondisi setara dan tautan ke `DEF-11`. Tandai baris `siap_ditinjau` dan teruskan bukti ke reviewer commissioning.
- `SIM-CX-02` mencatat AHU-02 sebesar 2,45 m³/s pada rentang yang sama. Tandai `perlu_klarifikasi`, tindak lanjuti `DEF-12` dan jadwalkan uji ulang setelah koreksi.
