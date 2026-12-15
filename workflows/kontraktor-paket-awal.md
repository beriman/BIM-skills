# Workflow paket awal dari sisi kontraktor

Mulai dari [katalog skill dalam urutan kerja](../skills/README.md). [Manifest rute](kontraktor-paket-awal.v1.json) menautkan setiap tahap ke skill dan prasyaratnya. Semua rute memakai Tahap 0 dan [acuan ISO 19650](../references/iso-19650-workflow.md).

Untuk mengolah banyak tim dan elemen dengan Excel atau JSON, lanjutkan ke [TIDP, MIDP dan 4D–7D](proyek-bim.md). Contoh kontraktor di bawah menguji kewenangan melalui host sintetis pada paket P1. Perintah `proyek` memakai metadata yang dinyatakan dalam berkas lokal dan membatasi kesimpulan pada kesiapan draf.

## Jalankan contoh sintetis

```sh
node examples/contractor-package.mjs
node examples/contractor-package.mjs wrong-revision
node examples/contractor-package.mjs wrong-suitability --stage 2D
node examples/contractor-package.mjs boq-mismatch
node examples/contractor-package.mjs spec-conflict
node examples/contractor-package.mjs incomplete-tidp
node examples/contractor-package.mjs midp-mismatch
node examples/contractor-package.mjs missing-prerequisite
node --test
```

Untuk berlatih bertahap, tambahkan `--stage` dan pilih `TIDP`, `MIDP`, `2D`, `3D`, `4D`, `5D`, `6D`, atau `7D`. CLI juga akan menjalankan prasyarat tahap yang dipilih. Argumen skenario tetap opsional.

```sh
node examples/contractor-package.mjs --stage TIDP
node examples/contractor-package.mjs --stage MIDP
node examples/contractor-package.mjs 2d-only --out ./denah-p1
node examples/contractor-package.mjs --stage 3D --out ./model-p1
node examples/contractor-package.mjs --stage 5D boq-mismatch
```

Skenario `2d-only` memakai bukti lantai dari denah dan tidak memerlukan potongan atau tampak. Pilih `--stage 2D` untuk memeriksa denah saja pada paket lengkap. Opsi `--out` mengekspor [berkas lokal](gambar-2d-3d.md) bila laporan siap ditinjau dan mencakup 2D atau 3D. Tanpa opsi ini, CLI hanya menampilkan laporan.

Contoh menghasilkan JSON di stdout. Kode keluar 0 berarti semua rute yang diminta siap untuk review. Kode keluar 1 menandai kasus yang perlu klarifikasi atau kegagalan ekspor. Pada kasus lengkap, usulan P1 pada Lantai 02 berdimensi 3.200 × 2.700 × 100 mm, terhubung ke WBS `L02.PARTISI` / aktivitas `A220` pada baseline `BL-L2-R02`. Kuantitas 8,64 m² dipetakan ke `AR-014`. Estimasi Rp2.160.000 memakai rate internal tertanggal 2 Oktober 2026, dengan nilai item kontrak sintetis Rp1.900.000 dicatat terpisah. Profil **contoh** memakai 6D untuk kinerja/keberlanjutan dan 7D untuk operasi/serah terima. Untuk proyek lain, isi tujuan dan atribut berdasarkan kebutuhan proyek yang berlaku. Semua pihak, isi kontrak, tanggal dan nilai pada contoh bersifat sintetis.

## Pengelolaan informasi

Host tepercaya memuat `informationProfile` dari standar informasi proyek yang berlaku. Profil menyebut ID, revisi, proyek dan pasangan keadaan CDE dengan kode penggunaan per tujuan. Metadata tiap sumber memuat `classification`, `suitabilityCode`, `informationState` dan `currentForPurpose`. Lihat [contoh profil dan kontrak integrasi](../references/iso-19650-workflow.md#kontrak-integrasi). Jika profil diberikan tetapi tidak berlaku, proses berhenti sebelum memuat register dan memori privat. Tanpa properti profil, host lama tetap ditandai `legacy`.

Dalam mode `profiled`, setiap rekaman 2D/3D memerlukan `containerId` yang diverifikasi host. Gunakan ID terpisah untuk denah dan model dari elemen yang sama. Jika TIDP siap dalam evaluasi ini, evaluator juga mencocokkan ID dengan baris TIDP. Rute satu tahap tetap dapat ditinjau terpisah tanpa menyatakan rencana penyerahan telah diperiksa. Pada paket lengkap, lihat hubungan `ARS-P1-DRW` dan `ARS-P1-MDL` dengan TIDP tim ARS dan baseline MIDP di `geometri.json`.

## Pemakaian dari host

- Panggil `evaluateContractorWorkflow(input, host)` dari [evaluator](../src/contractor-workflow.mjs). Bentuk input ada pada [fixture](../examples/contractor-package.mjs). Isi `context` dengan `projectId`, `scopeId` dan `purpose`. `requestedStages` opsional dan secara default mencakup TIDP, MIDP dan 3D–7D. Rute 2D ikut diperiksa jika ada `deliverables["2D"]` sehingga paket lama tetap dapat dipakai. Meminta MIDP menyertakan evaluasi TIDP. Meminta salah satu dari 4D sampai 7D menyertakan evaluasi 3D.
- `documents` mengelompokkan referensi `{projectId, id, revision, locator}` sesuai kategori register. `authorizeContext` dan `readAuthorizedMetadata` diimplementasikan host. Host hanya mengembalikan metadata dokumen yang boleh dibaca dalam konteks tersebut. `currentForPurpose` berasal dari pemeriksaan peruntukan, revisi berlaku, dan status/suitability pada register otoritatif. Metadata yang dikembalikan meliputi kategori, tujuan, status, state CDE, tanggal terbit (`issuedOn`), tanggal diterima jika tersedia (`receivedOn`), asal dan pihak yang berwenang. Kategori awal yang diperlukan untuk rute tertentu dilaporkan bersama entri yang tidak cocok atau belum lengkap.
- `verifyRecord` memeriksa seluruh isi rekaman terhadap bukti yang diizinkan untuk rute dan tujuan, termasuk ID elemen, penanggung jawab, tanggal, nilai ternormalisasi, lokasi bukti, serta kelengkapan cakupan pemeriksaan. Untuk `specification-review`, host memeriksa bahwa daftar perbandingan mencakup pemeriksaan RKS/gambar yang diwajibkan untuk area tersebut. Untuk `specification-comparison`, host juga memeriksa setiap pasangan supaya konflik yang didukung bisa dilaporkan meski peninjauan paket belum lengkap. Untuk `contract-precedence`, host memeriksa pasal, cakupan dan addendum terkini. Untuk `definition-6D` dan `definition-7D`, host memeriksa arti dan daftar atribut berdasarkan kebutuhan proyek. Draf RFI dirakit dari konflik yang terverifikasi dan tetap berupa keluaran lokal.
- `evidenceSupports` memeriksa fakta dan dasar pengambilan keputusan Tahap 0. `loadPrivateDraft` dan `appendPrivateDraft` opsional. Host yang memasangnya menangani kontrol akses dan versi draf dengan kunci proyek + area/paket + tujuan. Contoh memakai memori proses. Tanpa adapter penyimpanan, hasil menunjukkan draf belum disimpan.
- Untuk 2D, host memverifikasi ID partisi dan sumber denah, detail dan RKS beserta bukti lingkup Tahap 0. Untuk 3D tambahkan potongan dan tampak. Jika kedua rute dipilih dan siap, evaluator membandingkan ID, grid, tipe, tebal dan ujung sumbu dalam mm pada lantai yang sama. Arah sumbu boleh terbalik. Jika hasilnya berbeda, `drawing_model_geometry_mismatch` menahan kedua usulan dan tahap turunan 3D.
- Pilot memeriksa TIDP/MIDP dengan dependensi yang dicantumkan sebelum pekerjaan turunannya, 2D dan 3D satu partisi lurus dengan gambar Published yang berlaku, urutan 4D finish-to-start memakai tanggal, dan 5D luas kotor satu sisi `gross_wall_area` dalam m² dengan toleransi eksplisit. Untuk penggunaan lebih luas, ikuti aturan ukur, QA, jenis hubungan jadwal, format dan alur persetujuan proyek sesuai SOP. Pengujian mencakup rekaman yang telah ditranskripsi dan adapter sintetis. Revit, Navisworks, impor IFC ke aplikasi proyek, validasi IDS, penyimpanan persisten dan integrasi CDE produksi belum diuji.

## Landasan informasi dan keputusan proyek

Ikuti [panduan ISO 19650](../references/iso-19650-workflow.md), perjanjian serta addendum proyek untuk menetapkan kewenangan, urutan dokumen dan proses klarifikasi. Pilih format pertukaran sesuai kebutuhan penerima. [Standar buildingSMART](https://www.buildingsmart.org/standards/) mencakup IFC untuk pertukaran model, BCF untuk isu koordinasi dan IDS untuk menyatakan kebutuhan informasi yang dapat diuji pada IFC. Draf RFI mengikuti proses kontrak hingga diterbitkan oleh pihak berwenang.
