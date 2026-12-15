# Tahap 0 · Pembacaan proyek terarah

AI mulai dari pertanyaan yang harus dijawab untuk satu tugas. AI memakai register atau indeks berizin untuk menemukan revisi dan lokasi yang diperlukan, lalu membaca bagian itu. Jumlah pembacaan dihitung per kombinasi ID dokumen, revisi dan lokasi bukti. Satu lokasi dapat menjawab beberapa pertanyaan.

| Urutan | Subskill | Keluaran |
| --- | --- | --- |
| A | [Tetapkan kebutuhan baca](../skills/bim-proyek-lingkup-baca/SKILL.md) | Tujuan, lingkup dan pertanyaan wajib untuk tugas. |
| B | [Cari sumber yang berlaku](../skills/bim-proyek-cari-sumber/SKILL.md) | ID/revisi/locator per pertanyaan, atau gap pencarian. |
| C | [Baca dan ekstrak bukti](../skills/bim-proyek-ekstrak-bukti/SKILL.md) | Fakta per lokasi bukti dan sumber pembanding. |
| D | [Rekonsiliasi dan lanjutkan dari memori](../skills/bim-proyek-sintesis-memori/SKILL.md) | Draf privat, daftar konflik dan pertanyaan terarah. |

Saat melanjutkan sesi, lakukan pemeriksaan memori tahap D sebelum pencarian baru. Pakai kembali topik yang cakupan sumber dan buktinya lolos pengecekan. Cari ulang topik yang terdampak perubahan, akses atau pertanyaan baru. Jika cakupan pencarian belum lengkap, pekerjaan yang bergantung pada topik tersebut tetap tertahan.

## Jalankan contoh

```sh
node examples/project-reading.mjs
node examples/project-reading.mjs --budget 2
node examples/project-reading.mjs --conflict
node --test
```

Kasus lengkap menggunakan enam topik dari empat lokasi. Lantai, grid dan satuan dibaca bersama dari satu potongan. Sesi berikutnya memeriksa ulang memori dan menggunakan kembali enam topik dengan nol pembacaan lokasi baru. Setelah kriteria penerimaan BEP berubah, pembacaan baru terbatas pada satu lokasi. Kasus batas baca dan konflik menghasilkan `needs_project_context` dengan alasan dan pertanyaan per topik. CLI keluar dengan kode 1 jika ada topik wajib yang belum siap.

## Adapter host

Panggil [`readProjectContext(input, host)`](../src/project-reading.mjs) dengan `context` berisi `projectId`, `scopeId` dan `purpose`. `requiredTopics` menambahkan pertanyaan khusus tugas ke enam topik Tahap 0. Batas pilot `maxReads` default 12 lokasi dan `maxSourcesPerTopic` default 4 lokasi per topik. Atur sesuai kebutuhan. Batas ini mengukur permintaan pembacaan lokasi, termasuk permintaan yang gagal, dan terpisah dari pemeriksaan metadata.

- `authorizeContext(context)` memakai akses proyek, area dan tujuan pengguna.
- `findTopicSources({context, topic, limit})` memakai indeks metadata berizin dan mengembalikan `{complete, sources}`. Referensi memakai `{projectId, id, revision, locator}`. `complete: true` menyatakan semua lokasi material untuk topik tercakup dalam hasil. Bila pencarian terpotong atau cakupan register belum pasti, gunakan `complete: false`. Host menyaring revisi yang berlaku, peruntukan dan izin.
- `readTopicEvidence({context, source, topics})` memeriksa ulang otorisasi sebelum membaca cuplikan, kemudian mengembalikan daftar `{topic, value, basis}` untuk pertanyaan yang diminta. Gunakan `null` bila lokasi tidak bisa diperiksa dan `[]` bila lokasi sudah diperiksa tetapi tidak memuat jawaban. Pengembalian `basis: "decision"` memerlukan keputusan pihak berwenang sebagai sumber.
- `evidenceSupports({context, topic, value, basis, source})` memeriksa bahwa lokasi masih berlaku dan mendukung nilai serta basisnya. Host dapat memakai indeks fakta yang terikat ke revisi untuk mengurangi pembacaan berulang. Gunakan kondisi izin dan revisi yang konsisten selama sesi; mulai ulang evaluasi jika snapshot proyek berubah.
- `loadPrivateDraft` dan `appendPrivateDraft` menggunakan kontrak dari [Tahap 0](../src/project-understanding.mjs). Untuk memakai kembali memori, sediakan `canReuseTopic({context, topic, sources})` yang memeriksa bahwa cakupan sumber yang relevan dan dasar kesimpulan topik masih berlaku. Lokasi bukti lama yang tetap dapat dibaca belum cukup jika ada sumber baru yang dapat mengubah kesimpulan. Jika host belum bisa memastikan cakupan, kembalikan `false` agar topik dicari ulang.

Hasil menggunakan skema draf Tahap 0 yang sama. Dalam workflow kontraktor, simpan draf ke host privat atau teruskan fakta dan alternatif konflik sebagai usulan dengan referensi yang utuh. [Evaluator paket kontraktor](kontraktor-paket-awal.md) tetap mengecek sumber paket dan bukti yang berlaku sebelum meneruskannya ke 3D–7D. Contoh ini memakai fakta yang sudah ditranskripsi dan memori dalam proses. Ekstraksi AI langsung dari PDF/DWG/CDE belum diuji melalui alur ini.
