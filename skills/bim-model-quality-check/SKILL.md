---
name: bim-model-quality-check
description: "Lakukan QA/QC model BIM sebelum serah atau federasi: identitas, koordinat, isi model dan parameter wajib. Gunakan untuk laporan temuan, bukan edit otomatis."
---

# bim-model-quality-check

## Cara kerja
Jika akses atau alat tidak tersedia, sebutkan batasnya dan berikan daftar pemeriksaan manual. Bedakan observasi, usulan, dan hasil terverifikasi.

1. Kunci revisi dan status, disiplin, tahap, BEP dan daftar cek proyek. Catat pemeriksa, model/link, tanggal dan toleransi yang disetujui.
2. Periksa satuan, koordinat, level/grid, link, dan cakupan sebelum menilai geometri. Bandingkan model aktif dengan paket serah, bukan file yang kebetulan terbuka.
3. Cek dengan alat model: elemen ganda, nilai parameter kosong/tidak valid, kategori/type, fase dan nama sesuai tujuan serah. Pisahkan tes yang tidak bisa dijalankan, jangan beri status lulus.
4. Buat temuan berisi rule ID, model/revisi, ID elemen, lokasi/view, dampak, PIC dan bukti. Setelah koreksi, ulangi tes yang sama pada revisi baru, catat yang tetap atau berubah. Jangan menulis ke model sumber.

Rujuk ID dan revisi persyaratan pertukaran proyek pada setiap aturan cek yang berasal dari kriteria penerimaan. Tautkan hasil pemeriksaan isi, format dan metadata ke versi paket yang diuji. Catat hasil QC internal dan keputusan penerimaan pertukaran sesuai peran masing-masing dalam alur proyek yang mengacu pada ISO 19650-4. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Hasil dan kriteria lulus
Daftar cek pass/fail/tidak diuji dan temuan tertelusur. Model yang tidak diperiksa tidak disebut lolos.

## Kasus uji sintetis
Model punya dua elemen sama dan satu parameter Zona kosong. Laporkan exact ID tanpa mengubah file. Link tanpa titik kontrol dinyatakan belum dapat diverifikasi.

Catat aturan, ID elemen dan hasil tiap pemeriksaan pada [contoh register](assets/register.csv) (`SIM-QA-01` dan `SIM-QA-02`).

## Rujukan
- [Panduan resmi](https://help.autodesk.com/cloudhelp/2024/ENU/Revit-API/files/Revit_API_Developers_Guide/Introduction/Application_and_Document/Revit_API_Revit_API_Developers_Guide_Introduction_Application_and_Document_Units_html.html)
