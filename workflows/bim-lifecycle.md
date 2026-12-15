# Memilih alur kerja BIM

Tentukan hasil yang diperlukan dan pilih ID alur di bawah. Setiap alur merupakan contoh urutan kerja. Sesuaikan cakupan dengan penunjukan tim, fase proyek, akses, persyaratan pertukaran dan [acuan ISO 19650](../references/iso-19650-workflow.md). Satu skill juga dapat digunakan secara mandiri.

## Mulai dari pekerjaan tim

| ID alur | Keputusan yang disiapkan | Panduan dalam urutan kerja |
| --- | --- | --- |
| `strategi` | Tautkan keputusan pemilik ke EIR, kebutuhan tiap objek, hak akses dan uji mobilisasi. | [Mulai pekerjaan BIM](../skills/bim-lengkap/SKILL.md) → [ISO 19650](../skills/bim-iso-19650/SKILL.md) → [Kebutuhan pemilik](../skills/bim-kebutuhan-informasi/SKILL.md) → [Kebutuhan informasi per objek](../skills/bim-loin-klasifikasi/SKILL.md) → [Keamanan informasi](../skills/bim-keamanan-informasi/SKILL.md) → [CDE dan kendali revisi](../skills/bim-cde-revisi/SKILL.md) → [BEP dan mobilisasi](../skills/bim-bep-mobilisasi/SKILL.md) |
| `kontraktor` | Pilih sumber yang boleh digunakan dan selaraskan BEP, TIDP serta MIDP sebelum produksi. | [Penerimaan paket kontraktor](../skills/bim-kontraktor-paket-awal/SKILL.md) → [CDE dan kendali revisi](../skills/bim-cde-revisi/SKILL.md) → [BEP dan mobilisasi](../skills/bim-bep-mobilisasi/SKILL.md) → [TIDP tiap tim](../skills/tidp-task-information-delivery/SKILL.md) → [MIDP lintas tim](../skills/midp-master-information-delivery/SKILL.md) |
| `tapak` | Cocokkan datum, kondisi terukur dan profil koridor dengan tujuan pertukaran. | [Survei dan koordinat](../skills/bim-survei-koordinat/SKILL.md) → [Kondisi eksisting](../skills/bim-kondisi-eksisting/SKILL.md) → [Infrastruktur dan GIS](../skills/bim-infrastruktur/SKILL.md) → [Pertukaran IFC](../skills/bim-openbim-ifc/SKILL.md) → [QA/QC model](../skills/bim-model-quality-check/SKILL.md) |
| `gedung` | Satukan referensi arsitektur, struktur dan MEP lalu cek antarmuka model. | [Survei dan koordinat](../skills/bim-survei-koordinat/SKILL.md) → [Kebutuhan informasi per objek](../skills/bim-loin-klasifikasi/SKILL.md) → [Pustaka objek](../skills/bim-pustaka-objek/SKILL.md) → [Arsitektur](../skills/bim-arsitektur/SKILL.md) → [Struktur](../skills/bim-struktur/SKILL.md) → [MEP dan sistem bangunan](../skills/bim-mep/SKILL.md) → [QA/QC model](../skills/bim-model-quality-check/SKILL.md) → [Federasi model](../skills/bim-federasi-model/SKILL.md) |
| `gambar` | Periksa sumber, dimensi dan elevasi. Turunkan lembar dari versi yang sama. | [Penerimaan paket kontraktor](../skills/bim-kontraktor-paket-awal/SKILL.md) → [Denah 2D](../skills/bim-2d-gambar-kerja/SKILL.md) → [Model 3D dari gambar kerja](../skills/raka-revit-gambar-kerja/SKILL.md) → [Dokumentasi gambar](../skills/bim-dokumentasi-lembar/SKILL.md) → [QA/QC model](../skills/bim-model-quality-check/SKILL.md) |
| `openbim` | Petakan atribut yang diminta, uji pertukaran dan catat isu per GlobalId. | [Kebutuhan informasi per objek](../skills/bim-loin-klasifikasi/SKILL.md) → [Pertukaran IFC](../skills/bim-openbim-ifc/SKILL.md) → [Persyaratan IDS](../skills/bim-ids/SKILL.md) → [Pengelolaan isu BCF](../skills/bim-isu-bcf/SKILL.md) |
| `koordinasi` | Verifikasi model, lokasi dan revisi. Uji ulang setiap koreksi dan ajukan RFI bila perlu. | [QA/QC model](../skills/bim-model-quality-check/SKILL.md) → [Federasi model](../skills/bim-federasi-model/SKILL.md) → [Deteksi benturan](../skills/navisworks-clash-detection/SKILL.md) → [Pengelolaan isu BCF](../skills/bim-isu-bcf/SKILL.md) → [Klarifikasi RFI](../skills/bim-clash-rfi-draft/SKILL.md) |
| `waktu-biaya` | Cocokkan objek ke WBS, aturan ukur, BoQ dan baseline sebelum mengukur perubahan. | [QA/QC model](../skills/bim-model-quality-check/SKILL.md) → [Penjadwalan 4D](../skills/bim-4d-konstruksi/SKILL.md) → [Kuantitas material](../skills/material-quantity-takeoff/SKILL.md) → [Estimasi biaya 5D](../skills/bim-5d-kuantitas-biaya/SKILL.md) → [Perubahan dan progres](../skills/bim-perubahan-progres/SKILL.md) |
| `kinerja` | Periksa cakupan, faktor, metode serta data kinerja yang diminta proyek. | [Kebutuhan informasi per objek](../skills/bim-loin-klasifikasi/SKILL.md) → [Kuantitas material](../skills/material-quantity-takeoff/SKILL.md) → [Data 6D sesuai profil](../skills/bim-6d-data-proyek/SKILL.md) → [Karbon dan energi](../skills/bim-karbon-energi/SKILL.md) |
| `lapangan` | Konfirmasikan revisi, risiko, inspeksi dan perubahan sebelum merekam kondisi terpasang. | [CDE dan kendali revisi](../skills/bim-cde-revisi/SKILL.md) → [Dokumentasi gambar](../skills/bim-dokumentasi-lembar/SKILL.md) → [Informasi K3](../skills/bim-k3/SKILL.md) → [Paket kerja lapangan](../skills/bim-konstruksi-lapangan/SKILL.md) → [Perubahan dan progres](../skills/bim-perubahan-progres/SKILL.md) → [Rekaman as-built](../skills/bim-as-built/SKILL.md) |
| `serah-terima` | Rekonsiliasi AIR, redline, uji fungsi, bukti aset dan indeks paket sebelum ditinjau penerima. | [Kebutuhan pemilik](../skills/bim-kebutuhan-informasi/SKILL.md) → [Rekaman as-built](../skills/bim-as-built/SKILL.md) → [Commissioning](../skills/bim-commissioning/SKILL.md) → [Informasi K3](../skills/bim-k3/SKILL.md) → [Data 7D sesuai profil](../skills/bim-7d-data-proyek/SKILL.md) → [Serah terima](../skills/bim-serah-terima/SKILL.md) |
| `cobie` | Tentukan versi dan AIR, periksa hubungan aset 7D dengan dokumen, lalu siapkan pengujian impor penerima. | [ISO 19650](../skills/bim-iso-19650/SKILL.md) → [Kebutuhan pemilik](../skills/bim-kebutuhan-informasi/SKILL.md) → [TIDP tiap tim](../skills/tidp-task-information-delivery/SKILL.md) → [MIDP lintas tim](../skills/midp-master-information-delivery/SKILL.md) → [Rekaman as-built](../skills/bim-as-built/SKILL.md) → [Commissioning](../skills/bim-commissioning/SKILL.md) → [Data 7D sesuai profil](../skills/bim-7d-data-proyek/SKILL.md) → [Pertukaran aset COBie](../skills/bim-cobie/SKILL.md) → [Serah terima](../skills/bim-serah-terima/SKILL.md) → [Operasi aset](../skills/bim-operasi-aset/SKILL.md) |
| `operasi` | Mulai dari AIR dan AIM terakhir yang diterima. Gunakan serah terima bila ada paket baru. Rekonsiliasi perubahan dengan CMMS. | [Kebutuhan pemilik](../skills/bim-kebutuhan-informasi/SKILL.md) → [Keamanan informasi](../skills/bim-keamanan-informasi/SKILL.md) → [Serah terima](../skills/bim-serah-terima/SKILL.md) → [Operasi aset](../skills/bim-operasi-aset/SKILL.md) |

Untuk aplikasi, gunakan [manifest v1](bim-lifecycle.v1.json). `groups` memuat ID, judul, hasil dan kata kunci. `routes[].steps` berisi ID yang merujuk katalog tersebut. Gunakan `informationManagement` untuk memuat panduan pengelolaan informasi lintas tahap. Rekomendasi skill ini terpisah dari syarat yang benar-benar diperiksa oleh [evaluator paket kontraktor](kontraktor-paket-awal.md) dan [evaluator penyerahan](README.md).

## Jalankan tanpa mengunggah data

Dari akar repositori atau folder paket yang sudah diekstrak, gunakan Node.js 22+. Perintah berikut bekerja lokal tanpa akun dan tanpa memasang modul npm.

```sh
node scripts/bim.mjs cari "IFC"
node scripts/bim.mjs alur koordinasi
node scripts/bim.mjs mulai koordinasi --out ./koordinasi-l02
node scripts/bim.mjs periksa ./koordinasi-l02
```

Pemeriksaan pertama melaporkan lima register kosong. Baca `MULAI.md` dan pilih bukti yang berwenang untuk tujuan pekerjaan. Isi CSV di `register/` lalu ulangi perintah terakhir. Contoh di `contoh/` terpisah dan tidak dihitung. Pertahankan `paket.json` yang merekam pilihan alur dan daftar register. Gunakan folder berbeda per proyek dan per lingkup pemeriksaan.

- Untuk satu pemeriksaan gunakan `node scripts/bim.mjs mulai bim-ids --out ./cek-atribut`. Untuk pustaka templat penuh gunakan `node scripts/bim.mjs mulai semua --out ./templat-bim`. Kata `semua` menghasilkan seluruh register. Pilih paket yang lebih kecil untuk pemeriksaan terfokus.
- `cari` mengurutkan hasil berdasarkan kecocokan kata dengan ID, judul, keluaran dan istilah terkait. Tanpa kata kunci, semua skill ditampilkan. `alur` menerima ID alur atau ID skill. Tambahkan `--json` di akhir perintah untuk membaca data secara terstruktur.
- Kode keluar 0 menandakan perintah berhasil. Kode 1 menunjukkan tidak ada kecocokan atau masih ada temuan. Kode 2 menandakan kesalahan argumen, akses atau konfigurasi. Periksa pesan terminal sebelum melanjutkan.

## Isi register

Paket memakai CSV UTF-8 dengan pemisah koma. Pemeriksa juga menerima register berpemisah titik koma dari pengaturan lokal Excel. Saat mengimpor ke aplikasi tabel, perlakukan kolom ID, kode dan revisi sebagai teks agar angka nol di depan tetap utuh. Gunakan tanda kutip ganda untuk nilai yang berisi koma. Simpan kembali tanpa mengubah nama dan urutan kolom. Isi nilai biasa tanpa formula. Nama bidang teknis menyebutkan unit bila ditetapkan oleh templat.

| Kolom | Cara mengisi |
| --- | --- |
| `id`, `proyek`, `area` | ID baris unik di seluruh paket, kode proyek yang konsisten dan lokasi atau lingkup kerja. ID baris berbeda dari ID elemen. Awalan `SIM-` dan proyek `SINT-PARTISI` dicadangkan untuk contoh. |
| `sumber`, `revisi`, `lokasi_bukti` | ID sumber utama, revisi tepat, lalu nomor detail, tabel, halaman, grid atau lokasi bukti. Cantumkan sumber pembanding dan revisi lain di kolom teknis sesuai kebutuhan. |
| Kolom teknis | Ikuti [panduan skill](../skills/README.md) untuk pemetaan, nilai aktual, satuan, batas dan bukti. Contoh angka dan ambang hanya berlaku pada kasus latihannya. |
| `pic`, `status`, `tindak_lanjut` | Pihak yang bertanggung jawab, kesiapan pemeriksaan internal dan tindakan yang dapat dijalankan. |

Gunakan `siap_ditinjau` setelah menyiapkan data dan bukti yang diperlukan. Isi semua bidang untuk baris ini. Jika suatu bidang tidak berlaku, catat alasannya sesuai ketentuan proyek. Pada progres terukur, `kuantitas_usulan` boleh kosong ketika tidak ada usulan perubahan. Pilih `perlu_klarifikasi` bila bukti teknis kurang atau ada masalah. Isikan sembilan kolom umum, data teknis yang diketahui dan tindakan untuk melengkapi sisanya. Jika sumber belum diketahui, catat permintaan informasi awal di `MULAI.md` sampai ada bukti yang dapat dirujuk.

Pemeriksa menandai register hilang, kosong, kolom salah, ID ganda, proyek tercampur, nilai mirip formula, awalan contoh pada ID atau proyek, dan klarifikasi yang belum ditindaklanjuti. Satu berkas dapat berukuran hingga 16 MiB. Nomor rekaman menghitung header sebagai nomor 1. Nama berkas selain yang ditetapkan di `register/` juga dilaporkan. Pemeriksaan struktural tidak memvalidasi nilai rekayasa, kewenangan sumber, kelengkapan lingkup, persetujuan, atau pemenuhan standar. Pemeriksa manusia tetap mencocokkan isi terhadap persyaratan dan bukti.

## Latihan koordinasi per lantai

**Kasus gedung.** Di L02-A, [struktur](../skills/bim-struktur/assets/register.csv) menunjukkan elevasi bawah balok B-01 sebesar 6100 − 600 = 5500 mm. Pada grid yang sama [MEP](../skills/bim-mep/assets/register.csv) mencatat elevasi luar insulasi DU-01 dari 5350 sampai 5550 mm. Setelah posisi horizontal dan datum cocok, irisan vertikalnya 50 mm. Tautkan dua temuan ke satu isu. Minta koordinator memeriksa lintasan dan ajukan [draf RFI](../skills/bim-clash-rfi-draft/SKILL.md) bila dibutuhkan keputusan desain.

Untuk contoh uji ulang, gunakan model koreksi yang memiliki revisi dan bukti keputusan sendiri. Dengan batas bebas 50 mm, [contoh BCF](../skills/bim-isu-bcf/assets/register.csv) menunjukkan hasil ukur 65 mm. Selisih positif 15 mm mendukung tinjauan penutupan bila pemeriksaan ulang tidak menemukan benturan lain. Simpan identitas isu, bukti kedua revisi dan keputusan pemeriksa. Periksa dampak terhadap [jadwal dan biaya](../skills/bim-perubahan-progres/SKILL.md), lembar dan as-built sebelum meneruskan perubahan.

**Kasus aset.** Sebelum serah terima AHU-01 di ruang R-201, cocokkan [uji debit](../skills/bim-commissioning/assets/register.csv) 2,85 m³/s dengan rentang 2,70–3,30 m³/s. Minta keputusan atas defek dan periksa ulang ID, manual, garansi, [risiko sisa servis](../skills/bim-k3/assets/register.csv) serta hasil impor pada [paket aset](../skills/bim-serah-terima/assets/register.csv). Setelah penerimaan tercatat, gunakan [register operasi](../skills/bim-operasi-aset/assets/register.csv) untuk mengaitkan penggantian motor ke perintah kerja, serial lama dan baru, AIM dan CMMS. Tahan AHU-02 bila defek atau garansinya belum selesai.

Kedua latihan di atas memakai skenario sintetis. Setiap CSV menunjukkan dua kemungkinan keputusan dan dapat berisi revisi atau data yang berbeda. Jangan menggabungkan seluruh contoh sebagai satu register bukti.

## Latihan berkas nyata dengan data sintetis

```sh
node examples/drawing-2d-3d.mjs --out ./partisi
node scripts/bim.mjs verifikasi ./partisi
node scripts/bim.mjs kuantitas ./partisi --out ./kuantitas.csv
```

Buka denah SVG dan model IFC dari [contoh tiga partisi](../examples/partitions.json). Verifikasi membandingkan daftar berkas sesuai mode, SHA-256 dan hasil pembentukan ulang geometri. GUID dan waktu ekspor IFC berubah saat dibuat ulang sehingga pembandingan kedua menormalkan dua bagian itu. Hash tetap diperiksa terhadap byte asli. Simpan berkas tambahan di luar folder ekspor. Paket yang diganti seluruhnya beserta hash dapat terlihat konsisten. Pastikan keaslian dan revisi melalui sumber proyek.

Periksa [rekap kuantitas](../skills/material-quantity-takeoff/SKILL.md) tiap dinding. Angka bruto tiga partisi adalah 10,4 m sumbu, 28,08 m² satu sisi dan 3,3696 m³. Untuk ekspor 2D, tinggi, luas dan volume tidak tersedia.

Untuk pertukaran openBIM, ikuti [uji IDS](../skills/bim-ids/SKILL.md) dan [pembuatan BCF](../skills/bim-isu-bcf/SKILL.md) dengan Python opsional. Pakai `./partisi` sebagai folder masukan keduanya untuk menjaga identitas P2. Contoh IDS mengubah salinan di memori agar kesalahan terdeteksi. BCF merujuk P2 pada berkas asli dan meminta peninjauan. Ekspor ulang membuat GUID baru. Cocokkan model persis sebelum membuka isu.
