---
name: bim-iso-19650
description: Terapkan ISO 19650 sebagai acuan lintas tahap BIM saat memeriksa kebutuhan informasi, EIR dan BEP, TIDP dan MIDP, sumber CDE, kelayakan revisi, pertukaran dan penerimaan hasil.
---

# Pengelolaan informasi BIM dengan ISO 19650

Gunakan bersama skill teknis yang dipilih. Baca [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk cakupan tiap bagian, rujukan, arti metadata, dan contoh pemeriksaan.

## Cara kerja

1. Identifikasi proyek, penunjukan, area, tujuan, penerima, tanggal keputusan, persyaratan pertukaran dan edisi standar yang berlaku. Catat kekurangan yang memengaruhi pekerjaan. Untuk sketsa tanpa dokumen proyek, nyatakan status draf lokal.
2. Buat matriks yang menghubungkan persyaratan dan revisinya dengan kontainer, penanggung jawab, pemeriksa, format, tingkat kebutuhan informasi, tenggat dan kriteria penerimaan. Cocokkan baris TIDP dan MIDP jika rencana tersedia.
3. Cek izin, sensitivitas informasi, revisi, keadaan CDE, klasifikasi dan kode penggunaan setiap sumber terhadap aturan proyek. Tahan sumber yang tidak sesuai. Sebutkan ID, masalah dan pihak berwenang yang perlu menindaklanjuti tanpa membocorkan data terbatas.
4. Kaitkan keluaran 2D–7D, laporan QA dan isu dengan bukti pada revisi yang tepat. Ulangi pemeriksaan yang terdampak bila sumber atau paket berubah.
5. Laporkan apa yang sudah diperiksa, yang belum diuji dan keputusan yang masih diperlukan. Bedakan siap tinjau, siap diserahkan, sudah dikirim dan sudah diterima. Jangan mengubah state CDE, menerbitkan, menerima atau menyetujui hasil atas nama pihak proyek.

## Kriteria lulus

Tujuan dan setiap keluaran dapat ditelusuri ke persyaratan, sumber yang diizinkan dan hasil pemeriksaan versi yang sama. Setiap keputusan memiliki dasar serta pemegang kewenangan. Tahan bagian yang bukti wajibnya belum lengkap. Jangan menyatakan sertifikasi atau kesesuaian penuh dari hasil pilot.

## Kasus uji sintetis

Jalankan `node examples/contractor-package.mjs wrong-suitability --stage 2D`. Denah Published dengan kode di luar tujuan tinjauan harus tertahan. Bandingkan dengan `node examples/contractor-package.mjs --stage 2D` yang menghasilkan usulan siap ditinjau tanpa tindakan penerbitan.

Bandingkan status penggunaan denah terhadap profil proyek di [contoh register](assets/register.csv) (`SIM-ISO-01` dan `SIM-ISO-02`).
