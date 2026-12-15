---
name: bim-karbon-energi
description: "Siapkan atau audit penggunaan 6D untuk energi bangunan dan karbon material melalui validasi batas model, masukan simulasi, kuantitas, EPD, perhitungan dan bukti hasil."
---

# Energi bangunan dan karbon material

Gunakan bila [profil 6D proyek](../bim-6d-data-proyek/SKILL.md) menetapkan penggunaan energi, penilaian karbon, atau keduanya. Tetapkan keputusan, tahap desain, versi model, metrik, metode dan batas studi bersama penanggung jawab. Ikuti [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk melacak revisi, pertukaran dan kriteria review.

## Masukan

Ambil model BIM, data operasional atau asumsi desain, cuaca lokasi, target, dan model energi pembanding jika disyaratkan. Untuk karbon material, ambil kuantitas per produk, aturan pengukuran, serta deklarasi lingkungan produk (EPD) yang berlaku untuk produk atau data proksi yang secara eksplisit diizinkan.

## Langkah kerja

1. Untuk energi, tulis batas bangunan, area acuan, periode, penggunaan yang masuk perhitungan, dan basis energi situs atau sumber. Periksa geometri analitis terhadap model BIM. Cocokkan orientasi, luas dan volume zona, selubung serta kontak dengan luar, tanah atau zona lain. Catat ruang yang dikecualikan dan alasan. Uji luasan dan satuan sebelum menetapkan pembagi intensitas energi.
2. Verifikasi cuaca, jadwal okupansi, beban, infiltrasi, setpoint, sistem HVAC, kendali dan efisiensi dari sumber berversi. Jika membandingkan opsi, samakan batas, cuaca dan pola operasi yang relevan. Simpan versi alat, konfigurasi, log peringatan, hasil per penggunaan akhir dan jam kondisi tidak terpenuhi. Sebagai contoh, 27.600 kWh energi situs setahun dibagi 240 m² area acuan menghasilkan 115 kWh/m² per tahun. Bila alat simulasi tidak dapat dipakai, laporkan pemeriksaan masukan yang selesai dan minta keluaran simulasi yang dapat diperiksa.
3. Untuk karbon material, ukur kuantitas bersih dari elemen yang dapat dilacak. Pisahkan komponen dan lapisan agar tidak terhitung dua kali. Periksa produk, cakupan geografis dan representativitas, periode berlaku, metode EPD, indikator pemanasan global (GWP), unit deklarasi dan modul siklus hidup. Rekonsiliasi konversi massa, volume atau luas dengan data produk yang sesuai.
4. Hitung GWP per elemen dan modul sebagai kuantitas dalam unit deklarasi dikalikan faktor GWP EPD untuk modul itu. Catat asumsi transportasi, limbah, penggantian atau akhir masa pakai jika termasuk. Laporkan modul D secara terpisah jika dinilai. Rekam cakupan dan data yang hilang. Jika menghitung karbon operasional, catat energi dan faktor emisi per pembawa energi, periode dan wilayah. Laporkan batasnya terpisah dari karbon material.

## Kriteria lulus

Reviewer dapat mengulang kalkulasi, menelusuri versi masukan, dan memahami cakupan energi serta modul karbon. Gunakan [contoh register](assets/register.csv) untuk jejak kuantitas dan EPD, lalu lampirkan ringkasan simulasi energi bila relevan. Tahan kesimpulan bila batas belum ditetapkan, simulasi menyisakan masalah yang memengaruhi hasil, atau satuan, kecocokan EPD dan data penting belum dapat diperiksa.

## Kasus uji sintetis

- `SIM-KE-01` mengukur P1 sebagai partisi blok tanpa bukaan berukuran 3,20 × 2,70 × 0,10 m. Latihan ini menganggap semua 0,864 m³ sebagai volume neto satu produk tanpa mortar, sambungan atau lapisan lain. Volume dikali faktor EPD sintetis 180 kgCO₂e/m³ menghasilkan **155,52 kgCO₂e** untuk A1–A3. Baris `siap_ditinjau`.
- `SIM-KE-02` mempunyai volume P2 sebesar 0,720 m³ dan faktor EPD 0,18 kgCO₂e/kg. Massa jenis produk belum didukung. Biarkan hasil GWP kosong dan beri status `perlu_klarifikasi`.
