# COBie dari register aset ke uji impor

Gunakan [skill COBie](../skills/bim-cobie/SKILL.md) untuk menyusun data pertukaran fasilitas atau memeriksa paket yang diterima. Pilih versi berdasarkan templat penerima, kebutuhan informasi aset (AIR) dan persyaratan pertukaran (EIR). Paket ini menyediakan contoh **COBie V3 Release 1** dan pemeriksaan relasi terbatas untuk **COBie 2.4**.

## Coba dua unit pendingin

Jalankan dari akar repositori atau folder hasil ekstraksi skill lengkap. Gunakan Node.js 22+ dan folder baru atau kosong untuk setiap keluaran. Perintah pertama menyusun tabel V3 dari [proyek latihan](../examples/proyek-aset.json). Perintah kedua membacanya kembali dan memeriksa kesesuaian dengan proyek.

```sh
node scripts/bim.mjs cobie examples/proyek-aset.json --out hasil-cobie
node scripts/bim.mjs cobie hasil-cobie/tabel --proyek examples/proyek-aset.json --out cek-cobie
```

Buka **`cek-cobie/ringkasan.html`**. Pilih `FCU-01` lalu pilih `HVAC-01` untuk menampilkan kedua unit. Pilih `R-102` pada `FCU-02` untuk memusatkan pemeriksaan pada satu ruang. Tombol dokumen menyaring aset yang mengacu ke dokumen itu. Laporan bekerja luring dan tidak membuka tautan berkas sumber.

![Penelusuran unit FCU-01, garansi, waktu servis, ruang, sistem dan dokumen](../examples/preview/tinjauan-cobie.png)

| Unit pada 30 April 2026 | Lokasi dan elemen | Garansi unit | Jadwal inspeksi |
| --- | --- | --- | --- |
| FCU-01 | R-101, U01 | Berakhir 15 Desember 2025 | 15 April 2026, lewat jadwal |
| FCU-02 | R-102, U02 | Berlaku sampai 15 Desember 2026 | 30 April 2026, jatuh tempo pada tanggal data |

Kedua unit bertipe `FCU-05`. Garansi dasar pada `Type` adalah 12 bulan. Bukti `GAR-FCU` mencatat perpanjangan untuk unit kedua. Bandingkan baris `WarrantyEndDate` pada Attribute per komponen sebelum menyimpulkan masa berlaku. Lima sumber dokumen yang dipakai bersama menghasilkan sepuluh tautan. Nama berkas dan semua data contoh bersifat fiktif. Berkas PDF yang dirujuk tidak disertakan.

## Periksa buku yang diterima

Untuk XLSX sediakan Python 3.10+ dengan pustaka standar. Gunakan `python3` pada Linux atau macOS dan peluncur `py -3` pada Windows. Coba [buku latihan 19 lembar](../templates/COBie-V3.xlsx) dengan cara berikut.

```sh
node scripts/bim.mjs cobie templates/COBie-V3.xlsx
node scripts/bim.mjs cobie templates/COBie-V3.xlsx --proyek examples/proyek-aset.json --out cek-excel
```

- Tanpa `--proyek`, alat memeriksa struktur tabel, kunci, rujukan, tipe nilai, satuan dan pilihan yang dicantumkan. Pembaca menjaga nomor baris meskipun ada baris kosong. Nilai yang memerlukan bukti lapangan tetap harus diverifikasi.
- Dengan `--proyek`, alat membuat acuan V3 dari register terpasang lalu membandingkan rekaman menurut kunci bisnis. Pengurutan baris atau urutan anggota daftar tidak mengubah hasil. Alat memeriksa nilai yang digunakan terhadap `PickList` kiriman. Isi daftar pilihan yang tidak terpakai tidak dibandingkan satu per satu dengan proyek.
- Untuk versi lama yang telah dikonfirmasi, gunakan `node scripts/bim.mjs cobie kiriman-lama.xlsx --versi 2.4 --out cek-lama`. Keberadaan `Contact` atau `Floor` menjadi petunjuk awal. Bila versi belum dinyatakan, periksa penunjukan dan templat penerima sebelum memakai opsi itu.
- Sediakan salinan dengan nilai tetap. Pembaca menolak formula sel, makro, kalender 1904 dan relasi eksternal. Pertahankan sumber asli di lokasi yang diizinkan. Gunakan tanggal ISO seperti `2026-04-30` atau sel tanggal Excel. Pada `ExportDateTime`, `StartDate` dan `EndDate`, waktu juga dapat dicantumkan, misalnya `2026-04-30T13:00:00+07:00`.
- Untuk CSV gunakan satu berkas UTF-8 per tabel, dengan nama persis seperti `Component.csv`. Pemisah dapat berupa koma atau titik koma. Gunakan tanda kutip untuk nilai yang memuat pemisah. Impor ID, nomor seri, kode pos dan telepon sebagai teks. Awalan apostrof melindungi teks mirip formula dalam hasil CSV. Alat membacanya kembali saat pemeriksaan.
- Batas lokal per paket tabel adalah 16 MiB, 10.000 baris data per lembar, 64 kolom dan 500.000 sel. Gunakan satu fasilitas per pertukaran. Untuk paket besar, sepakati pembagian lingkup yang mempertahankan rujukan antartabel.

### Uji kesalahan yang sering terlewat

Pada **salinan** buku latihan, ubah satu nilai, simpan dan jalankan pemeriksaan dengan `--proyek`. Pulihkan nilai sebelum mencoba kasus berikut.

| Perubahan | Hasil yang perlu ditelusuri |
| --- | --- |
| `Component!H3` menjadi `R-999` | Ruang tidak ditemukan di `Space` dan berbeda dengan sumber 7D. |
| `Component!H3` menjadi `R-101` | Ruang ada. Hanya perbandingan proyek yang menemukan penempatan unit yang keliru. |
| `Component!E3` menjadi `SIM-FCU-999` | Nomor seri berbeda dari bukti 7D. Cocokkan tag dengan foto pelat unit. |
| `Event!E2` menjadi `PM-FCU-02` | Pekerjaan mengacu ke unit lain. Periksa kunci dan penerima jadwal sebelum impor. |
| Hapus satu rekaman `Document` | Kunci yang hilang muncul sebagai `project_row_missing`. Periksa akses ke berkas dan hubungan dengan unit. |

## Siapkan profil proyek

Mulai dengan [panduan TIDP, MIDP dan 4D–7D](proyek-bim.md). Gunakan data JSON proyek versi 1 dengan bagian `cobie` seperti pada [contoh fasilitas](../examples/proyek-aset.json). Format JSON ini adalah masukan aplikasi. Format pertukaran JSON COBie asli, migrasi otomatis antarversi dan ekstraksi langsung dari model IFC atau RVT berada di luar cakupan perintah ini.

1. Pastikan tujuan, izin penggunaan, sumber, bukti QA model, TIDP, MIDP, pemasangan 4D dan aset 7D sesuai. Gunakan `assets.mode = "installed"`. Isi AIR, cakupan `requiredAtHandover`, bukti pemasangan, pengecualian dan identitas setiap unit. Untuk model yang berasal dari ekspor 3D paket ini, sertakan `--model folder-ekspor`. Perintah `proyek` tetap dipakai untuk tinjauan lengkap 5D dan 6D.
2. Isi `cobie.version` dengan 3 dan `release` dengan 1. Hubungkan `containerId` ke kontainer 7D yang menggunakan format `COBie V3 XLSX` atau `COBie V3 Release 1 XLSX`. Cocokkan `modelId` dan `modelRevision` dengan model. Tautkan `metadataSource` dan `metadataRevision` ke sumber profil yang berlaku. Tanggal target, pemeriksa, milestone dan baseline dibaca dari rencana.
3. Lengkapi `instruction` dengan versi IFC, wilayah, waktu ekspor, perusahaan, satuan, dasar pengukuran luas, sistem koordinat dan klasifikasi. Isi daftar kategori lokal dan mata uang di `lists`. Pertahankan kosakata yang sudah ditetapkan oleh templat. Gunakan `tables` untuk data acuan pada tabel di bawah.
4. Untuk setiap unit, berikan satu entri `bindings` dengan pasangan `assetId` dan `elementId`, ID AIM `assetIdentifier`, tag `tagNumber`, langkah `taskNumber`, kategori `jobCategory`, durasi `durationMinutes`, perusahaan `company` dan sumber daya `resource`. Profil contoh memakai satu pekerjaan berkala per unit dan tag serta ID AIM unik. Pastikan asumsi ini sesuai dengan kebutuhan pengelola.
5. Isi `documents` per kunci bukti yang digunakan. Cantumkan `source`, `revision`, `category`, `stage`, `path` dan `file`. Bila diperlukan tambahkan `reference` untuk referensi produk. Tautan dirakit dari deklarasi sumber. Isi dokumen, izin akses, validitas tanda tangan dan ketersediaannya setelah impor memerlukan uji sendiri.

### Peta lembar V3

| Lembar | Sumber dan pemeriksaan |
| --- | --- |
| Instruction, PickList | Parameter di A1–B22 pada Instruction. Judul, edisi, rilis dan milestone diisi dari profil dan MIDP. Pilihan mengikuti templat dan daftar proyek. |
| Company, Facility | Perusahaan penyusun, produsen dan pelaksana harus dapat dirujuk. Gunakan satu fasilitas dan periksa koordinat terhadap datum. |
| Level, SpaceType, Space, Zone | Isi tingkat, jenis ruang dan ruang. Kaitkan zona bila diperlukan. Pastikan `SpaceType.Name` dan `Level.Name` pada Space mengacu ke nama yang tersedia. |
| Type, Component, System | Tipe dan sistem berasal dari `tables`. Komponen berasal dari 7D. Bedakan `Name`, `TagNumber`, `AssetIdentifier`, `ExtIdentifier` dan `SerialNumber`. Pada contoh, `ExtIdentifier` adalah ID elemen register. Pertahankan GUID IFC dari sumber bila disyaratkan. |
| Resource, Job, Event, Package | Isi Resource dan, jika diminta, Package di `tables`. Tugas 7D menjadi Job dengan interval bulan. Tanggal servis berikutnya menjadi Event terencana. Paket dan riwayat penyelesaian perlu bukti tersendiri. |
| Document, Attribute | Hubungkan manual, bukti lapangan, hasil uji, garansi dan servis ke tiap unit. `WarrantyEndDate`, `CommissionedOn` dan `LastServiceOn` adalah nama atribut profil contoh yang perlu dipetakan oleh penerima. |
| Risk, Coordinate | Isi pada `tables` sesuai AIR. Periksa pemilik risiko, referensi objek, satuan, titik acuan dan rotasi. |

Pada profil ini sembilan lembar inti adalah Instruction, Company, Facility, Level, SpaceType, Space, Type, Component dan PickList. Kebutuhan pada lembar lain mengikuti perjanjian. Setiap tabel selain Instruction memakai baris pertama untuk judul kolom. Pertahankan nama dan urutan standar untuk kompatibilitas. Gunakan `n/a` untuk teks yang tidak berlaku. Nol pada kolom pengukuran opsional dapat menjadi penanda nilai tidak berlaku. Konfirmasikan artinya sebelum menjumlahkan kuantitas atau biaya.

Kunci umumnya `Name`. Pada Job, Document, Attribute dan Coordinate gunakan gabungan `Name`, `Table` dan `Table.Name`. Pada Event gunakan `Name` dan `Job.Name`. Jangan menggabungkan dokumen yang punya nama sama pada dua unit. Daftar seperti `System.Component.Name` memakai koma. Periksa kapitalisasi, duplikasi dan rujukan melingkar.

### Perbedaan dengan COBie 2.4

| Tujuan | Profil V3 | Profil lama 2.4 |
| --- | --- | --- |
| Organisasi atau kontak | Company dan kunci Name | Contact dan kunci Email |
| Tingkat dan ruang | Level, SpaceType, Space dengan `Level.Name` | Floor dan Space dengan `FloorName` |
| Tipe dan lokasi pada Component | `Type.Name`, `Space.Name` | `TypeName`, `Space` |
| Anggota sistem | `Component.Name` | `ComponentNames` |
| Target dokumen | `Table`, `Table.Name` | `SheetName`, `RowName` |

Pemeriksaan 2.4 mengharapkan Contact, Facility, Floor, Space, Type dan Component. Alat memeriksa kunci, hubungan utama, `CreatedBy` jika ada, anggota Zone dan System serta sasaran Document, Attribute dan Coordinate bila disertakan. Hasilnya hanya laporan pemeriksaan terbatas. Gunakan pemeriksa yang disyaratkan penerima untuk kelengkapan kolom dan aturan 2.4. Pisahkan berkas 2.4 dari V3.

## Cocokkan hasil uji impor fasilitas

Setelah operator mengimpor ke lingkungan uji CMMS atau CAFM, ekspor kembali datanya. Petakan ekspor tersebut ke 15 judul kolom dalam `aset.csv`. Isi dari **hasil sistem penerima** agar kehilangan data dapat ditemukan. Simpan berkas asli, cara pemetaan, versi dan log impor terpisah sebagai bukti.

- `Aset` adalah `Component.Name`, kunci pembanding per baris. `ID aset` memuat `AssetIdentifier` (ID AIM pada contoh), `Tag` memuat `TagNumber` dan `Elemen` memuat `ExtIdentifier`.
- Salin semua judul kolom, pertahankan teks dan nol di depan, dan kosongkan sel tanpa nilai. Gunakan tanggal ISO. Bila ada beberapa nama di Sistem, Pekerjaan atau Dokumen, gunakan pemisah spasi, garis tegak, spasi (` | `). Urutan anggota boleh berubah.
- Gunakan CSV UTF-8 di luar folder tabel. Jalankan setelah pemeriksaan acuan V3 selesai. Tambahkan `--proyek` bila sumber 7D tersedia.

```sh
node scripts/bim.mjs cobie hasil-cobie/tabel --hasil-impor examples/hasil-impor-fm.csv --out cek-impor
```

[Simulasi hasil impor](../examples/hasil-impor-fm.csv) ini **sengaja menghasilkan kode 1**. Ada dua unit pada kedua sisi, tetapi hanya satu yang cocok. Pada baris 3, ruang `FCU-02` berubah dari `R-102` ke `R-101` dan dokumen `WO-FCU` hilang. Buka `cek-impor/temuan.csv` dan lihat `importCheck` di laporan. Alat juga mendeteksi ID ganda, unit hilang dan unit tambahan. Periksa penyebab di sistem uji, lakukan impor ulang dengan izin yang sesuai, lalu bandingkan ekspor baru.

Pemeriksaan lokal hanya mencocokkan nilai pada 15 kolom yang dipetakan. Isinya tidak membuktikan bahwa impor dijalankan atau disetujui. Tetap verifikasi atribut lain yang diminta AIR, hubungan ke sistem, isi berkas, izin akses dan log aplikasi penerima.

## Hasil dan persetujuan

| Hasil | Cara memakai |
| --- | --- |
| `ringkasan.html`, `aset.csv` | Telusuri nomor seri, lokasi, dokumen, garansi dan jadwal. Pada paket dengan temuan, gunakan data ini untuk diagnosis. |
| `temuan.csv`, `laporan.json` | Cari lembar, baris, kolom dan kode. Saat tersedia, telusuri sumber, rencana penyerahan, versi model dan pengecualian. |
| `tabel/` | Sembilan belas tabel CSV untuk pemeriksaan dan pemetaan lokal. Format resmi penyerahan mengikuti permintaan penerima. |
| `COBie-V3.xlsx` | Tambahkan `--xlsx` bersama `--out` pada host dengan runtime spreadsheet Codex. Alat menyusun buku baru dari nilai yang diperiksa. Gaya, makro, komentar dan tata letak khusus sumber tidak disalin. |
| `manifest.json` | Cocokkan SHA-256 sumber dan setiap hasil. Manifest ditulis terakhir. |

Tanpa `--out` perintah hanya menampilkan hasil. Tambahkan `--json` paling akhir untuk integrasi. Kode keluar 0 berarti siap ditinjau untuk lingkup yang dipilih, 1 menunjukkan temuan, dan 2 berarti argumen atau pembacaan/penulisan gagal. Tabel dan buku baru hanya dihasilkan untuk V3 tanpa temuan. Untuk memulai paket register lintas tim gunakan `node scripts/bim.mjs mulai cobie --out register-cobie`.

Sebelum serah terima, uji impor di lingkungan pengelola fasilitas (CMMS atau CAFM). Bandingkan hitungan aset **dan** kunci per unit. Buka manual sebagai penerima. Periksa penempatan unit pada ruang, garansi, jadwal dan pengecualian setelah impor. Rekam identitas versi, hasil, baris tertolak, penanggung jawab koreksi dan penerimaan. Ikuti [alur ISO 19650](../references/iso-19650-workflow.md) untuk otorisasi dan pembaruan model informasi aset (AIM). Pemeriksaan lokal tidak mengubah CDE atau AIM dan tidak memberikan sertifikasi.

## Acuan

- National Institute of Building Sciences, [COBie V3](https://nibs.org/nbims/v3/cobie/), [struktur](https://nibs.org/nbims/v3/cobie/4-1/), [tabel](https://nibs.org/nbims/v3/cobie/4-2/) dan [kolom](https://nibs.org/nbims/v3/cobie/4-3/).
- NIBS, [perubahan dari COBie 2.4](https://nibs.org/nbims/v3/cobie/7/) dan [sumber daya COBie](https://nibs.org/nbims/v3/cobie/5/). Buku latihan di repositori ini dibuat dari data sintetis dan memakai nama lembar serta kolom untuk interoperabilitas.
