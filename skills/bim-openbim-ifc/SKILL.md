---
name: bim-openbim-ifc
description: "Rencanakan ekspor atau impor IFC2x3, IFC4 dan IFC 4.3. Periksa skema, properti, satuan, georeferensi dan geometri saat model dibuka kembali. Hasilkan matriks pemetaan dan laporan selisih pertukaran."
---

# Pertukaran model IFC

Gunakan untuk menyiapkan paket koordinasi, memeriksa kehilangan data atau menentukan kemampuan penerima membaca model. Minta tujuan, persyaratan pertukaran (EIR), revisi model sumber, cakupan disiplin, titik kontrol, toleransi dan versi alat pengirim serta penerima. Periksa izin dan status penggunaan lewat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Sepakati skema, edisi, cakupan *Model View Definition* (MVD) bila diminta, serta bentuk geometri yang didukung kedua alat. Periksa [daftar skema buildingSMART](https://technical.buildingsmart.org/standards/ifc/ifc-schema-specifications/). Untuk alur lama IFC2x3, cek dukungan kelas dan properti tujuan. Untuk IFC4, uji representasi benda padat dan pemetaan koordinat. Untuk infrastruktur IFC 4.3, periksa dukungan `IfcAlignment`, penempatan linier dan rilis tepat seperti `IFC4X3_ADD2`. Bila dukungan berbeda, catat kehilangan dan minta keputusan penerima sebelum konversi.
2. Buat matriks sumber ke IFC. Petakan kategori, tipe dan instans ke entitas, atribut, set properti atau kuantitas. Catat tipe data, satuan dan lokasi nilai pada tipe atau instans. Contohnya, petakan kode partisi ke `IfcWall.Tag` dan ketahanan api terverifikasi ke `Pset_WallCommon.FireRating` sebagai `IfcLabel`. Tandai nilai kosong untuk ditelusuri.
3. Baca `IfcProject.UnitsInContext` dan ikuti rantai `ObjectPlacement`. Untuk IFC4 dan 4.3, cocokkan `IfcProjectedCRS` dan `IfcMapConversion` bila dipakai. Periksa datum horizontal dan vertikal, offset, arah sumbu dan skala terhadap [kontrol survei](../bim-survei-koordinat/SKILL.md). Untuk IFC2x3, minta transformasi pendamping yang disepakati. Bandingkan beberapa titik tersebar dan elevasi sebelum federasi. Hindari menerapkan transformasi dua kali.
4. Ekspor salinan lokal. Catat versi alat, konfigurasi dan hash. Periksa `FILE_SCHEMA`, validasi struktur serta aturan EXPRESS, lalu buka di pembaca independen. Bandingkan jumlah per kelas, `GlobalId` unik, struktur spasial, posisi, dimensi, volume, bukaan dan properti dengan sumber. Jalankan [IDS](../bim-ids/SKILL.md) bila tersedia.
5. Untuk uji *round-trip*, impor ke lingkungan penerima, ekspor ulang salinan dan bandingkan ketiga versi per objek. Dokumentasikan ID yang berubah, objek terpecah dan nilai hilang. Bila akses terbatas, serahkan daftar uji kepada penerima dan tandai tahap yang belum diperiksa.

## Kriteria lulus

Cakupan dan pemetaan wajib sesuai, residu koordinat serta dimensi dalam toleransi proyek. Lampirkan hasil dan pengecualian pada [contoh register](assets/register.csv). Tahan penggunaan yang terdampak saat bukti kurang. Koordinator meninjau draf sebelum proses CDE.

## Kasus uji sintetis

`SIM-IFC-01` mencatat P1 sepanjang 3200 mm terbaca 3,2 m, selisih 0 mm. `SIM-IFC-02` mencatat panjang terbaca 3,12 m, selisih 80 mm melampaui batas contoh 2 mm. Telusuri batas ekspor dan ukur ulang. Pada [pilot lokal](../../workflows/gambar-2d-3d.md), setiap ekspor IFC4 membuat GUID baru. Cocokkan tag, posisi dan revisi untuk perbandingan. Pilot memakai grid lokal tanpa georeferensi survei.
