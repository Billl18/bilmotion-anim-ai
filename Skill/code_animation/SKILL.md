---
name: bilmotion-code-animation
description: >-
  Optional technical skill for authoring BilMotion SVG layer graphs (bm.SvgScene)
  and continuous analytical physics (bm.sequence, steeringTrack, bounceTrajectory,
  stepSpring) inside scratch/anim_job.js.
---

# Skill Coding SVG Layer & Fisika (`bm.SvgScene`)

> **Catatan Opsional**: Panduan API dan teknik penulisan `scratch/anim_job.js` di mesin BilMotion. Batasan gaya tambahan (cutout margin, larangan shadow/teks tertentu) mengikuti prompt user.

## 1. Signature Skrip & Metadata Header
```javascript
// [OBJECT: Fintech_NFC_Tap_Cutout]
// [CATEGORY: cutout_greenscreen]   // atau full_footage
// [DURATION: 8.0]
// [LOOP: true]

function render(ctx, t, opts, Zdog, gsap, zdog, T, bm) {
  const scene = new bm.SvgScene(1920, 1080);
  // ... susun layer berurutan belakang-ke-depan ...
  scene.render(ctx);
}
```
Jangan membungkus dengan `import`/`export` ES module atau `requestAnimationFrame`.

---

## 2. Hierarki SVG `<g>` (`bm.SvgScene`)
1. **Background**:
   - `cutout_greenscreen`: panggil **`scene.greenscreen('#00FF00')`**, jaga seluruh elemen hero bersih di dalam area aman (rekomendasi `[120..1800, 90..990]`), dan hindari `shadowBlur`/vignette semi-transparan di atas `#00FF00` agar tepi siluet tajam saat di-chroma key.
   - `full_footage`: panggil `scene.bg(...)` dengan warna solid atau `scene.linearGrad(...)`, lalu susun layer latar belakang $\rightarrow$ tengah $\rightarrow$ hero $\rightarrow$ depan.
2. **Grouping & Pivot Mekanis**:
   - Gunakan `scene.layer('Nama', { x, y, rot, scale, opacity })` dan `.group(...)` agar rotasi/engsel selalu berpusat pada poros aslinya.
   - Menyetel `opacity < 1` pada `.layer()`/`.group()` otomatis mengaktifkan *Offscreen Pre-Comp* sehingga bentuk di dalamnya tidak tembus pandang (*X-ray*).
3. **Kurva Halus & Zdog 3D**: Gunakan `.path('M ... C ... Z', { fill, stroke, strokeWidth, paintOrder: 'stroke fill' })`, `.roundedPoly(...)`, `.rect(...)`, `.circle(...)`; serta `layer.draw((ctx) => ...)` untuk menggabungkan `Zdog` / elemen isometrik terurut `(bx + bz)` naik, `(by)` turun.

---

## 3. Fisika Kontinu Tanpa Patah (`bm` Physics)
Utamakan helper analitis berikut dibanding cabang waktu `if/else` manual yang berisiko lompat di batas fase:
- **`bm.sequence(initialState, segments, t, { loop })`**: otomatis meneruskan posisi/rotasi/kecepatan akhir segmen A ke awal segmen B (termasuk `hover: { ampY, ampRot, cycles }` dengan `smoothWindow(u)` nol di kedua ujung).
- **`bm.steeringTrack(points, progress, { orientToTangent: true, applyBank: true, maxBankDeg: 18 })`**: lintasan lengkung kecepatan konstan + kemiringan belok alami.
- **`bm.bounceTrajectory({ startY, groundY, gravity, restitution, squashFactor, startTime }, t)`**: pantulan gravitasi + squash-and-stretch alami.
- **`bm.stepSpring(...)`** & **`bm.pendulumAngle(...)`**: pegas teredam dan ayunan.
