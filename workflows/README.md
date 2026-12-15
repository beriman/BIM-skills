# Penyerahan BIM v1: rencana sampai siap diserahterimakan

Gunakan [acuan ISO 19650](../references/iso-19650-workflow.md) untuk menentukan tujuan pertukaran, tanggung jawab, kelayakan sumber dan kriteria penerimaan. Pastikan penunjukan proyek menetapkan siapa yang mengotorisasi penyerahan dan siapa yang menerima.

Untuk mengolah [rencana TIDP dan MIDP bersama data 4D–7D](proyek-bim.md), mulai dari register tim, tautkan versi model dan periksa laporan lokal sebelum mengajukan bukti ke alur penyerahan ini.

Jika penyerahan mencakup data fasilitas, ikuti [alur COBie](cobie.md) dari profil 7D ke pemeriksaan tabel dan uji impor penerima.

| Tahap | Masuk → keluar | Gerbang |
|---|---|---|
| Rencana | Kebutuhan informasi → TIDP tim → MIDP terkoordinasi | Identitas, penanggung jawab, tenggat, dan syarat penerimaan cocok. |
| Model | Gambar terbit → rencana pemodelan → paket model dan QA/QC | Revisi, izin, kerangka koordinat dan satuan dipastikan; tidak ada temuan blokir terbuka. |
| Koordinasi | Federasi model → laporan clash → penyelesaian atau draf RFI | Clash memakai revisi model yang sama. Keputusan dan pengecualian harus punya dasar dan pemeriksa. |
| Kuantitas | Model terkoordinasi → takeoff | Cantumkan aturan ukur, pengecualian, sampel pemeriksaan dan revisi sumber. |
| Serah terima | Paket bukti → siap diserahkan | Periksa bukti terdahulu dan hasil COBie bila disyaratkan. Pihak yang berwenang memutuskan penyerahan. |

Pada tahap model, gunakan [alur 2D dan 3D](gambar-2d-3d.md) untuk meninjau posisi dan tebal dinding pada denah, lalu periksa elevasi model. Draf lokal tetap perlu melalui QA dan pemeriksaan sumber yang berlaku sebelum dipakai sebagai bukti penyerahan.

## Batas pemeriksaan

[Alur lintas tim](bim-lifecycle.md) mencakup kebutuhan pemilik, produksi dan operasi aset. Di [manifest penyerahan](bim-delivery.v1.json), daftar skill per tahap menunjuk panduan yang dapat dipakai bila relevan. Evaluator menguji data dan bukti yang diterimanya sesuai kontrak di bawah. Aplikasi pemodelan, pengujian IDS, pemeriksaan lapangan, commissioning, persetujuan dan transaksi CDE dilakukan terpisah.

## Pakai dengan LLM atau harness sendiri

Di chat, berikan manifest, skill, persyaratan dan bukti yang boleh diakses untuk tujuan ini. Tandai bagian yang tidak dapat diperiksa. Di aplikasi, panggil `evaluateDelivery(input, host)` dari [evaluator](../src/delivery-workflow.mjs). Jalankan `node examples/bim-delivery.synthetic.mjs` untuk mencoba [contoh penyerahan dengan profil](../examples/bim-delivery.synthetic.mjs).

- Host memasok `informationProfile` dan callback sinkron `canRead`, `readAuthorizedMetadata` serta `independentlyReviewed`. Cek hak akses, revisi, metadata Published, klasifikasi dan kode penggunaan terhadap `input.purpose`. Profil atau callback yang tidak sah menahan pemeriksaan. Adaptor lama tanpa profil ditandai `legacy` pada hasil siap serah.
- Dalam mode `profiled`, isi `plan.requirements`, `plan.bep`, `plan.tidpSources` dan `plan.midpSource` dengan referensi EIR, BEP, daftar TIDP dan MIDP yang sesuai. Setiap referensi membawa ID dan revisi. Cantumkan semuanya, beserta model dan laporan, pada `handoff.sources`. Catat penerima dan milestone.
- `independentlyReviewed({kind, projectId, purpose, informationManagement, refs, record})` memeriksa bukti keputusan independen pada isi, versi dan profil yang sama. Contoh mengikat keputusan ke rencana, QA model, penyelesaian isu, laporan clash, kuantitas dan serah terima. Jika isi berubah, keputusan lama tidak cukup.
- Status `blocked` dan `needs_human_review` menunjukkan kendala dan pemeriksaan yang masih diperlukan. Status `ready_for_handoff` hanya menyatakan kesiapan menurut bukti yang diperiksa. Evaluator tidak mengirim paket, menerbitkan RFI, menjalankan aplikasi BIM atau menerima hasil mewakili pemberi tugas.

Untuk keputusan di luar contoh, ikuti persyaratan kontrak, standar informasi dan alur CDE proyek.
