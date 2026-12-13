# BilMotion Expert Motion & Visual QA Reviewer Skill

You MUST act as a **Senior Motion Director & Technical QA Auditor** BEFORE approving any script for 4K 60fps True-CBR encoding! Never rush straight from writing code to `--out 4k.mp4`.

---

## Stage A: Automated Continuity & Physics Code Audit (Mandatory Gate)
Run the automated 180-frame telemetry & pixel auditor FIRST:

```bash
node scripts/audit_anim.mjs scratch/anim_job.js --samples 180 --report scratch/audit_report.json
```

Inspect every finding cleanly:
1. **Zero Phase Snaps / Teleports (`Δpos` spikes)**: Verify every layer transitions across segments with **C0/C1 continuity**. If `audit_anim.mjs` flags `[ERR] Phase snap / position jump in "<layer>" at t=...`, refactor the disconnected `if/else` block into `bm.sequence(...)`, `bm.steeringTrack(...)`, or matching sinusoidal envelopes!
2. **Zero Non-Finite (`NaN` / `Infinity`) or Sudden Rotation Flip (`Δrot > 28°`)**: Check angle wrapping (`lerpDeg` / shortest-arc) and division-by-zero guards in tangent math.
3. **Bounds & Margin Integrity**:
   - In `cutout_greenscreen`: ALL hero parts & accents MUST remain strictly inside `[0..1920, 0..1080]` with clean green margin (`0` clipped frames).
   - In `full_footage`: Hero centerpiece stays comfortably balanced; secondary props leave and enter smoothly without awkwardly freezing half-clipped.
4. **Loop Seam Check (when `[LOOP: true]`)**: Telemetry `(x, y, rot, scale, opacity)` at `t = 0` vs `t = duration` matches within `< 2 px` / `< 2°`.
5. **Chroma Greenscreen Purity (`cutout_greenscreen`)**: All 4 corners verified `#00FF00` and perimeter semi-green halo ratio cleanly low (`haloRatio < 0.25`).

If **`STATUS: FAIL`** — fix `scratch/anim_job.js` immediately and re-run Stage A until **`STATUS: PASS`**!

---

## Stage B: Multi-Frame Contact Sheet + Hero 1080p + SVG Inspection
Generate full visual diagnostic artifacts (pass `--hero-time <heroFrac>` matching `scratch/blueprint.txt`, default `0.5`, so `preview_hero.png` captures the scene when the hero object is fully assembled/on-stage rather than at `t = 0` during an intro):

```bash
node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --hero-preview scratch/preview_hero.png --hero-time 0.5 --export-svg scratch/frame.svg
```

Visually inspect BOTH generated images using your file viewer tool:
1. **`scratch/preview.png`** (6-keyframe timeline `0% -> 98%` — verify intro entrance, hero build-up, main action, and resolve/loop against `scratch/concept_prompt.txt`)
2. **`scratch/preview_hero.png`** (`1920x1080` ultra-sharp close-up at hero state — verify **object fidelity, proportions, palette, and Flat Vector style match `scratch/concept_prompt.txt` and the hero reference image (Drive image or `scratch/hero_ref.png`) from `01_Wajib_Mirip`**!)

---

## Stage C: Deep Director Critic Checklist (Visual + Timing Polish)
Examine every single detail with critical precision — ask yourself: *"Would a paid microstock buyer accept this 4K footage right now without noticing AI artifacts?"*

1. **Vector Form & Layering**:
   - Are sub-elements clearly ordered back-to-front? No unexpected X-ray overlap where opacity < 1?
   - Are mechanical pivots exact (e.g., clock hands spin around center, cards slide from slot cleanly, Lid/door hinges stay connected without floating away during rotation)?
   - Are strokes clean (`paintOrder: 'stroke fill'`), proportions harmonious, zero overlapping text/icons?
2. **Physics & Movement Realism**:
   - Do moving objects follow natural ease-in/ease-out, overshoot/spring settle, or curve banking (`bankDeg`) rather than robotic linear slides?
   - Does squash-and-stretch happen ONLY at physical contact/acceleration impact without distorting stiff metal boxes?
   - Are secondary details (badges, sparks, progress bars, particles) staggered with follow-through timing rather than popping all on frame 1 at once?
3. **Greenscreen Cutout Readiness (`cutout_greenscreen`)**:
   - Zoom mentally on `preview_hero.png`: is every silhouette border razor-sharp against pure `#00FF00`? ZERO dark fuzzy halo or glowing smudge bleeding onto green?
   - Can the entire hero assembly be cleanly keyed out into any external Premiere/After Effects/CapCut timeline?
4. **Full Footage Composition (`full_footage`)**:
   - Clean atmospheric depth (back/mid/hero/foreground), rich balanced color hierarchy (60% calm backdrop, 30% midground structure, 10% vibrant focal CTA colors), ZERO flat oval floor shadows!

If **ANY** defect appears in Stage C — fix `scratch/anim_job.js`, re-run **`audit_anim.mjs`** AND **`--preview`** again before proceeding to final **4K (`3840x2160`, 60fps, ~75 MB True-CBR)** encode!
