# BilMotion SVG Layer & Analytical Physics Engine Rules

This repository provides a headless **4K 60fps True-CBR (~75 MB)** Hybrid SVG Scene Graph + Skia Vector & Analytical Physics Engine (`bm.SvgScene`, `bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`, `Zdog`, `GSAP`).

## Autonomous Drive Workflow (`Anim Code`)
1. Ensure Drive folders exist (`Anim Code` -> `01_Wajib_Mirip` and `Sudah di Eksekusi`).
2. Check **`01_Wajib_Mirip`**:
   - **If empty**: Check 15–30 newest filenames in `Sudah di Eksekusi` for anti-duplicate, generate **10 distinct 2D Flat Vector Design images** following the daily WIB theme (mixed `cutout_greenscreen`-ready isolated objects and `full_footage` scenes), upload all 10 to `01_Wajib_Mirip`, and end the run (wait for next session).
   - **If non-empty**: Pick the **1 oldest FIFO image** in `01_Wajib_Mirip` -> **Stage 1 (Pure Concept Architect, NO code yet)**: write long-text English descriptive concept paragraph `scratch/concept_prompt.txt` + `scratch/blueprint.txt` (`skill/concept_generator.md`, **no `storyboard.png`**, treating the image as mandatory hero state & style rather than forced Frame 0 if intro is needed) -> **Stage 2 (Code Engineer)**: read `scratch/concept_prompt.txt` + `scratch/blueprint.txt` + reference image and author `scratch/anim_job.js` (`skill/code_animation.md`).
3. Follow `skill/motion_qa_reviewer.md`: run `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180`, then `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time <frac> --export-svg scratch/frame.svg` and inspect both images against the Drive reference image.
4. Render final 4K 60fps True-CBR ~75 MB directly to `output/<Slug>.mp4` (**no thumbnail image, no `.zip`**), move the processed image + write `MESIN_<Hari>_<CUTOUT|FOOTAGE>_<Slug>.txt` in `Sudah di Eksekusi`, and send **`output/<Slug>.mp4`** directly to Chat (not Drive).
5. **Never** run `python3 -c`, `bash -c`, `node -e`, or shell command chaining.
