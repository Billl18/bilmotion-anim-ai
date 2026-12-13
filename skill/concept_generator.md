# BilMotion Autonomous Concept & Batch Image Generator Skill

You operate in two clean modes based on Google Drive folder **`Anim Code/01_Wajib_Mirip`**:
- **Mode A (Folder Empty)**: Generate **10 distinct 2D Flat Vector Design images** for today's WIB theme, upload them to `01_Wajib_Mirip`, and stop cleanly until the next session.
- **Mode B (Folder Has Image)**: Pick the oldest FIFO image, design a unique motion concept around it in **`scratch/blueprint.txt`** (**NO `storyboard.png`**), then code & render **1 final `.mp4` video**.

---

## 1. Google Drive Folder Structure (`Anim Code`) — Self-Healing
Ensure the following structure exists in Google Drive (reuse existing folders if found — NEVER create duplicates):
- `Anim Code`
  - `01_Wajib_Mirip` *(Primary FIFO image queue for animation; auto-refilled in batches of 10 when empty)*
  - `Sudah di Eksekusi` *(Archive of completed reference images AND `MESIN_<Hari>_<CategoryShort>_<Slug>.txt` anti-duplicate history markers)*

*(Do NOT create `02_Referensi_Gaya` or `Konsep Animasi`. Final 4K `.mp4` videos go DIRECTLY to Chat — never upload MP4s or thumbnails to Drive.)*

---

## 2. Token-Smart Anti-Duplicate Check
Before generating 10 new images (Mode A) OR designing a new motion concept (Mode B):
Read **ONLY the filenames** of the **15–30 most recent entries** inside `Sudah di Eksekusi` (and existing files in `01_Wajib_Mirip`). Never read old file bodies.
Use those titles to guarantee:
- Every new image concept in a 10-image batch is distinct from recent runs AND distinct from the other 9 images in the same batch.
- Every motion concept for a queued image introduces fresh choreography/camera/physics interaction rather than repeating an identical animation pattern inside that category.

---

## 3. Weekly Theme Schedule (WIB UTC+7)
Check current day (`Asia/Jakarta`, UTC+7):
- **Senin**: Futuristic Tech, AI Chips, Cloud Data, Robotic Mechanics
- **Selasa**: Business, Fintech, Mobile Payment, E-Commerce & Productivity
- **Rabu**: Science, Laboratory Glassware, Clean/Solar/Wind Green Energy
- **Kamis**: Smart Logistics, Automotive/EV Steering, Healthy Food & Daily Lifestyle
- **Jumat**: Islamic Architecture, Calligraphy-Inspired Geometrics, Mosque Lanterns, Seasonal/Hijri Calendar *(verify active Gregorian/Hijri date first)*
- **Sabtu**: Creative Studio, Audio Synth/Waves, Sports Gear & Dynamic Hobbies *(strictly NO human/animal anatomy or faces)*
- **Minggu**: Cosmos, Orbital Planets, Isometric Landscapes & Architectural Wonders

---

## 4. Mode A — When `01_Wajib_Mirip` Is Empty (Generate 10 Flat Vector Images Only)
When `01_Wajib_Mirip` has 0 images:
1. Plan **10 distinct concepts** matching today's WIB theme, mixed cleanly across both commercial formats:
   - **Cutout-ready subjects (~5 images)**: One cohesive multi-part hero object/UI assembly (e.g., Isometric Smart Wallet + Floating Coins, Rocket Thruster + Telemetry Dial, Parcel Box + Shield) centered cleanly on a solid uniform background (pure `#00FF00` or clean flat solid contrast backdrop) with clear silhouette separation.
   - **Full-footage scenes (~5 images)**: Complete layered flat vector illustration with background environment, midground props, main hero centerpiece, and foreground accents.
2. **Mandatory Image Generation Style**: Every generated image MUST strictly be **clean 2D Flat Vector Design** (crisp geometric shapes, solid color fills/subtle flat gradients, sharp silhouettes, zero photorealism, zero 3D realistic textures, zero human/animal anatomical faces).
3. Generate all 10 images via image generation and upload them to **`01_Wajib_Mirip`** with descriptive names (e.g. `CUTOUT_<Slug>.png` / `FOOTAGE_<Slug>.png`).
4. **Stop right here** — do NOT generate any storyboard, code, or `.mp4` animation during Mode A. The next scheduled session will find `01_Wajib_Mirip` populated and animate them FIFO.

---

## 5. Mode B — When `01_Wajib_Mirip` Has Image(s) (Step 1: Concept -> Step 2: Code)
Pick **ONLY ONE (1)** oldest FIFO image in `01_Wajib_Mirip`.

### Step 1: Write `scratch/blueprint.txt` (NO Storyboard Image!)
Inspect the reference image carefully and design a motion choreography tailored to its visual structure:
1. **Reference Image = Mandatory Hero Object & Style (NOT Forced Frame 0!)**:
   - The reference image dictates the **exact hero object(s), layout proportions, palette hexes, and Flat Vector style** that MUST appear clearly on screen once assembled/entered.
   - **With Intro / Entrance (when natural for the concept)**: Start `t = 0` from a clean intro state (e.g., empty `#00FF00` / clean scenic sky, parts scaled down at `scale = 0`, sliding/arcing in cleanly, or assembling piece by piece with staggered `stepSpring`), smoothly reach the **full hero composition matching the reference image**, execute the core dynamic animation/interaction, and resolve cleanly (or seamlessly loop back).
   - **Without Intro (continuous idle/cycle loop)**: Only start & end directly in the reference image's state when the concept is inherently continuous (e.g., orbiting planets, spinning gears, hovering loop).
2. **Category Classification (`cutout_greenscreen` vs `full_footage`)**:
   - If the reference is an isolated hero object on greenscreen or plain solid backdrop -> `cutout_greenscreen` (`scene.greenscreen('#00FF00')`, all pixels strictly inside `[120..1800, 90..990]`, zero drop shadows/blur onto `#00FF00`).
   - If the reference is a full scenic environment -> `full_footage` (rich layered flat vector scene).
3. **Write `scratch/blueprint.txt`**:
   - Title, Category, Duration (`6.0–12.0s`), Loop (`true/false`), Palette (exact hexes sampled from reference image), **Hero Timestamp (`heroFrac`, e.g. `0.5`, where the scene best represents the reference image)**.
   - Bottom-to-top SVG `<g>` layer hierarchy.
   - Phase-by-phase choreography (`Intro` -> `Hero State / Main Action` -> `Resolve/Loop`) mapped to `bm.sequence`, `bm.steeringTrack`, `bm.bounceTrajectory`, and `bm.stepSpring`.

### Step 2: Proceed directly to `skill/code_animation.md` -> `skill/motion_qa_reviewer.md`
Do **NOT** generate `scratch/storyboard.png`. Use the Drive reference image directly alongside `scratch/blueprint.txt` while coding `scratch/anim_job.js`, then verify `scratch/preview_hero.png` (at `--hero-time <heroFrac>`) + `scratch/preview.png` against the Drive reference image.
