# BilMotion SVG Layer & Analytical Physics Engine Rules

This repository provides a headless **4K 60fps True-CBR (~75 MB)** Hybrid SVG Scene Graph + Skia Vector & Analytical Physics Engine (`bm.SvgScene`, `bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`, `Zdog`, `GSAP`).

## Autonomous Drive Workflow (`Anim Code`)
1. Ensure Drive folders exist (`Anim Code` -> `01_Wajib_Mirip`, `02_Referensi_Gaya`, `Konsep Animasi`, `Sudah di Eksekusi`).
2. Pick source in order: `01_Wajib_Mirip` -> `02_Referensi_Gaya` -> `Konsep Animasi` -> **`AUTO MESIN`** (reads only 15–30 newest `MESIN_*` names in `Sudah di Eksekusi`, balances **`cutout_greenscreen`** `#00FF00` vs **`full_footage`**, follows daily WIB theme). Always produce 1 animation per run.
3. Follow `skill/concept_generator.md`: write `scratch/blueprint.txt` AND generate visual multi-panel vector **`scratch/storyboard.png`** BEFORE writing code.
4. Follow `skill/code_animation.md`: author `scratch/anim_job.js` using `bm.SvgScene` + `bm` physics solvers (zero manual disconnected phase jumps).
5. Follow `skill/motion_qa_reviewer.md`: run `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180`, then `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --export-svg scratch/frame.svg` and inspect both images visually.
6. Render final 4K 60fps True-CBR ~75 MB + thumbnail, pack with `python3 scripts/pack_output.py output/<Slug>`, archive source/`MESIN_...txt` to `Sudah di Eksekusi`, and deliver `.zip` directly to Chat (not Drive).
7. **Never** run `python3 -c`, `bash -c`, `node -e`, or shell command chaining.
