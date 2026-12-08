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

## Engine & Alur Berpikir Wajib (Blueprint -> Preview Close-Up -> Render 4K!)

0. **Langkah 0 WAJIB — Buat `scratch/blueprint.txt` Sebelum Menulis Kode**:
   **DILARANG** langsung menulis `anim_job.js` tanpa merancang koordinatnya dulu! Tulis rencana struktur ke `scratch/blueprint.txt` berisi:
   - Pemilihan mode visual paling stabil untuk konsep ini: **Pure 2D Flat Elevation** (paling bersih bila tanpa perspektif), **True 3D `Zdog` Isometric** *(WAJIB dipilih jika adegan isometrik memiliki bidang miring, objek berputar bebas, kartu/koin melayang, atau banyak sub-objek bertingkat)*, atau **`sortIsoBoxes` Canvas Isometric** (hanya untuk balok ortogonal non-intersecting murni).
   - Daftar seluruh komponen & koordinat bounding box `[x0, x1, y0, y1, z0, z1]` (termasuk konfirmasi bahwa tidak ada dua benda padat yang saling menembus ruang 3D).
   - Fase gerak (`0% -> 100%`) dan apakah memakai `drawSolidGroup` untuk *fade* agar nol X-ray.

1. Tulis file script animasi `.js` bersih ke `scratch/anim_job.js` berisi fungsi `(ctx, t, opts, zdog, gsap) => { ... }` (gunakan koordinat kerja `1920x1080`, karena renderer otomatis melakukan *vector scaling* ke `3840x2160` 4K tajam!).
2. **Wajib Uji Preview Keyframe + Close-Up `1920x1080` (~2 detik)**:
   ```bash
   node scripts/render_anim.mjs scratch/anim_job.js --preview scratch/preview.png --duration <DURASI_DARI_TXT>
   ```
   Perintah ini menghasilkan **2 gambar sekaligus**: `scratch/preview.png` (6-panel contact sheet) **DAN `scratch/preview_hero.png` (close-up penuh `1920x1080`)**.
   **Wajib buka & inspeksi KEDUA gambar tersebut secara visual** (`read_file` / visual check):
   - Pastikan seluruh animasi hidup, tidak terpotong batas kanvas (`0.08..0.93 H`), tidak ada bentuk penyok/garis spike, tidak ada *oval floor shadow*, tidak ada *corner brackets*, tidak ada bagian bertumpuk yang tembus pandang (X-ray ghosting), **dan periksa di `preview_hero.png` (`1920x1080`) bahwa tidak ada satu pun kotak/kartu/ikon yang salah tumpukan atau saling menembus!**
   - Jika `LOOP_TYPE: Seamless`, pastikan `t = 0.00s` dan `t = 0.98 * DURATION` menyatu mulus.
   - Jika ada cacat sekecil apa pun, perbaiki `scratch/anim_job.js` dan ulangi `--preview` sampai lolos bersih!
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
  - **ATURAN WAJIB OPACITY FADE ANTI-TEMBUS PANDANG (PRE-COMP GROUP BUFFER)**: *Opacity fade* saat *Intro* maupun *Outro* **BOLEH digunakan** (termasuk dengan delay berbeda antar grup objek yang berdiri sendiri, mis. Bodi Mesin vs Kertas Struk vs Badge Terapung), **TETAPI DILARANG KERAS** menurunkan `ctx.globalAlpha < 1` langsung per-shape pada komponen padat yang saling bertumpuk di kanvas utama (karena menyebabkan efek tembus pandang/X-ray di mana garis belakang bocor ke permukaan depan!).
    - **Solusi Wajib — Render Solid di Offscreen Buffer Dulu (`drawSolidGroup`)**: Setiap objek/grup padat yang ingin di-fade **WAJIB** digambar `100% opaque (alpha = 1)` terlebih dahulu ke *offscreen group buffer* (persis seperti Pre-Comp di After Effects), baru digambar **1 kali** ke `ctx` utama dengan `alpha`. Polanya (kompatibel di Browser Worker & Node `render_anim.mjs`):
      ```js
      const drawSolidGroup = (alpha, drawFn) => {
        if (alpha <= 0.001) return;
        if (alpha >= 0.999) { drawFn(ctx); return; }
        if (!opts._grpCanvas || opts._grpCanvas.width !== ctx.canvas.width || opts._grpCanvas.height !== ctx.canvas.height) {
          const Ctor = ctx.canvas.constructor;
          opts._grpCanvas = typeof OffscreenCanvas !== "undefined"
            ? new OffscreenCanvas(ctx.canvas.width, ctx.canvas.height)
            : new Ctor(ctx.canvas.width, ctx.canvas.height);
          opts._grpCtx = opts._grpCanvas.getContext("2d");
        }
        const gc = opts._grpCtx;
        gc.resetTransform();
        gc.clearRect(0, 0, opts._grpCanvas.width, opts._grpCanvas.height);
        gc.setTransform(ctx.getTransform());
        gc.globalAlpha = 1.0;
        drawFn(gc); // Semua shape di dalam grup 100% solid (nol tembus pandang!)
        ctx.save();
        ctx.resetTransform();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.drawImage(opts._grpCanvas, 0, 0);
        ctx.restore();
      };
      ```
    - *(Alternatif bila tanpa offscreen buffer: pakai animasi masuk/keluar geometris pada `globalAlpha = 1.0` seperti scale `back.out`/`back.in`, slide, retraksi, atau `ctx.clip()`.)*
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
2. **Zero-Intersection & Exact Topological Painter's Algorithm (`sortIsoBoxes`) — UNIVERSAL ANTI-SALAH TUMPUKAN**:
   - **DILARANG KERAS** mengurutkan balok isometrik memakai centroid `x + y + z` atau `Array.sort((a, b) => (a.x + a.y + a.z) - ...)`! Rumus skalar tersebut **RUSAK** apabila ukuran antar-balok berbeda (misal alas lebar vs menara belakang kecil di atasnya: alas bisa tergambar belakangan menimpa menara!).
   - **Aturan Wajib Non-Intersecting AABB**: Pecah objek isometrik menjadi balok-balok berbatas pas `[x0, x1, y0, y1, z0, z1]` yang **TIDAK pernah saling menembus volume 3D** (mis. balok di atas duduk tepat di `partB.z0 = partA.z1`, balok depan di `partC.x0 = partB.x1`).
   - **Fungsi Sortir Topologis Wajib (`sortIsoBoxes`)**: Setiap frame, urutkan semua balok/komponen AABB lewat teorema sumbu pemisah ortografis berikut sebelum menggambar:
     ```js
     const sortIsoBoxes = (boxes) => {
       const eps = 1e-4;
       // A wajib digambar sebelum B jika A di belakang B min. 1 sumbu & B tidak di belakang A di sumbu mana pun
       const behind = (a, b) =>
         (a.x1 <= b.x0 + eps || a.y1 <= b.y0 + eps || a.z1 <= b.z0 + eps) &&
         !(b.x1 <= a.x0 + eps || b.y1 <= a.y0 + eps || b.z1 <= a.z0 + eps);
       const n = boxes.length, vis = new Array(n).fill(0), out = [];
       const visit = (i) => {
         if (vis[i]) return;
         vis[i] = 1;
         for (let j = 0; j < n; j++) if (i !== j && behind(boxes[j], boxes[i])) visit(j);
         vis[i] = 2;
         out.push(boxes[i]);
       };
       for (let i = 0; i < n; i++) visit(i);
       return out;
     };
     ```
   - **Detail Permukaan & Elemen Melayang**:
     - Tombol, layar, dan ikon yang menempel pada permukaan suatu balok **wajib digambar di dalam callback render balok induknya tersebut** (bukan digambar terpisah belakangan), memakai matriks plane di bawah!
     - Objek melayang bebas di depan/atas (kartu, koin, drone, badge) tetap dimasukkan sebagai entri bounding box `[x0..x1, y0..y1, z0..z1]` yang ikut diurutkan oleh `sortIsoBoxes` (atau ditempatkan di `z0 > maxZ` bila di atas seluruh mesin), dan memakai orientasi `iso()` / `Zdog` yang konsisten.
   - **Hollow Cavities & Recesses (Slot, Tray, Screen Recess)**: Render dalam urutan oklusi 4 langkah ketat di atas blok slot-nya: **(a) Inner Back Walls $\rightarrow$ (b) Inner Floor $\rightarrow$ (c) Objek bergerak keluar-masuk dari DALAM slot $\rightarrow$ (d) Outer Front Rim/Lip LAST** agar objek terlihat muncul dari dalam lubang, bukan menempel di bibir depan!
   - **PILIHAN UTAMA UNTUK ISOMETRIK KOMPLEKS (`Zdog` 3D True Isometric Depth-Sorting)**:
     Jika adegan Isometrik memiliki bidang miring, kartu/koin/ikon melayang berputar, silinder, atau banyak komponen bertumpuk, **WAJIB utamakan memakai engine `Zdog` bawaan (`zdog`)** dibanding menggambar perspektif miring manual di 2D `ctx`! Pada `Zdog`, mesin otomatis menyortir kedalaman 3D tiap bentuk di setiap frame (tetap pastikan komponen tidak saling memotong volume):
     ```js
     const isoScene = new zdog.Anchor({
       rotate: { x: -Math.atan(Math.SQRT1_2), y: Math.PI / 4 }, // Kamera Isometrik 30° sejati
     });
     // Catatan sumbu Zdog: -y adalah ATAS, +y adalah BAWAH, +x KANAN, +z DEPAN
     new zdog.Box({
       addTo: isoScene, width: 160, height: 36, depth: 200, stroke: false,
       topFace: "#64748b", leftFace: "#475569", rightFace: "#334155"
     });
     // Komponen di atasnya cukup ditaruh pada translate: { y: -(36/2 + childH/2) }
     isoScene.updateGraph();
     ctx.save();
     ctx.translate(cx, cy);
     isoScene.renderGraphCanvas(ctx);
     ctx.restore();
     ```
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
