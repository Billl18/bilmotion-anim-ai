# BilMotion SVG Layer & Analytical Physics Coding Skill

Write **BilMotion 2D Flat Vector & Isometric Motion Scripts** into `scratch/anim_job.js` driven by our built-in **`bm.SvgScene`** (structured `<g>` vector scene graph) and **`bm` Analytical Physics Engine** (zero phase-boundary snapping, true curves/banking, true bounce & springs).

---

## 1. Required Script Signature & Metadata Header
Every script MUST start with metadata tags at lines 1–4 and follow standard function signature `(ctx, t, opts, Zdog, gsap, zdog, T, bm, SvgScene)`:

```javascript
// [OBJECT: Fintech_NFC_Tap_Cutout]
// [CATEGORY: cutout_greenscreen]   // or full_footage
// [DURATION: 8.0]
// [LOOP: true]

function render(ctx, t, opts, Zdog, gsap, zdog, T, bm) {
  const scene = new bm.SvgScene(1920, 1080);
  // ... build hierarchical layers ...
  scene.render(ctx);
}
```
Never wrap inside ES module `export`, `import`, or browser `requestAnimationFrame`. Never redeclare `ctx`, `t`, `opts`, `bm`, `SvgScene`, `Zdog`, or `gsap`.

---

## 2. Strict SVG `<g>` Layering (`bm.SvgScene`)
Never dump overlapping paths into raw global `ctx` state! Always organize back-to-front using named SVG groups:
1. **Background Setup**:
   - If `CATEGORY: cutout_greenscreen`:
     Call **`scene.greenscreen('#00FF00')`**!
     - **CRITICAL CUTOUT EDGE RULE**: Keep EVERY drawn pixel inside `[120..1800, 90..990]`. NEVER apply dark/colored `shadowBlur`, glowing halos, bokeh blur, or soft semi-transparent radial vignettes over `#00FF00`! Vector cutout silhouettes MUST have razor-sharp opaque vector boundaries (optionally with crisp solid flat rim or `paintOrder: 'stroke fill'` strokes) so Buyers/Editors can Chroma Key with zero green fringe.
   - If `CATEGORY: full_footage`:
     Call `scene.bg(scene.linearGrad('skyGrad', { x1:0, y1:0, x2:0, y2:1, stops: [[0,'#0f172a'], [1,'#1e293b']] }))` or crisp solid vector palette backdrop (`#F4F7FC`, etc.), then add atmospheric horizon clouds/city/desk props in named back layers (`BG_Sky`, `Mid_Environment`, `Hero_Main`, `FG_Accents`).
2. **Named Child Groups & Clean Pivots**:
   - Attach sub-parts around their natural mechanical pivot (`center` of hinge, wheel axle, card edge, base):
     ```javascript
     const phone = scene.layer('Hero_Phone', { x: 960, y: 560, rot: pose.rot, scale: pose.scale });
     const screen = phone.group('Phone_Screen', { x: 0, y: -10 });
     const badge = phone.group('Verified_Badge', { x: 160, y: -190, scale: badgeScale, opacity: badgeAlpha });
     ```
   - When the concept has an **intro**, start the hero or sub-parts cleanly (e.g., `scale: 0`, `opacity: 0`, or outside scenic bounds in `full_footage`; in `cutout_greenscreen`, use `scale: 0`/`opacity: 0` or assembly *within* `[120..1800, 90..990]` so nothing ever clips at frame edges) and ease/spring into the exact Drive reference image layout by `heroFrac`.
   - Notice: setting `opacity: 0.75` on any `.layer()` or `.group()` AUTOMATICALLY triggers **Offscreen Pre-Comp** in `SvgScene` — inner shapes composite solidly onto one offscreen layer first before blending, guaranteeing **ZERO X-ray overlap transparency**!
3. **Crisp Vector Paths & Two-Pass Outer Strokes**:
   - Use `.path('M ... C ... Z', { fill, stroke, strokeWidth, paintOrder: 'stroke fill' })`, `.rect(x, y, w, h, { rx, ... })`, `.circle(cx, cy, r, ...)`, `.roundedPoly(pts, radius, ...)`.
   - Use smooth bezier curves (`C`, `Q`, `S`, `.roundedPoly`) rather than sharp polygonal jagged corners.
4. **3D Isometric Shapes (`Zdog` / `sortIsoBoxes`) inside `<g>` Layers**:
   - Use `layer.draw((ctx) => { ... })` whenever mixing Zdog 3D models or painter-sorted isometric stacks so state never leaks out to other layers.
   - Remember topological back-to-front sort `(bx + bz)` ascending, `(by)` descending for 3D iso stacks, with zero coplanar Z-fighting intersection.

---

## 3. Silky-Smooth Physics & Zero Phase-Snapping (`bm` Physics)
Manual `if (t < 3) { x = ... } else if (t < 6) { x = ... }` blocks are **STRICTLY BANNED** whenever end(A) could misalign with start(B)!

Instead, ALWAYS use:

### A. `bm.sequence(initialState, segments, t, { loop })` — Automatic C0/C1 Continuity
Phase B automatically starts from the EXACT mathematical end state (`u = 1`) of Phase A:
```javascript
const pose = bm.sequence(
  { x: 240, y: 760, rot: 0, scale: 1, opacity: 1 },
  [
    { duration: 1.6, to: { x: 640, y: 540 }, ease: 'outCubic' },
    { duration: 2.8, track: { prependStart: true, points: [[950, 320], [1340, 620], [1560, 420]], orientToTangent: true, applyBank: true, bankStrength: 1800, maxBankDeg: 18 }, ease: 'inOutSine' },
    { duration: 1.6, spring: { to: { x: 960, y: 540, rot: 0, scale: 1 }, freqHz: 1.8, zeta: 0.58 } },
    { duration: 2.0, hover: { ampY: 16, ampRot: 3.5, cycles: 1 } },
  ],
  t,
  { loop: true }
);
```
Look at what `{ hover: { ampY: 16, cycles: 1 } }` guarantees: it multiplies by `smoothWindow(u)`, which equals **`0` displacement and `0` velocity at both start and end**! Zero pop!

### B. Turning While Moving (*Belok Sambil Melaju*)
Use **`bm.steeringTrack(points, progress, { orientToTangent: true, applyBank: true, headingOffsetDeg: 0, bankStrength: 1800, maxBankDeg: 18 })`**:
- Arc-length reparameterized Centripetal Catmull-Rom spline (`C1` smooth everywhere — constant speed cleanly follows curved turns without slowing down on short segments!).
- Automatically computes nose heading `rot` tangent to velocity vector + realistic centrifugal roll/banking tilt (`bankDeg`).

### C. Analytical Gravity Bounce + Volume-Preserving Squash & Stretch
Use **`bm.bounceTrajectory({ startY: -220, groundY: 620, gravity: 2400, restitution: 0.62, squashFactor: 0.24, startTime: 0.4 }, t)`**:
Returns `{ y, vy, scaleX, scaleY, bounceCount, isResting }`. Apply `{ x, y: b.y, scaleX: b.scaleX, scaleY: b.scaleY }` to your bouncing group! (Notice: NO artificial dark oval ground blob underneath in stock mode — ground reaction comes naturally from squash-and-stretch and horizon perspective!).

### D. Closed-Form Damped Spring (`bm.stepSpring`)
For snappy UI popups, needle gauges, elastic doors, or chained follow-through parts (`bm.pendulumAngle(t, { maxDeg, freqHz })`).

---

## 4. Microstock Hygiene Banned Patterns
- **NO** flat grey/black blurred oval ground shadows floating under objects in `full_footage`, and **ZERO** blurred shadows in `cutout_greenscreen`.
- **NO** fake camera viewfinder corner L-brackets / REC overlays.
- **NO** copyrighted logos, brands, country flags, human/animal anatomical faces/limbs (keep Muslim-friendly symbolic/object/geometric storytelling).
- **NO** long messy random text walls inside video (keep labels strictly minimal geometric UI icons/counters/short badges `< 3` words only when design calls for UI screens).
