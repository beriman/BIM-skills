---
name: bim-k3
description: "Kelola informasi K3 dalam BIM untuk risiko desain, konstruksi, pemeliharaan dan pembongkaran dengan lokasi, bukti pengendalian dan PIC yang dapat ditelusuri."
---

# Informasi K3 sepanjang siklus hidup aset

Gunakan ISO 19650-6 untuk menjaga konteks informasi kesehatan dan keselamatan saat beralih dari desain ke pelaksanaan, operasi dan pembongkaran. Mulai dari register risiko proyek dan versinya, model atau gambar yang berlaku, aktivitas, rencana metode yang sudah tersedia, serta prosedur eskalasi. Minta tim K3 dan penanggung jawab disiplin mengonfirmasi kriteria penilaian yang berlaku. Lihat [acuan ISO 19650](../../references/iso-19650-workflow.md).

## Langkah kerja

1. Tetapkan penggunaan informasi dan penerima berikutnya. Catat ID risiko, fase siklus hidup, elemen atau zona, aktivitas, pemicu bahaya, pihak yang dapat terpapar dan akibat yang perlu dinilai. Tautkan ke gambar atau kontainer model, revisi, grid dan viewpoint. Buat satu rekaman risiko per kondisi yang bisa ditinjau. Untuk risiko sementara, tambahkan periode atau hubungan ke urutan pekerjaan melalui [alur 4D](../bim-4d-konstruksi/SKILL.md).
2. Catat usulan pengendalian dari perencana atau tim pelaksana, penanggung jawab, tenggat dan metode yang diminta untuk memeriksanya. Minta pihak kompeten menilai kemungkinan dan dampak dengan matriks proyek serta mengonfirmasi risiko sisa setelah pengendalian. Simpan tautan ke register risiko dan bukti seperti revisi detail, inspeksi atau keputusan metode. Jika alat model atau akses dokumen belum tersedia, gunakan markup lokasi yang diizinkan dan tandai verifikasi yang tertunda.
3. Cocokkan risiko dengan perubahan desain, urutan, jalur akses, antarmuka kerja dan pekerjaan sementara. Jika bukti pengendalian kurang, kondisi lapangan berubah atau indikasi bahaya mendesak muncul, tandai area dan kegiatan terdampak serta arahkan segera kepada penanggung jawab K3 melalui prosedur setempat. Penilaian kondisi aman, penghentian atau pembukaan kembali pekerjaan, dan izin kerja menjadi kewenangan personel yang ditunjuk proyek.
4. Saat serah terima, bawakan informasi risiko sisa yang relevan untuk inspeksi, pemeliharaan, penggantian dan pembongkaran. Sertakan ID aset, akses, lokasi, kondisi pemicu, sumber dan batasan yang dikonfirmasi. Batasi bukti sensitif sesuai aturan akses proyek dan cocokkan penerima serta revisi paket melalui [alur operasi aset](../bim-operasi-aset/SKILL.md).

## Kriteria lulus

[Contoh register](assets/register.csv) mengikat kondisi risiko ke fase, lokasi, aktivitas atau aset, sumber, pengendalian yang dilaporkan, bukti dan PIC. Rekaman siap ditinjau bila informasi cukup bagi pihak kompeten untuk memeriksa keputusan dan menyiapkan serah terima risiko sisa. Jika bukti lapangan atau penilaian resmi belum tersedia, pertahankan tindakan terbuka dengan rincian verifikasi yang dibutuhkan.

## Kasus uji sintetis

- `SIM-K3-01` menautkan AHU-01 di R-201 ke risiko servis akibat energi listrik dan gerak kipas. Rujukan isolasi dan akses tersedia pada gambar serta manual. Baris siap ditinjau untuk serah informasi ke pengelola.
- `SIM-K3-02` menunjukkan bukaan OP-03 berbatasan dengan jalur angkut saat A230. Lokasi diketahui, tetapi bukti kondisi pelindung dan jalur alternatif belum tersedia. Tandai perlu klarifikasi dan eskalasikan ke koordinator K3 lapangan.
