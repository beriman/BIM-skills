---
name: bim-4d-konstruksi
description: "Susun dan periksa 4D konstruksi dari model BIM dan baseline WBS. Uji cakupan elemen, urutan aktivitas dan jeda, lalu bandingkan progres rencana dengan aktual pada tanggal data."
---

# 4D · Model dan jadwal konstruksi

## Masukan

Hasil 3D dan QA untuk zona/paket yang sama, daftar ID elemen dan revisi model, WBS, jadwal baseline berversi, kalender, milestone dan logika aktivitas yang dikonfirmasi planner. Jika meninjau progres, siapkan juga update aktual dan tanggal data.

Ikuti persyaratan pertukaran proyek untuk memastikan revisi model dan baseline jadwal boleh dipakai bersama untuk tujuan 4D yang diminta. Bila lingkup proyek mencakup informasi K3 menurut ISO 19650-6, tautkan ID, lokasi, status dan penanggung jawab risiko ke aktivitas terkait agar konteksnya terbawa saat urutan ditinjau. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Tetapkan area dan periode yang diperiksa. Catat ID/versi baseline, tanggal data, kalender, serta sumber status dan persetujuan.
2. Catat pasangan ID elemen, kode WBS dan ID aktivitas. Untuk pekerjaan bertahap, nyatakan pembagian elemen atau kelompok, cakupan tiap hubungan, dan alasan. Catat pekerjaan tanpa elemen model, seperti inspeksi atau pengadaan, agar tetap terlihat dalam urutan.
3. Periksa setiap pasangan terhadap jadwal dan revisi model. Cek durasi, milestone, hubungan pendahulu/penerus, jeda dan overlap sesuai logika yang disetujui. Untuk pilot, periksa hubungan finish-to-start pada tingkat tanggal.
4. Tunjukkan urutan dan daftar ketidaksesuaian kepada planner. Saat merekonsiliasi update, simpan perbandingan baseline dan aktual dengan tanggal data serta dampak perubahan.

## Jalankan pemeriksaan 4D

Ikuti [panduan proyek](../../workflows/proyek-bim.md) dan coba [contoh proyek](../../examples/proyek-bim.json) dari akar paket dengan Node.js 22+. Gunakan folder keluaran baru.

```sh
node scripts/bim.mjs proyek examples/proyek-bim.json --tahap 4D --out ./hasil-4d
```

1. Pada salinan JSON, sesuaikan `schedule.containerId`, `modelRevision`, `baseline`, `source` dan `project.asOf` dengan bukti yang berlaku. Gunakan `calendar_days` hanya bila semua hari kalender dihitung. Untuk hari kerja khusus atau jenis hubungan lain, minta verifikasi di perangkat penjadwalan proyek.
2. Isi `schedule.activities` dengan `id` unik, `title`, `wbs`, `start`, `finish`, `predecessors` dan `elementIds`. Daftar boleh tidak berurutan. Gunakan `[]` untuk aktivitas tanpa pendahulu. Kedua tanggal dihitung penuh. Hubungan `{"id":"A220","lagDays":1}` berarti penerus paling awal dimulai dua hari setelah A220 selesai karena ada satu hari jeda penuh.
3. Petakan setiap elemen ke satu aktivitas pemasangan. Beberapa elemen boleh masuk aktivitas yang sama. Untuk inspeksi tanpa elemen, gunakan `elementIds: []` dan isi `nonModelReason`. Pecah objek atau tinjau pembagian secara terpisah bila satu elemen memerlukan beberapa aktivitas.
4. Jika progres diketahui, isi `actualSource` dan `actualPct` antara 0 dan 100. Cantumkan `actualStart` saat pekerjaan berjalan dan `actualFinish` saat 100%. Tanggal aktual tidak boleh melewati tanggal data. Tanpa bukti, kosongkan seluruh isian aktual. Nilai nol membutuhkan bukti.

Rencana dihitung linier pada akhir tanggal data, berdasarkan jumlah hari yang telah berlalu dalam rentang aktivitas dibagi durasi inklusif. Selisih adalah aktual dikurangi rencana dalam poin persentase. Periksa basis ukur dengan planner sebelum memakai perbedaan ini untuk menilai [progres terukur](../bim-perubahan-progres/SKILL.md).

## Keluaran dan kriteria lulus

Satu register berisi ID elemen dan revisi model, WBS, ID aktivitas, nomor baseline, tanggal rencana dan aktual bila tersedia, status pemetaan serta referensi pemeriksaan. Cakupan dan urutan bisa ditelusuri, termasuk aktivitas tanpa model dan elemen yang belum terpetakan.

## Kondisi berhenti

Tahan pemetaan atau kesimpulan urutan bila model/QA belum siap, revisi model atau baseline tak cocok, aktivitas atau WBS tidak ditemukan, atau logika jadwal belum terverifikasi. Minta konfirmasi planner untuk bagian yang terdampak.

## Kasus uji sintetis

Rekam pemetaan elemen ke aktivitas dan status prasyarat 3D pada [contoh register](assets/register.csv) (`SIM-4D-01` dan `SIM-4D-02`).

P1 → `L02.PARTISI` → `A220` pada baseline `BL-L2-R02`, setelah `A210`. Jika 3D belum siap, tahap 4D tetap tertahan. Jalankan `node examples/contractor-package.mjs --stage 4D`.

Pada contoh proyek, A230 berlangsung 20–23 Oktober 2026. Pada akhir 21 Oktober, rencana P2 mencapai 50% dan aktual 40%, selisih −10 poin persentase. Ubah awal A240 ke 24 Oktober di salinan JSON. Jeda satu hari dari akhir A230 belum terpenuhi sehingga muncul `planned_fs_conflict`. Tinjau dengan planner sebelum mengubah baseline.
