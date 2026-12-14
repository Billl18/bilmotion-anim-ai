# BilMotion SVG & Physics Animation Engine

This repository is a **pure, universal 2D/Isometric Vector & Analytical Physics Motion Engine** (`@napi-rs/canvas`, `bm.SvgScene`, `bm` Physics, `Zdog`, `GSAP`, `ffmpeg`) with optional modular technical guides in **`Skill/`**.

> **User Prompt Always Wins**:
> No personal cloud drive paths, schedules, or delivery constraints are hardcoded in this repository. All guides in **`Skill/`** are optional technical references; follow user instructions or custom skills whenever provided.

## 1. Setup & CLI Commands
1. Install runtime dependencies once: `bash scripts/setup.sh`.
2. Write standalone `.js` animation scripts (e.g. `scratch/anim_job.js`) and avoid inline `node -e`, `bash -c`, or `&&`/`;` command chaining:
   - Telemetry & continuity audit: `node scripts/audit_anim.mjs scratch/anim_job.js --samples 180 --report scratch/audit_report.json`
   - Preview contact sheet, hero frame, & SVG export: `node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5 --export-svg scratch/frame.svg`
   - Final MP4 encode: `node scripts/render_anim.mjs scratch/anim_job.js --out output/<Slug>.mp4 --fps 60 --target-mb 75`

## 2. Optional Skills (`Skill/`)
- `Skill/concept_generator/SKILL.md` — Two-stage motion concept architect (`scratch/concept_prompt.txt` + `scratch/blueprint.txt`, `Intro–Action–Outro` vs `Standby Seamless Loop`).
- `Skill/code_animation/SKILL.md` — `bm.SvgScene` `<g>` scene graph, greenscreen cutout rules, `Zdog` integration, and `bm.*` continuous physics API.
- `Skill/motion_qa/SKILL.md` — Telemetry/loop audit (`audit_anim.mjs`), visual inspection (`--preview` & `--hero-preview`), and director polish checklist.
