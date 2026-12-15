# Dari TIDP dan MIDP ke BIM 4D–7D

Gunakan satu paket untuk meninjau jadwal penyerahan informasi, urutan konstruksi, biaya, kinerja lingkungan dan pemeliharaan aset. Contoh ini mengikuti tiga partisi di lantai 2 dari denah `ARS-DRW` dan model `ARS-MDL` revisi `R02` sampai rencana inspeksi.

[Coba contoh](#coba-proyek-latihan) · [Isi Excel](#mengisi-11-lembar-excel) · [Susun TIDP dan MIDP](#susun-tidp-dan-midp) · [Isi 4D–7D](#isi-data-teknis) · [Periksa hasil](#tindak-lanjuti-hasil)

## Coba proyek latihan

Dari folder utama repositori, gunakan Node.js 22 atau lebih baru. Pilih [contoh JSON](../examples/proyek-bim.json) atau [buku kerja Excel](../templates/Proyek-BIM.xlsx). Excel juga memerlukan Python 3.10+ dengan pustaka standar, tersedia melalui `python3` atau `py -3` di Windows.

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --out hasil-proyek
node scripts/bim.mjs proyek templates/Proyek-BIM.xlsx --gambar --out hasil-excel
node scripts/bim.mjs verifikasi hasil-excel/gambar
```

Pilih folder baru atau kosong untuk setiap `--out`. Buka **`ringkasan.html`** di peramban. Cari **P2** di `elemen.csv` dan ikuti aktivitas `A230`, item `AR-014` dan aset `PT-L02-02`. Cocokkan hasil latihan per **21 Oktober 2026** dengan tabel ini.

| Tahap | Hasil yang bisa diperiksa |
| --- | --- |
| TIDP | Lima tim merencanakan enam kontainer. `ENV-6D` diserahkan 17 Oktober, sehari setelah target dan masih sebelum batas M2. |
| MIDP | Tiga perubahan dari `MIDP-R01` ke `MIDP-R02`. Dua kontainer ARS berubah revisi. Target `FM-7D` bergeser dari 26 ke 28 Oktober. |
| 4D | P2 dijadwalkan 20–23 Oktober. Dua dari empat hari telah berlalu. Rencana 50%, aktual 40%, selisih −10 poin persentase. |
| 5D | Luas bruto satu sisi 28,08 m² × Rp250.000/m² menghasilkan Rp7.020.000. Nilai kontrak Rp6.739.200. Selisih +Rp280.800. |
| 6D | Karbon produk A1–A3 sebesar 3,3696 m³ × 180 kgCO₂e/m³ = 606,528 kgCO₂e. Intensitas energi simulasi 27.600 kWh ÷ 240 m² = 115 kWh/m² per tahun. |
| 7D | Tiga aset dalam perencanaan. Awal rencana 30 November 2026 ditambah tiga bulan menghasilkan inspeksi 28 Februari 2027. |

Saat 4D dan 5D siap, `progressValue` menjumlahkan estimasi tiap elemen dikali fraksi progresnya. Nilai rencana Rp4.320.000 dan nilai berdasarkan progres tercatat Rp4.104.000 menghasilkan selisih **−Rp216.000**. Perhitungan memakai fraksi hari sebelum pembulatan persentase. Jika progres satu elemen berbiaya belum diketahui, nilai tercatat dan selisih tetap kosong. Gunakan perbandingan ini untuk koordinasi. Verifikasi tagihan mengikuti prosedur kontrak.

Di halaman **Ikhtisar**, putar dinding dengan tombol panah melengkung atau pilih ID dari daftar. Buka **Rencana** dan geser tanggal dari 15 sampai 27 Oktober. Perhatikan P2 mulai 20 Oktober dan selesai 23 Oktober. Kembali ke **Aktual** untuk membaca laporan lapangan per tanggal data. Simulasi mengasumsikan laju merata selama hari kalender. Urutan tampilan dinding berpotongan merupakan perkiraan. Gunakan pemeriksaan model dan koordinasi tersendiri untuk memastikan posisi.

![Ikhtisar proyek latihan dengan P2 yang sedang dipasang serta jadwal, biaya, karbon dan rencana inspeksi.](../examples/preview/tinjauan-4d.png)

### Coba dua unit pendingin terpasang

```sh
node scripts/bim.mjs proyek examples/proyek-aset.json --out hasil-aset
```

[Contoh fasilitas](../examples/proyek-aset.json) memakai register kuantitas dua unit pendingin dengan bukti pemasangan. Buka tab **7D Aset**. Pada 30 April 2026, servis FCU-01 terlambat sejak 15 April dan garansinya sudah berakhir. FCU-02 perlu diservis pada tanggal data. Interval tiga bulan dari 31 Januari dihitung sampai 30 April.

Untuk [pertukaran aset COBie](cobie.md), gunakan bagian `cobie` pada JSON fasilitas tersebut. Jalankan `node scripts/bim.mjs cobie examples/proyek-aset.json --out hasil-cobie`. Perintah terpisah ini menghubungkan `FM-7D`, milestone dan bukti aset dengan buku pertukaran. Profil COBie memiliki kolom tambahan di luar 11 lembar proyek.

Di **5D Biaya**, dua unit dengan harga Rp18.750.000 menghasilkan estimasi Rp37.500.000. Di **6D Kinerja**, perhatikan batas dua metrik yang berbeda. Karbon kedua unit tercatat 950 kgCO₂e pada A1–A3. Intensitas energi 118 kWh/m² per tahun diperoleh dari konsumsi terukur seluruh lantai tahun 2025 sebesar 35.400 kWh untuk 300 m².

## Pilih cakupan pemeriksaan

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap MIDP --out hasil-midp
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap 5D --json
```

- `--tahap TIDP` memeriksa rencana tim. `--tahap MIDP` memeriksa ulang TIDP lalu menggabungkannya. Keduanya dapat berjalan sebelum model tersedia.
- Pilih satu dari `4D`, `5D`, `6D` atau `7D` untuk memeriksa tahap tersebut bersama model, bukti QA dan sumber yang diperlukan. Tambahkan `--json` di akhir perintah untuk membaca hasil terstruktur di terminal.
- Jalankan tanpa `--tahap` untuk memeriksa keenam tahap bersama, termasuk hubungan dengan MIDP, progres berbobot biaya dan konsistensi pemasangan aset dengan 4D. Cakupan pemeriksaan satu tahap lebih terbatas.
- Tambahkan `--gambar` bersama `--out` untuk sumber dinding `walls` saat meninjau model. Folder `gambar/` berisi denah SVG dan DXF, model SVG, IFC4 dan OBJ serta `geometri.json`. Draf memakai koordinat yang sama dengan laporan. Cocokkan `IfcWall.Tag` dengan ID elemen karena setiap ekspor IFC membuat GUID baru. Temuan pada model menahan gambar. Temuan hilir seperti selisih BoQ tetap tercatat di laporan dan tidak menghapus draf geometri yang bisa diperiksa.
- Proses selesai dengan kode `0` bila cakupan siap ditinjau, `1` bila ada temuan dan `2` bila perintah, format masukan atau lokasi berkas bermasalah. Pada kode `1`, buka tab **Temuan** atau `temuan.csv`.

## Siapkan data proyek sesuai ISO 19650

Salin berkas latihan ke lokasi kerja yang diizinkan. Pilih satu area, satu tujuan penggunaan dan satu tanggal data per paket. Ikuti [acuan ISO 19650](../references/iso-19650-workflow.md) serta ketentuan penunjukan dan standar informasi proyek. Makna 4D–7D mengikuti kesepakatan proyek. Contoh ini memakai 6D untuk karbon dan energi serta 7D untuk aset.

1. Pada lembar **Proyek** atau objek `project`, isi ID, area, tujuan, penerima dan `asOf`. Tetapkan sumber persyaratan pertukaran informasi (EIR) dan rencana pelaksanaan BIM (BEP) bila tersedia. Pertahankan `version` bernilai `1` pada JSON. Untuk data nyata, ganti semua contoh `SIM-*` dengan identitas, kode serta bukti yang berlaku dan pilih mode `Proyek` atau `synthetic` bernilai `false`.
2. Catat ID, revisi dan rujukan aturan di `policy`. Setiap entri `allowed` memasangkan keadaan lingkungan data bersama (CDE) dengan satu kode penggunaan. Dalam latihan, `Shared` dipasangkan dengan `SIM-KOORD` dan `Published` dengan `SIM-TINJAU`. Periksa pasangan yang diizinkan untuk tujuan Anda bersama pengendali dokumen.
3. Di **Sumber** atau `sources`, isi kunci unik, ID dokumen, revisi, lokasi bukti yang spesifik, klasifikasi, keadaan CDE, kode penggunaan dan keberlakuan. Misalnya, kunci `MODEL` menunjuk dokumen `ARS-MDL` revisi `R02`. Tandai hanya revisi yang berlaku untuk tujuan ini dengan `Ya` atau `currentForPurpose` bernilai `true`. Cocokkan pula `projectId`, `area` dan `purpose` jika diisi pada sumber JSON.
4. Konfirmasikan hak akses, isi dokumen, kecocokan bukti dan keputusan penerimaan melalui [alur CDE proyek](../skills/bim-cde-revisi/SKILL.md). Pemeriksaan lokal membaca metadata yang Anda nyatakan. Hasilnya berupa draf dengan `cdeState` kosong. Otorisasi berbagi, penyerahan, penerimaan dan penilaian kesesuaian ISO tetap menjadi tanggung jawab pihak berwenang.

### Mengisi 11 lembar Excel

Pertahankan nama lembar, urutan judul mulai **B5** dan parameter pada lembar **Proyek**. Data dimulai di **B6**. Ubah kolom **Nilai** di lembar Proyek. Importir membaca struktur seluruh buku kerja meski Anda memilih satu tahap.

| Lembar | Data yang diisi | Bagian JSON |
| --- | --- | --- |
| Proyek, Sumber | Identitas, aturan penggunaan, parameter tiap tahap dan bukti | `project`, `policy`, `sources` dan pengaturan tahap |
| Tim, Milestone, TIDP, MIDP awal | TIDP tiap tim, revisi acuan MIDP, batas waktu, kontainer dan pembanding lama | `planning` |
| Model | Sumbu, ketebalan dan elevasi dinding lurus | `model.walls` |
| 4D, 5D | Jadwal, progres, item BoQ dan tarif | `schedule.activities`, `cost.items` |
| 6D, 7D | Produk dan faktor karbon, aset dan pemeliharaan. Energi diisi pada Proyek. | `performance`, `assets` |

- Tempel nilai langsung. Gunakan teks untuk ID dan revisi, angka untuk kuantitas, serta tanggal Excel tanpa jam dengan kalender 1900 atau teks `YYYY-MM-DD`. Gunakan titik desimal di JSON. Kosongkan data yang belum diketahui.
- Pisahkan beberapa ID dengan `|`, misalnya `P1|P2`. Di kolom **J** lembar **4D**, ketik **40%**. Nilai JSON yang setara adalah `actualPct` sebesar **40**. Catat 0% hanya jika ada bukti.
- Gunakan `.xlsx` lokal tanpa formula pada tabel, makro atau tautan eksternal. Batas impor mencakup 16 MiB per berkas, 10.000 baris data per lembar dan 500.000 sel tabel secara keseluruhan.

## Susun TIDP dan MIDP

**[TIDP](../skills/tidp-task-information-delivery/SKILL.md)** atau *Task Information Delivery Plan* mencatat penyerahan informasi oleh tiap tim. Isi `expectedTeams`, `milestones` dan satu entri `plans` per tim. Cocokkan `id` dan `revision` TIDP dengan kunci `source` di register.

Untuk setiap kontainer di `rows`, isi ID unik, tahap, judul, PIC, pemeriksa, format, tujuan, kriteria penerimaan dan milestone. Pastikan **mulai ≤ cek ≤ target serah ≤ milestone**. Isi `dependsOn` dengan ID kontainer pendahulu atau `[]` untuk baris awal. Target serah pendahulu paling lambat pada hari mulai penerus. Konfirmasikan urutan dalam hari yang sama. Catat `actual` dan `actualSource` jika sudah ada bukti serah. Telusuri status `past_due_unconfirmed` dan pendahulu yang belum terkonfirmasi di `unconfirmedInputs`.

**[MIDP](../skills/midp-master-information-delivery/SKILL.md)** atau *Master Information Delivery Plan* menggabungkan TIDP untuk ditinjau *lead appointed party*. Isi `planning.midp.baseline` dan satu pasangan ID serta revisi per TIDP di `midp.sources`. Untuk baseline pertama, kosongkan nilai Baseline lama dan baris data MIDP awal atau hilangkan `previous` di JSON. Untuk perbandingan, simpan baseline lama berikut seluruh baris `id`, `due`, `tidpId` dan `tidpRevision`. Catat `changeReason` saat ada perubahan. Periksa `changes` dan alasan keputusan. Pergeseran target memerlukan revisi sumber yang dapat ditelusuri.

## Hubungkan model dengan 4D–7D

Pisahkan **ID kontainer** seperti `ARS-MDL` dari **ID elemen** seperti `P2`. Cocokkan `model.containerId`, `revision`, `source` dan `frame` dengan register serta acuan koordinat. Rujuk dokumen pemeriksaan model terpisah melalui `qaSource`. Di setiap tahap, isi `containerId` keluaran yang unik, `modelId` dan `modelRevision`. Dalam evaluasi lengkap, `stage` pada TIDP harus cocok dengan tahap keluarannya. Hubungkan tiap keluaran ke kontainer `3D` melalui `dependsOn` langsung atau berantai.

Pilih satu sumber model lewat `model.mode`.

| Mode | Cara menyiapkan model |
| --- | --- |
| `walls` | Excel atau JSON. Ikuti [aturan dinding 2D/3D](gambar-2d-3d.md) untuk sumbu XY, tebal dan elevasi absolut. Gunakan satu satuan `mm`, `cm` atau `m`. Ukuran berupa luas bruto satu sisi dan volume bruto. Periksa bukaan, perpotongan, sambungan dan lapisan secara terpisah. |
| `quantities` | JSON. Ganti `walls` dengan `elements`. Isi `id`, `type`, `locator` dan ukuran positif yang tersedia di `length_m`, `width_m`, `height_m`, `area_m2`, `volume_m3`. Gunakan `null` untuk ukuran yang belum diketahui. |
| `export` | JSON. Hapus `walls` dan `elements`. Tautkan satu folder ekspor 3D atau gabungan 2D/3D dari repositori ini dengan `--model` dan `model.sha256`. |

Untuk mencoba mode `export`, buat dan periksa paket geometri latihan.

```sh
node examples/drawing-2d-3d.mjs --input examples/partitions.json --out ekspor-partisi
node scripts/bim.mjs kuantitas ekspor-partisi --json
```

Simpan salinan contoh sebagai `proyek-ekspor.json`. Terapkan pengaturan `export` di atas lalu salin `source.sha256` dari hasil pengukuran ke `model.sha256`. Nilai ini mengenali isi `geometri.json`. Pemeriksa juga mencocokkan berkas pendamping dan acuan koordinat. Untuk ekspor dengan konteks proyek, periksa kesamaan proyek, area, tujuan dan ID kontainer 3D. Verifikasi asal dan revisi sketsa lokal secara terpisah.

```sh
node scripts/bim.mjs proyek proyek-ekspor.json --model ekspor-partisi --out hasil-ekspor
```

## Isi data teknis

### [4D · Urutan konstruksi](../skills/bim-4d-konstruksi/SKILL.md)

Masukkan baseline jadwal, sumber, ID aktivitas, judul, kode WBS, awal, akhir dan pendahulu. Tanggal penyerahan jadwal di TIDP dan tanggal kegiatan konstruksi di 4D memiliki fungsi berbeda. Gunakan hari kalender inklusif (`calendar_days`) dan hubungan selesai ke mulai. Di Excel, `A230+1` berarti satu hari jeda penuh setelah A230 selesai. Di JSON, isi `predecessors` dengan `[{"id":"A230","lagDays":1}]`.

Petakan tiap elemen ke satu aktivitas pemasangan melalui `elementIds`. Untuk pekerjaan seperti inspeksi, gunakan daftar kosong dan `nonModelReason`. Lengkapi `actualSource` untuk setiap angka progres, `actualStart` saat pekerjaan berjalan dan `actualFinish` saat progres 100%. Gunakan tanggal aktual sampai dengan `asOf`.

### [5D · Kuantitas dan biaya](../skills/bim-5d-kuantitas-biaya/SKILL.md)

Tetapkan sumber daftar kuantitas (BoQ), aturan ukur, mata uang tiga huruf dan `moneyDecimals` 0–6. Untuk setiap item, isi `scope`, elemen, kuantitas BoQ, toleransi absolut dalam satuan item dan nilai kontrak. Padankan `length_m` dengan m, `area_m2` dengan m², `volume_m3` dengan m³ atau `count` dengan `unit`. Cocokkan satuan dan mata uang tarif, tanggal tarif sampai tanggal data, serta sumber harganya.

Periksa `delta` sebagai kuantitas model dikurangi BoQ. Estimasi memakai kuantitas model × tarif dan dibulatkan per item. Setiap elemen hanya boleh dihitung satu kali per lingkup pekerjaan. Konfirmasikan pemisahan lingkup dengan QS jika satu elemen masuk beberapa item.

### [6D · Karbon produk dan energi](../skills/bim-6d-data-proyek/SKILL.md)

Pilih `performance.carbon`, `performance.energy` atau keduanya sesuai tujuan dan kunci EIR atau BEP di `requirementSource`. Kosongkan seluruh parameter dan baris metrik yang tidak digunakan di Excel atau hilangkan objeknya dari JSON.

- **Karbon** memakai satu modul daur hidup per perhitungan dan satu produk homogen per elemen. Dokumentasikan batas material, masa berlaku deklarasi produk lingkungan (EPD) dan faktor kgCO₂e per m, m², m³, unit atau kg. Konversi ke kg memerlukan volume, massa jenis dalam kg/m³ dan bukti `densitySource`. Pisahkan produk berlapis dan periksa kesetaraan metode sebelum menjumlahkan.
- **Energi** memakai konsumsi kWh selama satu tahun penuh dibagi luas lantai acuan dalam m² untuk batas layanan yang sama. Tetapkan `site` atau `source`, sumber energi dan bukti luas. Pilih `modelled` untuk hasil simulasi atau `measured` untuk pengukuran yang berakhir paling lambat pada tanggal data.

### [7D · Operasi dan pemeliharaan](../skills/bim-7d-data-proyek/SKILL.md)

Rujuk kebutuhan informasi aset (AIR) pada `assets.air`. Isi satu ID aset unik per elemen, lokasi, penanggung jawab, tugas, interval bulan bulat positif dan sumber manual. Pilih satu mode untuk seluruh register.

- `planning` memakai `plannedStart` untuk menghitung inspeksi berikutnya. Kosongkan kolom pemasangan dan bukti aktual.
- `installed` memakai `installedOn` dan `siteSource`. Lengkapi nomor seri, uji fungsi dan garansi sesuai `requiredAtHandover` (`serial`, `commissioning`, `warranty`). Sertakan tanggal dan bukti servis terakhir jika ada. Saat diperiksa bersama 4D, pemasangan harus berada dalam rentang aktual aktivitas yang sudah mencapai 100%. Jadwal servis dihitung dari servis terakhir, uji fungsi atau pemasangan, sesuai data yang tersedia.

Untuk mengecualikan elemen dari 5D atau 7D, gunakan JSON. Isi `cost.exclusions` atau `assets.exclusions` dengan `elementId`, `reason` dan kunci `source`. Hindari pemetaan ganda pada baris pekerjaan atau aset.

## Tindak lanjuti hasil

Mulai dari `temuan.csv`, lalu telusuri bukti yang digunakan di `sumber.csv`. Baca `laporan.json` untuk status tiap tahap, rincian per baris dan hubungan tiap elemen dengan pekerjaan di `links`. Pilih CSV sesuai tahap yang diperiksa.

| Pemeriksaan | Berkas |
| --- | --- |
| Rencana tim dan master | `tidp.csv`, `tidp-01.csv` dan seterusnya per tim, `midp.csv`, `perubahan-midp.csv` |
| Pemetaan dan progres | `elemen.csv`, `4d-jadwal.csv`, `nilai-progres.csv` saat 4D dan 5D siap |
| Rekonsiliasi dan alokasi biaya | `5d-biaya.csv`, `5d-alokasi.csv` |
| Kinerja dan pemeliharaan | `6d-karbon.csv`, `6d-energi.csv`, `7d-aset.csv` |

Simpan `manifest.json` bersama hasil untuk mencocokkan SHA-256 berkas. Simpan pula versi masukan yang sesuai dengan `input.sha256`. Jika proses penulisan terputus sebelum manifest selesai, buat ulang hasil di folder baru. Batasi akses ke data tarif, kontrak dan aset sesuai aturan proyek, termasuk pada berkas HTML yang memuat salinan data untuk penggunaan luring.

Status `ready_for_review` berarti draf siap diperiksa. Untuk `needs_clarification`, perbaiki sumber atau bukti bersama PIC. Untuk `blocked`, telusuri prasyarat yang tertahan. Uji satu perubahan pada satu salinan latihan, lalu jalankan kembali seluruh paket dengan folder hasil baru.

| Perubahan latihan | Hasil yang perlu ditelusuri |
| --- | --- |
| Ubah revisi acuan MIDP untuk `TIDP-ARS` menjadi `R01`. | `midp_source_mismatch` menahan konsolidasi dan tahap teknis. Cocokkan revisi dengan TIDP tim dan register. |
| Majukan awal A240 ke 24 Oktober 2026. | `planned_fs_conflict` menunjukkan jeda setelah A230 belum terpenuhi. `FM-7D` menunggu `PLN-4D`. |
| Ubah kuantitas BoQ `AR-014` menjadi 22,96 m². | `boq_quantity_mismatch` menandai selisih −1,36 m² terhadap toleransi 0,01 m². Total 5D tertahan. `ENV-6D` menunggu `QS-5D`. Tahap 4D dan 7D tetap dapat ditinjau. |

Setelah koreksi, cocokkan versi keluaran dengan kriteria penerimaan, catat keputusan pemeriksa dan ikuti [alur penyerahan proyek](bim-lifecycle.md). Untuk aset, lanjutkan ke [pemeriksaan serah terima](../skills/bim-serah-terima/SKILL.md) bersama pengelola.
