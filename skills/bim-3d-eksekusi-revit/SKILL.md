---
name: bim-3d-eksekusi-revit
description: Petakan fakta gambar terverifikasi ke usulan elemen Revit, jalankan batch yang disetujui melalui adapter Revit API, dan periksa hasilnya.
---

# 3D · Dari bukti ke batch Revit

## Masukan

Pemahaman Proyek siap digunakan, denah/potongan/tampak/detail dan RKS pada sumber yang berlaku, kepemilikan disiplin, serta inventaris salinan kerja Revit. Tetapkan kategori dan versi API yang didukung adapter.

## Langkah kerja

1. Baca bagian gambar yang menjawab posisi, jenis, ukuran, dan batas elemen. Periksa dimensi tertulis, orientasi, garis as atau muka, acuan dasar/atas dan desain tipe. Simpan ID, revisi dan lokasi bukti per nilai.
2. Ubah fakta menjadi data terstruktur per elemen. Gunakan kunci kerja stabil, model tujuan, lokasi, tipe, satuan eksplisit dan referensi. Pisahkan koordinat, elevasi absolut dan offset level. Tahan intent bila data bertentangan.
3. Inventaris salinan Revit melalui host. Cocokkan ID model, build, grid, level, tipe native, elemen eksisting dan lingkup salinan kerja. Buat pratinjau batch kecil untuk satu disiplin dan area. Tampilkan elemen yang akan dibuat, yang sudah cocok, serta masalah yang ditemukan.
4. Setelah review berwenang, kirim ID batch dan ID persetujuan ke tool aplikasi yang terbatas. Add-in menyelesaikan ID dengan Revit API, mengecek ulang izin, revisi dan duplikasi, lalu membuat elemen native dalam transaksi yang bisa di-rollback.
5. Sebelum commit, regenerate sesuai kebutuhan dan baca balik posisi, tipe, level/offset, tinggi, jumlah dan identitas. Cek elemen di luar batch. Simpan hasil di salinan yang ditetapkan setelah status commit dan hasil QA diketahui.

## Keluaran dan kriteria lulus

Pratinjau berversi yang bisa ditelusuri hingga bukti per elemen. Bila adapter native tersedia, laporan eksekusi berisi UniqueId, versi target dan hasil QA. Persetujuan terikat ke snapshot dan isi batch yang tepat.

## Kondisi berhenti

Tahan bila tipe atau level belum ditemukan, garis model/rangka koordinat belum cocok, QA meleset, atau snapshot berubah. Jika hasil eksekusi belum pasti, periksa receipt dan model sebelum retry.

## Kasus uji sintetis

`node examples/revit-wall-batch.mjs` mensimulasikan dua partisi lurus pada salinan ARS. Pengulangan batch mengembalikan receipt sebelumnya. Gunakan skenario `conflict`, `stale`, atau `rollback` untuk menguji kondisi berhenti.
