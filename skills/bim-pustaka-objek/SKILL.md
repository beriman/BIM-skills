---
name: bim-pustaka-objek
description: "Bangun dan uji pustaka objek BIM atau family parametrik untuk furnitur, komponen bangunan dan peralatan. Hasilkan spesifikasi tipe, kamus parameter, pemetaan material, hasil uji ukuran serta usulan penempatan."
---

# Pustaka objek parametrik

## Lingkup dan masukan

Tentukan jenis objek, kegunaan, perangkat dan versi target, tingkat detail, kebutuhan jadwal serta format pertukaran. Periksa sumber dimensi, varian produk, material, titik pemasangan dan hak penggunaan konten pabrikan sesuai [acuan ISO 19650](../../references/iso-19650-workflow.md). Cari objek setara di pustaka berdasarkan kategori, kode produk, tipe, versi dan perilaku pemasangan. Catat alasan memakai ulang, memperbarui atau membuat objek.

## Langkah kerja

1. Buat kamus parameter. Untuk tiap nilai, tetapkan nama, pengenal, tipe data, satuan, sumber, nilai yang diizinkan, pemilik dan rumus bila ada. Simpan ukuran serta spesifikasi bersama pada tipe. Pisahkan data tiap penempatan seperti nomor aset. Cocokkan pengenal parameter bersama yang dipakai tag dan tabel dengan kamus proyek.
2. Tentukan titik sisip, arah depan, sumbu lokal, bidang acuan dan kebutuhan elemen induk. Bangun kerangka ukuran sebelum menambah bentuk. Bila menggunakan Revit, pilih templat *Family* sesuai kategori dan cara pemasangan. Atur *Reference Planes*, beri label pada dimensi pengendali, lalu ikat geometri ke bidang tersebut.
3. Hubungkan komponen ke parameter material. Bedakan kode spesifikasi dari warna tampilan. Tambahkan simbol denah, representasi detail dan zona servis sesuai kebutuhan. Pisahkan zona servis dari geometri fisik yang dihitung sebagai volume. Untuk peralatan, uji posisi, ukuran, arah serta klasifikasi konektor pada setiap tipe.
4. Uji ukuran terkecil, terbesar dan antara yang tercantum di katalog. Ubah satu parameter per percobaan dan kembalikan ke nilai awal. Ukur bentuk aktual, posisi titik sisip dan material setelah tiap perubahan. Catat batasan yang saling mengunci, rumus gagal atau bagian yang tertinggal.
5. Muat versi uji ke model kosong yang diizinkan. Pasang dua contoh, ganti tipe salah satunya, putar dan cek orientasi, tag, hitungan tabel serta nilai per objek. Jika ekspor diminta, buka kembali hasilnya dan bandingkan identitas, dimensi dan material.

## Keluaran dan batas

Sertakan kamus parameter, versi kandidat dan [contoh register](assets/register.csv) per tipe uji. Tanpa alat pembuat objek, serahkan spesifikasi dan skenario uji berlabel belum dijalankan. Tunda bentuk yang dimensinya belum jelas dan minta detail produk kepada pemilik spesifikasi. Jika lokasi belum pasti, pertahankan objek pada titik asal lokal. Ikuti [pemeriksaan penempatan](../raka-revit-gambar-kerja/SKILL.md) sebelum mengusulkan posisi proyek.

## Kriteria lulus

Ukuran aktual, material, konektor yang diperlukan, perilaku tipe dan data per penempatan sesuai sumber. Tahan varian yang gagal. Ajukan versi teruji kepada pengelola pustaka untuk tinjauan internal tanpa menimpa versi yang digunakan proyek.

## Kasus uji sintetis

- SIM-OBJ-01. Meja MJ-1200 terukur 1200 × 600 × 750 mm, material HPL-01 dan titik sisip sesuai. Catat `siap_ditinjau`.
- SIM-OBJ-02. Lebar MJ-1600 diatur 1600 mm tetapi daun meja tetap 1200 mm. Catat `perlu_klarifikasi`. Periksa ikatan ke bidang acuan lalu uji ulang kedua tipe.
