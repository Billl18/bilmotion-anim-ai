#!/usr/bin/env node
/**
 * BilMotion Headless 4K 60fps True-CBR Renderer
 * Supports:
 *   node scripts/render_anim.mjs <script.js> --preview [preview.png]
 *   node scripts/render_anim.mjs <script.js> --out <output.mp4> [--duration 10] [--fps 60] [--target-mb 75]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { applyCanvasPolyfills } from '../engine/canvasPolyfills.mjs';
import { normalizeAnimationCode, extractScriptMetadata } from '../engine/codeNormalizer.mjs';
import { bm, SvgScene, installBilMotionGlobals } from '../engine/bilmotion.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    script: null,
    preview: null,
    heroPreview: null,
    exportSvg: null,
    heroFrac: 0.5,
    out: null,
    width: 3840,
    height: 2160,
    baseWidth: null,
    baseHeight: null,
    fps: 60,
    duration: null,
    targetMb: 75,
    bitrateMbps: null,
    preset: 'veryfast',
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--preview') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { args.preview = next; i++; }
      else { args.preview = 'scratch/preview_sheet.png'; }
    } else if (a === '--hero-preview') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { args.heroPreview = next; i++; }
      else { args.heroPreview = 'scratch/preview_hero.png'; }
    } else if (a === '--hero-time') { args.heroFrac = parseFloat(argv[++i]); }
    else if (a === '--export-svg') { args.exportSvg = argv[++i] || 'scratch/frame.svg'; }
    else if (a === '--out') { args.out = argv[++i]; }
    else if (a === '--width') { args.width = parseInt(argv[++i], 10); }
    else if (a === '--height') { args.height = parseInt(argv[++i], 10); }
    else if (a === '--base-width') { args.baseWidth = parseInt(argv[++i], 10); }
    else if (a === '--base-height') { args.baseHeight = parseInt(argv[++i], 10); }
    else if (a === '--fps') { args.fps = parseFloat(argv[++i]); }
    else if (a === '--duration') { args.duration = parseFloat(argv[++i]); }
    else if (a === '--target-mb') { args.targetMb = parseFloat(argv[++i]); }
    else if (a === '--bitrate-mbps') { args.bitrateMbps = parseFloat(argv[++i]); }
    else if (a === '--preset') { args.preset = argv[++i]; }
    else { positional.push(a); }
  }
  args.script = positional[0] || null;
  return args;
}

function ensureDeps() {
  const canvasPkg = path.join(ROOT, 'node_modules', '@napi-rs', 'canvas');
  if (!fs.existsSync(canvasPkg)) {
    console.log('[setup] Installing Node dependencies (@napi-rs/canvas, @ffmpeg-installer/ffmpeg)...');
    execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }
  return require('@napi-rs/canvas');
}

function findFfmpeg() {
  if (process.env.FFMPEG_BIN && fs.existsSync(process.env.FFMPEG_BIN)) {
    return process.env.FFMPEG_BIN;
  }
  try {
    const installer = require('@ffmpeg-installer/ffmpeg');
    if (installer?.path && fs.existsSync(installer.path)) return installer.path;
  } catch {}
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(cmd, ['ffmpeg'], { encoding: 'utf8' }).trim().split(/\r?\n/)[0];
    if (out && fs.existsSync(out)) return out;
  } catch {}
  const winFallback = 'D:\\01 TOOLS-TOOLS\\BilMotionSvg\\ffmpeg-x86_64-pc-windows-msvc.exe';
  if (fs.existsSync(winFallback)) return winFallback;
  throw new Error('FFmpeg binary not found. Install ffmpeg or @ffmpeg-installer/ffmpeg.');
}

function loadVendorEngines() {
  const zdogSource = fs.readFileSync(path.join(ROOT, 'engine', 'zdog.min.js'), 'utf8');
  const gsapSource = fs.readFileSync(path.join(ROOT, 'engine', 'gsap.min.js'), 'utf8');

  globalThis.window = globalThis;
  globalThis.self = globalThis;

  if (!globalThis.Zdog) {
    const initZdog = new Function(
      'self', 'globalThis', 'window', 'module', 'exports', 'define',
      `const require = undefined;\n${zdogSource}\nreturn self.Zdog;`
    );
    const Z = initZdog.call(globalThis, globalThis, globalThis, globalThis, undefined, undefined, undefined);
    globalThis.Zdog = Z;
    globalThis.zdog = Z;
  }

  if (!globalThis.gsap) {
    const initGsap = new Function(
      'self', 'globalThis', 'window', 'module', 'exports', 'define',
      `const require = undefined;\n${gsapSource}\nreturn self.gsap || globalThis.gsap || window.gsap;`
    );
    globalThis.gsap = initGsap.call(globalThis, globalThis, globalThis, globalThis, undefined, undefined, undefined);
  }
  return { Zdog: globalThis.Zdog, gsap: globalThis.gsap };
}

export function compileScript(rawCode) {
  const cleanScript = normalizeAnimationCode(rawCode);
  let renderFn;
  try {
    renderFn = new Function('ctx', 't', 'opts', 'Zdog', 'gsap', 'zdog', 'T', 'bm', 'SvgScene', cleanScript);
  } catch (err) {
    const trimmed = rawCode.trim().replace(/;+$/, '');
    const expr = (0, eval)('(' + trimmed + ')');
    if (typeof expr === 'function') renderFn = expr;
    else throw new Error(`Failed to compile script: ${err.message}`);
  }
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

function writeWithBackpressure(stream, buf) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(buf, (err) => {
      if (err) reject(err);
    });
    if (ok) resolve();
    else stream.once('drain', resolve);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.script) {
    console.error('Usage: node scripts/render_anim.mjs <script.js> [--preview out.png | --out video.mp4]');
    process.exit(2);
  }
  const scriptPath = path.resolve(args.script);
  if (!fs.existsSync(scriptPath)) {
    console.error(`[error] Script not found: ${scriptPath}`);
    process.exit(2);
  }

  const { createCanvas, Path2D } = ensureDeps();
  const CanvasCtxProto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d'));
  globalThis.Path2D = Path2D;
  applyCanvasPolyfills(CanvasCtxProto, Path2D?.prototype);
  installBilMotionGlobals(globalThis);
  const { Zdog, gsap } = loadVendorEngines();

  const rawCode = fs.readFileSync(scriptPath, 'utf8');
  const meta = extractScriptMetadata(rawCode);
  const duration = args.duration ?? meta.duration ?? 10;
  const fps = args.fps || 60;
  const width = args.width || 3840;
  const height = args.height || 2160;
  const baseWidth = args.baseWidth || meta.width || 1920;
  const baseHeight = args.baseHeight || meta.height || 1080;

  const executeRender = compileScript(rawCode);
  const scriptOpts = {
    width: baseWidth,
    height: baseHeight,
    duration,
    category: meta.category || 'full_footage',
    bm,
    SvgScene,
  };

  if (args.preview || args.heroPreview) {
    if (args.preview) {
      const previewPath = path.resolve(args.preview);
      fs.mkdirSync(path.dirname(previewPath), { recursive: true });
      const cols = 3;
      const rows = 2;
      const tileW = 640;
      const tileH = Math.round((tileW * height) / width);
      const frameCanvas = createCanvas(tileW, tileH);
      const fCtx = frameCanvas.getContext('2d');
      const sheetCanvas = createCanvas(tileW * cols, tileH * rows);
      const sCtx = sheetCanvas.getContext('2d');
      sCtx.fillStyle = '#0f172a';
      sCtx.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

      const fractions = [0, 0.2, 0.4, 0.6, 0.8, 0.98];
      const scaleX = tileW / baseWidth;
      const scaleY = tileH / baseHeight;

      for (let idx = 0; idx < fractions.length; idx++) {
        const t = fractions[idx] * duration;
        fCtx.resetTransform();
        fCtx.globalAlpha = 1.0;
        fCtx.shadowBlur = 0;
        fCtx.shadowColor = 'transparent';
        fCtx.fillStyle = '#ffffff';
        fCtx.fillRect(0, 0, tileW, tileH);
        fCtx.save();
        fCtx.scale(scaleX, scaleY);
        executeRender(fCtx, t, scriptOpts, Zdog, gsap);
        fCtx.restore();

        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const dx = col * tileW;
        const dy = row * tileH;
        sCtx.drawImage(frameCanvas, dx, dy);
        sCtx.fillStyle = 'rgba(0,0,0,0.65)';
        sCtx.fillRect(dx + 8, dy + 8, 120, 26);
        sCtx.fillStyle = '#ffffff';
        sCtx.font = 'bold 14px sans-serif';
        sCtx.fillText(`t = ${t.toFixed(2)}s`, dx + 16, dy + 26);
      }

      fs.writeFileSync(previewPath, sheetCanvas.toBuffer('image/png'));
      console.log(`[preview] Contact sheet written: ${previewPath} (${sheetCanvas.width}x${sheetCanvas.height})`);
    }

    // Also emit crisp 1920x1080 single hero close-up frame for sharp visual inspection
    const parsedPreview = args.preview ? path.parse(path.resolve(args.preview)) : null;
    const heroOut = args.heroPreview
      ? path.resolve(args.heroPreview)
      : path.join(parsedPreview.dir, `${parsedPreview.name}_hero.png`);
    fs.mkdirSync(path.dirname(heroOut), { recursive: true });
    const heroW = 1920;
    const heroH = Math.round((heroW * height) / width);
    const heroCanvas = createCanvas(heroW, heroH);
    const hCtx = heroCanvas.getContext('2d');
    const heroT = Math.max(0, Math.min(1, args.heroFrac)) * duration;
    hCtx.resetTransform();
    hCtx.globalAlpha = 1.0;
    hCtx.shadowBlur = 0;
    hCtx.shadowColor = 'transparent';
    hCtx.fillStyle = '#ffffff';
    hCtx.fillRect(0, 0, heroW, heroH);
    hCtx.save();
    hCtx.scale(heroW / baseWidth, heroH / baseHeight);
    executeRender(hCtx, heroT, scriptOpts, Zdog, gsap);
    hCtx.restore();
    fs.writeFileSync(heroOut, heroCanvas.toBuffer('image/png'));
    console.log(`[hero-preview] Full-HD hero frame (t=${heroT.toFixed(2)}s) written: ${heroOut} (${heroW}x${heroH})`);
    if (args.exportSvg && hCtx.__bmScene && typeof hCtx.__bmScene.toSVG === 'function') {
      const svgPath = path.resolve(args.exportSvg);
      fs.mkdirSync(path.dirname(svgPath), { recursive: true });
      fs.writeFileSync(svgPath, hCtx.__bmScene.toSVG(), 'utf8');
      console.log(`[export-svg] Vector snapshot written: ${svgPath}`);
    }
    if (!args.out) return;
  } else if (args.exportSvg) {
    const svgCanvas = createCanvas(baseWidth, baseHeight);
    const sCtx = svgCanvas.getContext('2d');
    const heroT = Math.max(0, Math.min(1, args.heroFrac)) * duration;
    executeRender(sCtx, heroT, scriptOpts, Zdog, gsap);
    if (sCtx.__bmScene && typeof sCtx.__bmScene.toSVG === 'function') {
      const svgPath = path.resolve(args.exportSvg);
      fs.mkdirSync(path.dirname(svgPath), { recursive: true });
      fs.writeFileSync(svgPath, sCtx.__bmScene.toSVG(), 'utf8');
      console.log(`[export-svg] Vector snapshot written: ${svgPath}`);
    }
    if (!args.out) return;
  }

  const outPath = path.resolve(args.out || `output/render_${width}x${height}_${duration}s.mp4`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const ffmpegPath = findFfmpeg();

  const totalFrames = Math.max(1, Math.round(duration * fps));
  const targetMb = args.targetMb || 75;
  const bitrateMbps = args.bitrateMbps || Math.max(15, Math.min(200, Math.round((targetMb * 8) / duration)));

  console.log(`[render] ${width}x${height} @ ${fps}fps, ${duration}s (${totalFrames} frames), True-CBR ${bitrateMbps}M (target ~${targetMb} MB)`);

  const ffArgs = [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${width}x${height}`,
    '-r', String(fps),
    '-i', '-',
    '-c:v', 'libx264',
    '-preset', args.preset,
    '-profile:v', 'high',
    '-level:v', '5.2',
    '-pix_fmt', 'yuv420p',
    '-b:v', `${bitrateMbps}M`,
    '-minrate', `${bitrateMbps}M`,
    '-maxrate', `${bitrateMbps}M`,
    '-bufsize', `${bitrateMbps}M`,
    '-x264-params', 'nal-hrd=cbr:force-cfr=1',
    '-movflags', '+faststart',
    outPath,
  ];

  const ff = spawn(ffmpegPath, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (chunk) => { ffErr += chunk.toString(); });
  const ffDone = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited ${code}:\n${ffErr.slice(-1500)}`));
    });
  });

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const scaleX = width / baseWidth;
  const scaleY = height / baseHeight;

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    ctx.resetTransform();
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.scale(scaleX, scaleY);
    executeRender(ctx, t, scriptOpts, Zdog, gsap);
    ctx.restore();

    const rgba = canvas.data();
    await writeWithBackpressure(ff.stdin, rgba);

    if ((i + 1) % fps === 0 || i === totalFrames - 1) {
      const pct = Math.round(((i + 1) / totalFrames) * 100);
      console.log(`[progress] ${i + 1}/${totalFrames} frames (${pct}%)`);
    }
  }

  ff.stdin.end();
  await ffDone;

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`[done] Video written: ${outPath} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error('[error]', err?.stack || err);
  process.exit(1);
});
