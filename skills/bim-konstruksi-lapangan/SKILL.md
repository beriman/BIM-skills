---
name: bim-konstruksi-lapangan
description: "Siapkan shop drawing, tinjauan keterbangunan, logistik dan inspeksi lapangan dengan jejak revisi, titik inspeksi ITP dan tindak lanjut ketidaksesuaian."
---

# BIM untuk konstruksi lapangan

Gunakan untuk menyiapkan paket kerja per zona sebelum fabrikasi atau pemasangan, dan untuk merekam inspeksi pekerjaan terpasang. Mulai dari register gambar dan model yang berlaku untuk tujuan kerja itu, RKS, spesifikasi produk, metode kerja, jadwal, rencana logistik dan *inspection and test plan* (ITP). Catat lantai, grid, aktivitas, paket pekerjaan dan PIC. Cocokkan revisi serta status penggunaan di CDE dengan lembar yang dibawa ke lapangan. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Siapkan draf shop drawing dari model dan detail yang sesuai untuk pekerjaan. Cantumkan ID elemen, sumbu dan muka acuan, elevasi, ukuran, bukaan, material serta sambungan yang didukung detail. Tautkan tiap lembar dan potongan ke sumbernya. Cocokkan dengan kondisi terukur di lapangan sebelum penetapan ukuran fabrikasi. Untuk konflik bukaan atau sambungan, gunakan [draf RFI](../bim-clash-rfi-draft/SKILL.md) dan tandai lembar yang menunggu jawaban.
2. Tinjau keterbangunan bersama pelaksana dan disiplin terkait. Cek ruang pemasangan, akses alat dan pekerja, ruang pemeliharaan, urutan antarpekerjaan serta pekerjaan sementara. Cocokkan rute pengiriman dan penyimpanan dengan jadwal, dimensi akses, pembatasan area dan kegiatan lain. Minta penanggung jawab struktur atau pekerjaan sementara mengonfirmasi batas beban lintasan dan area penumpukan. Catat benturan dengan lokasi, fase, bukti dan pihak yang memutuskan. Minta koordinator K3 meninjau dampak melalui [skill informasi K3](../bim-k3/SKILL.md).
3. Petakan titik ITP ke elemen atau lot, revisi lembar dan aktivitas. Catat metode, titik ukur, alat ukur, toleransi menurut spesifikasi, pihak pemeriksa dan bukti. Untuk *hold point*, minta pelepasan tercatat dari pemeriksa yang ditunjuk sebelum pekerjaan berikutnya. Untuk *witness point*, ikuti ketentuan pemberitahuan dan kehadiran pada ITP proyek. Bila akses ukur terbatas, ajukan akses atau metode verifikasi ke QA/QC sebelum pekerjaan tertutup.
4. Rekam hasil aktual dengan tanggal, lokasi, nilai dan satuan. Jika ukuran di luar toleransi, siapkan laporan ketidaksesuaian (NCR), tandai lot terdampak dan minta QA/QC menentukan penanganannya. Jejaki disposisi dan inspeksi ulang pada revisi atau lot yang diperbaiki. Jika alat model atau sumber belum dapat diakses, kumpulkan lembar terkendali dan bukti inspeksi manual, lalu tandai pemeriksaan yang masih tertahan.

## Kriteria lulus

[Contoh register](assets/register.csv) menunjukkan lokasi, gambar dan revisi, item ITP, nilai rencana dan aktual, toleransi, bukti dan tindak lanjut per lot. Paket yang siap ditinjau memuat bukti yang cukup bagi engineer lapangan dan QA/QC untuk memeriksa hasil serta persetujuan yang perlu mereka berikan. Catat pelepasan aktual hanya dari rekaman pihak berwenang sebelum meneruskan hasil ke [as-built](../bim-as-built/SKILL.md).

## Kasus uji sintetis

- `SIM-LAP-01` mencatat muka P1 pada Y = 52 mm terhadap desain 50 mm, dengan toleransi 5 mm. Selisih 2 mm memenuhi kriteria ukuran dan baris siap ditinjau QA/QC.
- `SIM-LAP-02` mencatat muka P2 pada Y = 68 mm terhadap desain 50 mm, dengan toleransi 5 mm. Selisih 18 mm melewati batas, sehingga lot ditahan untuk disposisi NCR dan inspeksi ulang.
