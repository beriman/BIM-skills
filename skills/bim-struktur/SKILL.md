---
name: bim-struktur
description: "Modelkan dan periksa fondasi, rangka beton atau baja, tulangan dan hubungan model fisik dengan model analitis berdasarkan desain insinyur. Hasilkan daftar elemen, selisih geometri dan permintaan tinjauan bukaan struktur."
---

# Model struktur dan koordinasi analitis

## Lingkup dan masukan

Gunakan desain yang ditetapkan insinyur struktur untuk tujuan pemodelan. Tahan pekerjaan pada elemen yang dimensi atau persetujuan desainnya belum tersedia. Periksa grid, datum, fase, denah pembalokan, potongan, tabel profil, spesifikasi bahan, detail tulangan dan sambungan sesuai cakupan. Catat revisi model fisik dan analitis, penanggung jawab masing-masing, serta keputusan teknis yang berlaku menurut [acuan ISO 19650](../../references/iso-19650-workflow.md). Perhitungan kapasitas, perubahan desain dan izin pelaksanaan tetap menjadi kewenangan pihak yang ditunjuk proyek.

## Langkah kerja

1. Cocokkan titik kontrol dan satuan. Buat daftar fondasi, kolom, dinding struktural, balok, pelat dan pengaku menurut tanda elemen dan bentang. Rekam titik peletakan, muka acuan, rotasi, dimensi, material, elevasi serta eksentrisitas. Hitung elevasi bawah balok horizontal dari elevasi atas dikurangi tinggi penampang. Uji pada potongan yang sama.
2. Dalam salinan kerja yang diizinkan, periksa pertemuan fondasi dan kolom, ujung balok pada tumpuan, perubahan tebal dan tepi pelat. Tinjau geometri setelah pemotongan dan penyambungan otomatis. Pisahkan panjang sumbu dari panjang potong yang diminta untuk fabrikasi.
3. Untuk beton bertulang, cocokkan tanda batang, diameter, jumlah atau jarak, bentuk, zona, selimut dan penyaluran dengan detail yang disetujui. Untuk baja, cek orientasi profil, tanda rakitan, pelat sambung dan pola baut terhadap detail fabrikasi yang berlaku. Catat bagian yang belum dirinci untuk insinyur.
4. Petakan ID fisik ke batang atau panel analitis. Uji kesinambungan simpul, sumbu lokal, offset, tumpuan dan pelepasan ujung terhadap idealisasi insinyur. Jika memakai Revit, bandingkan *Structural Framing* dan *Analytical Member* pada versi yang mendukungnya. Tampilkan simpul terputus dan asosiasi yang hilang tanpa menyambungkan otomatis.
5. Tumpangkan [rute MEP](../bim-mep/SKILL.md) lengkap dengan insulasi. Jika ada irisan, rekam kedua ID, koordinat, elevasi dan potongan. Usulkan bukaan dalam model hanya jika insinyur menyetujui lokasi, ukuran dan detail penguatan bila diperlukan. Uji ulang rute atau bukaan yang disetujui terhadap tulangan dan sambungan.

## Keluaran dan batas

Isi [contoh register](assets/register.csv). Lampirkan potongan bertanda dan daftar pasangan ID fisik serta analitis. Tanpa akses model, buat verifikasi dari gambar yang tersedia dan tandai konektivitas yang belum diuji. Bila data bertentangan, serahkan selisih kepada insinyur untuk keputusan tertulis.

## Kriteria lulus

Setiap pemeriksaan dalam lingkup memiliki hasil dan bukti. Geometri mengikuti desain yang berlaku, eksentrisitas dijelaskan dan bukaan punya keputusan terlacak. Status internal hanya menandai kesiapan tinjauan.

## Kasus uji sintetis

- SIM-STR-01. Pada B-02, elevasi atas 6100 mm dikurangi tinggi 600 mm menghasilkan elevasi bawah 5500 mm sesuai potongan. Catat `siap_ditinjau`.
- SIM-STR-02. Pada titik lintasan B-01, batas atas DU-01 mencapai 5550 mm dan menembus zona balok 50 mm. Catat `perlu_klarifikasi`. Minta kajian rute dan tahan bukaan.
