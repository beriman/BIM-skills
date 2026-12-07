# BIM-skills


SOP dan harness lintas model untuk BIM dan manajemen konstruksi, dimulai dari RAKA. Skill bisa dibaca GPT, Qwen, atau LLM lain; harness memegang batas tindakan. Repo contoh ini tidak tersambung ke CDE mana pun dan tidak menyimpan data proyek.

## Isi

- [Gambar Kerja ke Revit](skills/raka-revit-gambar-kerja/SKILL.md): SOP dari gambar yang berlaku sampai pemeriksaan hasil.
- `src/harness.mjs`: harness read-only dengan adapter model/alat terinjeksi; model tidak memegang handler MCP.
- `test/harness.test.mjs`: contoh sintetis, tanpa akun atau biaya.

Jalankan `node --test` (Node.js 22+). Tidak perlu instal dependensi.

## Integrasi yang belum dipasang

Adapter GPT atau Qwen memetakan tool call ke `{name, args}`. Adapter CDE/MCP mengembalikan identitas proyek, dokumen dan revisi yang terverifikasi. Pemeriksaan izin ini dikerjakan host dari identitas pengguna; jangan isi metadata itu dari jawaban model. Format data contoh bukan API produksi. Harness melampirkan sumber yang lolos pemeriksaan akses, bukan memverifikasi semua klaim dalam teks draf.

Versi ini tidak menyediakan aksi edit. Fase berikutnya adalah add-in Revit Windows yang baca model yang diizinkan, lalu perubahan pada salinan dengan persetujuan spesifik, cek ulang revisi serta nilai awal, transaksi, dan jejak perubahan. Tidak ada sync central otomatis.
