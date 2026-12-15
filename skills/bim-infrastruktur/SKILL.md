---
name: bim-infrastruktur
description: "Siapkan atau periksa BIM infrastruktur untuk jalan, lahan, drainase, utilitas, alignment dan medan. Hasilkan register chainage, elevasi dan pertukaran Civil 3D, IFC 4.3 atau GIS sesuai kebutuhan proyek."
---

# BIM infrastruktur dan integrasi GIS

Kunci tujuan pemakaian, koridor atau zona, baseline desain, datum horizontal dan vertikal serta sumber topografi dan utilitas. Tentukan keluaran per tim, seperti profil, potongan, medan, jaringan, model atau layer GIS. Telusuri revisi dan izin penggunaan melalui [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Cara kerja

1. Cocokkan acuan koordinat proyek memakai [skill survei dan koordinat](../bim-survei-koordinat/SKILL.md). Ikat setiap segmen ke ID alignment, arah chainage bertambah dan revisi profil. Catat persamaan stasiun bila label chainage berbeda dari jarak aktual. Uji koordinat dan elevasi di titik awal, lokasi persamaan stasiun, sambungan koridor dan dekat batas paket.
2. Periksa medan eksisting dan desain memakai sumber bertanggal. Pada permukaan TIN, cek batas data, breakline, celah, segitiga yang melompati tebing atau alur dan permukaan yang tumpang tindih. Sampel elevasi di titik kontrol dan potongan. Tahan kuantitas galian dan timbunan jika batas atau datum kedua permukaan berbeda tanpa transformasi yang terverifikasi.
3. Untuk drainase dan utilitas, periksa elevasi invert, arah aliran, sambungan struktur, panjang horizontal, cover dan persilangan terhadap kriteria proyek. Hitung kemiringan dalam persen dengan rumus `100 × (invert hulu − invert hilir) / jarak horizontal aktual` dalam satuan panjang yang sama. Catat sumber elevasi serta kelas keterandalan utilitas eksisting dari dokumen atau pengukuran yang tersedia. Bila suatu titik sambungan belum terukur, minta verifikasi pemilik utilitas atau surveyor dan catat dampaknya ke desain.
4. Sepakati format dan kapabilitas versi alat yang digunakan. Untuk Civil 3D, uji alignment, profil, permukaan dan jaringan secara terpisah sesuai objek yang dibutuhkan. Untuk IFC 4.3, buka hasil ekspor di pembaca yang dituju dan cek referensi sistem koordinat, `IfcAlignment`, identitas dan geometri pada stasiun sampel. Untuk GIS, uji CRS, unit XY/Z, posisi overlay dan atribut jaringan setelah impor. Catat kehilangan representasi atau atribut per format dan tahan penggunaan yang bergantung padanya. Lihat [spesifikasi resmi IfcAlignment](https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/lexical/IfcAlignment.htm).
5. Jika akses aplikasi terbatas, minta tabel stasiun dan elevasi, potongan sampel, metadata CRS serta laporan impor dari pemilik alat. Serahkan bukti hitung dan [contoh register](assets/register.csv) ke koordinator sipil.

## Kriteria lulus

Stasiun, medan dan sambungan mengikuti revisi terverifikasi. Pemeriksaan koordinat, kemiringan, cover dan persilangan memenuhi batas sesuai tujuan. Hasil pertukaran mempertahankan geometri dan atribut yang dibutuhkan penerima. Koordinator sipil meninjau temuan sebelum penggunaan yang ditetapkan proyek.

## Kasus uji sintetis

- `SIM-INF-01`. Profil saluran antara STA `1+200` dan `1+250` memiliki jarak horizontal `50 m`, invert `24.800 m` dan `24.600 m`. Penurunan `0.200 m` menghasilkan kemiringan `0.40%` di atas minimum sintetis `0.30%`. Overlay GIS berbeda `0.018 m` dengan batas `0.030 m`. Hasil `siap_ditinjau`.
- `SIM-INF-02`. Di STA `1+250` hingga `1+310`, sumber invert hilir `24.350 m` memakai datum vertikal tanpa identitas. Biarkan kemiringan kosong dan minta metadata datum serta titik ikat. Hasil `perlu_klarifikasi`.
