---
name: bim-perubahan-progres
description: "Rekonsiliasi progres terukur dengan baseline 4D dan kuantitas 5D serta telusuri perubahan desain dari usulan sampai keputusan dan revisi yang berlaku."
---

# Perubahan desain dan progres konstruksi

Gunakan saat menutup periode progres atau saat instruksi, RFI, temuan inspeksi atau kondisi lapangan dapat mengubah pekerjaan. Kunci tanggal data, batas zona, versi baseline jadwal, revisi model dan gambar, serta BoQ dan aturan ukur. Minta bukti pengukuran, buku harian atau laporan inspeksi yang menyebut elemen, lokasi, lot, satuan dan tanggal. Periksa sumber dan status penggunaan menurut [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Cocokkan ID elemen dan lokasi dengan WBS, aktivitas dan item BoQ. Catat basis ukur, pembobotan tahapan, apakah nilai kumulatif atau periode ini, dan apakah kuantitas harus sudah diterima QA/QC untuk diakui. Untuk pekerjaan parsial, ukur bagian yang benar-benar tercakup bukti. Cocokkan lot dan pencatatan periode sebelumnya untuk mencegah hitung ganda atau klaim progres untuk pekerjaan di luar zona.
2. Rekonsiliasi rencana pada tanggal data, kuantitas yang dilaporkan dan kuantitas yang terbukti pada basis ukur yang sama. Catat alasan selisih, tanggal mulai atau selesai aktual yang didukung dan pekerjaan tersisa. Periksa dampak pada kegiatan penerus, milestone dan prakiraan penyelesaian dengan planner memakai [alur 4D](../bim-4d-konstruksi/SKILL.md). Pertahankan snapshot baseline dan catat pembaruan aktual serta prakiraan pada rekaman berversi.
3. Untuk perubahan desain, beri satu ID per usulan. Catat sebab, elemen dan gambar/revisi yang terdampak, usulan, keputusan yang diminta serta hubungan ke RFI atau instruksi. Hitung delta kuantitas pada lingkup yang sepadan dan tandai asumsi tarif atau biaya melalui [alur 5D](../bim-5d-kuantitas-biaya/SKILL.md). Minta planner menilai urutan dan waktu serta QS menilai perubahan kuantitas, tarif dan potensi rework. Simpan dampak sementara dengan dasar dan tanggalnya.
4. Cocokkan jawaban RFI, keputusan desain, instruksi kontraktual dan revisi yang diterbitkan sesuai kewenangan proyek. Jika sumber, akses alat, tanda tangan atau instruksi masih kurang, catat pemilik dan pertanyaan yang menghambat, lalu tahan perubahan pada dokumen dan baseline terkait. Setelah keputusan berwenang tercatat, tautkan versi lama dan baru serta teruskan draf dampak kepada PIC dokumen, planner dan QS melalui alur proyek untuk pemeriksaan ulang.

## Kriteria lulus

[Contoh register](assets/register.csv) menunjukkan hubungan elemen, aktivitas, BoQ, tanggal data, rencana, laporan, bukti aktual dan tindakan. Planner dan QS dapat menelusuri dasar setiap pengakuan progres. Keputusan desain dan perubahan kontrak punya rujukan dan pihak berwenang masing-masing. Siapkan catatan sebagai draf tinjauan dan bawa keputusan yang terdokumentasi ke [as-built](../bim-as-built/SKILL.md).

## Kasus uji sintetis

- `SIM-PRO-01` menunjukkan P1 dilaporkan 8,64 m² dan terbukti 6,48 m² pada lot yang diterima QA/QC. Pada rencana kumulatif 8,64 m², hasil fisik 75% dan selisih −2,16 m² siap ditinjau planner dan QS.
- `SIM-PRO-02` mencatat usulan rute DU-01 menjadi 7,20 m dari 6,40 m. Selisih 0,80 m adalah usulan dan kolom kuantitas terverifikasi kosong. Perubahan menunggu keputusan desain dan pemeriksaan dampak sebelum revisi baseline atau BoQ.
