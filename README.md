# BilMotion SVG & Physics Animation AI (`bilmotion-anim-ai`)

Sistem otomatis pembuat **Animasi Vector 2D & Isometric 4K 60 FPS (~75 MB True-CBR)** untuk Gemini Web App Mode **"Tugas"** menggunakan arsitektur **Hierarchical SVG Layer Graph (`bm.SvgScene`)** + **Analytical Motion & Physics Engine (`bm`)** + **Pre-Render Multi-Stage QA Auditor**.

## Kategori Produk Utama
1. **`cutout_greenscreen`**: Objek komposit utuh (mis. HP + Kartu NFC + Badge Verified) di atas Chroma Key **`#00FF00`** dengan tepi vector solid tajam tanpa halo/blur agar mudah di-remove background & dijadikan elemen cutout.
2. **`full_footage`**: Footage vector penuh berlapis lengkap (latar, properti kedalaman, hero utama, elemen aksen).

## Alur Kerja Otonom (`Anim Code`)
1. Pastikan folder Google Drive `Anim Code` berisi **`01_Wajib_Mirip`** dan **`Sudah di Eksekusi`**.
2. **Jika `01_Wajib_Mirip` kosong** (0 gambar & 0 file `.txt`): Cek 15–30 riwayat nama terbaru di `Sudah di Eksekusi`, lalu generate **10 gambar gaya *Vector Flat Design*** berbeda konsep sesuai tema jadwal WIB (campuran cocok *cutout* & cocok *full footage*), upload ke `01_Wajib_Mirip`, lalu tunggu sesi berikutnya.
3. **Jika `01_Wajib_Mirip` berisi gambar atau file konsep `.txt`**: Ambil **1 item terlama (FIFO)** ->
   - **Tahap 1 (Pure Concept Architect — dilarang coding dulu)**: Tulis **`scratch/concept_prompt.txt`** berupa paragraf panjang berbahasa Inggris yang detail & sinematis (bila input berupa `.txt`, baca isi `.txt` sebagai konsep wajib lalu rapikan/kembangkan ke `scratch/concept_prompt.txt` + generate 1 acuan visual Flat Vector `scratch/hero_ref.png`; bila input berupa gambar, jadikan gambar = target objek & style di **hero state**, bukan dipaksa Frame 0 bila ada intro; tanpa `storyboard.png`), lalu susun peta teknis di `scratch/blueprint.txt`.
   - **Tahap 2 (Motion Code Engineer)**: Baca `scratch/concept_prompt.txt`, `scratch/blueprint.txt`, dan gambar referensi (`Drive` atau `scratch/hero_ref.png`) lalu tulis **`scratch/anim_job.js`** dengan `bm.SvgScene` + `bm.sequence` / `bm.steeringTrack` / `bm.bounceTrajectory` / `bm.stepSpring`.
4. Wajib lolos **QA Auditor (`skill/motion_qa_reviewer.md`)**:
   - `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180`
   - `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5 --export-svg scratch/frame.svg`
5. Render final **1 file `.mp4` 4K 60fps True-CBR ~75 MB** (`--out output/<Judul>.mp4 --fps 60 --target-mb 75`, **tanpa thumbnail & tanpa `.zip`**), arsipkan file sumber (gambar atau `.txt`) + catatan `MESIN_...txt` ke `Sudah di Eksekusi`, lalu kirim **`.mp4` langsung di chat**.

## Pengujian Lokal
```bash
node scripts/audit_anim.mjs scratch/demo.js --samples 120
node scripts/render_anim.mjs scratch/demo.js --preview scratch/preview.png --hero-preview scratch/hero.png --hero-time 0.5 --export-svg scratch/frame.svg
node scripts/render_anim.mjs scratch/demo.js --out output/demo_4k.mp4
```
