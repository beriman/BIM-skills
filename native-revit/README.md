# Uji native BIM-skills pada Revit 2024

Pilot desktop ini membuat satu partisi sintetis dari PDF vektor contoh. MCP memakai stdio dan antrean berkas privat. Add-in hanya membuat dokumen metrik baru untuk payload sintetis yang telah dipratinjau dan disetujui. Model proyek yang sedang terbuka berada di luar cakupan.

## Lingkungan

- Windows dan Autodesk Revit 2024 dengan lisensi yang sudah tersedia.
- .NET Framework 4.8, `RevitAPI.dll` serta `RevitAPIUI.dll` dari instalasi Revit 2024.
- Node.js 22+ dan Poppler (`pdftotext` dan `pdftoppm`) pada PATH.
- Satu folder kerja privat untuk hasil pilot. Gambar, crop, bitmap dan RVT tetap berada di folder tersebut.

Di PowerShell, buat folder pilot baru dan set `BIM_REVIT_PILOT_DIR` ke path absolutnya. Kompilasikan dan daftar manifest pengguna dengan `.\native-revit\build-revit2024.ps1 -OutputDirectory <folder-build-absolut> -Register`. Buka Revit dari sesi yang mewarisi variabel tersebut. Revit meminta persetujuan operator untuk memuat add-in build lokal yang belum ditandatangani.

## Jalur MCP dan QA

- Pengaturan MCP lokal menggunakan `node` sebagai command, `<repo>\native-revit\mcp-server.mjs` sebagai argumen, dan `BIM_REVIT_PILOT_DIR` pada env server. Tool `preview_revit_pilot` membaca PDF sintetis berizin dari region yang diketahui dan menyiapkan batch. Review ID batch, bukti sumber, posisi, ukuran dan bahan pada keluarannya.
- Persetujuan lokal dicatat dengan `node native-revit/mcp-server.mjs --approve <batch-id>`. `queue_revit_pilot` hanya menerima ID preview yang sama. `node native-revit/mcp-smoke.mjs --approve-synthetic` adalah uji MCP stdio end-to-end yang juga memeriksa penolakan antrean sebelum persetujuan.
- Add-in memeriksa ulang hash payload, persetujuan lokal dan bitmap. Dalam transaksi pada dokumen tersendiri, add-in membuat Basic Wall, material dan lapisan, parameter bawaan serta appearance asset yang diperlukan. QA dilakukan sebelum commit. Add-in menyimpan RVT baru lalu menutup dan membukanya kembali pada mesin Revit untuk QA kedua dan ekspor view Realistic.
- Gunakan `revit_pilot_result` atau `node native-revit/mcp-smoke.mjs --status <batch-id>` untuk membaca receipt. Status `verified` hanya muncul setelah buka ulang native dan ekspor view berhasil. Buka RVT itu di UI Revit untuk memeriksa tampilan Realistic dan bandingkan dengan bukti. Revit menempatkan bitmap eksternal lokal pada appearance asset; sertakan bitmap dan resolver yang cocok jika memindahkan model.
- Jika proses terputus atau status belum pasti, periksa marker `running-*.json`, receipt dan RVT pada folder pilot. Dengan marker `running`, proses berikutnya menahan duplikasi. Untuk uji ulang setelah diagnosis, gunakan folder run baru sesuai tujuan.

[Autodesk Developer Requirements 2024](https://help.autodesk.com/cloudhelp/2024/ENU/Revit-API/files/Revit_API_Developers_Guide/Introduction/Getting_Started/Welcome_to_the_Revit_Platform_API/Revit_API_Revit_API_Developers_Guide_Introduction_Getting_Started_Welcome_to_the_Revit_Platform_API_Development_Requirements_html.html) · [Autodesk Add-in Manifest](https://help.autodesk.com/cloudhelp/2024/ENU/Revit-API/files/Revit_API_Developers_Guide/Introduction/Getting_Started/Using_the_Autodesk_Revit_API/Revit_API_Revit_API_Developers_Guide_Introduction_Getting_Started_Using_the_Autodesk_Revit_API_Registration_of_add_ins_html.html) · [MCP stdio](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports)