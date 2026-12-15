# Katalog skill BIM kontraktor

Terapkan [Pengelolaan informasi BIM dengan ISO 19650](bim-iso-19650/SKILL.md) di setiap tahap. [Panduan lintas tahap](../references/iso-19650-workflow.md) memetakan bagian 1–6, peran dan keputusan yang perlu dicatat.

Gunakan urutan ini untuk menyiapkan paket dan meninjau hasil setiap tahap. Mulai dari Tahap 0 setiap kali paket, tujuan, atau revisi sumber berubah.

| Urutan | Skill | Bawa ke tahap berikutnya |
| --- | --- | --- |
| 0 | [Penerimaan paket dan Pemahaman Proyek](bim-kontraktor-paket-awal/SKILL.md) | Register berlaku, ruang lingkup, keputusan, bukti dan draf klarifikasi. |
| 1 | [TIDP per task team](tidp-task-information-delivery/SKILL.md) | Rencana penyerahan tiap tim dengan ID kontainer, PIC, tenggat dan dependensi. |
| 2 | [MIDP lintas tim](midp-master-information-delivery/SKILL.md) | Baseline rencana penyerahan yang menautkan setiap baris ke versi TIDP. |
| 3 | [2D · Denah dinding dan partisi](bim-2d-gambar-kerja/SKILL.md) | Denah berdimensi, sumbu dan kontur, ID, tipe, tebal serta revisi sumber. |
| 4 | [3D · Gambar kerja ke model](raka-revit-gambar-kerja/SKILL.md) | Usulan geometri dan identitas elemen, grid, level, revisi sumber, serta QA. |
| 5 | [4D · Model dan jadwal](bim-4d-konstruksi/SKILL.md) | Pemetaan elemen ke WBS dan aktivitas pada baseline yang diperiksa. |
| 6 | [5D · Kuantitas dan biaya](bim-5d-kuantitas-biaya/SKILL.md) | Rekonsiliasi kuantitas dengan BoQ dan estimasi bertanggal. |
| 7 | [6D · Data sesuai profil proyek](bim-6d-data-proyek/SKILL.md) | Daftar atribut 6D, sumber, metode, dan hasil pemeriksaan. |
| 8 | [7D · Data sesuai profil proyek](bim-7d-data-proyek/SKILL.md) | Daftar atribut 7D, sumber, tujuan penggunaan, dan bukti kelengkapan. |

TIDP adalah prasyarat MIDP. Setelah pemeriksaan paket dan Tahap 0, pilih 2D, 3D atau keduanya. [Panduan gambar dan model](../workflows/gambar-2d-3d.md) menjelaskan cara memakai ukuran sendiri dan mengekspor berkas. Dalam pilot, 4D–7D masing-masing memakai hasil 3D dan bukti tahapnya sendiri. Urutan tabel membantu belajar dan meninjau keluaran. Ikuti dependensi tambahan yang ditetapkan proyek.

## Subskill Tahap 0

1. [Tetapkan kebutuhan baca](bim-proyek-lingkup-baca/SKILL.md) untuk satu proyek, area dan tujuan.
2. [Cari sumber yang berlaku](bim-proyek-cari-sumber/SKILL.md) lewat indeks sebelum membuka isi.
3. [Baca dan ekstrak bukti](bim-proyek-ekstrak-bukti/SKILL.md) dari bagian dokumen yang relevan.
4. [Rekonsiliasi dan lanjutkan dari memori](bim-proyek-sintesis-memori/SKILL.md) untuk memeriksa bukti, konflik dan perubahan.

[Contoh pembacaan terarah dan pemakaian memori](../workflows/pemahaman-proyek.md)

## Skill pendukung

- [QA/QC Model BIM](bim-model-quality-check/SKILL.md) untuk memeriksa model dan bukti sebelum dipakai.
- [Clash Detection di Navisworks Manage](navisworks-clash-detection/SKILL.md) saat koordinasi model memerlukan pemeriksaan clash.
- [Draf RFI dari Clash](bim-clash-rfi-draft/SKILL.md) saat benturan perlu klarifikasi dari pihak berwenang.
- [Material Takeoff](material-quantity-takeoff/SKILL.md) untuk dasar pengukuran sebelum rekonsiliasi 5D.

[Workflow, manifest dan cara menjalankan contoh per tahap](../workflows/kontraktor-paket-awal.md)
