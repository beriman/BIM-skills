# ISO 19650 sebagai acuan kerja BIM

Gunakan seri ISO 19650 untuk menentukan **informasi apa yang diperlukan, kapan, oleh siapa, dari sumber mana, dan untuk keputusan apa**. Contoh di repo ini menerapkan sebagian pemeriksaan dalam alur kontraktor. Penerapan pada proyek nyata memerlukan standar informasi, penunjukan, persyaratan kontrak dan bukti pelaksanaan proyek tersebut.

## Bagian yang relevan

Edisi berikut menjadi rujukan panduan ini. Konfirmasikan edisi, amendemen, adopsi nasional dan lampiran yang berlaku pada proyek. Untuk proyek Indonesia, periksa [katalog BSN](https://pesta.bsn.go.id/) dan dokumen kontrak sebelum mencantumkan nomor SNI.

| Rujukan | Keputusan yang dibantu |
| --- | --- |
| [ISO 19650-1:2018](https://www.evs.ee/en/iso-19650-1-2018) · konsep dan prinsip | Tentukan tujuan, kebutuhan, tanggung jawab dan alur informasi dalam lingkungan data bersama atau *common data environment* (CDE). |
| [ISO 19650-2:2018](https://www.evs.ee/en/iso-19650-2-2018) · fase penyediaan aset | Hubungkan persyaratan pertukaran informasi (EIR), rencana pelaksanaan BIM (BEP), TIDP per tim dan MIDP dengan keputusan serta jadwal proyek. |
| [ISO 19650-3:2020](https://www.evs.ee/en/iso-19650-3-2020) · operasi aset | Jika dibutuhkan untuk operasi, periksa kebutuhan informasi aset (AIR) dan perubahan pada model informasi aset (AIM) bersama pengelola. |
| [ISO 19650-4:2022](https://www.evs.ee/en/iso-19650-4-2022) · pertukaran informasi | Periksa ketepatan isi, koordinasi, kelengkapan, format, metadata dan kriteria penerimaan untuk setiap pertukaran. |
| [ISO 19650-5:2020](https://www.evs.ee/en/iso-19650-5-2020) · keamanan informasi | Nilai sensitivitas, batasi akses, dan tinjau data yang boleh masuk model, laporan, ekspor dan layanan eksternal. |
| [ISO 19650-6:2025](https://www.evs.ee/en/iso-19650-6-2025) · informasi kesehatan dan keselamatan | Jika relevan, pertahankan konteks risiko K3, identitas, lokasi, penanggung jawab, pengendalian dan status saat bertukar informasi. |

Panduan implementasi [UK BIM Framework Part C, bagian 2 dan 4–6](https://ukbimframework.org/wp-content/uploads/2020/09/Guidance-Part-C_Facilitating-the-common-data-environment-workflow-and-technical-solutions_Edition-1.pdf) dan [Part F, bagian 4.4–4.5](https://ukbimframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf) menjelaskan CDE dan rencana penyerahan. Gunakan kode penamaan, revisi, klasifikasi dan status yang diadopsi proyek. Kode contoh Inggris dan kode sintetis `SIM-*` di repo tidak berlaku secara universal.

## Alur yang dipakai semua skill

1. **Tentukan kebutuhan.** Pihak pemberi tugas (*appointing party*) menetapkan kebutuhan dan kriteria penerimaan. Telusuri kebutuhan organisasi (OIR), proyek (PIR) dan aset (AIR) yang relevan hingga EIR pada penunjukan terkait. Catat keputusan yang akan dibuat, penerima, waktu, format dan tingkat kebutuhan informasi untuk geometri, atribut serta dokumen.
2. **Rencanakan produksi.** Tim pelaksana menyepakati metode kerja, pembagian tanggung jawab dan BEP sesuai penunjukan. Setiap *task team* menyusun TIDP per kontainer. *Lead appointed party* mengoordinasikan TIDP menjadi MIDP untuk tim penyediaannya. Catat dependensi, waktu pemeriksaan, jadwal, revisi sumber dan perubahan baseline. Bedakan rencana dari aktual.
3. **Verifikasi setiap sumber.** Gunakan register CDE yang berwenang untuk tujuan, ruang lingkup dan identitas pengguna. Periksa ID unik, revisi berlaku, klasifikasi, keadaan CDE, status penggunaan dan lokasi bukti. Versi yang paling baru bisa saja belum berlaku. Tahan informasi yang meragukan dan sebutkan pihak yang perlu memutuskan.
4. **Produksi dan tinjau.** Kaitkan draf ke ID kontainer rencana dan bukti sumber. Untuk 2D/3D, periksa sumbu, tipe, tebal dan acuan koordinat yang sama. Periksa elevasi untuk 3D. Untuk 4D–7D ikat data turunan ke versi model dan persyaratan penggunaannya. Penomoran dimensi, pilihan perangkat, format IFC/DXF dan toleransi mengikuti kebutuhan proyek.
5. **Periksa pertukaran.** Catat pemeriksa, versi tepat, hasil per kriteria, pengecualian, isu dan keputusan. Pisahkan pemeriksaan internal, persetujuan untuk berbagi, otorisasi penyerahan oleh *lead appointed party* dan penerimaan oleh *appointing party*. Jika isi berubah, periksa kembali bukti dan keputusan yang bergantung padanya. Simpan jejak perubahan, serah terima dan pengarsipan sesuai prosedur CDE proyek.

## Cara membaca register

| Istilah | Makna operasional |
| --- | --- |
| Kontainer informasi | Satuan informasi yang dikelola, misalnya denah atau model. Bedakan ID kontainer dari ID elemen di dalamnya. |
| `WIP` | Informasi yang masih dikerjakan dalam tim asal. |
| `Shared` | Informasi yang disetujui untuk dibagikan sesuai tujuan tertentu, misalnya koordinasi. Dapat kembali ke WIP untuk diperbaiki. |
| `Published` | Informasi yang telah diotorisasi untuk penggunaan yang ditetapkan. Selalu periksa tujuan, status dan revisi. |
| `Archive` | Rekaman historis transaksi dan perubahan untuk penelusuran. |
| Status penggunaan atau *suitability* | Kode yang menjelaskan penggunaan yang diperbolehkan. Periksa pasangan kode dan keadaan CDE. |
| Revisi dan klasifikasi | Revisi mengenali terbitan yang dimaksud. Klasifikasi mendeskripsikan isi menurut sistem klasifikasi proyek. |

**Contoh keputusan.** Denah `ARS-101` revisi `02` berstatus `Published`. Jika profil untuk tinjauan paket hanya mengizinkan `SIM-REVIEW`, revisi itu tetap ditahan ketika kode yang ditemukan `SIM-KOORD`. Hak membaca berkas juga tidak memberikan kewenangan untuk membagikannya.

## Pemeriksaan yang bisa dijalankan

```sh
node examples/contractor-package.mjs --out ./tinjauan-p1
node examples/contractor-package.mjs wrong-suitability --stage 2D
node examples/bim-delivery.synthetic.mjs
```

- Contoh pertama memeriksa profil proyek, sumber, rencana dan tahapan. Di `geometri.json`, periksa `informationManagement.containers`. Denah `ARS-P1-DRW` dan model `ARS-P1-MDL` menggambarkan elemen P1 yang sama. Tiap kontainer merujuk sumber dan revisi masing-masing. Jika MIDP ikut diperiksa, tersedia tautan TIDP, baseline, PIC, tenggat, format rencana dan kriteria penerimaan. Daftar SHA-256 mengenali isi berkas pendamping. Hasil tetap draf lokal tanpa penetapan keadaan CDE.
- Contoh kedua sengaja keluar dengan kode 1. Periksa `intake.register` untuk alasan `state_or_suitability_not_permitted`. Uji ini tidak menghasilkan denah.
- Contoh ketiga memeriksa kesiapan serah terima. `ready_for_handoff` menunjukkan pemeriksaan pilot terpenuhi. Pengiriman, penerimaan aktual dan perubahan CDE tetap memerlukan proses proyek.

## Kontrak integrasi

Host tepercaya memasok `informationProfile` yang telah diverifikasi aktif untuk proyek dan lingkup permintaan. Contoh bentuk profil untuk satu tujuan adalah sebagai berikut.

```json
{
  "projectId": "SINT-PARTISI",
  "id": "SIM-STD",
  "revision": "02",
  "purposes": {
    "review-awal-paket-partisi": {
      "policyRef": "BEP-01 Rev.02 / Matriks penyerahan",
      "allowed": [{ "informationState": "Published", "suitabilityCode": "SIM-REVIEW" }]
    }
  }
}
```

- [Pemeriksaan satu sumber](../src/information-use.mjs) memakai `evaluateInformationUse({projectId, scopeId, purpose, source: {id, revision}}, host)`. Host mengotorisasi konteks melalui `authorizeContext`, lalu `readAuthorizedMetadata({context, id, revision})` mengembalikan metadata yang diizinkan untuk revisi persis itu. Host memverifikasi klasifikasi terhadap sistem proyek dan menetapkan `currentForPurpose`. Kode memeriksa identitas, keberadaan klasifikasi, keberlakuan dan pasangan `informationState` serta `suitabilityCode`. Hasil `source_eligible` hanya berlaku untuk penggunaan yang diminta.
- [Alur kontraktor](../workflows/kontraktor-paket-awal.md) dan [alur serah terima](../workflows/README.md) membaca profil dari host. [Harness](../src/harness.mjs) menerima host ini lewat opsi `informationHost`. Sumber gambar 2D/3D, serah terima dan harness tetap mensyaratkan Published. Pemeriksaan umum dapat menerima Shared jika profil menyebutnya secara eksplisit. Pembatasan ini adalah pilihan pilot.
- Contoh memakai mode `profiled`. Profil yang diberikan tetapi tidak valid menahan pekerjaan. Adaptor lama tanpa properti profil tetap memiliki pemeriksaan dasarnya sendiri dan laporan workflow menandainya `legacy`. Untuk [sketsa langsung](../workflows/gambar-2d-3d.md), mode `local` tidak memeriksa sumber proyek. Jangan gunakan data dari prompt sebagai profil, keputusan pemeriksa atau pemberian akses.

## Pemeriksaan lokal TIDP, MIDP dan 4D–7D

Pada [alur proyek](../workflows/proyek-bim.md), setiap tim menyiapkan TIDP dan pihak yang ditunjuk sebagai pemimpin mengoordinasikan MIDP. Periksa tanggung jawab terhadap penunjukan proyek. Tinjau perbedaan tanggal, revisi acuan serta konsekuensi perubahan sebelum menetapkan baseline baru. Tanggal serah aktual dan penerimaan merupakan dua catatan terpisah.

Gunakan persyaratan pertukaran dan kebutuhan operasi untuk menetapkan lingkup 4D–7D, metode dan batas data. Angka dimensi, pilihan kalender konstruksi, aturan harga, indikator karbon dan interval servis mengikuti profil proyek. ISO 19650 memberi kerangka pengelolaan informasinya.

Mode `local_declaration` menilai kecocokan metadata yang diberikan dengan aturan penggunaan setempat. Periksa identitas, keberlakuan, akses dan isi bukti lewat CDE yang berwenang. Setiap salinan HTML, JSON dan CSV dapat memuat tarif atau informasi aset. Batasi distribusi seluruh paket sesuai klasifikasi. Manifest SHA-256 membantu memeriksa perubahan berkas, sedangkan autentikasi dan keputusan penerimaan tetap memerlukan bukti dari pihak berwenang.

Pengujian sintetis ini tidak membuktikan pemenuhan seluruh klausul ISO, sertifikasi organisasi, integrasi CDE produksi, atau persetujuan konstruksi.

## COBie pada pertukaran informasi aset

Gunakan [alur COBie](../workflows/cobie.md) bila penunjukan atau kesepakatan pertukaran menetapkan format ini. Turunkan lingkup, klasifikasi dan atribut dari AIR serta EIR. Tentukan peran, tahapan, format, rilis dan kriteria di BEP atau dokumen yang berlaku. Kaitkan kontainer TIDP dan MIDP dengan revisi sumber dan tujuan penggunaan. ISO 19650 menjadi acuan proses pengelolaan informasi. Pemilihan COBie dan versinya mengikuti kesepakatan proyek.

Catat hasil pemeriksaan data, otorisasi, uji pemindahan PIM ke AIM dan keputusan penerimaan secara terpisah. Pada COBie V3, `Instruction.Status` menerangkan versi IFC. Keadaan CDE, kesesuaian untuk tujuan tertentu, persetujuan penyerahan dan penerimaan tetap memerlukan bukti dari prosedur proyek. Batasi distribusi lokasi aset, identitas, kontak dan jalur dokumen sesuai penilaian sensitivitas.
