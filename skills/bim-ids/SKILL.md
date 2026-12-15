---
name: bim-ids
description: "Tulis dan uji Information Delivery Specification (IDS) 1.0 untuk IFC. Pilih objek sasaran, cek atribut dan properti wajib, lalu susun berkas IDS dan laporan kegagalan per objek."
---

# Menguji kebutuhan informasi dengan IDS

Gunakan saat penerima perlu memeriksa data IFC secara berulang. Minta persyaratan pertukaran (EIR) dan revisinya, kamus atribut, contoh nilai, model IFC, skema, populasi yang diharapkan dan tujuan pemeriksaan. Ikuti [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk memastikan ruang lingkup dan hak akses. Tanpa definisi nilai yang disepakati, catat pertanyaan kepada pemilik persyaratan dan tahan aturan tersebut.

## Langkah kerja

1. Beri setiap spesifikasi ID yang merujuk baris EIR. Pilih versi IFC yang benar dan rumuskan satu kelompok sasaran. Dalam `applicability`, gabungkan kondisi yang semuanya harus terpenuhi. Tetapkan rentang `1..unbounded` bila kelompok wajib ada, `0..unbounded` bila opsional atau `0..0` bila dilarang.
2. Dalam `requirements`, gunakan `attribute` untuk atribut entitas seperti `Tag`. Untuk properti, tentukan nama set, nama properti dan tipe data IFC. Gunakan [satuan baku IDS untuk tipe datanya](https://github.com/buildingSMART/IDS/blob/development/Documentation/UserManual/property-facet.md#properties) saat membatasi nilai numerik. Periksa satuan asli IFC dan konversinya secara terpisah. Pilih kewajiban sesuai kebutuhan. Atribut opsional yang ada tetap harus memenuhi batas nilai. Hindari menyaring sasaran berdasarkan atribut yang hendak diuji keberadaannya.
3. Periksa XML terhadap [XSD IDS 1.0](https://standards.buildingsmart.org/IDS/1.0/ids.xsd). Cocokkan skema pada berkas IFC dengan `ifcVersion`. Uji data benar, data salah dan populasi kosong. Periksa jumlah sasaran terhadap daftar objek independen. Nol sasaran untuk kelompok wajib berarti gagal.
4. Rekam versi alat, aturan, revisi model, jumlah sasaran, objek gagal dan temuan per `GlobalId`. Lampirkan nilai aktual dan harapan ke [contoh register](assets/register.csv). Telusuri kehilangan atribut melalui [pemetaan IFC](../bim-openbim-ifc/SKILL.md). Ulangi tes setelah koreksi.

## Kriteria lulus

Spesifikasi valid, populasi sesuai dan setiap syarat yang berlaku terpenuhi. Laporkan kesalahan alat, beda skema atau ketiadaan akses sebagai belum diuji. Pisahkan pemeriksaan geometri dan keunikan ID. Serahkan hasil kepada pemeriksa informasi. Status register hanya menunjukkan kesiapan internal.

## Kasus uji sintetis

[partisi.ids](assets/partisi.ids) mewajibkan sedikitnya satu `IFCWALL` dengan `Tag` terisi dan `ObjectType` bernilai `P-120` pada setiap dinding. Ketiga partisi [contoh lokal](../../examples/partitions.json) menjadi populasi uji. Angka tiga berlaku untuk contoh ini.

Dari akar repo dengan Node.js 22+ dan Python 3.12, gunakan dua folder baru. Python hanya diperlukan untuk validasi opsional.

```sh
node examples/drawing-2d-3d.mjs --mode 3D --out uji-ids
python3 -m venv .venv-ids
.venv-ids/bin/python -m pip install ifctester==0.9.0 ifcopenshell==0.9.0.post1
.venv-ids/bin/python skills/bim-ids/scripts/uji_partisi.py uji-ids/model-3d.ifc
```

Di Windows gunakan `py -3.12` dan `.venv-ids\Scripts\python.exe`. [Skrip uji](scripts/uji_partisi.py) memeriksa XSD lalu membandingkan kedua hasil dengan harapan. `SIM-IDS-01` lulus 3 dari 3. Untuk `SIM-IDS-02` skrip menghapus `Tag` dan mengganti `ObjectType` P2 menjadi `P-125` hanya di memori. Dua dinding lulus, satu gagal dengan dua temuan. Kode keluar nol berarti kedua skenario sesuai harapan.

## Pemeriksaan berkas proyek

Dengan lingkungan Python di atas, pilih pasangan IFC STEP dan IDS 1.0 yang diizinkan. [Pemeriksa lokal](scripts/periksa_ids.py) membaca keduanya tanpa mengirim atau menulis berkas.

```sh
.venv-ids/bin/python skills/bim-ids/scripts/periksa_ids.py model.ifc persyaratan.ids
```

JSON memuat hash SHA-256, versi alat, skema dan hasil per spesifikasi. Hitung objek dari `failed`. Satu objek dapat menyumbang beberapa `failures`. Telusuri `globalId` atau `stepId` pada IFC yang sama. Batasi akses laporan yang memuat nilai aktual.

Kode 0 berarti pemeriksaan lulus, termasuk kelompok opsional kosong bertanda `not_applicable`. Kode 1 menunjukkan kegagalan atau aturan belum teruji seperti beda skema dengan hitungan `null`. Kode 2 menandakan kesalahan berkas, alat atau pemanggilan.
