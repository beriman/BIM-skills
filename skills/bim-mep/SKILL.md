---
name: bim-mep
description: "Susun atau periksa model mekanikal, elektrikal dan plambing (MEP), mulai dari koneksi peralatan, rute dan kemiringan hingga ruang servis dan penetrasi. Hasilkan daftar sistem, potongan koordinasi dan usulan penyelesaian konflik."
---

# Sistem MEP dan koordinasi rute

## Lingkup dan masukan

Tentukan sistem, zona, ruang teknis dan batas tanggung jawab antartim. Cocokkan diagram satu garis atau riser, skema aliran, daftar peralatan, spesifikasi, data pabrikan, rencana plafon, model arsitektur dan struktur. Periksa revisi, hak akses dan tujuan penggunaan menurut [acuan ISO 19650](../../references/iso-19650-workflow.md). Ambil kapasitas, ukuran, kriteria jarak dan parameter desain dari sumber yang ditetapkan insinyur.

## Langkah kerja

1. Telusuri setiap jaringan dari sumber ke terminal atau titik pembuangan. Catat ID sistem, cabang, arah aliran, sambungan antarlantai dan titik akhir yang memang terbuka. Pasangkan tag peralatan dengan ruang, level, dudukan, orientasi dan posisi konektor. Periksa jalur masuk, penggantian komponen dan akses panel servis.
2. Untuk tata udara, cocokkan AHU, saluran suplai dan balik, percabangan, peredam dan terminal. Tambahkan tebal insulasi pada kedua sisi saat menguji ruang. Untuk plambing, periksa pipa, katup, akses pembersihan dan elevasi dasar dalam pipa. Uji kemiringan segmen lurus dari beda elevasi searah aliran dibagi jarak horizontal. Catat perubahan diameter dan sambungan turun secara terpisah.
3. Untuk listrik, petakan panel, nomor sirkit, beban dan tegangan ke diagram. Periksa jalur baki kabel, perubahan arah, akses penarikan dan jarak pemisahan terhadap ketentuan proyek. Telusuri koneksi listrik setiap peralatan mekanikal hingga panel yang ditunjuk.
4. Bila tersedia, telusuri jaringan di *System Browser* Revit dan cocokkan *Panel Schedule* dengan daftar sirkit. Periksa sambungan melalui konektor serta klasifikasi sistem. Dua garis yang bertemu di denah masih perlu diuji konektivitasnya.
5. Potong model di titik sempit dan perlintasan. Cek pembungkus luar, gantungan, tinggi bebas dan ruang servis. Untuk penetrasi, rekam ID elemen induk, koordinat, ukuran selubung, persyaratan penyekatan dan pihak pemberi keputusan. Ajukan opsi pengalihan atau permintaan bukaan ke [tim struktur](../bim-struktur/SKILL.md). Setelah ada keputusan, periksa kembali konektivitas, kemiringan dan benturan.

## Keluaran dan batas

Isi [contoh register](assets/register.csv) dengan potongan berukuran dan daftar sambungan bermasalah. Tanpa alat model, tandai rute pada gambar yang diizinkan dan pisahkan pemeriksaan yang belum dapat dijalankan. Tahan segmen dengan elevasi atau kriteria yang hilang. Serahkan opsi kepada insinyur terkait sebelum mengubah rute atau ukuran.

## Kriteria lulus

Segmen yang ditinjau memiliki sumber, titik akhir dan hasil pengukuran. Persyaratan sistem dan akses terpenuhi untuk cakupan yang diuji. Status internal tidak memberi izin penetrasi.

## Kasus uji sintetis

- SIM-MEP-01. Di R-201, ruang servis AHU-01 tersedia 1050 mm untuk kebutuhan 900 mm. Sisa 150 mm. Catat `siap_ditinjau`.
- SIM-MEP-02. Pada persilangan di GRID-A, DU-01 berinsulasi menempati elevasi 5350–5550 mm. B-01 menempati 5500–6100 mm. Irisan 50 mm memerlukan kajian rute. Catat `perlu_klarifikasi`.
