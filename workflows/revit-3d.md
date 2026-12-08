# Workflow 3D proyek di Revit

Untuk add-in desktop dan uji MCP pada Revit 2024, lihat [pilot native](../native-revit/README.md).

Mulai dari Tahap 0 dan [interpretasi gambar kerja](../skills/raka-revit-gambar-kerja/SKILL.md). Gunakan subskill [pembagian model](../skills/bim-3d-pembagian-model/SKILL.md), [notasi gambar teknik](../skills/bim-3d-notasi-gambar/SKILL.md), [batch Revit](../skills/bim-3d-eksekusi-revit/SKILL.md), dan [pengukuran performa](../skills/bim-3d-kinerja-revit/SKILL.md).

## Bagaimana membagi model

Gunakan batas kepemilikan, jadwal penerbitan, koordinasi link dan hasil pengukuran sebagai dasar pemisahan. Pada proyek kecil, satu model dapat cukup bila tim dan siklus penyerahannya sama. Untuk proyek lintas tim, pertimbangkan ARS, STR dan MEP sebagai pembagian awal. Pisahkan INT bila fit-out punya penanggung jawab, jadwal atau deliverable berbeda.

| File atau paket | Contoh tanggung jawab |
| --- | --- |
| ARS | Envelope, ruang, partisi dan bukaan arsitektur sesuai pembagian proyek. |
| STR | Fondasi, kolom, balok, slab dan bukaan struktur yang disetujui. |
| MEP | Sistem mekanikal, elektrikal, plumbing dan proteksi kebakaran. Pisah per sistem bila tanggung jawab atau pengukuran membenarkannya. |
| INT | Fit-out, plafon, finishing, furnitur dan partisi interior sesuai matriks ARS–INT. |
| Model koordinasi | View koordinasi dan link RVT berversi untuk review lintas disiplin. |

Pilih satu sumber koordinat dan tetapkan pemilik level serta grid. Cek elevasi, orientasi dan titik kontrol sebelum memodelkan. Gunakan link untuk merujuk elemen milik disiplin lain. Jika memakai worksharing, atur workset dan link yang perlu dibuka untuk tiap tugas, serta ukur kembali performa federasi. Ikuti prosedur shared coordinates dan Copy/Monitor yang sesuai versi dan penyimpanan proyek. [Autodesk Shared Coordinates](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-Collaborate/files/GUID-008933F3-DE4C-471F-890A-1A4B82D9C808.htm) · [Autodesk Worksets and Performance](https://help.autodesk.com/view/RVT/2024/ENU/?caas=caas%2FCloudHelp%2Fcloudhelp%2F2024%2FENU%2FRevit-Customize%2Ffiles%2FGUID-5C30D8BF-D1D0-4E3B-BE3E-C55E098846F8-htm.html)

## Peran AI, MCP dan Revit API

1. **AI membaca dan mengusulkan.** Ambil satu lantai/zona, baca bagian denah, potongan, tampak, detail dan RKS yang diperlukan, lalu simpan bukti per nilai. Untuk P1, denah memberi centerline, potongan memberi base/top dan detail memberi tipe/tebal. Periksa tampak dan RKS untuk konflik. Buat intent per elemen dengan kunci stabil, satuan dan referensi sumber.
2. **Host/MCP mengatur akses dan pekerjaan.** Sediakan tool read-only untuk model, tipe, level dan elemen yang relevan. Tool pratinjau menyimpan payload dan snapshot. Tool apply menerima ID batch serta ID persetujuan. Host memverifikasi otorisasi, lingkup, revisi dan hak menulis ke salinan. MCP menyediakan pemanggilan tool dan skema pertukaran. [MCP Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
3. **Add-in di Revit menjalankan API.** Antrikan permintaan ke konteks API yang sah, seperti external command atau `ExternalEvent` untuk integrasi modeless. Baca inventaris melalui `FilteredElementCollector`, resolusi tipe/level ke ID Revit, konversikan mm ke satuan internal melalui `UnitUtils`, bentuk line dan buat Basic Wall native dengan `Wall.Create` dalam `Transaction`. Untuk pemrosesan headless, APS Automation for Revit adalah opsi terpisah yang memerlukan setup dan otorisasi proyek. [External Events](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API/files/Revit_API_Developers_Guide/Advanced_Topics/Revit_API_Revit_API_Developers_Guide_Advanced_Topics_External_Events_html.html) · [Transactions](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API/files/Revit_API_Developers_Guide/Basic_Interaction_with_Revit_Elements/Revit_API_Revit_API_Developers_Guide_Basic_Interaction_with_Revit_Elements_Transactions_html.html) · [Wall.Create](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API-MainReference/files/html/0ce4c555-4cee-f5fd-2e84-43cacf34ac5c.htm) · [APS Automation API](https://aps.autodesk.com/en/docs/design-automation/v3/overview)
4. **Baca balik dan periksa.** Cocokkan centerline, tipe, level, offset, tinggi, orientasi yang diperlukan, jumlah dan UniqueId. Kendalikan join otomatis dan cek elemen di luar batch. Jalankan QA sebelum commit dan periksa status transaksi. Simpan sebagai RVT keluaran baru setelah commit dan QA. Jika save gagal, catat hasil commit dan save secara terpisah, lalu periksa model/receipt sebelum retry.

### Pemeriksaan spesifikasi gambar dan RKS

Untuk setiap dinding, minta acuan dari denah, detail, legend, schedule dan RKS yang berlaku. `requirements` membawa sisi lapisan pertama relatif terhadap arah centerline, susunan lapisan dari sisi tersebut ke sisi lain, serta parameter wajib menurut profil proyek. Cantumkan ID, revisi dan locator untuk setiap nilai. Host memeriksa kecukupan dan konsistensi sumber, lalu pemilik proyek mengklarifikasi konflik antardokumen.

| Pemeriksaan | Syarat untuk diteruskan |
| --- | --- |
| Geometri dan sisi | Posisi, level, tipe, tebal dan orientasi lapisan sesuai bukti. Sisi kiri/kanan mengacu ke arah centerline yang dikirim. |
| Material | Urutan, fungsi dan tebal setiap lapisan cocok dengan tipe native. Kode material dipetakan ke identitas Material di dokumen. Properti material yang disyaratkan, seperti grade atau densitas, diperiksa terhadap data Material yang diinventarisasi. |
| Parameter tipe | Cocokkan nilai pada tipe yang sudah disetujui. Bila berbeda, tahan batch untuk pemilihan/penyiapan tipe melalui review. Perubahan tipe memiliki dampak ke semua instans yang memakai tipe tersebut. |
| Parameter instans | Periksa definisi, scope, jenis data, satuan, nilai dan izin tulis per elemen. Saat uji native, resolusi parameter lewat ID bawaan atau GUID shared parameter dan periksa `StorageType` serta `IsReadOnly`. |

Untuk Basic Wall pilot, baca `GetCompoundStructure().GetLayers()` dari tipe, lalu cek urutan, fungsi, `MaterialId` dan lebar lapisannya. Inventarisasi properti material yang dibutuhkan dan baca parameter tipe serta instans dari dokumen. Adapter menormalisasi satuan dan presisi sebelum mengirim hasil baca balik. [Autodesk CompoundStructure](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API/files/Revit_API_Developers_Guide/Revit_Geometric_Elements/Walls_Floors_Ceilings_Roofs_and_Openings/Revit_API_Revit_API_Developers_Guide_Revit_Geometric_Elements_Walls_Floors_Ceilings_Roofs_and_Openings_CompoundStructure_html.html) · [Autodesk Parameter API](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API-MainReference/files/html/333ff41b-e6a7-d959-60bf-c3bfae495581.htm)

### Notasi, warna dan tekstur

- [Pembaca notasi PDF vektor](../src/pdf-notation-evidence.mjs) bekerja pada region yang ditunjuk dan mengembalikan kandidat tag, grid, level, callout, kode finish, arsiran, warna atau identitas tekstur. Pilih format berlabel, kode tunggal, atau callout bertumpuk sesuai tata gambar proyek. Simpan crop PNG dan hash sumber/crop untuk review. Gunakan pembaca dimensi untuk nilai elevasi dan satuan. Simbol yang berupa garis atau gambar memerlukan interpretasi crop terhadap legenda terbit. Jika sumber scan, gunakan OCR/pemeriksaan manusia yang disetujui sebelum transkripsi dipakai.
- `wall.notations` mengikat tag ke kunci elemen, grid/level ke inventaris, detail ke lembar dan revisi tujuan, dan tag finishing ke `snapshot.finishLegend`. Host memeriksa relasi leader, area, arah pandang dan isi legenda. Rujukan antarlembar dengan ID detail yang salah ditahan meskipun kedua lembar dapat dibaca.
- Kode finish harus menunjuk material yang tepat. Profil material menetapkan `requiredAppearance`. Periksa `shadedColor` dan `renderColor` secara terpisah bila diwajibkan, serta `surfacePattern`/`cutPattern` dengan target model atau drafting. `renderTexture` berisi ID aset, hash bitmap, ukuran pengulangan dan rotasi. Host menginventarisasi sifat ini dari material dan aset yang disetujui. Warna markup atau gambar referensi tanpa standar visual terbit tetap ditandai untuk review. Add-in perlu membaca `Material` dan `AppearanceAssetElement` sesuai mode shading/render dan memverifikasi bitmap dari pustaka berizin. [Autodesk Material Graphics and Appearance](https://help.autodesk.com/cloudhelp/2025/ENU/Revit-Customize/files/GUID-8E88F590-4864-4C60-9433-4A70AC066605.htm) · [Autodesk AppearanceAssetId](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API-MainReference/files/html/d02d0677-341a-8d1a-d3eb-35ff82f01695.htm)
- Saat uji native, siapkan denah/potongan dengan overlay sumber dan view realistis dengan template tampilan yang diketahui. Periksa centerline atau muka sesuai acuan dimensi, sambungan dan clearance yang termasuk lingkup, sisi finishing, arah/motif dan skala tekstur. Bawa view bukti, ringkasan deviasi dan status penyelesaian ke review model.

### Kontrak adapter pilot

[Planner](../src/revit-wall-batch.mjs) menerima fakta gambar yang sudah ditranskripsi, daftar revisi resmi dan inventaris host. Cakupan pilot adalah partisi nonstruktural lurus, centerline, satu level, tipe yang sudah ada dan satu salinan kerja ARS/INT. Sumbu dan datum vertikal input harus sudah cocok dengan model. Offset dasar dihitung sebagai elevasi dasar bukti dikurangi elevasi level. Add-in harus memeriksa elevasi dasar setelah pembuatan agar offset diterapkan tepat satu kali.

- `prepareRevitWallBatch` memeriksa cakupan, Tahap 0, fakta/revisi, salinan model dan tipe native. Host menyimpan payload pratinjau, `evidenceRevision` yang mewakili snapshot bukti proyek, dan ID digest. `verifyWallEvidence` memeriksa seluruh fakta per elemen, termasuk bukti RKS, garis lokasi, datum dan keputusan terkait.
- Snapshot host menyediakan `requiredParameterKeys`, `parameterBindings` serta katalog dan properti `materials`. Rujukan kebutuhan menunjuk `{kind, id, revision, locator}`, dengan `kind` berupa `drawing` atau `specification`. Salah satu sisi lapisan pertama (`left`/`right`) dan seluruh lapisan wajib memiliki rujukan. Gunakan `unit: null` untuk parameter tanpa satuan. `materialProperties` memuat properti yang benar-benar disyaratkan, menggunakan kunci dengan arti/satuan yang telah dikonfigurasi, misalnya `densityKgM3`. Tipe dengan lapisan vertikal/variabel berada di luar pilot.
- `applyApprovedRevitWallBatch` memeriksa ID dan persetujuan yang diambil dari penyimpanan host. `commitWallBatch` milik add-in harus memakai snapshot yang mendeteksi perubahan tersimpan maupun yang belum disimpan, serta memverifikasi ulang izin/revisi sumber, resolusi level/tipe, konflik geometris, kepemilikan salinan dan otorisasi pengguna. Serialisasikan batch per dokumen. Gunakan satu transaksi yang dapat di-rollback saat QA gagal dan simpan receipt berdasarkan ID batch, versi model, kunci elemen dan UniqueId. Pada hasil tidak pasti, periksa receipt atau inventaris sebelum retry.
- Jalankan pemeriksaan setara [`reviewRevitWallReadback`](../src/revit-wall-specification.mjs) di adapter sebelum commit, dengan data yang benar-benar dibaca dari Revit. Perbedaan tipe/instans, material, warna/pola/tekstur, sisi atau geometri menghentikan seluruh batch. Batch lama memerlukan pratinjau dan review ulang dengan skema terbaru.
- Gunakan handler dan tes terpisah untuk perluasan. STR perlu keputusan tipe, level dan kebutuhan analitis yang disetujui. MEP perlu sistem, connector, elevasi, slope dan fitting sesuai lingkup. INT perlu bukti lokasi, orientasi, host dan batas kepemilikan terhadap ARS.

## Menjaga RVT tetap efektif

Gunakan elemen native dan family/type yang dipakai ulang dengan geometri sesuai kebutuhan. Pakai detail 2D untuk informasi khusus lembar, referensikan CAD yang perlu melalui link, dan kelola family kompleks serta model link yang dimuat. Tinjau Purge Unused dan Compact pada salinan, termasuk dampaknya pada tipe cadangan dan konten template.

Ukur ukuran RVT bersama waktu buka, simpan, regenerate dan warning kritis. Tambahkan skenario sync dan federasi bila relevan. Bandingkan hasil dengan perangkat, versi, view uji, kondisi cache, workset, link dan cara penyimpanan yang sama. Bangun ambang proyek dari baseline dan kebutuhan pengguna. [Autodesk File Size](https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Revit-How-to-keep-size-of-Revit-files-manageable.html) · [Autodesk Model Optimization](https://help.autodesk.com/view/RVT/2024/ENU/?caas=caas%2FCloudHelp%2Fcloudhelp%2F2024%2FENU%2FRevit-Customize%2Ffiles%2FGUID-269DCB99-AFA2-4D3F-8666-10E30C7415B6-htm.html) · [Autodesk CAD Links](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-Model/files/GUID-B69ED66A-4272-4332-9872-FD802DA1C9E7.htm)

## Uji lokal

```sh
node examples/revit-wall-batch.mjs
node examples/revit-wall-batch.mjs conflict
node examples/revit-wall-batch.mjs stale
node examples/revit-wall-batch.mjs rollback
node examples/revit-wall-batch.mjs material-mismatch
node examples/revit-wall-batch.mjs parameter-mismatch
node examples/revit-wall-batch.mjs color-mismatch
node examples/revit-wall-batch.mjs texture-mismatch
node examples/revit-drawing-notation.mjs ./bim-notation-preview
node examples/revit-wall-batch.mjs slow
node --test
```

Contoh batch memakai dua partisi sintetis dan adapter simulasi. Contoh notasi memerlukan Poppler CLI (`pdftotext` dan `pdftoppm`). Contoh ini membaca 12 region dari tiga PDF vektor sintetis, menyimpan crop, lalu memakai notasi, dimensi dan kode penampilan untuk satu partisi simulasi. Identitas bitmap dan pengulangan tekstur di contoh merupakan metadata sintetis. Laporan [performa](../src/revit-performance.mjs) memakai data sintetis. Pengenalan otomatis atas simbol grafis/scan serta uji add-in native, server MCP, keluaran RVT, tekstur terpasang dan benchmark Revit belum tersedia pada pilot.
