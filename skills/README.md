# Katalog skill BIM

Mulai dengan [BIM lengkap](bim-lengkap/SKILL.md) untuk memilih pekerjaan. Untuk menyiapkan register proyek, gunakan [panduan 13 alur](../workflows/bim-lifecycle.md) atau jalankan `node scripts/bim.mjs cari` dari akar paket. Setiap skill memiliki dua contoh sintetis di `assets/register.csv`.

Terapkan [Pengelolaan informasi BIM dengan ISO 19650](bim-iso-19650/SKILL.md) di setiap tahap. [Panduan lintas tahap](../references/iso-19650-workflow.md) memetakan bagian 1–6, peran dan keputusan yang perlu dicatat.

## Olah satu paket proyek

Mulai dengan [templat Excel](../templates/Proyek-BIM.xlsx) atau [contoh JSON](../examples/proyek-bim.json). Dari akar repositori jalankan `node scripts/bim.mjs proyek examples/proyek-bim.json --out hasil-proyek`. Ikuti [panduan TIDP, MIDP dan 4D–7D](../workflows/proyek-bim.md) untuk memakai data sendiri dan membuka laporan interaktif.

| Rencana penyerahan | Model dan pelaksanaan | Kinerja dan operasi |
| --- | --- | --- |
| [TIDP](tidp-task-information-delivery/SKILL.md) per tim dan [MIDP](midp-master-information-delivery/SKILL.md) lintas tim | [2D dan 3D](../workflows/gambar-2d-3d.md), [4D jadwal](bim-4d-konstruksi/SKILL.md) dan [5D biaya](bim-5d-kuantitas-biaya/SKILL.md) | [6D karbon dan energi](bim-6d-data-proyek/SKILL.md) dan [7D aset](bim-7d-data-proyek/SKILL.md) sesuai profil contoh |

Untuk aset terpasang, gunakan [pemetaan dan pemeriksaan COBie](../workflows/cobie.md). Cocokkan [contoh V3](../templates/COBie-V3.xlsx) dengan [sumber 7D](../examples/proyek-aset.json) sebelum uji impor.

## Strategi dan tata kelola

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Mulai pekerjaan BIM](bim-lengkap/SKILL.md) | Peta keputusan, lingkup dan hasil per tim | [CSV](bim-lengkap/assets/register.csv) |
| [ISO 19650](bim-iso-19650/SKILL.md) | Matriks persyaratan, bukti dan keputusan | [CSV](bim-iso-19650/assets/register.csv) |
| [Kebutuhan pemilik](bim-kebutuhan-informasi/SKILL.md) | Matriks OIR, PIR, AIR dan EIR | [CSV](bim-kebutuhan-informasi/assets/register.csv) |
| [BEP dan mobilisasi](bim-bep-mobilisasi/SKILL.md) | Rencana pelaksanaan BIM dan hasil uji pertukaran | [CSV](bim-bep-mobilisasi/assets/register.csv) |
| [Keamanan informasi](bim-keamanan-informasi/SKILL.md) | Daftar sensitivitas, akses dan batas distribusi | [CSV](bim-keamanan-informasi/assets/register.csv) |
| [CDE dan kendali revisi](bim-cde-revisi/SKILL.md) | Register kontainer, versi, status dan penggunaan | [CSV](bim-cde-revisi/assets/register.csv) |
| [Kebutuhan informasi per objek](bim-loin-klasifikasi/SKILL.md) | Matriks geometri, atribut, dokumen dan klasifikasi | [CSV](bim-loin-klasifikasi/assets/register.csv) |
| [Penerimaan paket kontraktor](bim-kontraktor-paket-awal/SKILL.md) | Register sumber, batas lingkup dan klarifikasi | [CSV](bim-kontraktor-paket-awal/assets/register.csv) |
| [TIDP tiap tim](tidp-task-information-delivery/SKILL.md) | Rencana kontainer, penanggung jawab dan tenggat tim | [CSV](tidp-task-information-delivery/assets/register.csv) |
| [MIDP lintas tim](midp-master-information-delivery/SKILL.md) | Baseline penyerahan dan dependensi antartim | [CSV](midp-master-information-delivery/assets/register.csv) |

## Survei dan konteks

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Survei dan koordinat](bim-survei-koordinat/SKILL.md) | Daftar titik kontrol, datum, transformasi dan selisih | [CSV](bim-survei-koordinat/assets/register.csv) |
| [Kondisi eksisting](bim-kondisi-eksisting/SKILL.md) | Peta cakupan, akurasi dan area belum terukur | [CSV](bim-kondisi-eksisting/assets/register.csv) |
| [Infrastruktur dan GIS](bim-infrastruktur/SKILL.md) | Register stasiun, profil dan elevasi jaringan | [CSV](bim-infrastruktur/assets/register.csv) |

## Produksi 2D dan 3D

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Pustaka objek](bim-pustaka-objek/SKILL.md) | Katalog tipe, parameter dan pengujian objek | [CSV](bim-pustaka-objek/assets/register.csv) |
| [Arsitektur](bim-arsitektur/SKILL.md) | Daftar ruang, luas, dinding dan bukaan | [CSV](bim-arsitektur/assets/register.csv) |
| [Struktur](bim-struktur/SKILL.md) | Register elemen, sumbu, elevasi dan antarmuka | [CSV](bim-struktur/assets/register.csv) |
| [MEP dan sistem bangunan](bim-mep/SKILL.md) | Daftar sistem, sambungan dan ruang bebas | [CSV](bim-mep/assets/register.csv) |
| [Denah 2D](bim-2d-gambar-kerja/SKILL.md) | Denah dinding berdimensi dalam SVG dan DXF | [CSV](bim-2d-gambar-kerja/assets/register.csv) |
| [Model 3D dari gambar kerja](raka-revit-gambar-kerja/SKILL.md) | Usulan geometri, tipe, level dan bukti sumber | [CSV](raka-revit-gambar-kerja/assets/register.csv) |
| [Dokumentasi gambar](bim-dokumentasi-lembar/SKILL.md) | Daftar lembar, tampilan, anotasi dan revisi | [CSV](bim-dokumentasi-lembar/assets/register.csv) |
| [QA/QC model](bim-model-quality-check/SKILL.md) | Daftar temuan model per objek dan bukti uji ulang | [CSV](bim-model-quality-check/assets/register.csv) |

## Pertukaran dan koordinasi

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Pertukaran IFC](bim-openbim-ifc/SKILL.md) | Peta ekspor dan laporan perbandingan IFC | [CSV](bim-openbim-ifc/assets/register.csv) |
| [Persyaratan IDS](bim-ids/SKILL.md) | Spesifikasi IDS dan laporan atribut IFC per objek | [CSV](bim-ids/assets/register.csv) |
| [Federasi model](bim-federasi-model/SKILL.md) | Register model disiplin dan hasil cek posisi | [CSV](bim-federasi-model/assets/register.csv) |
| [Deteksi benturan](navisworks-clash-detection/SKILL.md) | Matriks tes dan temuan clash dengan lokasi | [CSV](navisworks-clash-detection/assets/register.csv) |
| [Pengelolaan isu BCF](bim-isu-bcf/SKILL.md) | Register topik, sudut pandang dan bukti uji ulang | [CSV](bim-isu-bcf/assets/register.csv) |
| [Klarifikasi RFI](bim-clash-rfi-draft/SKILL.md) | Draf pertanyaan, referensi isu dan dampak | [CSV](bim-clash-rfi-draft/assets/register.csv) |

## Waktu, biaya dan kinerja

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Penjadwalan 4D](bim-4d-konstruksi/SKILL.md) | Pemetaan elemen ke aktivitas dan WBS | [CSV](bim-4d-konstruksi/assets/register.csv) |
| [Kuantitas material](material-quantity-takeoff/SKILL.md) | Rekap volume, luas, aturan ukur dan pengecualian | [CSV](material-quantity-takeoff/assets/register.csv) |
| [Estimasi biaya 5D](bim-5d-kuantitas-biaya/SKILL.md) | Rekonsiliasi kuantitas, BoQ dan estimasi biaya | [CSV](bim-5d-kuantitas-biaya/assets/register.csv) |
| [Data 6D sesuai profil](bim-6d-data-proyek/SKILL.md) | Register atribut 6D dengan sumber dan metode | [CSV](bim-6d-data-proyek/assets/register.csv) |
| [Karbon dan energi](bim-karbon-energi/SKILL.md) | Rekap emisi atau intensitas energi beserta batas hitung | [CSV](bim-karbon-energi/assets/register.csv) |

## Pelaksanaan lapangan

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Paket kerja lapangan](bim-konstruksi-lapangan/SKILL.md) | Daftar kesiapan zona dan bukti inspeksi | [CSV](bim-konstruksi-lapangan/assets/register.csv) |
| [Perubahan dan progres](bim-perubahan-progres/SKILL.md) | Log perubahan dan rekonsiliasi progres terukur | [CSV](bim-perubahan-progres/assets/register.csv) |
| [Informasi K3](bim-k3/SKILL.md) | Register bahaya, pengendalian dan risiko sisa | [CSV](bim-k3/assets/register.csv) |
| [Rekaman as-built](bim-as-built/SKILL.md) | Rekonsiliasi perubahan dan kondisi terpasang | [CSV](bim-as-built/assets/register.csv) |

## Serah terima dan operasi

| Panduan | Hasil yang disiapkan | Contoh |
| --- | --- | --- |
| [Commissioning](bim-commissioning/SKILL.md) | Catatan uji fungsi, defek, koreksi dan uji ulang | [CSV](bim-commissioning/assets/register.csv) |
| [Data 7D sesuai profil](bim-7d-data-proyek/SKILL.md) | Peta elemen, aset, atribut dan bukti 7D | [CSV](bim-7d-data-proyek/assets/register.csv) |
| [Pertukaran aset COBie](bim-cobie/SKILL.md) | Tabel aset, pemeriksaan relasi dan rekonsiliasi 7D | [CSV](bim-cobie/assets/register.csv) |
| [Serah terima](bim-serah-terima/SKILL.md) | Indeks paket, hasil pemeriksaan dan bukti penerimaan | [CSV](bim-serah-terima/assets/register.csv) |
| [Operasi aset](bim-operasi-aset/SKILL.md) | Register perubahan AIM dan riwayat pemeliharaan | [CSV](bim-operasi-aset/assets/register.csv) |

## Urutan pilot kontraktor

Gunakan urutan ini untuk menyiapkan paket dan meninjau hasil setiap tahap. Mulai dari Tahap 0 setiap kali paket, tujuan, atau revisi sumber berubah.

| Urutan | Skill | Bawa ke tahap berikutnya |
| --- | --- | --- |
| 0 | [Penerimaan paket dan Pemahaman Proyek](bim-kontraktor-paket-awal/SKILL.md) | Register berlaku, ruang lingkup, keputusan, bukti dan draf klarifikasi. |
| 1 | [TIDP per task team](tidp-task-information-delivery/SKILL.md) | Rencana penyerahan tiap tim dengan ID kontainer, PIC, tenggat dan dependensi. |
| 2 | [MIDP lintas tim](midp-master-information-delivery/SKILL.md) | Baseline rencana penyerahan yang menautkan setiap baris ke versi TIDP. |
| 3 | [2D · Denah dinding dan partisi](bim-2d-gambar-kerja/SKILL.md) | Denah berdimensi, sumbu dan kontur, ID, tipe, tebal serta revisi sumber. |
| 4 | [3D · Gambar kerja ke model](raka-revit-gambar-kerja/SKILL.md) | Usulan geometri dan identitas elemen, grid, level, revisi sumber, serta QA. |
| 5 | [4D · Model dan jadwal](bim-4d-konstruksi/SKILL.md) | Pemetaan elemen ke WBS dan aktivitas pada baseline yang diperiksa. |
| 6 | [5D · Kuantitas dan biaya](bim-5d-kuantitas-biaya/SKILL.md) | Rekonsiliasi kuantitas dengan BoQ dan estimasi bertanggal. |
| 7 | [6D · Data sesuai profil proyek](bim-6d-data-proyek/SKILL.md) | Daftar atribut 6D, sumber, metode, dan hasil pemeriksaan. |
| 8 | [7D · Data sesuai profil proyek](bim-7d-data-proyek/SKILL.md) | Daftar atribut 7D, sumber, tujuan penggunaan, dan bukti kelengkapan. |

TIDP adalah prasyarat MIDP. Setelah pemeriksaan paket dan Tahap 0, pilih 2D, 3D atau keduanya. [Panduan gambar dan model](../workflows/gambar-2d-3d.md) menjelaskan cara memakai ukuran sendiri dan mengekspor berkas. Dalam pilot, 4D–7D masing-masing memakai hasil 3D dan bukti tahapnya sendiri. Urutan tabel membantu belajar dan meninjau keluaran. Ikuti dependensi tambahan yang ditetapkan proyek.

## Skill pendukung

- [QA/QC Model BIM](bim-model-quality-check/SKILL.md) untuk memeriksa model dan bukti sebelum dipakai.
- [Clash Detection di Navisworks Manage](navisworks-clash-detection/SKILL.md) saat koordinasi model memerlukan pemeriksaan clash.
- [Draf RFI dari Clash](bim-clash-rfi-draft/SKILL.md) saat benturan perlu klarifikasi dari pihak berwenang.
- [Material Takeoff](material-quantity-takeoff/SKILL.md) untuk dasar pengukuran sebelum rekonsiliasi 5D.

[Workflow, manifest dan cara menjalankan contoh per tahap](../workflows/kontraktor-paket-awal.md)

## Subskill 3D Revit

1. [Pembagian dan kepemilikan model](bim-3d-pembagian-model/SKILL.md)
2. [Membaca notasi dan tampilan gambar teknik](bim-3d-notasi-gambar/SKILL.md)
3. [Eksekusi batch melalui Revit API](bim-3d-eksekusi-revit/SKILL.md)
4. [Ukuran file dan performa](bim-3d-kinerja-revit/SKILL.md)

[Workflow 3D Revit dan contoh adapter](../workflows/revit-3d.md)
