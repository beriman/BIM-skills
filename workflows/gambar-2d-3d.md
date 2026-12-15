# Membuat denah 2D dan model 3D

Pilih salah satu dari dua alur berikut. Keduanya menghasilkan berkas lokal untuk ditinjau dan memakai geometri yang sama. Jalankan dari akar repo dengan Node.js 22 atau lebih baru. Ekspor ini tidak memerlukan dependensi tambahan.

## Menggambar dari ukuran sendiri

Salin [contoh tiga partisi](../examples/partitions.json) dan ganti angkanya. Simpan sebagai `ukuran.json` di folder kerja yang sesuai. Untuk mencoba satu dinding miring sepanjang 5 m, gunakan data berikut.

```json
{
  "frame": "GRID-B",
  "units": "m",
  "walls": [
    { "wall": "L1", "type": "P-100", "start": [-1, 1], "end": [2, 5], "width": 0.1, "base": -0.25, "top": 2.45 }
  ]
}
```

| Isian | Arti |
| --- | --- |
| `frame` | Nama acuan koordinat yang sama untuk seluruh gambar. Gunakan satu lantai per berkas. |
| `units` | Satuan semua angka, pilih `mm`, `cm` atau `m`. Gunakan titik desimal pada JSON. |
| `wall`, `type` | ID unik dinding dan nama tipenya. |
| `start`, `end` | Dua ujung sumbu dalam urutan [X, Y]. Boleh miring. Kedua titik harus berbeda. |
| `width` | Tebal positif, terbagi sama ke dua sisi sumbu. |
| `base`, `top` | Elevasi absolut bawah dan atas dari acuan Z yang sama. Untuk 3D, tinggi dihitung sebagai `top - base` dan harus positif. Untuk 2D saja, kedua isian boleh dihilangkan. |

```sh
node examples/drawing-2d-3d.mjs --input ukuran.json --mode 2D --out ./denah
node examples/drawing-2d-3d.mjs --input ukuran.json --mode 3D --out ./model
node examples/drawing-2d-3d.mjs --input ukuran.json --out ./paket
```

Tanpa `--input`, CLI memakai tiga partisi sintetis. Tanpa `--mode`, CLI membuat keduanya (`both`). Pilih folder baru atau kosong untuk setiap ekspor. Bila ukuran untuk 3D belum lengkap, jalankan `--mode 2D` untuk menggambar denah saja. Input langsung adalah sketsa lokal yang belum melalui verifikasi sumber proyek.

## Memeriksa gambar dari paket kontraktor

Gunakan [alur kontraktor](kontraktor-paket-awal.md) untuk memeriksa register, sumber, revisi, izin, lantai, grid dan RKS. Contoh di bawah memakai host sintetis dan satu partisi lurus P1. Konflik RKS yang tercatat pada paket menahan kedua rute sampai ada klarifikasi, termasuk bila hanya 2D yang diminta.

```sh
node examples/contractor-package.mjs 2d-only --out ./paket-2d
node examples/contractor-package.mjs --stage 3D --out ./paket-3d
node examples/contractor-package.mjs --out ./paket-lengkap
```

Laporan JSON di stdout memuat `stages`, bukti dan lokasi hasil ekspor. Tanpa `--out`, perintah hanya menampilkan laporan. Bila laporan belum `ready_for_review`, tidak ada berkas yang diekspor. Untuk menguji konflik tebal, jalankan `node examples/contractor-package.mjs spec-conflict --stage 2D`. Periksa `intake.comparisons` dan draf RFI sebelum melanjutkan.

Untuk integrasi, [evaluator](../src/contractor-workflow.mjs) menerima `requestedStages: ["2D", "3D"]` atau salah satu tahap saja. Periksa `status` dan ambil `stages[id].output.proposal.intent` dari hasil siap review. [Planner](../src/drawing-to-3d.mjs) memakai `planStraightWall2D` untuk denah dan `planStraightWall` untuk model. Hanya host berwenang yang menetapkan register Published, akses dan bukti. [Pembuat berkas](../src/wall-files.mjs) menerima `createWallFiles({ frame, units, walls }, mode)` dan mengembalikan isi tiap berkas dalam memori. Ia tidak memeriksa izin proyek.

## Menelusuri bukti sesuai acuan ISO 19650

Buka `geometri.json` dan periksa `informationManagement`. Mode `local` menandai sketsa dari angka tanpa verifikasi CDE. Pada contoh kontraktor, mode `profiled` mencatat profil, tujuan dan ID kontainer per tahap beserta revisi sumber. Bila MIDP telah diperiksa, lihat juga baseline, revisi TIDP, format rencana, PIC, tenggat dan kriteria penerimaan. Gunakan `sha256` untuk membandingkan isi tiap berkas pendamping dengan hasil ekspor semula. Bila diekspor ulang, IFC dapat memiliki GUID baru.

Semua keluaran lokal berstatus `proposal_only` dengan `cdeState: null`. Keadaan dan status penggunaan sumber tidak diwariskan oleh hasil ekspor. Ikuti [acuan ISO 19650](../references/iso-19650-workflow.md) untuk tinjauan dan otorisasi sebelum bertukar informasi.

## Membaca hasil

| Berkas | Pemeriksaan |
| --- | --- |
| `denah-2d.svg` | Buka di peramban. Cocokkan nomor pada gambar dengan ID, panjang sumbu dan tebal pada daftar. |
| `denah-2d.dxf` | Buka di CAD dengan satuan mm. Layer `WALL_OUTLINE` berisi kontur tertutup, `WALL_AXIS` berisi sumbu dan `WALL_ID` berisi label. Bila dua ID tampak sama setelah penyesuaian format DXF, semua label mendapat nomor sesuai daftar SVG. |
| `model-3d.svg` | Periksa aksonometri, tinggi dan elevasi tiap segmen. |
| `model-3d.ifc` | Buka di penampil IFC4. Tiap segmen menjadi satu `IfcWall` dengan ID asal di `Tag` dan tipe di `ObjectType`. Model draf memakai satu bangunan bernama sesuai `frame`, tanpa menebak lokasi atau lantai. GUID dibuat ulang setiap ekspor. |
| `model-3d.obj` | Impor sebagai geometri dengan Z ke atas dan satu unit sama dengan 1 mm. Tiap dinding berupa prisma tertutup terpisah. Pertahankan pemisahan per objek dan matikan penggabungan titik antardinding saat memeriksa volume atau ketertutupan. |
| `geometri.json` | Periksa ID asli, sumbu, panjang, tebal dan empat sudut dalam mm. Untuk 3D, cocokkan juga elevasi dan tinggi. |

Pada contoh miring, hasil yang diharapkan adalah panjang 5000 mm, tebal 100 mm dan tinggi 2700 mm. Cocokkan dasar model dengan keempat sudut denah. Jika label di SVG saling menutupi, periksa angka di JSON dan buka DXF atau IFC untuk mengukur langsung. SVG memakai skala tampilan otomatis dan urutan kedalaman sederhana.

## Batas penggunaan

Pilot menangani segmen dinding lurus dengan penampang persegi panjang. Setiap dinding berdiri sendiri. Bukaan, sambungan otomatis, dinding lengkung dan pemeriksaan benturan berada di luar cakupan. Gunakan ID pada JSON bila aplikasi memendekkan label. Input berupa data angka atau transkripsi yang sudah diperiksa. Alur ini tidak membaca DWG secara otomatis, mengedit RVT, mengirim RFI atau menerbitkan berkas ke CDE.
