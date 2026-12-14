---
name: bilmotion-motion-qa
description: >-
  Optional QA skill for auditing physics continuity, loop seams, bounds,
  greenscreen purity, and multi-frame previews before final 4K encoding.
---

# Skill Audit Gerak & QA Visual (`audit_anim.mjs` & `render_anim.mjs`)

> **Catatan Opsional**: Jalankan 3 tahap pemeriksaan ini sebelum merender video `.mp4` akhir berdurasi penuh.

## Tahap A — Audit Kontinuitas & Fisika Otomatis
```bash
node scripts/audit_anim.mjs scratch/anim_job.js --samples 180 --report scratch/audit_report.json
```
Pastikan status **`STATUS: PASS`**:
1. Tidak ada lonjakan posisi (`Δpos` spike) atau rotasi mendadak (`Δrot > 28°`).
2. Untuk `cutout_greenscreen`: seluruh objek aman di dalam bingkai `[0..1920, 0..1080]` dan kemurnian `#00FF00` terjaga (`haloRatio < 0.25`).
3. Untuk `[LOOP: true]`: posisi/rotasi/skala `t = 0` cocok dengan `t = duration` (`< 2 px` / `< 2°`).

## Tahap B — Preview Contact Sheet, Frame Hero, & SVG
Sesuaikan `--hero-time` dengan `heroFrac` dari `scratch/blueprint.txt` (default `0.5`):
```bash
node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5 --export-svg scratch/frame.svg
```
Periksa **`scratch/preview.png`** (timeline 6 frame) dan **`scratch/preview_hero.png`** (`1920×1080` pada state hero) secara visual dengan `read_file`:
- Urutan layer & pivot mekanis tepat, tidak ada X-ray overlap.
- Gerak memiliki easing/overshoot/banking alami (bukan linear kaku), aksi sekunder bertahap (*staggered*).
- Gaya visual dan proporsi objek sesuai referensi/konsep.

## Tahap C — Render Video Final
Bila Tahap A & B bersih, render ke resolusi & bitrate target (mis. 4K 60fps True-CBR ~75 MB):
```bash
node scripts/render_anim.mjs scratch/anim_job.js --out output/<Slug>.mp4 --fps 60 --target-mb 75
```
