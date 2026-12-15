---
name: bim-serah-terima
description: "Siapkan atau periksa serah terima BIM dari PIM as-built ke AIM melalui pemetaan AIR, validasi COBie atau format proyek, bukti commissioning, O&M, garansi dan rekaman penerimaan."
---

# Serah terima BIM untuk operasi aset

Gunakan menjelang pertukaran informasi proyek yang akan dipakai untuk operasi. Siapkan data dari model informasi proyek (PIM) yang telah direkonsiliasi dengan [kondisi as-built](../bim-as-built/SKILL.md), lalu petakan ke model informasi aset (AIM) yang akan dikelola penerima. Ikuti [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk pertukaran dan pengarsipan.

## Masukan

Ambil kebutuhan informasi aset (AIR) dan persyaratan pertukaran pada penunjukan yang berlaku, daftar aset dalam lingkup, PIM dan inventaris dokumen, serta konfigurasi penerima. Konfirmasi tanggal batas data, paket dan revisi, format dan skema, penanggung jawab AIM, lingkungan uji, dan keputusan yang membutuhkan bukti penerimaan.

## Langkah kerja

1. Buat pemetaan tiap kebutuhan AIR ke tipe aset, atribut wajib, format, dan sumber buktinya. Pertahankan tautan ID elemen PIM, tag terpasang, ruang atau sistem, dan ID AIM. Tandai lingkup yang dikecualikan beserta dasar keputusan. Cocokkan tag dan nomor seri dengan bukti lapangan.
2. Ikat bukti [commissioning](../bim-commissioning/SKILL.md) dan defek yang masih terbuka ke aset atau sistem yang tepat. Verifikasi manual operasi dan pemeliharaan (O&M) untuk tipe yang terpasang. Periksa pemberi garansi, tanggal mulai, syarat, jangka waktu dan akses ke dokumen sumber. Masukkan jadwal pemeliharaan, suku cadang dan pelatihan bila diminta AIR. Tautkan [risiko sisa K3](../bim-k3/SKILL.md) yang relevan ke ID risiko, aset, lokasi, pengendalian, bukti dan penerima. Periksa apakah rujukan tersebut tetap dapat diakses setelah impor ke AIM.
3. Jika pertukaran memakai COBie, kunci versi dan templat penerima. Uji kunci unik, kolom wajib, tipe data dan keterkaitan baris seperti `Component.TypeName` ke `Type.Name`, ruang komponen ke `Space`, serta referensi dokumen ke rekaman yang tepat. Uji apakah tautan O&M dan garansi dapat dibuka oleh penerima. Untuk format lain, terapkan aturan ekuivalen dari skema proyek.
4. Jalankan uji impor pada lingkungan uji penerima. Bandingkan jumlah aset, kunci, atribut dan relasi sebelum dan sesudah impor. Tahan perubahan AIM produksi bila alat impor tidak tersedia atau ada baris ditolak. Catat pemeriksaan manual yang dapat dilakukan dan minta log uji dari pengelola AIM.
5. Lengkapi manifest kontainer dan revisi, hasil validasi dan uji impor, isu serta pengecualian. Serahkan untuk otorisasi penyerahan dan catat bukti penerimaan dari pihak yang berwenang jika sudah tersedia. Hubungkan paket yang benar-benar diterima, hasil pemindahan dan rekaman penerimaan ke arsip CDE sesuai kebijakan akses dan retensi. Gunakan versi tersebut sebagai awal [operasi aset](../bim-operasi-aset/SKILL.md).

## Kriteria lulus

Isi [contoh register](assets/register.csv) per aset. Reviewer dapat menelusuri AIR, sumber PIM, bukti operasional, relasi COBie atau ekuivalen, serta hasil uji impor revisi yang sama. Tahan paket jika persyaratan wajib, isi, hak akses penerima atau integritas impor belum terverifikasi.

## Kasus uji sintetis

- `SIM-ST-01` memetakan AHU-01 dari `PIM-MEP` R02 ke `AIM-AHU-01`. Ringkasan uji wajib commissioning, O&M, garansi dan risiko servis `SIM-K3-01` dapat dilacak. `QA-ST-01` mencatat relasi COBie utuh dan uji impor 1 dari 1 aset. Baris `siap_ditinjau`.
- `SIM-ST-02` mencatat AHU-02 dengan defek debit terbuka, garansi tanpa bukti dan nama tipe yang tidak ditemukan pada tabel `Type`. `QA-ST-02` menunjukkan 0 dari 1 aset lolos uji impor. Baris `perlu_klarifikasi` hingga uji fungsi, dokumen dan relasi dapat diperiksa kembali.
