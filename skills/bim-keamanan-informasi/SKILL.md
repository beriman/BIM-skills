---
name: bim-keamanan-informasi
description: "Nilai sensitivitas informasi BIM dan siapkan pembagian data yang proporsional. Periksa isi ekspor, tujuan, penerima, izin dan penyimpanan sebelum pertukaran."
---

# Keamanan informasi BIM dan pembagian data

Gunakan saat menyiapkan akses model, lampiran isu, ekspor, atau penyerahan ke penerima dan layanan lain. ISO 19650-5 memandu pendekatan yang proporsional terhadap sensitivitas. Minta klasifikasi sensitivitas proyek, tujuan, kebutuhan informasi penerima, pembatasan penyimpanan dan salinan, aturan retensi, serta peran yang berwenang membuat keputusan. [acuan ISO 19650](../../references/iso-19650-workflow.md)

## Cara kerja

1. **Kenali konteks dan konsekuensi.** Catat kontainer, revisi, bagian yang dibutuhkan dan penerima. Periksa apakah isi maupun kombinasinya mengungkap informasi sensitif seperti lokasi aset penting, jalur layanan, akses gedung atau data pribadi. Jika skema klasifikasi proyek belum ditetapkan untuk isi tersebut, minta pemilik informasi menentukannya. Gunakan kode temuan dan locator yang boleh dibagikan dalam log review.
2. **Pilih pengendalian yang sepadan.** Petakan informasi minimum terhadap tujuan penerima. Gunakan tampilan terbatas, ringkasan atau potongan model yang telah ditinjau bila mencukupi. Catat peran penerima, durasi akses, kanal yang diizinkan serta batas penyalinan atau ekspor. Periksa izin secara tersendiri untuk layanan eksternal, termasuk AI, dan pastikan aturan retensi serta penggunaan ulang sesuai ketentuan proyek.
3. **Periksa salinan yang akan ditinjau.** Bandingkan ekspor dengan daftar isi yang boleh keluar. Periksa properti elemen, koordinat, nama internal, lampiran, model tertaut, metadata, serta konten tersembunyi yang dapat terbawa oleh format. Bila pemeriksaan teknis tidak tersedia, tandai batasnya dan minta pemeriksa berwenang menggunakan alat proyek. Simpan bukti hasil pengecekan pada penyimpanan yang sesuai sensitivitasnya.
4. **Serahkan keputusan ke pemilik kewenangan.** Catat versi persis, tujuan, peran penerima, kanal, batas akses dan bukti yang perlu ditinjau. Setelah tindakan oleh pihak berwenang, referensikan keputusan dan bukti distribusi. Jika muncul dugaan salah distribusi, tahan penggunaan lebih lanjut dan rujuk prosedur insiden proyek dengan menyampaikan detail secara terbatas. [Alur CDE dan transmittal](../bim-cde-revisi/SKILL.md)

## Keluaran dan verifikasi

Isi register untuk setiap salinan dan tujuan pertukaran. Catat apa yang telah diperiksa serta kontrol yang masih perlu dikonfirmasi. Simpan draf di ruang kerja internal yang diizinkan. [contoh register](assets/register.csv)

## Kriteria lulus

Tujuan, penerima dan kanal didukung aturan proyek. Isi yang dicakup bukti pemeriksaan terbatas pada kebutuhan penerima. Gunakan status siap ditinjau untuk draf yang dapat diperiksa pemilik informasi. Tahan pertukaran bila izin, sensitivitas atau isi salinan belum dapat diverifikasi.

## Kasus uji sintetis

- `SIM-SEC-01` siap ditinjau. Cuplikan P1 untuk tim koordinasi internal berisi tag dan dimensi. Pemeriksaan sampel menemukan hanya data yang diperlukan di salinan tinjauan.
- `SIM-SEC-02` perlu klarifikasi. Denah ruang layanan memuat data perangkat akses dan hendak dipakai di layanan AI eksternal. Tahan unggahan sampai pemilik informasi mengonfirmasi aturan dan keluaran minimum yang boleh digunakan.
