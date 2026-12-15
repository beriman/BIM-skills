---
name: bim-survei-koordinat
description: "Verifikasi datum, satuan, koordinat survei, transformasi lokal ke peta, grid dan level BIM. Gunakan saat impor topografi, pengaturan shared coordinates atau model bergeser dan hasilkan register titik kontrol beserta keputusan penggunaan."
---

# Verifikasi survei dan koordinat BIM

Gunakan sebelum impor survei, pengaitan model atau ekspor BIM/GIS. Minta laporan kontrol survei, definisi sistem koordinat, tabel grid dan level, revisi model yang diperiksa dan kriteria toleransi untuk tujuan penggunaan. Rekam sumber serta rujukan lokasinya sesuai [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Cara kerja

1. Catat sistem referensi koordinat (CRS) horizontal, proyeksi, datum horizontal, datum vertikal, geoid bila relevan, satuan, urutan dan arah sumbu serta epoch bila dipersyaratkan. Cocokkan benchmark vertikal yang diterbitkan dengan datum yang dipakai. Catat hubungan utara proyek dengan utara grid dan utara sejati sesuai dokumen survei.
2. Buat lembar transformasi dengan ID dan revisi, arah lokal ke peta, titik asal, rotasi bertanda, skala, konversi satuan dan cara menghitung elevasi. Jika ada koreksi ground-to-grid atau transformasi datum, gunakan metode dan parameter yang ditetapkan surveyor. Uji transformasi pada salinan, pertahankan nilai sumber dan catat koordinat sebelum dan sesudah.
3. Hitung selisih terhadap titik kontrol dengan komponen timur, utara dan vertikal. Simpan hasil per titik. Bandingkan jarak horizontal `hipot(ΔE, ΔN)` dan `|ΔZ|` dengan toleransi proyek secara terpisah. Gunakan sebaran sesuai luas paket, dengan titik kontrol independen yang dikeluarkan dari penetapan parameter. Tambahkan jarak antar titik dan orientasi sumbu untuk mendeteksi salah satuan, skala atau arah rotasi.
4. Periksa perpotongan grid dan elevasi level terhadap tabel model dan gambar. Catat apakah acuan elevasi adalah permukaan akhir, lantai struktur, atau benchmark. Jika akses model terbatas, minta ekspor XYZ untuk titik yang disebutkan beserta pengaturan koordinat dan satuannya. Jika datum atau bukti kontrol belum tersedia, tahan penggunaan geometri terdampak dan beri surveyor daftar data yang diperlukan.

Isi [contoh register](assets/register.csv) dengan satu baris per titik uji. Lampirkan metode dan revisi transformasi, konfigurasi ekspor serta bukti kontrol dari surveyor. Serahkan hasil ke koordinator BIM untuk [federasi model](../bim-federasi-model/SKILL.md).

## Kriteria lulus

Semua kontrol independen memenuhi kedua batas, satuan serta acuan grid dan level cocok dan transformasi dapat diulang pada revisi yang sama. `siap_ditinjau` menunjukkan hasil cek internal. Jika revisi transformasi atau datum berubah, ulangi uji kontrol dan pemeriksaan model terdampak.

## Kasus uji sintetis

- `SIM-KOOR-01`. Transformasi sintetis memakai meter dengan `E=500000−y`, `N=9200000+x`, `H=50+z`. Titik CP-03 pada `(10, 4, 3.4)` diprediksi pada `(499996, 9200010, 53.4)`. Survei berbeda `+0.006`, `+0.008` dan `+0.004 m`. Residu horizontal `0.010 m` dan vertikal absolut `0.004 m` memenuhi batas `0.020 m` dan `0.010 m`. Hasil titik `siap_ditinjau`.
- `SIM-KOOR-02`. CP-04 memberi residu `0.030 m` horizontal dan `0.005 m` vertikal. Minta surveyor memeriksa rotasi dan skala. Hasil titik `perlu_klarifikasi`, sehingga transformasi paket ini tertahan.
