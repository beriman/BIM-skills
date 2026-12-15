---
name: bim-as-built
description: "Ubah redline dan pengukuran terverifikasi menjadi draf as-built dengan jejak desain, kondisi terpasang, keputusan deviasi dan bukti penerimaan aset."
---

# As-built dan bukti kondisi terpasang

Gunakan untuk merekam geometri, identitas dan atribut yang benar-benar terpasang. Mulai dari persyaratan serah terima proyek, gambar atau model desain yang berlaku, instruksi perubahan, redline, survei, inspeksi, foto, serta daftar aset dan pengujian yang diminta. Tentukan zona, tahap inspeksi, titik kontrol ukur, sistem koordinat, satuan, ketelitian metode dan toleransi penerimaan untuk tiap objek. Periksa status penggunaan serta revisi sumber menurut [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Daftarkan desain acuan dan titik ukur per elemen. Kaitkan ID desain, ID model dan tag aset terpasang bila ada. Jika pemodelan memecah atau menggabungkan elemen, simpan hubungan lama dan baru. Bekukan salinan acuan sebagai pembanding dan catat revisi, tanggal dan alasan perubahan.
2. Ambil bukti di lokasi yang benar. Catat siapa yang mengukur, kapan, alat, acuan dan titik yang diverifikasi. Referensikan redline atau foto dengan grid, arah pandang, elemen dan waktu pengambilan. Bila ada point cloud, periksa ketelitian registrasi terhadap titik kontrol dan cakupan sebelum mengambil ukuran. Untuk pekerjaan tertutup, gunakan pengukuran dan inspeksi sebelum penutupan yang dapat ditelusuri. Jika akses, cakupan atau alat tidak cukup, tandai atribut yang belum terbukti dan ajukan pengukuran atau sumber pengganti.
3. Bandingkan nilai desain dan terpasang pada acuan yang sama. Hitung deviasi bertanda sebagai nilai aktual dikurangi desain. Catat sumbu dan unit, dasar toleransi serta hasil pemeriksaan. Jika deviasi melampaui batas, tautkan NCR, instruksi atau keputusan desain melalui [alur perubahan](../bim-perubahan-progres/SKILL.md). Pertahankan observasi aktual dengan bukti dan tandai penerimaannya tertunda sampai pihak berwenang mencatat disposisi atau koreksi dan verifikasi ulang.
4. Siapkan draf gambar dan model revisi as-built. Periksa kesamaan elemen, posisi dan atribut pada lembar, model dan daftar aset. Tandai area yang belum terverifikasi serta rujuk pengujian atau commissioning sesuai persyaratan. Siapkan paket pemeriksaan bagi surveyor, QA/QC dan pengelola melalui [alur serah terima](../bim-serah-terima/SKILL.md).

## Kriteria lulus

[Contoh register](assets/register.csv) mencatat per elemen tinjauan desain, lokasi ukur, metode, nilai aktual, deviasi, toleransi, referensi bukti dan disposisi. Baris siap ditinjau memiliki sumber yang dapat dibuka kembali dan cukup untuk mengulangi pemeriksaan. Penerimaan teknis serta penerimaan paket mengikuti rekaman pihak berwenang. Tahan klaim as-built untuk bagian yang belum memiliki bukti atau keputusan yang diwajibkan.

## Kasus uji sintetis

- `SIM-AB-01` membandingkan muka P1 pada Y desain 50 mm dengan hasil ukur 52 mm. Deviasi +2 mm memenuhi batas 5 mm. Rekaman siap ditinjau bersama bukti inspeksi lot.
- `SIM-AB-02` menunjukkan sumbu outlet DU-01 pada Y = 2424 mm terhadap desain 2400 mm. Deviasi +24 mm melewati batas 10 mm. Rekam kondisi terukur dan tahan penerimaan elemen sambil menunggu disposisi NCR dan keputusan perencana MEP.
