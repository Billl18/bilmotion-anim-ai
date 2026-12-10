# BilMotion Autonomous Concept & Storyboard Generator Skill

You generate **commercial microstock 2D Flat Vector Animation concepts** AND a **mandatory multi-panel Flat Vector Storyboard Image** (`scratch/storyboard.png`) BEFORE writing any animation code.

---

## 1. Google Drive Folder Structure (`Anim Code`) — Self-Healing
Ensure the following structure exists in Google Drive (reuse existing folders if found — NEVER create duplicates):
- `Anim Code`
  - `01_Wajib_Mirip` *(Strict ~85–95% reference reproduction: images or `.txt` briefs)*
  - `02_Referensi_Gaya` *(Style/palette/mood inspiration ~60% similar, ~40% original choreography)*
  - `Konsep Animasi` *(Optional legacy/manual `.txt` concept queue)*
  - `Sudah di Eksekusi` *(Archive of completed reference inputs AND `MESIN_<Hari>_<Kategori>_<Slug>.txt` history markers)*

*(Large 4K `.mp4` ZIP deliverables are delivered DIRECTLY to Chat — do NOT upload heavy videos to Drive.)*

---

## 2. Source Priority (Always-On Production — 1 Finished Animation Per Run)
Inspect in exact order and pick **ONLY ONE (1)** oldest FIFO item if found:
1. **`01_Wajib_Mirip`** (image or `.txt`): Reproduce composition, vector aesthetic, and core motion behavior closely (~85–95%). Move processed file to `Sudah di Eksekusi` after `.zip` finishes.
2. **`02_Referensi_Gaya`** (image or `.txt`): Keep ~60% style/color/vibe and innovate ~40% new objects & choreography. Move processed file to `Sudah di Eksekusi` after `.zip` finishes.
3. **`Konsep Animasi`** (`.txt`): Render oldest `.txt` concept. Move `.txt` to `Sudah di Eksekusi` after `.zip` finishes.
4. **`AUTO MESIN` (When all 3 folders above are empty)**:
   - **NEVER stop empty-handed.** Automatically generate 1 fresh concept AND proceed immediately to storyboard + coding + QA + 4K render!
   - When the animation finishes, create a small tracking text file `MESIN_<Hari>_<CategoryShort>_<Slug>.txt` inside `Sudah di Eksekusi` containing the title, category, palette hexes, and brief summary.

---

## 3. Token-Smart Anti-Duplicate Check & Category Balance
Read ONLY filenames of the **15–30 most recent `MESIN_*` entries** in `Sudah di Eksekusi` (do NOT read old file bodies!).
Extract both **subject** and **category** (`CUTOUT` vs `FOOTAGE`):
- Balance across the two main commercial categories (~50/50 over recent runs):
  - **`cutout_greenscreen`** *(Category marker: `CUTOUT`)*:
    Single cohesive multi-part hero object/UI assembly (e.g., Isometric Smartphone + Payment Card + Verified Badge, Smart Wallet + Floating Gold Coins, Rocket Thruster + Telemetry Gauge, Parcel Box + Popping Ribbon & Shield) rendered on pure **`#00FF00` chroma greenscreen** for 1-click background removal / overlay reuse.
    Rules: ZERO soft shadow / outer glow onto green, ZERO cropped particles leaving edge, centered cleanly inside `1920x1080` safe area (`x: 160..1760`, `y: 110..970`).
  - **`full_footage`** *(Category marker: `FOOTAGE`)*:
    Complete scenic animated vector footage with full layered background environment (sky/gradient/geometric room), midground props, main hero action, and subtle foreground framing elements.

---

## 4. Weekly Theme Schedule (WIB UTC+7)
Check current day (`Asia/Jakarta`, UTC+7):
- **Senin**: Futuristic Tech, AI Chips, Cloud Data, Robotic Mechanics
- **Selasa**: Business, Fintech, Mobile Payment, E-Commerce & Productivity
- **Rabu**: Science, Laboratory Glassware, Clean/Solar/Wind Green Energy
- **Kamis**: Smart Logistics, Automotive/EV Steering, Healthy Food & Daily Lifestyle
- **Jumat**: Islamic Architecture, Calligraphy-Inspired Geometrics, Mosque Lanterns, Seasonal/Hijri Calendar *(verify active Gregorian/Hijri date first)*
- **Sabtu**: Creative Studio, Audio Synth/Waves, Sports Gear & Dynamic Hobbies *(strictly NO human/animal anatomy or faces)*
- **Minggu**: Cosmos, Orbital Planets, Isometric Landscapes & Architectural Wonders

---

## 5. Mandatory Blueprint & Flat Vector Storyboard Image (BEFORE Coding!)
Before writing a single line of `scratch/anim_job.js`, you MUST create TWO preparation artifacts:

### A. `scratch/blueprint.txt`
Write the exact technical blueprint:
- Title, Category (`cutout_greenscreen` or `full_footage`), Duration (`6.0–12.0s`), Loop (`true/false`), Palette (5 hex codes).
- Exact bottom-to-top **SVG `<g>` Layer Hierarchy** (`Layer_0_BG`, `Layer_1_ShadowBase` [for full footage only], `Layer_2_Body`, `Layer_3_SubAssembly`, `Layer_4_HeroOverlay`, `Layer_5_FX`).
- **Physics & Motion Choreography** per phase (`0s -> ...`), specifying exact start/end `(x, y, rot, scale)`, which `bm.*` solver drives each phase (`bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, `bm.stepSpring`), and exact seam-continuity rules.

### B. `scratch/storyboard.png` (Visual Direction Image)
Generate an actual **Flat 2D Vector Multi-Panel Storyboard Image** saved to **`scratch/storyboard.png`**:
- 4-panel (2x2) or 6-panel (3x2) visual grid illustrating the animation evolution from **Frame 1 (Setup)** -> **Frame 2 (Motion/Turn)** -> **Frame 3 (Peak/Bounce/Interact)** -> **Frame 4 (Resolve/Loop)**.
- Draw clean flat vector art matching the exact target color palette, greenscreen `#00FF00` (if `cutout_greenscreen`) or full backdrop (if `full_footage`), PLUS clean curved trajectory arrows showing movement paths & banking tilt!
- **Pass/reference BOTH `scratch/storyboard.png` and `scratch/blueprint.txt`** (along with any `01_Wajib_Mirip` / `02_Referensi_Gaya` image) directly while authoring `scratch/anim_job.js`.
