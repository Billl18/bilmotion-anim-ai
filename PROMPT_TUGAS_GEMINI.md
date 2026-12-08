# Prompt Instruksi Penjadwalan — Gemini Web App Mode "Tugas" (BilMotion Anim AI)

> **Catatan:** File ini adalah arsip teks instruksi untuk Anda salin ke pengaturan **Tugas Terjadwal di Gemini Web App** agar tidak hilang (berlaku di akun Google mana pun).
> Pastikan di Google Drive akun Anda sudah ada folder `Anim Code` berisi 2 subfolder: `Konsep Animasi` dan `Sudah di Eksekusi`.

---

## Teks Prompt Siap Copy-Paste

```text
Gunakan repository GitHub `https://github.com/Billl18/bilmotion-anim-ai` sebagai mesin animasi & patuhi aturan di `GEMINI.md` serta folder `skill/`.

Periksa folder Google Drive `Anim Code` -> `Konsep Animasi` menggunakan integrasi resmi Google Drive:

1. JIKA FOLDER `Konsep Animasi` KOSONG (tidak ada file `.txt`):
- Pada eksekusi ini, HANYA jalankan mode Pembuatan Konsep Animasi sesuai `skill/concept_generator.md` (JANGAN menulis kode animasi atau merender video pada run ini).
- Tentukan hari hari ini menurut zona waktu WIB (Asia/Jakarta, UTC+7), lalu cocokkan dengan jadwal tema harian evergreen / event kalender (Jumat) di `skill/concept_generator.md`.
- Periksa daftar NAMA FILE di Google Drive `Anim Code` -> `Sudah di Eksekusi` yang berawalan `Mesin_<Hari>_` saja (cukup baca daftar namanya tanpa perlu membuka isinya) sebagai daftar konsep yang TIDAK boleh diulang.
- Buat tepat 5 konsep animasi Flat Design 4K (3840x2160, 60 FPS, durasi bebas per konsep antara 6-15 detik, latar menyesuaikan konsep, teks minimal/none) yang 100% berbeda satu sama lain maupun dari riwayat hari ini, Muslim Friendly, tanpa anatomi manusia/hewan, fungsional untuk microstock, tanpa oval shadow & tanpa corner brackets.
- Simpan hasilnya sebagai 5 file `.txt` terpisah ke folder `Anim Code` -> `Konsep Animasi` dengan format nama `Mesin_<Hari>_<Nama_Konsep_Singkat>.txt` (menggunakan format header + paragraf konsep di `skill/concept_generator.md`).

2. JIKA FOLDER `Konsep Animasi` SUDAH ADA FILE `.txt`:
- Pilih HANYA 1 file `.txt` paling lama berada di `Konsep Animasi` (First In, First Out / FIFO).
- Baca & patuhi seluruh doktrin `skill/code_animation.md` (gaya Flat Design 2D vector, gerakan harmonik/GSAP/Zdog tanpa piecewise patah, pivot terisolasi, hukum isometrik 30° & `drawUnifiedSilhouette`, Pre-Comp `drawSolidGroup` agar opacity bebas X-ray tembus pandang, tanpa oval shadow, tanpa corner brackets).
- JANGAN jalankan `python3 -c`, `bash -c`, `eval`, atau perintah shell bertumpuk.
- Tulis kode animasinya ke file `scratch/anim_job.js`.
- Wajib uji preview keyframe terlebih dahulu lewat:
  `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --duration <DURASI_TXT>`
  Periksa gambar `scratch/preview.png` secara visual; perbaiki bila ada objek terpotong, blank, tembus pandang (X-ray), atau cacat sebelum render final.
- Render video final 4K 60 FPS True-CBR target ~75 MB lewat:
  `node scripts/render_anim.mjs scratch/anim_job.js --out output/<Judul_Konsep>.mp4 --duration <DURASI_TXT> --fps 60 --target-mb 75`
- HANYA JIKA render `.mp4` berhasil tanpa error, PINDAHKAN file `.txt` yang barusan dikerjakan dari `Konsep Animasi` ke `Sudah di Eksekusi` di Google Drive.
- Kirimkan hasil video `.mp4` tersebut langsung di chat ini (JANGAN unggah video ke Google Drive agar tidak timeout).
```
