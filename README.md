# BilMotion Anim Engine

Mesin render animasi **2D/Isometrik SVG & Fisika Analitis** hingga resolusi **4K 60fps** (`@napi-rs/canvas`, `bm.SvgScene`, `Zdog`, `GSAP`, `ffmpeg`).

## Fitur Utama
- **`bm.SvgScene`**: Scene graph `<g>` berlapis dengan *offscreen pre-comp* otomatis (zero X-ray overlap), `.greenscreen('#00FF00')`, dan ekspor `.svg`.
- **`bm` Analytical Physics**: `bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`, `bm.pendulumAngle` untuk gerak mulus C0/C1 tanpa patah.
- **Automated QA (`scripts/audit_anim.mjs`)**: Cek lompatan posisi/rotasi, kontinuitas loop, batas kanvas, dan kemurnian chroma key.
- **Skill Opsional (`Skill/`)**: `concept_generator`, `code_animation`, dan `motion_qa`.

## Cara Pakai Cepat
```bash
bash scripts/setup.sh
node scripts/audit_anim.mjs scratch/anim_job.js --samples 180 --report scratch/audit_report.json
node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5
node scripts/render_anim.mjs scratch/anim_job.js --out output/result.mp4 --fps 60 --target-mb 75
```
