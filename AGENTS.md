# BilMotion Animation Engine & Skills Instructions

This repository provides a headless **4K 60fps True-CBR (~75 MB)** HTML5 Canvas 2D (`canvasMath` / `GSAP` / `Zdog`) renderer and microstock skill set.

## Autonomous Workflow (Google Drive `Anim Code`)
1. Check **`Anim Code / Konsep Animasi`** via official Google Drive tools:
   - **If empty**: follow `skill/concept_generator.md` ONLY (check current WIB UTC+7 day of week, inspect filenames prefixed `Mesin_<Hari>_` in `Sudah di Eksekusi` to prevent duplicates, generate 5 distinct Flat Design 4K `6-15s` `60fps` concepts as `Mesin_<Hari>_<Short_Title>.txt`, save to `Konsep Animasi`, stop).
   - **If `.txt` exists**: pick the **oldest 1 `.txt` file (FIFO)**, follow `skill/code_animation.md`, write `scratch/anim_job.js`, inspect `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png`, encode `node scripts/render_anim.mjs scratch/anim_job.js --out output/<Title>.mp4` (3840x2160, 60fps, ~75 MB True-CBR), send the `.mp4` directly in chat (do not upload large video to Drive), and move the processed `.txt` into **`Sudah di Eksekusi`**.
2. **Never** run inline `python3 -c`, `bash -c`, or `eval` one-liners. Always write `.js` files and run `node scripts/render_anim.mjs ...`.
