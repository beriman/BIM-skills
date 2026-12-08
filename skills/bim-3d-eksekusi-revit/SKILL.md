---
name: bim-3d-eksekusi-revit
description: Petakan fakta gambar terverifikasi ke usulan elemen Revit, jalankan batch yang disetujui melalui adapter Revit API, dan periksa hasilnya.
---

# 3D · Dari bukti ke batch Revit

## Masukan

Pemahaman Proyek siap digunakan, denah/potongan/tampak/detail dan RKS pada sumber yang berlaku, kepemilikan disiplin, serta inventaris salinan kerja Revit. Tetapkan kategori dan versi API yang didukung adapter.

## Langkah kerja

1. Baca bagian gambar yang menjawab posisi, jenis, ukuran, dan batas elemen. Periksa dimensi tertulis, orientasi, garis as atau muka, acuan dasar/atas dan desain tipe. Ambil kode dan susunan material dari detail/legend/jadwal yang berlaku, lalu cocokkan dengan RKS. Simpan ID, revisi dan lokasi bukti per nilai.
2. Ubah fakta menjadi data terstruktur per elemen. Gunakan kunci kerja stabil, model tujuan, lokasi, tipe, satuan eksplisit dan referensi. Pisahkan koordinat, elevasi absolut dan offset level. Tahan intent bila data bertentangan.
3. Inventaris salinan Revit melalui host. Cocokkan ID model, build, grid, level, tipe native, elemen eksisting dan lingkup salinan kerja. Untuk dinding, periksa urutan, fungsi, tebal dan material tiap lapisan, sisi pemasangan, serta properti material yang disyaratkan. Cocokkan parameter tipe dan petakan parameter instans ke definisi, jenis data dan satuan yang benar. Tampilkan pratinjau per elemen beserta sumber.
4. Setelah review berwenang, kirim ID batch dan ID persetujuan ke tool aplikasi yang terbatas. Add-in menyelesaikan ID dengan Revit API, mengecek ulang izin, revisi dan duplikasi, lalu membuat elemen native dalam transaksi yang bisa di-rollback.
5. Sebelum commit, regenerate sesuai kebutuhan dan baca balik posisi, tipe, level/offset, tinggi, jumlah, identitas, orientasi, komposisi material dan parameter. Tahan batch jika satu hasil berbeda dari bukti yang disetujui. Simpan hasil di salinan yang ditetapkan setelah status commit dan hasil QA diketahui.

## Keluaran dan kriteria lulus

Pratinjau berversi yang bisa ditelusuri hingga bukti per elemen. Bila adapter native tersedia, laporan eksekusi berisi UniqueId, versi target dan hasil QA. Persetujuan terikat ke snapshot dan isi batch yang tepat.

## Kondisi berhenti

Tahan bila tipe, level, material atau parameter wajib belum bisa dipetakan, acuan koordinat belum cocok, QA meleset, atau snapshot berubah. Bila gambar dan RKS berbeda, ajukan klarifikasi dengan kedua rujukan. Bila tipe terpasang berbeda, minta tipe yang benar disiapkan untuk review sebelum menjalankan ulang. Jika hasil eksekusi belum pasti, periksa receipt dan model sebelum retry.

## Kasus uji sintetis

`node examples/revit-wall-batch.mjs` mensimulasikan dua partisi 100 mm dengan lapisan 12,5 + 75 + 12,5 mm. Pengulangan batch mengembalikan receipt sebelumnya. Gunakan skenario `material-mismatch` dan `parameter-mismatch` untuk melihat rollback saat hasil baca balik berbeda.
