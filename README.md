# BilMotion Animation AI (`bilmotion-anim-ai`)

Sistem otomatis pembuat **Konsep & Video Animasi 2D Flat Design 4K 60 FPS (~70–80 MB True-CBR)** untuk Gemini Web App Mode **"Tugas"** (portable di akun Google mana pun yang memiliki folder Google Drive `Anim Code`).

## Alur Kerja
1. Cek folder Drive `Anim Code / Konsep Animasi`:
   - **Kosong** $\rightarrow$ Jalankan `skill/concept_generator.md`: analisa hari (WIB), cek riwayat nama file `Mesin_<Hari>_*` di `Sudah di Eksekusi`, lalu buat **5 file `.txt` konsep unik** ke `Konsep Animasi`.
   - **Ada `.txt`** $\rightarrow$ Jalankan `skill/code_animation.md`: ambil **1 `.txt` terlama (FIFO)**, tulis script `(ctx, t, opts, Zdog, gsap)`, cek visual contact-sheet 6 keyframe (`--preview`), render **4K 60fps True-CBR ~75 MB** (`node scripts/render_anim.mjs`), kirim MP4 langsung di chat, lalu pindahkan `.txt` ke `Sudah di Eksekusi`.

## Pengujian Lokal
```bash
node scripts/render_anim.mjs scratch/demo.js --preview scratch/preview.png
node scripts/render_anim.mjs scratch/demo.js --out output/demo_4k.mp4
```
