---
name: bim-arsitektur
description: "Susun atau periksa rancangan dan model arsitektur dari program ruang, denah, potongan dan spesifikasi. Hasilkan alternatif tata ruang, daftar luas, pemeriksaan selubung, bukaan dan finis, serta catatan koordinasi."
---

# Rancangan dan model arsitektur

## Lingkup dan masukan

Tentukan keputusan yang perlu diambil arsitek, misalnya memilih susunan ruang atau meninjau kesesuaian model dengan rancangan. Catat tapak, orientasi, lantai, fase, program ruang, jumlah pengguna, kedekatan fungsi, kebutuhan akses dan target luas beserta cara mengukurnya. Untuk pekerjaan proyek, cocokkan revisi denah, potongan, tampak, detail, spesifikasi dan model yang boleh digunakan menurut [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Susun matriks ruang menurut ID, fungsi, luas minimum, tetangga wajib dan batas akses. Untuk desain awal, bandingkan alternatif pada batas tapak dan program yang sama. Tunjukkan jalur pengguna dan servis, akses vertikal, ruang yang kekurangan luas serta hubungan yang belum terpenuhi. Tandai usulan yang masih menunggu keputusan arsitek.
2. Tetapkan grid, datum, elevasi lantai struktur dan lantai jadi. Cocokkan tinggi antarlantai dengan potongan. Petakan pelat, dinding, atap, tangga, void dan poros utilitas per lantai. Pisahkan elemen arsitektur dari elemen struktur yang sudah ada di model tertaut.
3. Rinci susunan lapisan selubung dari luar ke dalam. Cek pertemuan fasad, tepi pelat, parapet dan atap pada potongan. Cocokkan kode finis lantai, dinding dan plafon dengan daftar ruang. Periksa pengaruh tebal lapisan pada dimensi bersih dan tinggi bebas.
4. Pasangkan pintu dan jendela ke dinding induk. Periksa elevasi ambang dan kepala, lebar bukaan konstruksi, lebar bersih, arah ayun dan ruang gerak terhadap detail masing-masing. Untuk transkripsi partisi, ikuti [alur gambar kerja](../raka-revit-gambar-kerja/SKILL.md).
5. Uji batas ruang pada fase dan opsi yang sama. Jika tersedia, gunakan *Room*, *Room Bounding* dan *Room Schedule* di salinan Revit yang diizinkan. Telusuri ruang ganda, tak tertutup atau tak ditempatkan sebelum menjumlahkan luas. Periksa juga beda luas akibat acuan muka finis dan sumbu dinding.

## Keluaran dan batas

Isi [contoh register](assets/register.csv) per ruang. Lampirkan denah bertanda, potongan kritis dan perbandingan luas aktual terhadap target. Tanpa akses model, hitung hanya dari dimensi tertulis yang lengkap dan tandai pemeriksaan model yang belum dilakukan. Jika acuan luas atau level bertentangan, tahan ruang terdampak dan ajukan kedua bukti kepada arsitek.

## Kriteria lulus

Setiap ruang terhitung sekali pada opsi yang diuji. Batas, luas, bukaan dan finis yang diminta terlacak ke sumber. Serahkan draf kepada arsitek untuk meninjau pilihan dan penyimpangan. Status register menunjukkan kesiapan tinjauan internal.

## Kasus uji sintetis

- SIM-ARS-01. R-201 berukuran bersih 6000 × 4000 mm. Luas 24 m² memenuhi minimum 24 m². Catat `siap_ditinjau`.
- SIM-ARS-02. R-202 berukuran 4000 × 3400 mm menghasilkan 13,6 m². Catat `perlu_klarifikasi` dan minta arsitek meninjau kekurangan 0,4 m² sebelum menggeser partisi.
