---
name: bim-isu-bcf
description: "Susun dan periksa isu BIM Collaboration Format (BCF) dari benturan, kegagalan IDS atau review model. Siapkan topik, viewpoint, register penugasan dan bukti uji ulang sebelum usulan penutupan."
---

# Melacak isu koordinasi dengan BCF

Gunakan saat penerima perlu menemukan objek yang sama di modelnya dan menanggapi satu masalah yang terukur. Minta daftar kontainer beserta revisi, konfigurasi federasi, bukti temuan, versi BCF, daftar peran dan kriteria penutupan. Ikuti [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk hak penggunaan model, penerima dan kerahasiaan lampiran.

## Langkah kerja

1. Buka temuan pada revisi asal. Cocokkan disiplin, titik acuan dan objek terhadap laporan [benturan](../navisworks-clash-detection/SKILL.md) atau [IDS](../bim-ids/SKILL.md). Cari isu terdahulu dengan pasangan objek, lokasi dan aturan yang sama. Tambahkan bukti pada topik yang masih relevan. Pisahkan masalah yang memerlukan keputusan berbeda.
2. Buat draf topik dengan GUID unik dan pertahankan GUID tersebut pada setiap pertukaran. Isi judul spesifik, lokasi, observasi dan dampak, tindakan yang diminta, peran penanggung jawab, tenggat serta kriteria uji ulang. Ambil tipe, prioritas dan status dari konfigurasi proyek. Bedakan ID register internal, GUID topik, GUID tampilan dan `GlobalId` IFC masing-masing komponen.
3. Simpan *viewpoint* yang memuat posisi kamera, arah pandang, vektor atas, skala ortografis atau sudut perspektif, bidang potong bila dipakai, visibilitas dan komponen terpilih. Kaitkan `IfcGuid` dengan objek dan revisi model asal. Sertakan cuplikan berlabel setelah memeriksa data sensitif. Pertahankan tampilan awal saat menambahkan bukti koreksi.
4. Sesuaikan versi dengan alat penerima. Untuk [BCF-XML](https://github.com/buildingSMART/BCF-XML), periksa `bcf.version`, folder GUID topik, `markup.bcf` dan referensi berkas tampilan serta gambar di arsip. Untuk [BCF API](https://github.com/buildingSMART/BCF-API), periksa identitas proyek dan pemetaan topik pada layanan yang diizinkan. Uji buka kembali di lingkungan terpisah. Bila alat tidak tersedia, serahkan [contoh register](assets/register.csv) yang sudah diisi beserta bukti dan tandai tampilan belum diuji.
5. Setelah koreksi, cocokkan revisi baru, pemetaan objek dan transformasi. Jalankan tes semula dengan filter dan ambang yang sama. Periksa juga benturan baru di sekitar perubahan. Bila GUID hilang, minta pemetaan pengganti dan tahan penutupan. Arahkan keputusan desain yang belum tersedia ke [draf RFI](../bim-clash-rfi-draft/SKILL.md).

## Kriteria lulus

Penerima dapat membuka lokasi dan memilih komponen yang dimaksud. Bukti sebelum dan sesudah, hasil ukur, penanggung jawab dan keputusan pemeriksa tertelusur. Serahkan usulan kepada koordinator yang berwenang. Jangan mengirim, menyinkronkan atau menutup isu otomatis.

## Kasus uji sintetis

Dua skenario memakai batas jarak bebas contoh 50 mm dari permukaan insulasi saluran ke balok. Pada `SIM-BCF-01`, rute baru DU-01 di dekat B-01 menghasilkan 65 mm tanpa benturan baru. Ajukan tinjauan penutupan. Pada `SIM-BCF-02`, DU-02 masih berjarak 30 mm dari B-02. Kekurangan 20 mm tetap memerlukan tindak lanjut meskipun kedua benda tidak berpotongan.

## Membuat dan menguji arsip BCF 2.1

Contoh terpisah ini meminta tinjauan P2 menurut [PARTISI-01](../bim-ids/assets/partisi.ids). Dari akar repo gunakan Node.js 22+, Python 3.12 dan folder baru.

```sh
node examples/drawing-2d-3d.mjs --mode 3D --out uji-bcf
python3 -m venv .venv-bcf
.venv-bcf/bin/python -m pip install bcf-client==0.9.0 ifcopenshell==0.9.0.post1
.venv-bcf/bin/python skills/bim-isu-bcf/scripts/buat_bcf.py uji-bcf --out p2.bcfzip
```

Di Windows gunakan `py -3.12` dan `.venv-bcf\Scripts\python.exe`. [Skrip](scripts/buat_bcf.py) mencocokkan SHA-256 IFC dengan `geometri.json` lalu menulis `p2.bcfzip` di luar folder ekspor. Buka `uji-bcf/model-3d.ifc` dan impor arsip. Periksa satu topik terbuka, kamera mengarah ke pusat P2 dan hanya P2 terpilih. Cocokkan GUID dengan keluaran terminal. IFC dan gambar tidak disematkan. Ekspor ulang menghasilkan GUID baru. Menjalankan skrip lagi dengan nama arsip yang sama harus ditolak agar arsip terjaga.
