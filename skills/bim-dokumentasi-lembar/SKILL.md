---
name: bim-dokumentasi-lembar
description: "Siapkan atau periksa paket gambar kerja arsitektur dari model atau gambar sumber. Susun denah, potongan, tampak, detail, tabel, lembar dan daftar revisi beserta hasil QA cetak dan draf daftar penerbitan."
---

# Dokumentasi gambar kerja dan lembar

## Lingkup dan masukan

Tetapkan tujuan penerbitan, disiplin, zona, penerima, daftar gambar rencana, format, ukuran kertas dan skala. Periksa standar anotasi, simbol, penomoran, blok judul dan revisi. Cocokkan versi model, tautan dan detail standar yang diizinkan menurut [acuan ISO 19650](../../references/iso-19650-workflow.md). Jika hanya diminta denah partisi berdimensi, gunakan [alur 2D](../bim-2d-gambar-kerja/SKILL.md).

## Langkah kerja

1. Susun indeks dengan satu baris per lembar. Hubungkan nomor, judul, revisi, daftar pandangan, skala, sumber, format keluaran, pemeriksa dan tanggal rencana. Bandingkan terhadap daftar penyerahan untuk mencari nomor ganda dan lembar yang hilang.
2. Siapkan denah tiap lantai. Periksa orientasi, grid, bidang potong, batas tampilan, fase dan visibilitas model tertaut. Dimensikan dari acuan yang dapat ditelusuri ke elemen. Cocokkan jumlah dimensi berantai dengan ukuran keseluruhan. Jika menggunakan Revit, periksa *View Template*, *View Range* dan batas anotasi sebelum menempatkan pandangan pada *Sheet*.
3. Tarik potongan melewati perubahan level, tangga, bukaan atau pertemuan atap yang perlu dijelaskan. Tunjukkan arah, batas kedalaman, elevasi struktur dan lantai jadi. Pada tampak, sejajarkan grid, kepala bukaan, ambang, garis atap dan kode material dengan denah serta potongan.
4. Beri rujukan detail pada sambungan kritis. Buka lembar tujuan dan telusuri kembali ke pandangan asal. Cek lapisan, dimensi dan spesifikasi detail terhadap model terbaru. Tandai detail 2D yang perlu diperbarui manual.
5. Rekonsiliasi tag pintu, jendela dan ruang dengan tabel per fase. Bedakan lebar daun, bukaan konstruksi dan lebar bersih. Bandingkan dimensi dengan definisi yang sama. Periksa filter, pengelompokan dan jumlah aktual pada *Schedule* jika tersedia.
6. Buka kembali PDF atau hasil plot sesuai format yang diminta. Periksa ukuran halaman, skala tiap pandangan pada ukuran cetak penuh, keterbacaan garis dan teks, label terpotong dan tautan detail. Bandingkan dengan terbitan terdahulu. Cocokkan perubahan, penanda revisi, blok judul dan indeks.

## Keluaran dan batas

Lampirkan [contoh register](assets/register.csv), bukti halaman bertanda dan draf daftar penerbitan. Tanpa model, batasi pemeriksaan pada perbandingan antarlembar. Tanpa hasil ekspor, tandai QA cetak belum diuji. Tahan lembar yang bermasalah beserta lembar rujukannya untuk pemeriksa disiplin.

## Kriteria lulus

Indeks cocok dengan berkas, rujukan dapat ditelusuri dan nilai yang sejenis konsisten. Status internal menunjukkan kesiapan tinjauan. Pengendali dokumen memproses penerbitan setelah otorisasi proyek.

## Kasus uji sintetis

- SIM-DOK-01. Pintu D-201 memiliki bukaan konstruksi 1000 mm pada denah dan detail. Lebar daun 900 mm pada tabel adalah ukuran berbeda. Catat `siap_ditinjau`.
- SIM-DOK-02. Bukaan konstruksi D-202 berukuran 1000 mm pada denah dan 900 mm pada detail. Catat `perlu_klarifikasi` dan minta arsitek menyelaraskan selisih 100 mm sebelum penerbitan.
