# Dari interpretasi gambar ke operasi Revit

Lihat [workflow batch 3D](../../../workflows/revit-3d.md) untuk pembagian model, kontrak adapter MCP/API, dan pemeriksaan ukuran serta performa.

Status `proposal_only` dari planner gambar mencakup fakta geometri yang diperiksa. Gunakan pemeriksaan spesifikasi pada workflow batch 3D untuk memverifikasi orientasi, lapisan material, serta parameter tipe dan instans sebelum membuat dinding di Revit.

Alur ini memisahkan fakta gambar, intent geometri netral, lalu adapter. Pilot hanya satu partisi lurus, dua titik denah, satu level, satu tipe yang sudah ada, tanpa bukaan, join yang disengaja, dinding miring, atau penciptaan level dan tipe. Jika scope bergeser, perluas tes sebelum menambah kemampuan.

| Tujuan | Operasi di Revit | API yang diperiksa adapter |
|---|---|---|
| Cek model tujuan | Buka salinan kerja dan cek Levels, Types, dan Existing Wall | `UIDocument.Document`, `FilteredElementCollector` untuk `Level`, `WallType`, `Wall`; cocokkan model/revisi dan ID tepat. Pencarian jenis tidak sama dengan izin membuatnya. |
| Normalisasi posisi | Samakan Project Base Point/shared coordinates, level dan satuan dengan gambar | Ambil transform yang berlaku dari model/link; gunakan `UnitUtils.ConvertToInternalUnits(x, UnitTypeId.Millimeters)`. Dokumentasikan baseline/offset dan transform secara terpisah. Jangan campurkan elevasi absolut dengan offset level. |
| Pratinjau intent | Architecture → Wall; pilih type, base level, base offset, unconnected height; location line harus sesuai intent | Buat kurva rencana via `Line.CreateBound(XYZ, XYZ)` setelah nilai diubah ke satuan internal. Jangan pilih sembarang type berdasarkan nama mirip. |
| Aksi pada salinan, setelah persetujuan | Tempatkan satu Wall di salinan yang disetujui | Dalam konteks Revit API yang valid (external command, atau ExternalEvent untuk UI modeless), gunakan `Transaction`; `Wall.Create(document, curve, wallTypeId, levelId, height, offset, flip, structural)`. Gunakan elemen dan parameter sesuai versi Revit target, periksa location line, join dan constraints; cek status commit dan rollback bila verifikasi gagal sebelum commit. Tidak ada sync central. |
| Validasi | Tinjau denah dan potongan pada grid asli | Cocokkan `LocationCurve`, type, level/offset, elevasi top atau height, dan UniqueId model hasil; periksa elemen di luar scope. QA gagal bukan deliverable. |

Model tidak menjalankan kode arbitrer, memilih target, atau memberi dirinya persetujuan. Host memeriksa versi Revit berdasarkan instalasi nyata, model dan izin sebelum menulis. Tidak tersedianya adapter menghasilkan analisis/pratinjau saja.

Rujukan Autodesk: [Revit API Developer Guide](https://help.autodesk.com/view/RVT/2026/ENU/) dan [UnitUtils.ConvertToInternalUnits](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-API-MainReference/files/html/b5e8d065-d274-62f8-7b5d-89722f7c44f3.htm).
