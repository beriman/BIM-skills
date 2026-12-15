---
name: tidp-task-information-delivery
description: "Susun atau audit Task Information Delivery Plan (TIDP) untuk satu task team. Gunakan untuk daftar deliverable, pemilik, dependensi, dan tanggal rencana penyerahan informasi."
---

# TIDP · Rencana penyerahan informasi tim

## Masukan

Paket yang lulus Tahap 0, daftar task team, persyaratan informasi yang berlaku, BEP bila tersedia, pembagian tanggung jawab, dan milestone penyerahan.

## Cara kerja
Jika akses atau alat tidak tersedia, sebutkan batasnya dan berikan daftar pemeriksaan manual. Bedakan observasi, usulan, dan hasil terverifikasi.

1. Baca persyaratan informasi, BEP, milestone dan format proyek yang berlaku. Tetapkan task team dan disiplin yang benar; jangan menebak kewajiban kontrak.
2. Daftarkan masing-masing kontainer: ID unik, judul, jenis/format, tujuan penggunaan, pembuat/PIC, pemeriksa atau pemberi persetujuan sesuai alur, estimasi durasi, dependensi dan tanggal rencana serah. Gunakan kode, format, aturan status dan klasifikasi proyek.
3. Bangun urutan dari milestone ke waktu produksi, cek internal, dan penyerahan. Pastikan input pendahulu siap sebelum pekerjaan yang bergantung dimulai. Tandai informasi yang belum pasti sebagai usulan atau konflik, bukan baseline.
4. Cocokkan dengan register CDE. Pisahkan status draf, sudah diserahkan dan diterima; bedakan rencana dari aktual. Ajukan TIDP ke penanggung jawab tim untuk review, baru serahkan versi yang disepakati sebagai masukan MIDP.

## Hasil dan kriteria lulus
Tabel satu task team dengan ID yang tidak ganda, PIC, dependensi, rencana dan aktual terpisah, versi serta catatan asumsi. Bawa ID/revisi TIDP dan referensi setiap baris ke [MIDP](../midp-master-information-delivery/SKILL.md) setelah review tim.

Dalam perencanaan menurut ISO 19650-2, tautkan baris kontainer ke ID dan revisi persyaratan pertukaran yang menjadi dasar rencananya. Cantumkan kriteria penerimaan pada tiap baris dan periksa apakah jadwal memberi waktu bagi pemeriksa dan task team untuk meninjau serta memperbaiki keluaran sebelum milestone. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Jalankan TIDP beberapa tim

Salin [contoh proyek](../../examples/proyek-bim.json) dan ikuti [panduan proyek](../../workflows/proyek-bim.md). Pemeriksaan rencana ini dapat dilakukan sebelum tersedia model 3D. Dari akar paket dengan Node.js 22+, jalankan pada folder hasil baru.

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap TIDP --out ./hasil-tidp
```

1. Isi `planning.expectedTeams` dan `planning.milestones`. Pakai satu `planning.plans` per tim. Cocokkan `id` dan `revision` TIDP dengan entri register yang dirujuk `source`. Pertahankan kunci EIR dan BEP dari proyek agar pemeriksa bisa menelusuri revisinya.
2. Isi `rows` dengan satu ID unik per kontainer, judul, PIC, pemeriksa, format, tujuan, kriteria penerimaan, milestone serta ID pendahulu di `dependsOn`. Urutan baris bebas. Gunakan `[]` bila tidak ada pendahulu.
3. Pakai tanggal kalender `start ≤ check ≤ due ≤ milestoneDate`. Target pendahulu boleh bertepatan dengan awal produksi penerus pada pemeriksaan harian ini. Pastikan urutan dalam hari yang sama bersama tim. Durasi mencakup hari awal dan akhir. Jendela tinjauan dan sisa waktu ke milestone dihitung sebagai selisih tanggal.
4. Isi `actual` hanya untuk penyerahan yang terbukti paling lambat pada `project.asOf`. Cantumkan kunci bukti pada `actualSource`. Bila target sudah lewat tanpa rekaman aktual, hasil `past_due_unconfirmed` meminta pemeriksaan pengendali dokumen. Status serah tetap terpisah dari keputusan penerimaan.

Dalam contoh lima tim, `ENV-6D` diserahkan 17 Oktober 2026 dengan target 16 Oktober. Varians aktual +1 hari masih mendahului milestone M2. `FM-7D` belum memiliki tanggal serah aktual.

## Kondisi berhenti

Tahan penyerahan TIDP ke MIDP bila ada kontainer tanpa PIC, input atau milestone yang belum jelas, atau konflik pada urutan pekerjaan. Catat siapa yang perlu mengonfirmasi.

## Kasus uji sintetis
TIDP ARS punya denah sebelum model koordinasi dan satu deliverable tanpa PIC. Tandai PIC belum jelas dan jangan kelirukan tanggal target sebagai tanggal aktual. Jalankan `node examples/contractor-package.mjs --stage TIDP incomplete-tidp` untuk kontrol negatif.

Periksa pemilik kontainer, tenggat, dan kriteria penerimaan denah serta model P1 di [contoh register](assets/register.csv) (`SIM-TIDP-01` dan `SIM-TIDP-02`).

## Rujukan
- [Panduan resmi](https://www.ukbimframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf)
