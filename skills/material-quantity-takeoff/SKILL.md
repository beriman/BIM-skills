---
name: material-quantity-takeoff
description: "Hitung atau audit kuantitas material dari model Revit/IFC, schedule atau gambar terukur. Gunakan untuk rekap kuantitas yang bisa dilacak, bukan penetapan harga atau pembayaran."
---

# material-quantity-takeoff

## Cara kerja
Jika akses atau alat tidak tersedia, sebutkan batasnya dan berikan daftar pemeriksaan manual. Bedakan observasi, usulan, dan hasil terverifikasi.

1. Kunci paket, model/revisi berizin, zona, fase, opsi desain, kategori, aturan pengukuran dan unit. Sepakati bruto/neto, bukaan, waste, sambungan serta pembulatan. Jangan pilih ketentuan sendiri jika kontrak belum jelas.
2. Utamakan schedule/API dengan identitas elemen dan material; ukur manual hanya dari dimensi yang dapat diverifikasi. Simpan kuantitas, unit asli, unit laporan, metode, level/zona, material, kode BOQ dan sumber per baris. Catat material tidak terpetakan dan pekerjaan yang belum dimodelkan secara terpisah; data kosong bukan nol.
3. Cegah hitungan ganda dari linked model/host, instance link, lapisan material, atau schedule yang tumpang tindih. Gunakan identitas model/revisi/instance/elemen/material yang sesuai. Jangan menambahkan waste ke kuantitas terpasang; pisahkan bila diminta sebagai estimasi pengadaan.
4. Rekonsiliasi terhadap sample gambar dan BOQ per area/kategori. Hitung pakai rumus/alat teruji, bukan perkiraan LLM. Pisahkan perbedaan metode, revisi dan lingkup; tidak perlu memaksakan angka agar sama.
5. Laporkan delta revisi dan pengecualian. Minta QS/reviewer menyetujui basis pengukuran sebelum hasil jadi dasar tender, order, atau penagihan.

Cocokkan status penggunaan sumber dalam CDE dengan tujuan rekap, misalnya estimasi awal atau tender. Gunakan model Shared untuk estimasi awal hanya jika aturan proyek mengizinkannya. Ikat hasil review QS ke versi tabel ukur, versi sumber dan aturan ukur yang diperiksa. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Hasil dan kriteria lulus
Tabel baris detail dan ringkasan dengan unit, sumber, aturan ukur, versi, dan selisih. Jumlah dapat dihitung ulang dan item yang tidak terukur diberi alasan.

## Kasus uji sintetis
Dinding uji 10 m × 3 m, satu bukaan 2 m²: 30 m² bruto, 28 m² neto hanya bila aturan mengurangkan bukaan. Duplikat ekspor link tidak menambah volume. Waste tidak masuk neto terpasang.

## Rujukan
- [Panduan resmi](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-DocumentPresent/files/GUID-F8270A42-CA71-46C7-B145-85EC2CB8E4A1.htm)
