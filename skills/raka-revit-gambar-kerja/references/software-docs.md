# Cara memeriksa dokumentasi aplikasi

Sebelum memanggil adapter, konfirmasi aplikasi dan versi yang **terpasang**, termasuk versi API/SDK dan format keluaran. Jika user tidak memilih aplikasi, rencanakan Revit; bila Revit tidak tersedia, laporkan keterbatasannya dan tawarkan pratinjau geometri netral tanpa diam-diam mengganti aplikasi.

| Target | Mulai dari sumber resmi | Periksa sebelum memodelkan |
|---|---|---|
| Revit | [Autodesk Revit API Developer Guide](https://help.autodesk.com/view/RVT/2026/ENU/) | Versi Revit, tipe/level, koordinat dan satuan internal, transaksi, cara membaca balik elemen. |
| Blender | [Blender Python API](https://docs.blender.org/api/current/) | Pilih dokumentasi sesuai versi terpasang; cek mesh, satuan scene, sumbu, dan lokasi objek. |
| SketchUp | [Trimble SketchUp Ruby API](https://ruby.sketchup.com/) | Cek API versi terpasang, group vs geometry mentah, unit API, operasi undo dan verifikasi ukuran. |
| Rhino | [Robert McNeel & Associates RhinoCommon](https://developer.rhino3d.com/api/rhinocommon/) | Cek versi Rhino, unit dan toleransi dokumen, jenis solid, serta cara memverifikasi geometri. Rhino belum ada adapter di pilot. |

Catat halaman operasi yang benar-benar dibaca, versi, bentuk masukan, satuan, efek samping, dan cara memeriksa hasil. Jangan anggap cuplikan pencarian sebagai bukti tanda tangan API. Jika versi atau operasi belum bisa diverifikasi, keluarkan kesimpulan gambar saja. Contoh OBJ di repo adalah geometri netral dalam mm, Z-up, bukan pengganti RVT atau bukti eksekusi di salah satu aplikasi.
