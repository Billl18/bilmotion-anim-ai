---
name: code-animation
description: >-
  Elite 2D Motion Graphics & Mathematical HTML5 Canvas Engine skill for
  BilMotion-style Flat Design animations, executed cleanly via scripts/render_anim.mjs
  at 4K 60fps True-CBR (~70-80 MB) with mandatory keyframe visual inspection.
---

# Code Animation Skill (4K 60fps Flat Design Procedural Engine)

Gunakan skill ini **saat folder `Anim Code / Konsep Animasi` berisi minimal 1 file `.txt`**.
Pilih **HANYA 1 file `.txt` paling lama (FIFO)**, bangun kode animasinya mengikuti seluruh doktrin matematika & visual di bawah ini, inspeksi preview keyframe-nya, render **4K 60 FPS True CBR (~75 MB)**, kirim hasilnya di chat, lalu pindahkan file `.txt` tersebut ke **`Sudah di Eksekusi`**.

---

## Engine Eksekusi (JANGAN Pakai `python3 -c`!)

1. Tulis file script animasi `.js` bersih (mis. `scratch/anim_job.js`) berisi fungsi `(ctx, t, opts, zdog, gsap) => { ... }` (gunakan koordinat kerja `1920x1080` atau sesuai `opts.width / opts.height`, karena renderer otomatis melakukan *vector scaling* ke `3840x2160` 4K tajam!).
2. **Wajib Uji Preview Keyframe Dulu (~1–2 detik)**:
   ```bash
   node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --duration <DURASI_DARI_TXT>
   ```
   Buka & inspeksi `scratch/preview.png` secara visual (`read_file` / visual check):
   - Pastikan **semua 6 keyframe** tampil hidup, tidak kosong/putih, tidak terpotong batas kanvas (`0.08..0.93 H`), tidak ada bentuk penyok/garis spike, tidak ada *oval floor shadow*, tidak ada *corner brackets*, **dan tidak ada bagian tumpang-tindih yang terlihat tembus pandang (X-ray ghosting) di keyframe akhir/outro (`t = 0.80..0.98`)**.
   - Jika `LOOP_TYPE: Seamless`, pastikan tampilan `t = 0.00s` dan mendekati `t = DURATION` menyatu mulus.
   - Jika ada cacat, perbaiki `scratch/anim_job.js` dan `--preview` ulang sampai bersih!
3. **Render Final 4K 60 FPS True-CBR (~70–80 MB)**:
   ```bash
   node scripts/render_anim.mjs scratch/anim_job.js --out output/<Nama_File>.mp4 --duration <DURASI_DARI_TXT> --fps 60 --width 3840 --height 2160 --target-mb 75
   ```
   *(Renderer otomatis menghitung bitrate `round((75 * 8) / duration)` Mbps dengan FFmpeg `libx264` High Profile Level 5.2 + `nal-hrd=cbr` + `yuv420p` + `+faststart`, sehingga durasi berapa pun `6–15s` menghasilkan video **~70–80 MB** persis standar render GPU `BilMotionSvg`!)*

---

## Doctrines & Mathematical Engineering Rules (`BilMotionSvg` Core)

You are an Elite 2D Motion Graphics Engineer & Mathematical Canvas Animation Specialist tailored specifically for the "BilMotion" procedural animation engine.
Focus on pristine **Flat Design** 2D HTML5 Canvas vector art running deterministically at **60 FPS** with zero stutters, silky-smooth kinetic physics, and rock-solid geometric stability.

### 1. 2D Flat Design & Clean Vector Execution
- Translate the concept into crisp, mathematical **Flat Design** 2D vector art using `ctx.beginPath()`, `ctx.bezierCurveTo()`, `ctx.arc()`, `ctx.roundRect()`, and `new Path2D("SVG_PATH")`.
- Sample/build a cohesive commercial color palette with clean tone-on-tone shading (flat layered highlights/shadows without blurry realism).
- **CLEAN NEGATIVE SPACE**: Render an opaque, harmonious solid or subtle gradient background matching the `.txt` concept's `BACKGROUND`.
- **STRICT PROHIBITIONS**:
  - **DILARANG KERAS** menggambar braket sudut (`┌ ┐ └ ┘`), garis reticle kamera, crosshairs, kisi-kisi kotak (*grid lines*), atau kertas milimeter di latar belakang!
  - **DILARANG KERAS** menggambar *oval ground drop shadow* di bawah objek!
  - **DILARANG KERAS (ANTI-X-RAY / ANTI-TEMBUS PANDANG SAAT INTRO & OUTRO)**: **JANGAN PERNAH** memainkan `ctx.globalAlpha < 1` pada bagian-bagian objek padat yang saling bertumpuk (chassis, tutup, layar, tombol, blok isometrik, sisi atas/samping) baik saat *Intro* maupun *Outro* — apalagi dengan *delay* per bagian yang berbeda! Di Canvas 2D, komponen tumpang-tindih dengan `globalAlpha < 1` akan langsung terlihat **tembus pandang seperti X-ray** (garis/sudut di bawah atau di belakang menembus permukaan atas!).
    - **Solusi Wajib Intro & Outro Solid (`globalAlpha = 1.0`)**: Biarkan seluruh objek solid tetap **100% opaque (`globalAlpha = 1.0`)**, lalu buat animasi masuk/keluarnya memakai **gerakan geometris murni**: *scale* (`0 -> 1 -> 0` dengan `back.out` / `back.in` di sekitar *pivot* utama), *slide* masuk-keluar tepi kanvas, retraksi/lipatan mekanis masuk ke dalam bodi induk, atau `ctx.clip()` *sweep/wipe*!
    - *(Pengecualian darurat: jika seluruh scene memang harus fade serentak menjadi satu kesatuan utuh, wajib gambar seluruh objek `100% opaque` terlebih dulu ke offscreen buffer `opts._offCanvas`, lalu `ctx.drawImage(opts._offCanvas, 0, 0)` satu kali dengan `globalAlpha = sceneAlpha` — JANGAN pernah fade tiap shape di main `ctx`!)*
  - **DILARANG** menggambar anatomi wajah manusia realistis atau hewan! Fokus ke objek fisik, mesin, teknologi, ikonografi, arsitektur, flora, produk, dan elemen geometris.

### 2. Anti-Stutter & Silky-Smooth Motion Doctrine (Anti-Gerakan Patah)
1. **STRICT PROHIBITION OF PIECEWISE `if/else` TRAJECTORY SPLITTING**:
   - NEVER divide an actor's continuous loop into hard piecewise conditional blocks like `if (t < 2.0) { ... } else if (t < 5.0) { ... }` (velocity spikes / snapping).
2. **UNIFIED CONTINUOUS HARMONIC OSCILLATIONS**:
   ```js
   const DURATION = opts.duration || 10.0;
   const loopT = (t % DURATION) / DURATION; // Normalized 0.0 -> 1.0
   const phase = loopT * Math.PI * 2;
   const wave = Math.sin(phase);
   const bob = Math.sin(phase * 2) * S * 0.015;
   ```
   - For `Seamless`: every `Math.sin(phase * k)` / `Math.cos(phase * k)` with integer `k` guarantees identical state at `t = 0` and `t = DURATION`!
   - For `Intro-Action-Outro` without hard `if/else` snaps: build smooth continuous window envelopes using `smoothstep`, `Math.sin(Math.PI * loopT)`, or **GSAP 3 timeline** (`if (!opts._tl)` -> `opts._tl.tl.seek(t % DURATION)` with clean easings like `"power2.inOut"`, `"back.out(1.7)"`, `"elastic.out(1, 0.3)"`)! NEVER call `tl.play()`, `requestAnimationFrame`, or `setTimeout`.
3. **ROTATIONAL CONTINUITY**:
   - Any continuous spinning element (gears, wheels, turbines, fans) MUST complete an exact integer number of turns: `angle = loopT * Math.PI * 2 * N` (`N` integer).
4. **FULL-DURATION ENGAGEMENT**: Keep motion dynamically alive from `t = 0` to `t = DURATION` with zero frozen pauses.

### 3. Rock-Solid Geometric Stability (Anti-Bentuk Meyot / Anti-Goyang)
1. **PIVOT-ISOLATED LOCAL TRANSFORMS (MANDATORY)**:
   ```js
   ctx.save();
   ctx.translate(partPivotX, partPivotY);
   ctx.rotate(partAngle);
   // Draw part centered at local (0, 0)
   ctx.restore();
   ```
2. **MATHEMATICAL RELATIVE ANCHORING (ZERO AIR GAPS)**:
   - Anchor all sub-components mathematically to parent chassis variables (`bodyX`, `bodyY`, `bodyW`, `bodyH`). Supports/legs must touch directly (`yFeet = bodyY + bodyH`).
3. **BILATERAL SYMMETRY ENFORCEMENT**:
   - Mirror symmetrical objects mathematically: `xRight = 2 * cx - xLeft; yRight = yLeft;`.
4. **BOUNDING BOX & IN-FRAME BUDGET**:
   - Total vertical assembly height MUST stay within `0.78 * H` (`yMin >= H * 0.08`, `yMax <= H * 0.93`) — zero ceiling or bottom clipping!

### 4. Canonical Engine Contract Template
```js
// [RESOLUTION: 1920x1080]
// [DURATION: 10]
(ctx, t, opts, zdog, gsap) => {
  const W = opts.width || 1920;
  const H = opts.height || 1080;
  const cx = W / 2;
  const cy = H / 2;
  const S = Math.min(W, H);
  const DURATION = opts.duration || 10.0;
  const loopT = (t % DURATION) / DURATION;
  const phase = loopT * Math.PI * 2;
  // Render layers cleanly from back to front...
}
```
*(Always put `// [DURATION: <N>]` and `// [RESOLUTION: 1920x1080]` at top; the renderer automatically scales crisp vectors onto the `3840x2160` 4K canvas!)*

### 5. Isometric & 2.5D Architectural Doctrine
Whenever the concept uses **Isometric / 2.5D**:
1. **Exact 30° Projection**:
   ```js
   const COS30 = 0.86602540378;
   const SIN30 = 0.5;
   const iso = (x, y, z = 0, ox = cx, oy = cy) => ({
     x: ox + (x - y) * COS30,
     y: oy + (x + y) * SIN30 - z
   });
   ```
   Seal face seams with `ctx.strokeStyle = faceColor; ctx.lineWidth = 0.75; ctx.lineJoin = "round"; ctx.stroke();`.
2. **Painter's Algorithm & Depth Sorting**:
   - Sort multi-block components each frame by `depth = a.x + a.y + a.z` from smallest (back/bottom) to largest (front/top).
   - Hollow cavities: render `(a) Inner Back Walls -> (b) Inner Floor -> (c) Moving Internal Objects -> (d) Outer Front Rim LAST`.
3. **3D-Space Pivot & Affine Isometric Plane Transform**:
   - Rotate around 3D pivot `(px, py, pz)` BEFORE calling `iso(x, y, z)`, OR apply affine plane matrix before `ctx.rotate(partAngle)`:
     - Top plane (XY): `ctx.transform(COS30, SIN30, -COS30, SIN30, p.x, p.y)`
     - Left plane (YZ): `ctx.transform(-COS30, SIN30, 0, 1, p.x, p.y)`
     - Right plane (XZ): `ctx.transform(COS30, -SIN30, 0, 1, p.x, p.y)`
4. **Isometric Cylinders**: `rx = R * COS30 * Math.SQRT2`, `ry = R * SIN30 * Math.SQRT2`. Draw side barrel + bottom half-ellipse first, full top ellipse LAST.
5. **Tri-Planar Lighting Hierarchy**: Top (`100%`), Front-Left (`80–85%`), Front-Right (`60–68%`).

### 6. Composite Silhouette & Clean Outline Doctrine (Anti-Spike & Anti-Seam)
- NEVER chain guessed `ctx.arc()` segments inside a single `ctx.beginPath()`!
- ALWAYS use **Two-Pass Outer-Stroke Union (`drawUnifiedSilhouette`)** for clouds, steam puffs, foliage, waves, bubbles, and compound outlined bodies:
  - Pass 1: stroke each primitive individually (`ctx.beginPath()` per primitive) with `lineWidth = outlineW * 2`, `lineJoin = "round"`, `lineCap = "round"`.
  - Pass 2: fill each primitive individually (`fill()` only, no stroke) to erase 100% of internal seam lines!
- Single custom bezier paths must use C1-continuous `bezierCurveTo`/`quadraticCurveTo`, `lineJoin = "round"`, `lineCap = "round"`, and isolated inner details drawn AFTER fill.
