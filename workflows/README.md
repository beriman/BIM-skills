# Penyerahan BIM v1: rencana sampai siap diserahterimakan

| Tahap | Masuk → keluar | Gerbang |
|---|---|---|
| Rencana | Kebutuhan informasi → TIDP tim → MIDP terkoordinasi | Identitas, penanggung jawab, tenggat, dan syarat penerimaan cocok. |
| Model | Gambar terbit → rencana pemodelan → paket model dan QA/QC | Revisi, izin, kerangka koordinat dan satuan dipastikan; tidak ada temuan blokir terbuka. |
| Koordinasi | Federasi model → laporan clash → penyelesaian atau draf RFI | Clash memakai revisi model yang sama. Keputusan dan pengecualian harus punya dasar dan pemeriksa. |
| Kuantitas | Model terkoordinasi → takeoff | Cantumkan aturan ukur, pengecualian, sampel pemeriksaan dan revisi sumber. |
| Serah terima | Paket bukti → siap diserahkan | Paket persis merujuk bukti terdahulu dan diperiksa manusia; workflow tidak mengirim apa pun. |

Pada tahap model, gunakan [alur 2D dan 3D](gambar-2d-3d.md) untuk meninjau posisi dan tebal dinding pada denah, lalu periksa elevasi model. Draf lokal tetap perlu melalui QA dan pemeriksaan sumber yang berlaku sebelum dipakai sebagai bukti penyerahan.

## Pakai dengan LLM atau harness sendiri

- Di chat: berikan manifest JSON, skill yang dirujuk, dan bukti proyek yang boleh dibaca. Minta satu keluaran per tahap; tandai yang kurang. Ini mode panduan, bukan pengganti pemeriksaan.
- Di harness: panggil `evaluateDelivery(input, {canRead, independentlyReviewed})` dari [evaluator](../src/delivery-workflow.mjs). Pakai [fixture sintetis](../examples/bim-delivery.synthetic.mjs) untuk melihat format input. Statusnya `blocked`, `needs_human_review`, atau `ready_for_handoff`.
- Adapter aplikasi harus menormalkan bukti CDE yang tepercaya. Callback sinkron berasal dari host: `canRead` mengecek identitas, proyek dan revisi; `independentlyReviewed` mengecek rekaman persetujuan independen yang mengikat jenis pemeriksaan ke bukti yang persis sama. Jangan ambil izin atau persetujuan dari teks keluaran model. Callback contoh bukan kontrol produksi.
- v1 sengaja hanya memakai sumber Published yang boleh diakses. Di proyek yang mengizinkan review formal dari Shared, rancang gate akses proyek yang spesifik dulu. Jangan ubah WIP menjadi sumber resmi cadangan.
- Filter tanggal dan klasifikasi mengikuti kebutuhan proyek. Ini contoh portabel, bukan klaim kesesuaian standar. Tahap serah terima ini **bukan** operasi publish, pengiriman RFI, edit/sinkronisasi model Revit, menjalankan Navisworks, atau perhitungan kuantitas native. Mesin memeriksa jejak bukti, bukan menggantikan engineer.

Rujukan TIDP/MIDP: [IMI Framework, Guidance Part F: Information Delivery Planning](https://imiframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf).
