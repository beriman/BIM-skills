# BIM-skills: landasan pengelolaan informasi

**Status:** profil kerja pilot; bukan kutipan klausul, penerapan ISO lengkap, audit, atau sertifikasi. Ditinjau 8 Desember 2026. Seri ISO mengatur pengelolaan informasi, bukan urutan klik Revit, toleransi clash, format nomor gambar tunggal, atau cara voting dimensi.

## Sumber primer dan aplikasinya

| Rujukan terbit | Aplikasi di skill |
|---|---|
| [ISO 19650-1:2018](https://www.iso.org/standard/19650-1), konsep dan prinsip | Tentukan kebutuhan informasi, versi dan tujuan penggunaan; kelola informasi dengan alur CDE. |
| [ISO 19650-2:2018](https://www.iso.org/standard/19650-2), tahap delivery | Pakai kebutuhan pertukaran yang berlaku, BEP/rencana pelaksanaan BIM dan tanggung jawab; padankan TIDP per tim dengan MIDP dan milestone. |
| [ISO 19650-3:2020](https://www.iso.org/standard/19650-3), tahap operasi | Bila scope mencakup operasi, cek apa yang perlu diterima pengelola aset; jangan menganggap satu RVT cukup. |
| [ISO 19650-4:2022](https://www.iso.org/standard/19650-4), pertukaran | Sebelum pertukaran, cek isi, metadata, format, kriteria penerimaan dan peran pihak yang memberi otorisasi/menerima. |
| [ISO 19650-5:2020](https://www.iso.org/standard/19650-5), pendekatan keamanan informasi | Batasi akses berdasarkan kebutuhan, termasuk lampiran dan hasil ekspor; jangan pindahkan bahan terbatas ke LLM eksternal. |
| [ISO 19650-6:2025](https://www.iso.org/standard/82705.html), informasi kesehatan dan keselamatan | Jika berlaku, pertahankan identitas, status dan konteks risiko K3; jangan menyatakan geometri cukup sebagai persetujuan keselamatan. |

Per katalog ISO pada tanggal tinjauan, edisi terbit -1/-2 di atas masih berlaku dan revisi berstatus DIS. Jangan menjadikan DIS sebagai persyaratan wajib. Untuk pekerjaan nyata, pastikan edisi, adopsi nasional/SNI dan lampiran kontrak yang benar; konsultasikan katalog BSN bila proyek mensyaratkannya. Belum menyatakan nomor SNI tertentu. Referensi implementasi: [IMI Framework Part C — CDE](https://imiframework.org/wp-content/uploads/2021/02/Guidance-Part-C_Facilitating-the-common-data-environment-workflow-and-technical-solutions_Edition-1.pdf) dan [Part F — TIDP/MIDP](https://imiframework.org/wp-content/uploads/2020/09/Guidance-Part-F_About-information-delivery-planning_Edition-1.pdf). Ini panduan berlatar UK; jangan menyalin kode status/naming UK ke proyek Indonesia tanpa adopsi eksplisit.

## Urutan kerja yang bisa diaudit

1. **Tetapkan tujuan.** Apa yang mau diputuskan atau diserahkan, kepada siapa, pada milestone mana, format apa, dengan syarat penerimaan apa? Pisahkan kebutuhan informasi, rencana pengiriman, dan bukti bahwa hasilnya memenuhi kebutuhan.
2. **Ambil sumber yang berhak diakses.** Catat proyek, ID kontainer informasi, revisi, state, status/suitability, tujuan yang diizinkan, dan lembar/view. Verifikasi dari CDE/host, bukan klaim model atau nama file. WIP, Shared, Published, Archive adalah state; bukan kode suitability. Model terbaru belum tentu revisi yang berlaku. Shared bisa dipakai untuk koordinasi jika proyek mengizinkan tujuan itu, bukan otomatis acuan kerja. Kebijakan pilot read-only lama yang hanya mengambil Published tidak dilonggarkan.
3. **Selaraskan sebelum membuat model.** Cocokkan denah, potongan, tampak, detail, grid, floor/elevasi, titik acuan, satuan dan transform. Bedakan elemen terukur, geometri turunan, dan asumsi yang perlu keputusan. Aturan dua dari tiga gambar, toleransi konflik, dan Family-only saat lokasi belum jelas adalah aturan pilot/proyek, bukan aturan ISO.
4. **Buat keluaran dengan jejak bukti.** Gunakan software yang diminta, default Revit sesuai proyek. Lampirkan ID, revisi, elemen/view, asumsi, keterbatasan, penanggung jawab dan bukti QA. Untuk koordinasi antaraplikasi, [buildingSMART IFC/BCF/IDS](https://standards.buildingsmart.org/) adalah opsi jika proyek mengadopsinya: IFC untuk pertukaran model, BCF untuk isu dan viewpoint, IDS untuk beberapa persyaratan informasi yang dapat dicek mesin. BCF bukan otomatis RFI resmi. Jangan mengklaim telah mengekspor atau memvalidasi format yang belum diuji.
5. **Periksa, otorisasi, serahkan.** QC internal, review, otorisasi untuk distribusi, dan penerimaan oleh pihak tujuan adalah keputusan yang berbeda. Model/LLM menyusun draf dan laporan; tidak boleh menyetujuinya sendiri. Ikat persetujuan pada versi paket yang tepat; perubahan input membatalkan persetujuan yang mengandalkannya. Simpan versi dan keputusan di CDE sesuai aturan proyek.

## Yang harus diisi proyek

Edisi/kontrak · tujuan penggunaan · persyaratan pertukaran (EIR atau ekuivalen) · BEP/protokol · peran dan otorisasi · klasifikasi serta skema nama · kode state/suitability yg berlaku · grid/koordinat/satuan · kriteria QA dan toleransi · aturan berbagi · format dan penerima · pengarsipan. Jika belum ada, tandai belum ditetapkan, jangan isi dengan default yang tampak resmi.

## Pemakaian contoh gate

`evaluateInformationUse(profile,request,host)` membantu memeriksa satu revisi dan tujuan. Profil proyek mendefinisikan state dan kode status yang diterima per tujuan; host memeriksa akses, revisi otoritatif dan profil aktif. `source_eligible` berarti sumber bisa dipakai untuk tujuan itu saja, bukan persetujuan desain, instruksi lapangan, Izin kirim, atau publish. Jangan memakai pengujian sintetis sebagai bukti kontrol produksi.
