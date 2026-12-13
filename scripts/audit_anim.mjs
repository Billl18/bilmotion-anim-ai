#!/usr/bin/env node
/**
 * BilMotion Automated Motion & Visual QA Auditor
 * Samples animation across time (default 180 frames) BEFORE costly 4K encoding to catch:
 *   - Phase-boundary teleports / position snapping (C0 jumps)
 *   - Unnatural angular snaps / NaN / Infinity transforms
 *   - Out-of-bounds hero clipping across viewport margins
 *   - Loop discontinuity between t=0 and t=duration
 *   - Chroma greenscreen (#00FF00) background impurity or blurry halo edges
 *   - Static microstock rule violations (blank frames, raw canvas state leaks)
 *
 * Usage:
 *   node scripts/audit_anim.mjs <script.js> [--samples 180] [--report scratch/audit.json] [--strict]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { applyCanvasPolyfills } from '../engine/canvasPolyfills.mjs';
import { normalizeAnimationCode, extractScriptMetadata } from '../engine/codeNormalizer.mjs';
import { bm, SvgScene, installBilMotionGlobals } from '../engine/bilmotion.mjs';
import { normalizeDeg } from '../engine/motionPhysics.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = { script: null, samples: 180, report: null, strict: false, duration: null };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--samples') args.samples = Math.max(24, parseInt(argv[++i], 10));
    else if (a === '--report') args.report = argv[++i];
    else if (a === '--duration') args.duration = parseFloat(argv[++i]);
    else if (a === '--strict') args.strict = true;
    else pos.push(a);
  }
  args.script = pos[0] || null;
  return args;
}

function loadVendor(name, relPath) {
  const full = path.join(ROOT, 'vendor', relPath);
  if (!fs.existsSync(full)) return undefined;
  const code = fs.readFileSync(full, 'utf8');
  const fn = new Function('module', 'exports', 'global', 'self', 'window', code);
  const mod = { exports: {} };
  fn.call(globalThis, mod, mod.exports, globalThis, globalThis, globalThis);
  globalThis[name] = globalThis[name] || mod.exports;
  return globalThis[name];
}

function compileAnim(rawCode) {
  const cleanScript = normalizeAnimationCode(rawCode);
  let renderFn = new Function('ctx', 't', 'opts', 'Zdog', 'gsap', 'zdog', 'T', 'bm', 'SvgScene', cleanScript);
  let innerFn = null;
  return (ctx, t, opts, Zdog, gsap) => {
    globalThis.T = t;
    if (innerFn) return innerFn(ctx, t, opts, Zdog, gsap, Zdog, t, bm, SvgScene);
    const res = renderFn(ctx, t, opts, Zdog, gsap, Zdog, t, bm, SvgScene);
    if (typeof res === 'function') {
      innerFn = res;
      return innerFn(ctx, t, opts, Zdog, gsap, Zdog, t, bm, SvgScene);
    }
    return res;
  };
}

function isGreenPixel(r, g, b) {
  return g >= 245 && r <= 12 && b <= 12;
}

function inspectGreenscreenPixels(data, w, h) {
  const corners = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  let badCorners = 0;
  for (const [cx, cy] of corners) {
    const idx = (cy * w + cx) * 4;
    if (!isGreenPixel(data[idx], data[idx + 1], data[idx + 2])) badCorners++;
  }

  let borderGreenTransitions = 0;
  let wideHaloPixels = 0;
  const isSemiGreenHalo = (i) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return !isGreenPixel(r, g, b) && g > 195 && g - Math.max(r, b) > 75 && Math.max(r, b) < 140;
  };

  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = (y * w + x) * 4;
      const gHere = isGreenPixel(data[i], data[i + 1], data[i + 2]);
      if (gHere) {
        const iRight = i + 4;
        const iDown = i + w * 4;
        if (!isGreenPixel(data[iRight], data[iRight + 1], data[iRight + 2])) borderGreenTransitions++;
        if (!isGreenPixel(data[iDown], data[iDown + 1], data[iDown + 2])) borderGreenTransitions++;
      } else if (isSemiGreenHalo(i)) {
        // Check if this semi-green pixel is NOT just a 1px crisp vector AA pixel bridging #00FF00 and solid fill
        const iL2 = i - 8;
        const iR2 = i + 8;
        const iU2 = i - w * 8;
        const iD2 = i + w * 8;
        const nearPureGreen =
          isGreenPixel(data[iL2], data[iL2 + 1], data[iL2 + 2]) ||
          isGreenPixel(data[iR2], data[iR2 + 1], data[iR2 + 2]) ||
          isGreenPixel(data[iU2], data[iU2 + 1], data[iU2 + 2]) ||
          isGreenPixel(data[iD2], data[iD2 + 1], data[iD2 + 2]);
        // Only flag wide halos/translucent washes where neighbor >= 2px away is STILL semi-green near greenscreen
        if (nearPureGreen && (isSemiGreenHalo(i - 4) || isSemiGreenHalo(i + 4))) {
          wideHaloPixels++;
        }
      }
    }
  }
  const haloRatio = borderGreenTransitions > 0 ? wideHaloPixels / borderGreenTransitions : 0;
  return { badCorners, wideHaloPixels, haloRatio };
}

function inspectVariance(data) {
  const step = 16;
  const r0 = data[0], g0 = data[1], b0 = data[2];
  let diffSum = 0;
  let samples = 0;
  for (let i = 0; i < data.length; i += 4 * step) {
    diffSum += Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0);
    samples++;
  }
  return samples > 0 ? diffSum / samples : 0;
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.script) {
    console.error('Usage: node scripts/audit_anim.mjs <script.js> [--samples 180] [--report out.json] [--strict]');
    process.exit(2);
  }
  const scriptPath = path.resolve(args.script);
  if (!fs.existsSync(scriptPath)) {
    console.error(`[error] Script not found: ${scriptPath}`);
    process.exit(2);
  }

  const { createCanvas, Path2D } = require('@napi-rs/canvas');
  const CanvasCtxProto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d'));
  globalThis.Path2D = Path2D;
  applyCanvasPolyfills(CanvasCtxProto, Path2D?.prototype);
  installBilMotionGlobals(globalThis);
  const Zdog = loadVendor('Zdog', 'zdog.min.js');
  const gsap = loadVendor('gsap', 'gsap.min.js');

  const rawCode = fs.readFileSync(scriptPath, 'utf8');
  const meta = extractScriptMetadata(rawCode);
  const duration = args.duration ?? meta.duration ?? 8;
  const baseW = meta.width || 1920;
  const baseH = meta.height || 1080;
  const category = meta.category || (rawCode.includes('.greenscreen(') ? 'cutout_greenscreen' : 'full_footage');
  const isLoop = Boolean(meta.loop);

  const errors = [];
  const warnings = [];
  const metrics = {
    script: path.basename(scriptPath),
    category,
    duration,
    samples: args.samples,
    loopTagged: isLoop,
    layersTracked: 0,
    usesSvgScene: rawCode.includes('SvgScene'),
    usesSequenceOrPhysics: /bm\.(sequence|steeringTrack|bounceTrajectory|stepSpring)|sequence\(/.test(rawCode),
  };

  if (!metrics.usesSvgScene) {
    warnings.push('Script does not appear to instantiate bm.SvgScene — consider structured <g> layering via SvgScene for cleaner depth isolation.');
  }
  if (/\.ellipse\([^)]*\)\s*;?\s*\/\/.*shadow/i.test(rawCode) || /dropShadow|floorShadow/i.test(rawCode)) {
    warnings.push('Potential floor/drop shadow token detected; verify no flat oval ground shadow on stock backdrop and zero halo on greenscreen.');
  }

  let executeRender;
  try {
    executeRender = compileAnim(rawCode);
  } catch (err) {
    console.error(`[FAIL] Compile error: ${err.message}`);
    process.exit(1);
  }

  // Evaluate frames across time at 640x360 for fast physics + bounds audit
  const evalW = 640;
  const evalH = 360;
  const canvas = createCanvas(evalW, evalH);
  const ctx = canvas.getContext('2d');
  const trackMap = new Map(); // layerName -> Array<{ t, x, y, rot, scale, opacity, bbox }>
  const variances = [];
  let greenscreenStats = null;

  for (let i = 0; i <= args.samples; i++) {
    const t = (i / args.samples) * duration;
    ctx.resetTransform();
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, evalW, evalH);
    ctx.__bmTelemetry = null;
    ctx.__bmScene = null;

    ctx.save();
    ctx.scale(evalW / baseW, evalH / baseH);
    try {
      executeRender(ctx, t, { width: baseW, height: baseH, duration, category, bm, SvgScene }, Zdog, gsap);
    } catch (err) {
      errors.push(`Runtime error at t=${t.toFixed(3)}s: ${err.message}`);
      ctx.restore();
      break;
    }
    ctx.restore();

    const tel = Array.isArray(ctx.__bmTelemetry) ? ctx.__bmTelemetry : [];
    for (const item of tel) {
      if (!Number.isFinite(item.x) || !Number.isFinite(item.y) || !Number.isFinite(item.rot) || !Number.isFinite(item.scale)) {
        errors.push(`Non-finite transform in layer "${item.name}" at t=${t.toFixed(3)}s`);
      }
      if (!trackMap.has(item.name)) trackMap.set(item.name, []);
      trackMap.get(item.name).push({ t, ...item });
    }

    if (i === 0 || i === Math.floor(args.samples * 0.25) || i === Math.floor(args.samples * 0.5) || i === Math.floor(args.samples * 0.75) || i === args.samples) {
      const rgba = canvas.data();
      const boundary = (i === 0 || i === args.samples);
      variances.push({ t, boundary, variance: inspectVariance(rgba) });
      if (category === 'cutout_greenscreen' && i === Math.floor(args.samples * 0.5)) {
        greenscreenStats = inspectGreenscreenPixels(rgba, evalW, evalH);
      }
    }
  }

  metrics.layersTracked = trackMap.size;

  // Analyze continuity & viewport bounds per named layer
  const dt = duration / args.samples;
  for (const [layerName, seq] of trackMap.entries()) {
    const stepDists = [];
    for (let k = 1; k < seq.length; k++) {
      const a = seq[k - 1];
      const b = seq[k];
      if (a.opacity > 0.05 && b.opacity > 0.05) {
        stepDists.push(Math.hypot(b.x - a.x, b.y - a.y));
      }
    }
    const medDist = median(stepDists.filter((d) => d > 0.05));

    for (let k = 1; k < seq.length; k++) {
      const a = seq[k - 1];
      const b = seq[k];
      if (a.opacity <= 0.02 || b.opacity <= 0.02) continue;

      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const dRot = Math.abs(normalizeDeg(b.rot - a.rot));
      const dScale = Math.abs(b.scale - a.scale);

      // Compare against immediate neighbor steps so smooth fast acceleration (gravity/springs)
      // never false-positives, while isolated 1-step phase teleports/snaps always fail!
      const prevDist = k >= 2 && seq[k - 2].opacity > 0.02
        ? Math.hypot(a.x - seq[k - 2].x, a.y - seq[k - 2].y)
        : dist;
      const nextDist = k + 1 < seq.length && seq[k + 1].opacity > 0.02
        ? Math.hypot(seq[k + 1].x - b.x, seq[k + 1].y - b.y)
        : dist;
      const neighborMax = Math.max(prevDist, nextDist);

      const isolatedSpike = dist > Math.max(38, neighborMax * 2.8, medDist * 4.5);
      const extremeTeleport = dist > 180;
      if ((isolatedSpike && dist / dt > 900) || extremeTeleport) {
        errors.push(`Phase snap / position jump in "${layerName}" at t=${b.t.toFixed(2)}s (Δpos=${dist.toFixed(1)}px in ${dt.toFixed(3)}s, neighbor=${neighborMax.toFixed(1)}px)`);
        break;
      }

      const prevRot = k >= 2 && seq[k - 2].opacity > 0.02 ? Math.abs(normalizeDeg(a.rot - seq[k - 2].rot)) : dRot;
      const nextRot = k + 1 < seq.length && seq[k + 1].opacity > 0.02 ? Math.abs(normalizeDeg(seq[k + 1].rot - b.rot)) : dRot;
      const rotNeighbor = Math.max(prevRot, nextRot);
      if ((dRot > Math.max(22, rotNeighbor * 3.0) && dRot / dt > 600) || dRot > 65) {
        errors.push(`Sudden rotation snap in "${layerName}" at t=${b.t.toFixed(2)}s (Δrot=${dRot.toFixed(1)}° in ${dt.toFixed(3)}s)`);
        break;
      }
      if (dScale > 0.35) {
        warnings.push(`Sudden scale spike in "${layerName}" at t=${b.t.toFixed(2)}s (Δscale=${dScale.toFixed(2)})`);
        break;
      }
    }

    // Check clipping / out-of-frame (skip Background/BG/Sky layers)
    const isBgLayer = /^(bg|background|sky|backdrop|ground|floor)/i.test(layerName);
    if (!isBgLayer) {
      let clipFrames = 0;
      for (const s of seq) {
        if (s.opacity <= 0.05 || !s.bbox) continue;
        // Hero or Cutout items should not stay severely clipped off-screen in visible phase
        if (s.bbox.minX < -40 || s.bbox.maxX > baseW + 40 || s.bbox.minY < -40 || s.bbox.maxY > baseH + 40) {
          clipFrames++;
        }
      }
      if (category === 'cutout_greenscreen' && clipFrames > 0) {
        errors.push(`Cutout layer "${layerName}" clips past 1920x1080 edge on ${clipFrames} frames — cutout subject MUST stay completely inside frame with clean green margin.`);
      } else if (clipFrames > args.samples * 0.4 && !/particle|cloud|confetti|spark/i.test(layerName)) {
        warnings.push(`Layer "${layerName}" extends outside safe 1920x1080 bounds for ${clipFrames}/${seq.length} samples.`);
      }
    }

    // Loop continuity check if tagged [LOOP]
    if (isLoop && seq.length >= 2) {
      const s0 = seq[0];
      const sN = seq[seq.length - 1];
      const gapPos = Math.hypot(sN.x - s0.x, sN.y - s0.y);
      const gapRot = Math.abs(normalizeDeg(sN.rot - s0.rot));
      if (gapPos > 6 || gapRot > 4) {
        errors.push(`[LOOP] mismatch in "${layerName}": Δpos(t=0,dur)=${gapPos.toFixed(1)}px, Δrot=${gapRot.toFixed(1)}°`);
      }
    }
  }

  // Blank frame check (allow empty/solid t=0 or t=duration for clean intros/outros,
  // but fail if any active interior sample 25%/50%/75% or all samples are blank).
  const interiorBlank = variances.filter((v) => !v.boundary && v.variance < 1.5);
  const allBlank = variances.length > 0 && variances.every((v) => v.variance < 1.5);
  if (allBlank || interiorBlank.length > 0) {
    const bad = allBlank ? variances : interiorBlank;
    errors.push(`Blank or nearly solid frame detected at t=${bad.map((v) => v.t.toFixed(2) + 's').join(', ')}`);
  }

  // Greenscreen purity & halo check
  if (category === 'cutout_greenscreen' && greenscreenStats) {
    metrics.greenscreen = greenscreenStats;
    if (greenscreenStats.badCorners > 0) {
      errors.push(`Cutout greenscreen corner pixels are NOT pure #00FF00 (${greenscreenStats.badCorners}/4 corners failed)`);
    }
    if (greenscreenStats.haloRatio > 0.35) {
      warnings.push(`Greenscreen cutout perimeter shows translucent semi-green halo pixels (ratio=${greenscreenStats.haloRatio.toFixed(2)}); remove shadows/alpha blur on outer strokes.`);
    }
  }

  const passed = errors.length === 0 && (!args.strict || warnings.length === 0);
  const report = { passed, metrics, errors, warnings };

  if (args.report) {
    const repPath = path.resolve(args.report);
    fs.mkdirSync(path.dirname(repPath), { recursive: true });
    fs.writeFileSync(repPath, JSON.stringify(report, null, 2), 'utf8');
  }

  console.log(`[audit] Script: ${metrics.script} | Category: ${category} | Layers tracked: ${metrics.layersTracked} | SvgScene: ${metrics.usesSvgScene} | Physics/Seq: ${metrics.usesSequenceOrPhysics}`);
  if (errors.length) {
    console.log(`[audit] ERRORS (${errors.length}):`);
    for (const e of errors) console.log(`  - [ERR] ${e}`);
  }
  if (warnings.length) {
    console.log(`[audit] WARNINGS (${warnings.length}):`);
    for (const w of warnings) console.log(`  - [WARN] ${w}`);
  }
  console.log(`[audit] STATUS: ${passed ? 'PASS' : 'FAIL'}`);

  process.exit(passed ? 0 : 1);
}

main();
