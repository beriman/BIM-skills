---
name: navisworks-clash-detection
description: "Jalankan atau tinjau clash detection lintas disiplin di Navisworks Manage. Gunakan untuk gabung model, atur clash test, triase bentrokan, dan bandingkan revisi; bukan untuk mengedit model sumber."
---

# navisworks-clash-detection

## Cara kerja
Jika akses atau alat tidak tersedia, sebutkan batasnya dan berikan daftar pemeriksaan manual. Bedakan observasi, usulan, dan hasil terverifikasi.

1. Kunci satu paket input: kode dan revisi ARS/STR/MEP, status CDE, tanggal ekspor, unit dan cakupan. Simpan federasi kerja terpisah. Cocokkan shared coordinates, orientasi, grid dan level dari titik kontrol; kalau bergeser, tahan tes dan laporkan. Jangan geser diam-diam.
2. Buat matriks tes A/B berbasis Search Sets yang dapat dipakai ulang: disiplin, sistem, level, zona, pengecualian dan penanggung jawab. Pilih hard clash atau clearance sesuai maksud dan pakai toleransi proyek yang disetujui; jangan mengarang angka. Simpan konfigurasi dan versi input.
3. Jalankan tes atau impor laporan alat. Kelompokkan hasil berulang berdasarkan elemen/penyebab. Simpan identitas model dan elemen A/B, lokasi/viewpoint, jenis dan ukuran bentrok, PIC, tenggat, keputusan dan bukti. Jangan menyimpulkan clash hanya dari screenshot.
4. Tinjau bersama engineer: nyata, bukaan disengaja dengan bukti, bukan clash dengan alasan, atau belum pasti. Kalau perlu keputusan formal, buat draf RFI dengan referensi; jangan kirim sendiri.
5. Ulangi dengan revisi baru dan konfigurasi yang sama. Cocokkan model + ID elemen dan lokasi, lalu laporkan tetap/bergeser/baru/tidak terdeteksi. Jika elemen diganti atau koordinat berubah, tandai perlu ditinjau, jangan otomatis anggap selesai.

Konfirmasi bahwa status penggunaan tiap kontainer di CDE mengizinkan federasi untuk tujuan koordinasi. Jika proyek meminta pertukaran BCF, periksa tautan ID isu, elemen dan viewpoint terhadap versi federasi yang tercatat, serta uji pembukaannya pada model yang akan dipakai penerima. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Hasil dan kriteria lulus
Laporan berisi revisi sumber, tes/set/toleransi, jumlah per status, viewpoint, dan PIC. Baris berstatus selesai harus lolos rerun dan ditinjau sesuai alur proyek.

## Kasus uji sintetis
ARS Rev.02 dan MEP Rev.04, satu penetrasi dengan bukaan disetujui, satu bentrok nyata, satu set model bergeser. Federasi bergeser ditolak sebelum tes; bukaan tidak dianggap selesai otomatis ketika revisi berubah.

Catat versi federasi, pasangan elemen, toleransi dan bukti triase pada [contoh register](assets/register.csv) (`SIM-NAV-01` dan `SIM-NAV-02`).

## Rujukan
- [Panduan resmi](https://help.autodesk.com/cloudhelp/2027/ENU/Navisworks-Clash-Detective/files/GUID-B13377D4-8AFA-4E95-8435-C6DC4DF26AF4.htm)
