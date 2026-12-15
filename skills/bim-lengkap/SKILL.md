---
name: bim-lengkap
description: "Kelola BIM dengan acuan ISO 19650 sejak kebutuhan pemilik sampai operasi aset. Susun TIDP dan MIDP, buat 2D dan 3D, hubungkan jadwal 4D dan biaya 5D dengan kinerja 6D dan aset 7D dari Excel atau JSON. Pilih skill survei, gedung, infrastruktur, IFC/IDS/BCF, COBie, koordinasi, lapangan atau serah terima."
---

# Mulai pekerjaan BIM

Gunakan saat pekerjaan melibatkan beberapa peran atau ketika pengguna belum menyebut skill tertentu. Pilih alur terkecil yang menghasilkan keluaran yang diminta. Baca [acuan ISO 19650](../../references/iso-19650-workflow.md) dan panduan teknis yang relevan saja.

## Tentukan pekerjaan

1. Nyatakan keputusan yang ingin diambil, proyek, area, disiplin, penerima, milestone dan format keluaran. Baca data yang telah diberikan sebelum meminta informasi tambahan.
2. Cari persyaratan dan revisi yang berlaku, tujuan penggunaan dan hak akses. Gunakan [kendali CDE](../bim-cde-revisi/SKILL.md) untuk memisahkan sumber berlaku dari versi yang diganti. Catat ID, revisi dan lokasi bukti untuk setiap keputusan. Lindungi data sensitif.
3. Pilih satu atau beberapa skill dari [katalog](../README.md) atau [13 alur kerja](../../workflows/bim-lifecycle.md). Jalankan bagian yang didukung data dan alat. Untuk pekerjaan proyek, tahan hanya keluaran yang bergantung pada bukti yang kurang. Sebutkan data yang diperlukan, dampak dan penanggung jawab klarifikasi. Untuk latihan, pisahkan data sintetis dari register proyek.

| Kebutuhan | Mulai di sini | Periksa sebelum melanjutkan |
| --- | --- | --- |
| Pemilik, tender, mobilisasi | [Persyaratan](../bim-kebutuhan-informasi/SKILL.md) dan [BEP](../bim-bep-mobilisasi/SKILL.md) | Kebutuhan, pembagian tugas dan rencana penyerahan |
| Tapak, gedung atau jalan | [Koordinat](../bim-survei-koordinat/SKILL.md) dan disiplin terkait | Datum, satuan, batas survei dan antarmuka |
| Denah, model atau lembar | [Panduan 2D/3D](../../workflows/gambar-2d-3d.md) | Konsistensi ID, posisi, tebal dan level |
| Koordinasi dan pertukaran | [IFC](../bim-openbim-ifc/SKILL.md) dan [federasi](../bim-federasi-model/SKILL.md) | Pemetaan objek, versi, posisi dan keterlacakan isu |
| Jadwal, biaya atau kinerja | [4D](../bim-4d-konstruksi/SKILL.md), [kuantitas](../material-quantity-takeoff/SKILL.md) atau [karbon](../bim-karbon-energi/SKILL.md) | Batas ukur, pemetaan, metode dan sumber harga atau faktor |
| Pertukaran COBie | [Skill COBie](../bim-cobie/SKILL.md) dan [panduan tabel](../../workflows/cobie.md) | Versi, AIR, keterkaitan ruang dan tipe aset, bukti O&M serta uji impor |
| Pelaksanaan dan operasi | [Lapangan](../bim-konstruksi-lapangan/SKILL.md), [serah terima](../bim-serah-terima/SKILL.md) atau [aset](../bim-operasi-aset/SKILL.md) | Risiko, bukti terpasang, uji fungsi, penerimaan dan AIR |

## Olah rencana dan data proyek

1. Untuk [TIDP, MIDP dan 4D–7D](../../workflows/proyek-bim.md), petakan kontainer, revisi model, ID elemen, waktu dan kunci bukti dari masukan pengguna. Periksa arti 6D dan 7D pada EIR atau BEP. Gunakan perhitungan contoh bila profil proyek memang memakai karbon dan energi serta pemeliharaan aset.
2. Jalankan `node scripts/bim.mjs proyek <berkas.json|berkas.xlsx> --out <folder-baru>` dari akar paket. Jika pengguna hanya memerlukan satu tahap, tambahkan `--tahap MIDP` atau ID tahap lain. Sebutkan batas pemeriksaan terpisah. Jika data belum tersedia, siapkan salinan [templat proyek](../../templates/Proyek-BIM.xlsx) dan tandai informasi yang masih perlu dikonfirmasi.
3. Untuk draf denah dan model dari dinding lurus, tambahkan `--gambar` pada perintah proyek lengkap. Periksa hasil dengan `node scripts/bim.mjs verifikasi <folder-baru>/gambar`. Gunakan ID elemen yang sama dalam peninjauan 4D–7D.
4. Telusuri `temuan.csv` ke tim dan revisi sumber. Buka `ringkasan.html`, bandingkan progres dan pengukuran menurut ID elemen, lalu periksa subtotal dan dependensi di `laporan.json`. Laporkan selisih beserta satuan dan tanggal data. Pertahankan status draf lokal serta pisahkan data latihan dari hasil proyek.

## Serahkan hasil yang dapat diperiksa

- Buat artefak yang diminta dan isi register sesuai [contoh register](assets/register.csv). Jika tersedia Node.js 22+, dari akar paket jalankan `node scripts/bim.mjs alur` lalu `node scripts/bim.mjs mulai gambar --out ./paket-gambar`. Pilih ID alur sesuai tugas.
- Uji ulang hasil terhadap kriteria penerima. Laporkan apa yang diperiksa, dengan alat apa, temuan per ID, yang belum diuji dan langkah selanjutnya. Tanpa akses ke aplikasi asli, berikan langkah operator dan minta bukti hasil ekspor bila diperlukan.
- Bedakan kesiapan internal, persetujuan berbagi, otorisasi dan penerimaan. Jangan mengubah CDE, model produksi atau menerbitkan instruksi lapangan dari status register. Ikuti wewenang proyek untuk keputusan teknis.

## Kriteria lulus

Setiap hasil dapat dibuka atau ditinjau, memiliki sumber dan revisi yang dapat ditelusuri, pemeriksa serta tindakan berikutnya. Setiap perubahan sumber memicu pemeriksaan ulang pada hasil yang terdampak.

## Kasus uji sintetis

- `SIM-ALUR-01` memiliki denah dan potongan P1 yang konsisten. Selisih elevasi 6100 dan 3400 mm menghasilkan tinggi 2700 mm. Siapkan draf 2D dan 3D untuk ditinjau.
- `SIM-ALUR-02` hanya memiliki denah terukur. Siapkan 2D, tahan model 3D dan minta elevasi terverifikasi kepada tim arsitektur.
