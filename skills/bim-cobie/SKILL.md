---
name: bim-cobie
description: "Siapkan atau periksa pertukaran aset COBie dari data BIM 7D. Gunakan untuk menyerahkan XLSX V3, memeriksa relasi COBie 2.4, mencocokkan ruang, tipe, komponen, sistem dan dokumen O&M dengan AIR, serta menyiapkan uji impor AIM, CMMS atau CAFM."
---

# Pertukaran aset COBie

Gunakan COBie (*Construction to Operations Building information exchange*) ketika penerima meminta data terstruktur untuk operasi fasilitas. Mulai dengan [persyaratan informasi](../bim-kebutuhan-informasi/SKILL.md) dan [acuan ISO 19650](../../references/iso-19650-workflow.md). Periksa **edisi, rilis, templat dan aturan impor penerima** sebelum memilih format. Lihat [panduan dan peta kolom](../../workflows/cobie.md) untuk menjalankan alat.

## Masukan

- AIR dan EIR yang berlaku, tujuan penggunaan, fasilitas, aset yang harus dipelihara, pengecualian, klasifikasi, satuan, atribut dan kriteria penerimaan per tahap.
- ID kontainer di [TIDP](../tidp-task-information-delivery/SKILL.md) dan [MIDP](../midp-master-information-delivery/SKILL.md), tanggal data, model dan revisi, bukti izin penggunaan dari CDE, pembuat, pemeriksa dan pengelola fasilitas.
- Untuk menyiapkan draf, gunakan [data aset 7D](../bim-7d-data-proyek/SKILL.md), bukti as-built, tag, nomor seri, [uji fungsi](../bim-commissioning/SKILL.md), manual, garansi serta tugas pemeliharaan sesuai AIR. Untuk meninjau kiriman, jaga berkas asli dan catat identitasnya.

## Langkah kerja

1. Tentukan apakah pekerjaan berupa pemetaan, pemeriksaan tabel masuk atau perbandingan terhadap proyek. Pada V3 periksa lembar `Instruction`, termasuk versi IFC pada `Status`. Untuk permintaan 2.4, cocokkan nama kolom lama dengan templat yang disepakati. Hindari mengubah label versi untuk memaksa konversi.
2. Pisahkan fasilitas, lantai, jenis ruang dan ruang. Cocokkan tiap unit dengan tipe produk, ruang pemasangan, sistem dan ID model. Pertahankan tag, nomor seri dan ID AIM sebagai nilai yang terpisah. Tandai ID ganda, referensi terputus dan elemen yang belum tercakup.
3. Kaitkan bukti O&M dengan tipe atau unit yang tepat. Simpan tanggal garansi khusus unit, kalender servis, penanggung jawab, sumber daya dan rujukan dokumen. Tinjau perbedaan antara garansi standar dan perpanjangan. Jangan menyimpulkan pekerjaan sudah dilakukan dari tanggal rencana.
4. Dari akar paket, jalankan perintah yang sesuai. Ganti nama berkas dengan salinan proyek di lokasi yang diizinkan. Gunakan folder keluaran baru. Contoh berikut memakai data fiktif.

```sh
node scripts/bim.mjs cobie examples/proyek-aset.json --out hasil-cobie
node scripts/bim.mjs cobie templates/COBie-V3.xlsx --proyek examples/proyek-aset.json --out cek-cobie
```

5. Buka `ringkasan.html`. Periksa aset dan temuan per lembar, baris dan kolom. Gunakan `--proyek` untuk menangkap perbedaan yang tetap lolos pemeriksaan relasi, misalnya nomor seri salah pada ruang yang sah. Koreksi di sumber yang berwenang dan ulangi pemeriksaan.
6. Pada lingkungan uji penerima, bandingkan jumlah dan identitas aset, ruang, sistem, atribut, jadwal dan akses dokumen sebelum serta sesudah impor. Petakan ekspor penerima ke kolom `aset.csv`, lalu gunakan `--hasil-impor ekspor.csv` pada acuan V3 sesuai [panduan uji impor](../../workflows/cobie.md#cocokkan-hasil-uji-impor-fasilitas). Catat versi pemetaan, hasil per kunci, penolakan, penyelesaian dan penanggung jawab. Ikuti [serah terima](../bim-serah-terima/SKILL.md) dan [operasi aset](../bim-operasi-aset/SKILL.md) untuk otorisasi dan pembaruan AIM.

## Keluaran dan kriteria lulus

Serahkan laporan dengan edisi, cakupan, sumber, revisi, lingkup pemeriksaan dan daftar tindak lanjut. Lengkapi [contoh register](assets/register.csv) per temuan. Pada V3, sertakan tabel yang lolos pemeriksaan dan SHA-256 setiap berkas di manifest. Untuk XLSX gunakan `--xlsx` pada host yang mendukung ekspor. Saat meninjau 2.4 nyatakan bahwa alat hanya memeriksa sebagian kunci dan relasi.

Status `ready_for_review` berlaku untuk pemeriksaan lokal. Catat otorisasi CDE, hasil uji impor, verifikasi dokumen dan penerimaan AIM hanya setelah tersedia bukti masing-masing. Tahan penyerahan bila versi, persyaratan wajib, izin, identitas, bukti atau relasi masih bermasalah.

## Kasus uji sintetis

- `SIM-COB-01` mengaitkan `FCU-01` di `R-101` ke elemen `U01`, tipe `FCU-05`, sistem `HVAC-01` dan manual `OM-FCU`. Periksa nomor seri pada uji impor.
- `SIM-COB-02` mengacu ke `R-999` yang tidak terdaftar. Pada salinan [buku latihan](../../templates/COBie-V3.xlsx), ubah `Component!H3` ke nilai itu. Temuan harus menunjuk ke baris 3, kolom `Space.Name`. Gunakan bukti pemasangan untuk memeriksa ruang yang benar.
