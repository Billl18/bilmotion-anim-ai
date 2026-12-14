# BilMotion SVG & Physics Animation Engine

Repository ini adalah **Mesin Animasi Vector SVG & Fisika Analitis 4K** (`@napi-rs/canvas`, `bm.SvgScene`, `bm` Analytical Physics, `Zdog`, `GSAP`, `ffmpeg`) beserta kumpulan **Skill Opsional (`Skill/`)**.

> **Prinsip Fleksibilitas (`User Prompt Always Wins`)**:
> Repo ini murni **mesin universal** (bisa dipakai di Gemini Web App, VPS, maupun lokal oleh siapa saja) tanpa aturan folder Google Drive atau pengiriman pribadi. Semua panduan di **`Skill/`** bersifat opsional dan selalu tunduk pada arahan prompt user.

---

## 1. Setup & Aturan Eksekusi Aman
1. Pastikan dependensi siap dengan menjalankan sekali:
   ```bash
   bash scripts/setup.sh
   ```
2. Hindari inline `python3 -c`, `bash -c`, `node -e`, atau command chaining (`&&` / `;`). Tulis file `.js` ke `scratch/` dan jalankan perintah tunggal lewat CLI:
   - Audit fisika & kontinuitas: `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180 --report scratch/audit_report.json`
   - Render preview multi-frame & SVG: `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5 --export-svg scratch/frame.svg`
   - Render video MP4 final (mis. 4K 60fps True-CBR): `node scripts/render_anim.mjs scratch/anim_job.js --out output/<Slug>.mp4 --fps 60 --target-mb 75`

---

## 2. Skill Teknis Opsional (`Skill/`)
- **`Skill/concept_generator/SKILL.md`** — Panduan merancang naskah konsep gerak sinematis (`scratch/concept_prompt.txt` + `scratch/blueprint.txt`), membedakan struktur `Intro–Action–Outro` vs `Standby Seamless Loop`.
- **`Skill/code_animation/SKILL.md`** — Referensi API `bm.SvgScene`, grouping `<g>`, `.greenscreen('#00FF00')`, serta fisika kontinu (`bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`).
- **`Skill/motion_qa/SKILL.md`** — Prosedur audit otomatis (`audit_anim.mjs`), inspeksi visual frame/SVG, dan checklist kualitas gerak sebelum render video akhir.
