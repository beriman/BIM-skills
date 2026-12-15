---
name: bim-operasi-aset
description: "Kelola informasi BIM saat inspeksi, pemeliharaan atau penggantian aset dengan mencatat pemicu, memeriksa bukti pekerjaan dan menyiapkan rekonsiliasi AIM dengan CMMS."
---

# Operasi, pemeliharaan dan pembaruan informasi aset

Gunakan ketika inspeksi, pekerjaan berkala, kerusakan, modifikasi, atau penggantian aset dapat mengubah informasi yang dipakai pengelola. Rujuk [acuan ISO 19650](../../references/iso-19650-workflow.md) untuk perubahan informasi operasi dan [serah terima BIM](../bim-serah-terima/SKILL.md) untuk versi awal AIM yang diterima.

## Masukan

Siapkan AIR yang berlaku, AIM atau register aset terakhir yang diterima, ekspor CMMS (sistem pengelolaan pemeliharaan), manual O&M, dan bukti kejadian seperti perintah kerja, inspeksi, tag, nomor seri atau foto pelat nama. Konfirmasi pemilik setiap data, hak akses, dan sistem pencatat yang berwenang untuk identitas, lokasi, histori dan status pekerjaan.

Bila data awal atau pembaruannya memakai [COBie](../bim-cobie/SKILL.md), cocokkan edisi, ID unit, tag, ruang, kegiatan dan dokumen dengan versi yang diterima. Pertahankan riwayat penggantian unit serta hasil uji impor di lingkungan terpisah.

## Langkah kerja

1. Buka rekaman kejadian dengan ID unik, tanggal kejadian serta tanggal efektif perubahan bila sudah ditetapkan. Catat pemicu dan keputusan yang membutuhkan pembaruan. Kaitkan lokasi, tag aset dan komponen, ID AIM, ID CMMS serta perintah kerja. Periksa padanan pada versi terakhir yang diterima.
2. Verifikasi perubahan lapangan dan catat nilai sebelum serta sesudah, satuan, sumber, revisi dan locator. Bedakan penggantian komponen dari penggantian seluruh aset. Ikuti aturan identitas proyek untuk mengakhiri aset lama, membuat ID baru, atau mempertahankan tag induk. Saat dua sumber bertentangan, pertahankan kedua bukti dan minta pengelola menetapkan identitas yang berlaku.
3. Rancang perubahan pekerjaan pemeliharaan yang terdampak. Tautkan manual pabrikan untuk interval, inspeksi berikutnya, suku cadang, dan syarat garansi. Jika perubahan menyentuh fungsi atau konfigurasi sistem, kaitkan bukti [commissioning dan uji fungsi](../bim-commissioning/SKILL.md) yang disyaratkan pengelola. Simpan histori pekerjaan dan identitas komponen lama. Cocokkan [risiko sisa K3](../bim-k3/SKILL.md) di AIM dengan lokasi, pemicu dan pengendalian terkini. Bila perubahan memengaruhi risiko, minta penilaian ulang dan teruskan ID risiko, bukti serta keputusan kepada pengelola.
4. Siapkan draf perubahan AIM dan CMMS dengan daftar rekaman yang akan ditambah, diubah, atau dinonaktifkan. Tinjau pada ekspor atau lingkungan uji dan bandingkan kunci aset, nilai, relasi, serta duplikasi. Jika akses ke salah satu sistem tidak tersedia, minta ekspor bertanggal dan beri status verifikasi tertunda. Jangan sinkronkan pembaruan sebelum penanggung jawab aset mencatat keputusan.
5. Setelah pengelola mengesahkan dan menjalankan perubahan, cocokkan ID sebelum dan sesudah, tanggal efektif, perintah kerja, dan versi AIM. Arsipkan rekonsiliasi dan laporkan bagian yang gagal atau belum diterapkan agar dapat diperiksa ulang.

## Kriteria lulus

Isi [contoh register](assets/register.csv) untuk menelusuri kejadian, aset, bukti dan tindakan berikutnya. Siapkan pembaruan untuk review setelah identitas terverifikasi, perubahan diuji di kedua sistem, bukti dan tanggal dapat ditelusuri, serta histori lama dipertahankan. Tahan perubahan bila serial, padanan ID, bukti pelaksanaan atau penanggung jawab belum terkonfirmasi.

## Kasus uji sintetis

- `SIM-OPS-01` menautkan `WO-047` R02 ke penggantian motor `AHU-01/M1`. Serial baru `MTR-203` terverifikasi. Uji rekonsiliasi mempertahankan tag induk dan histori motor lama `MTR-081`. Baris `siap_ditinjau` untuk keputusan pengelola.
- `SIM-OPS-02` mencatat inspeksi motor `AHU-02/M1`. Tag CMMS belum terpetakan dan pelat nama tidak terbaca. Baris `perlu_klarifikasi`, dengan permintaan verifikasi identitas di lokasi.
