# BilMotion SVG & Physics Animation AI (`bilmotion-anim-ai`)

Sistem otomatis pembuat **Animasi Vector 2D & Isometric 4K 60 FPS (~70–80 MB True-CBR)** untuk Gemini Web App Mode **"Tugas"** menggunakan arsitektur **Hierarchical SVG Layer Graph (`bm.SvgScene`)** + **Analytical Motion & Physics Engine (`bm`)** + **Pre-Render Multi-Stage QA Auditor**.

## Kategori Produk Utama
1. **`cutout_greenscreen`**: Objek komposit utuh (mis. HP + Kartu NFC + Badge Verified) di atas Chroma Key **`#00FF00`** dengan tepi vector solid tajam tanpa halo/blur agar mudah di-remove background & dijadikan elemen cutout.
2. **`full_footage`**: Footage vector penuh berlapis lengkap (latar, properti kedalaman, hero utama, elemen aksen).

## Alur Kerja Otonom (`Anim Code`)
1. Pastikan folder Google Drive `Anim Code` berisi `01_Wajib_Mirip`, `02_Referensi_Gaya`, `Konsep Animasi`, dan `Sudah di Eksekusi`.
2. Engine **selalu menghasilkan 1 animasi 4K** per eksekusi (prioritas: `01_Wajib_Mirip` $\rightarrow$ `02_Referensi_Gaya` $\rightarrow$ `Konsep Animasi` $\rightarrow$ `AUTO MESIN` seimbang berdasarkan tema WIB & 15–30 riwayat `MESIN_` terakhir di `Sudah di Eksekusi`).
3. Wajib susun **`scratch/blueprint.txt`** + generate gambar **`scratch/storyboard.png`** (panel storyboard gaya vector + panah gerak) sebelum menulis kode.
4. Tulis **`scratch/anim_job.js`** dengan `bm.SvgScene` (layer `<g>` + Pre-Comp opacity anti X-ray) dan `bm.sequence` / `bm.steeringTrack` / `bm.bounceTrajectory` / `bm.stepSpring` (bebas gerakan patah antar fase).
5. Wajib lolos **QA Auditor (`skill/motion_qa_reviewer.md`)**:
   - `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180`
   - `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --export-svg scratch/frame.svg`
6. Render final **4K 60fps True-CBR ~75 MB**, kemas dengan `python3 scripts/pack_output.py output/<Judul>` (`File Asli/<Judul>.mp4` + `Thumbnail/`), arsipkan ke `Sudah di Eksekusi`, lalu kirim **`.zip` langsung di chat**.

## Pengujian Lokal
```bash
node scripts/audit_anim.mjs scratch/demo.js --samples 120
node scripts/render_anim.mjs scratch/demo.js --preview scratch/preview.png --hero-preview scratch/hero.png --export-svg scratch/frame.svg
node scripts/render_anim.mjs scratch/demo.js --out output/demo_4k.mp4 --hero-preview output/thumbnail_demo.png
```
