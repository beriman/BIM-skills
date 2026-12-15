---
name: bim-kondisi-eksisting
description: "Pakai survei, point cloud, scan-to-BIM atau gambar eksisting untuk mendokumentasikan kondisi terukur. Hasilkan model eksisting bertelusur, laporan akurasi dan register area yang perlu diukur ulang."
---

# Dokumentasikan kondisi eksisting

Tetapkan keputusan yang didukung, seperti koordinasi renovasi, prefabrikasi atau inventaris aset. Tetapkan zona kerja, kelas elemen, tanggal kondisi yang direkam, kriteria cakupan, akurasi dan hak penggunaan data. Minta laporan kontrol, log stasiun tangkapan, gambar terbit, daftar area tertutup dan izin akses. Telusuri sumber dan revisinya melalui [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Cara kerja

1. Inventarisasikan berkas asli dan hasil olah. Catat tanggal pengambilan, instrumen, metode, resolusi atau kepadatan yang relevan, format, dan area yang tercakup. Simpan asal tiap klaster atau potongan point cloud sehingga hasil QA bisa dilacak ke stasiun pindai. Untuk foto dan gambar lama, catat tanggal dan cek lapangan yang mendukung pemakaian ukurannya.
2. Uji registrasi antar tangkapan dengan laporan stasiun dan overlap. Verifikasi posisi absolut memakai titik kontrol independen setelah registrasi, dengan metode [survei dan koordinat](../bim-survei-koordinat/SKILL.md). Simpan residu registrasi, residu kontrol, serta parameter transformasi dalam bukti masing-masing.
3. Petakan cakupan pemeriksaan per zona dan objek. Hitung persentase titik sampel yang punya bukti terukur dengan penyebut yang ditetapkan sebelum uji. Identifikasi oklusi dari plafon, furnitur, permukaan reflektif atau ruang tanpa akses. Tandai elemen sebagai terukur, dugaan yang ditelusurkan ke sumber, atau belum teramati. Untuk permukaan kritis yang tertutup, minta pemindaian tambahan atau ukur langsung sesuai izin pemilik.
4. Modelkan geometri dalam tingkat detail yang dibutuhkan. Catat kaidah representasi, terutama jika permukaan melengkung, tak tegak atau kasar disederhanakan. Sampel jarak model ke titik terukur pada permukaan dan potongan yang relevan. Laporkan jumlah sampel, ukuran statistik yang diminta, deviasi maksimum serta lokasi outlier. Periksa unit, transformasi dan kepadatan sebelum memutuskan penyebab selisih.
5. Jika alat pembaca tidak tersedia, minta potongan berskala, daftar residu dan tangkapan layar dengan revisi, koordinat serta ID titik. Tahan pemakaian area kritis sampai bukti dapat diperiksa. Simpan laporan cakupan, cuplikan deviasi, model eksisting sesuai izin dan [contoh register](assets/register.csv) untuk penanggung jawab desain atau survei.

## Kriteria lulus

Kontrol posisi dan deviasi model memenuhi batas untuk tujuan penggunaan. Cakupan mencapai ambang zona, seluruh permukaan kritis untuk keputusan terukur dan setiap deviasi atau oklusi punya lokasi, dampak dan PIC. Jika tanggal tangkapan lebih lama dari perubahan lapangan yang diketahui, minta verifikasi ulang.

## Kasus uji sintetis

- `SIM-EKS-01`. Potongan dinding di L02-A punya bukti untuk 98 dari 100 sampel dan seluruh permukaan kritis terukur. Residu kontrol maksimum `8 mm` dan deviasi model maksimum `12 mm` memenuhi batas `10 mm` dan `15 mm`. Cakupan `98%` memenuhi ambang `95%`. Hasil `siap_ditinjau`.
- `SIM-EKS-02`. Koridor MEP memiliki bukti untuk 82 dari 100 sampel dan plafon menutup jalur kritis. Walau residu kontrol `8 mm` dan deviasi terukur `11 mm` memenuhi batas yang sama, hasil `perlu_klarifikasi` hingga surveyor melengkapi cakupan di atas plafon.
