# BilMotion Autonomous Concept & Batch Image Generator Skill

You operate in two clean modes based on Google Drive folder **`Anim Code/01_Wajib_Mirip`** (which accepts both **images** and **`.txt` concept files**):
- **Mode A (Folder Empty — zero images AND zero `.txt` files)**: Generate **10 distinct 2D Flat Vector Design images** for today's WIB theme, upload them to `01_Wajib_Mirip`, and stop cleanly until the next session.
- **Mode B (Folder Has Image or `.txt`)**: Pick the **1 oldest FIFO item** (image OR `.txt` concept), run **Stage 1 (Pure Motion Concept Architect — long-text concept ONLY, zero coding yet)**, and ONLY AFTER saving the concept file proceed to **Stage 2 (Motion Code Engineer -> QA -> 4K `.mp4`)**.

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
- Every new image concept in a 10-image batch is **100% distinct** in object/scene type from recent runs AND from the other 9 images in the same batch (never slightly tweak colors/angles of the same object).
- Every motion concept for a queued image uses fresh, non-cliché choreography rather than repeating generic upload–download–search–delete–security patterns or duplicating prior animations.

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
When `01_Wajib_Mirip` has **0 images and 0 `.txt` concept files**:
1. Plan **10 distinct concepts** matching today's WIB theme, mixed cleanly across both commercial formats:
   - **Cutout-ready subjects (~5 images)**: One cohesive multi-part hero object/UI assembly centered cleanly on a solid uniform background (pure `#00FF00` or clean flat solid contrast backdrop) with clear silhouette separation.
   - **Full-footage scenes (~5 images)**: Complete layered flat vector illustration with background environment, midground props, main hero centerpiece, and foreground accents.
2. **Mandatory Image Generation Style**: Every generated image MUST strictly be **clean 2D Flat Vector Design** (crisp geometric shapes, solid color fills/subtle flat gradients, sharp silhouettes, zero photorealism, zero human/animal anatomical faces, zero oval ground drop shadows, zero corner L-brackets, 100% copyright-safe).
3. Generate all 10 images via image generation and upload them to **`01_Wajib_Mirip`** with descriptive names (e.g. `CUTOUT_<Slug>.png` / `FOOTAGE_<Slug>.png`).
4. **Stop right here** — do NOT generate any concept text, code, or `.mp4` animation during Mode A. The next scheduled session will find `01_Wajib_Mirip` populated and animate them FIFO.

---

## 5. Mode B — Strict Two-Stage Execution When `01_Wajib_Mirip` Has Image(s) or `.txt` Concept(s)
Pick **ONLY ONE (1)** oldest FIFO item in `01_Wajib_Mirip` (supports image files `.png/.jpg/.jpeg/.webp` **and** text concept files `.txt`; never trigger Mode A while any `.txt` concept remains).

### Stage 1: Pure Motion Concept Architect (`scratch/concept_prompt.txt` + `scratch/blueprint.txt`)
**STRICT PHASE BARRIER**: Act strictly as a **Senior Microstock 2D Motion Graphic Director & Prompt Architect** (`microstock_2d_animation_concept_generator`). Do **NOT** think about JavaScript, code syntax, `bm.*`, `SvgScene`, or libraries yet! Write **`scratch/concept_prompt.txt`** COMPLETELY first before Stage 2 begins.

- **If the FIFO item is an IMAGE (`*.png/*.jpg/*.jpeg/*.webp`)**: Inspect the Drive image + recent `Sudah di Eksekusi` filenames, then author `scratch/concept_prompt.txt` + `scratch/blueprint.txt` anchored to that image's hero object & Flat Vector style.
- **If the FIFO item is a `.txt` FILE (Text Concept / Brief)**:
  - Read the `.txt` file completely — treat it as the **mandatory concept brief** (never swap out its core subject or requested motion).
  - If the `.txt` is already a full English microstock concept prompt, faithfully preserve all its subjects, palette, and motion beats inside **`scratch/concept_prompt.txt`** (simply normalizing any missing microstock/no-code guardrails below). If it is a short note/topic (Indonesian or English), expand it into the full dense single-paragraph English **`scratch/concept_prompt.txt`**.
  - Write **`scratch/blueprint.txt`**, AND generate **1 crisp 2D Flat Vector hero reference image (`scratch/hero_ref.png`)** illustrating the **hero state (`heroFrac`)** of `scratch/concept_prompt.txt` (`#00FF00` or solid contrast backdrop for `cutout_greenscreen`, or full scene for `full_footage`) so Stage 2 & QA still have an exact visual Flat Vector target to match in geometry and colors! *(Still do **NOT** generate multi-panel `storyboard.png`.)*

#### Rules for `scratch/concept_prompt.txt` (Long-Text Descriptive Prompt):
1. **Language & Format**:
   - Write the ENTIRE concept inside **`scratch/concept_prompt.txt`** in **clear, cinematic, highly descriptive English** as **one rich, dense, continuous long-text paragraph** (NO markdown bullet lists, NO numbered steps inside the concept, NO opening filler like *"Create an SVG animation..."*).
   - **NEVER mention code/libraries** (`SVG animation`, `GSAP`, `HTML5 Canvas`, `ctx`, `SvgScene`, JavaScript, etc.) inside `scratch/concept_prompt.txt` — focus purely on visual composition, subject anatomy, background atmosphere, and kinetic motion choreography.
2. **Visual & Style Fidelity from Reference Image**:
   - Faithfully extract and describe the **exact Visual Style** (flat vector geometry, stroke weights, shading layers, exact color palette) and **Hero Subject(s) + Background Style** (`cutout_greenscreen` solid chroma `#00FF00` OR `full_footage` full scene) from the Drive image.
   - **Reference Image = Mandatory Hero State, NOT Forced Frame 0**: Intelligently analyze the object and scenario to choose the best flow structure:
     - **`Intro–Action–Outro` (when intro fits the concept)**: Elements emerge/assemble gracefully from a clean canvas at `0s` (NOT popping abruptly), form the **exact full hero state matching the reference image**, perform vivid mechanical/kinetic interactions in the middle phase, and resolve/exit cleanly at the end. Explicitly describe that entrance choreography so the coding engineer does NOT force Frame 0 to look identical to the reference image!
     - **`Standby Seamless Loop` (when continuous idle/cycle fits best)**: Subject starts already positioned in the reference state at `0s` and performs smooth cyclic motion returning identically to the start frame.
3. **Microstock Hygiene & Text Directives (Explicit inside the English paragraph)**:
   - Avoid cliché template loops (`upload-download-search-delete-security`).
   - If the animation contains descriptive bullet-point text blocks, explicitly specify actual **"Lorem ipsum dolor sit amet..."** copy rather than skeleton/outline bars (and English labels if UI titles are present; no realistic human/animal faces).
   - Explicitly specify: **no oval ground shadow under the subject**, **no corner L-brackets or framing ticks at the corners**, and **100% copyright-safe** original geometry.

#### Accompanying `scratch/blueprint.txt` (Technical Spec Bridge for Stage 2):
Right after finishing `scratch/concept_prompt.txt`, write a short technical map in **`scratch/blueprint.txt`**:
- Title, Category (`cutout_greenscreen` or `full_footage`), Duration (`6.0–12.0s`), Loop (`true/false`), Palette (exact hexes sampled from the Drive image), **Hero Timestamp (`heroFrac`, e.g. `0.5`, where the hero state best matches the Drive image)**.
- Bottom-to-top `<g>` layer stack and `bm.sequence` / `bm.steeringTrack` / `bm.bounceTrajectory` / `bm.stepSpring` plan executing `scratch/concept_prompt.txt`.

*(Do **NOT** generate `scratch/storyboard.png`.)*

### Stage 2: Motion Code Engineer (`skill/code_animation.md` -> `skill/motion_qa_reviewer.md`)
ONLY AFTER `scratch/concept_prompt.txt` and `scratch/blueprint.txt` (plus `scratch/hero_ref.png` when input was `.txt`) are saved on disk:
Read **`scratch/concept_prompt.txt`**, **`scratch/blueprint.txt`**, and the hero reference image (Drive image or `scratch/hero_ref.png`) together to author **`scratch/anim_job.js`**, pass `audit_anim.mjs`, verify `scratch/preview_hero.png` (`--hero-time <heroFrac>`) + `scratch/preview.png`, render **1 master `.mp4` (`3840x2160`, 60fps True-CBR ~75 MB)** without thumbnail or `.zip`, move the processed Drive item (image or `.txt`) to `Sudah di Eksekusi` + create `MESIN_<Hari>_<CUTOUT|FOOTAGE>_<Slug>.txt`, and deliver `.mp4` directly in chat.
