/**
 * BilMotion Hierarchical SVG Scene Graph & Skia Vector Renderer
 * Combines SVG <g> layer discipline, cached Path2D geometry, automatic offscreen
 * Pre-Comp opacity (zero X-ray overlap), greenscreen halo protection, valid .toSVG() export,
 * and world-space bounding-box/transform telemetry for automated QA auditing.
 */

import { createCanvas, Path2D, DOMMatrix, DOMPoint } from '@napi-rs/canvas';
import { DEG2RAD } from './motionPhysics.mjs';

const MAX_PATH_CACHE = 4096;
const path2DCache = new Map();
const offscreenPool = new Map();

function getCachedPath2D(d) {
  let p = path2DCache.get(d);
  if (!p) {
    if (path2DCache.size >= MAX_PATH_CACHE) {
      const firstKey = path2DCache.keys().next().value;
      path2DCache.delete(firstKey);
    }
    p = new Path2D(d);
    path2DCache.set(d, p);
  }
  return p;
}

function getOffscreenCanvas(w, h) {
  const key = `${w}x${h}`;
  let list = offscreenPool.get(key);
  if (!list) {
    list = [];
    offscreenPool.set(key, list);
  }
  if (list.length > 0) return list.pop();
  return createCanvas(w, h);
}

function releaseOffscreenCanvas(w, h, canvas) {
  const key = `${w}x${h}`;
  const list = offscreenPool.get(key);
  if (list && list.length < 6) list.push(canvas);
}

function escXml(v) {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pointsToString(pts) {
  return pts.map((p) => (Array.isArray(p) ? `${p[0]},${p[1]}` : `${p.x},${p.y}`)).join(' ');
}

/** Smooth rounded polygon Path2D / SVG d string */
export function buildRoundedPolyD(pts, radius = 8) {
  if (!pts || pts.length < 3) return '';
  const p = pts.map((pt) => (Array.isArray(pt) ? { x: pt[0], y: pt[1] } : pt));
  const n = p.length;
  const rBase = Math.max(0, radius);
  const parts = [];

  for (let i = 0; i < n; i++) {
    const prev = p[(i - 1 + n) % n];
    const curr = p[i];
    const next = p[(i + 1) % n];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(rBase, len1 * 0.42, len2 * 0.42);
    const sx = curr.x + (v1x / len1) * r;
    const sy = curr.y + (v1y / len1) * r;
    const ex = curr.x + (v2x / len2) * r;
    const ey = curr.y + (v2y / len2) * r;
    parts.push(i === 0 ? `M ${sx.toFixed(2)} ${sy.toFixed(2)}` : `L ${sx.toFixed(2)} ${sy.toFixed(2)}`);
    parts.push(`Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function mergeBBox(a, b) {
  if (!b) return a;
  if (!a) return { ...b };
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

function transformBBox(box, mat) {
  if (!box) return null;
  const corners = [
    new DOMPoint(box.minX, box.minY).matrixTransform(mat),
    new DOMPoint(box.maxX, box.minY).matrixTransform(mat),
    new DOMPoint(box.maxX, box.maxY).matrixTransform(mat),
    new DOMPoint(box.minX, box.maxY).matrixTransform(mat),
  ];
  return {
    minX: Math.min(corners[0].x, corners[1].x, corners[2].x, corners[3].x),
    minY: Math.min(corners[0].y, corners[1].y, corners[2].y, corners[3].y),
    maxX: Math.max(corners[0].x, corners[1].x, corners[2].x, corners[3].x),
    maxY: Math.max(corners[0].y, corners[1].y, corners[2].y, corners[3].y),
  };
}

function estimatePathBBox(d) {
  const nums = d.match(/-?\d*\.?\d+/g);
  if (!nums || nums.length < 2) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = parseFloat(nums[i]);
    const y = parseFloat(nums[i + 1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
}

class SvgGroup {
  constructor(scene, name, props = {}) {
    this.scene = scene;
    this.name = name || 'group';
    this.props = {
      x: 0,
      y: 0,
      rot: 0,
      scale: 1,
      scaleX: undefined,
      scaleY: undefined,
      pivot: null,
      opacity: 1,
      zIndex: 0,
      visible: true,
      clipRect: null,
      clipPath: null,
      auditTrack: true,
      precomp: false,
      ...props,
    };
    this.children = [];
  }

  group(name, props = {}) {
    const g = new SvgGroup(this.scene, name, props);
    this.children.push({ kind: 'group', node: g, zIndex: g.props.zIndex || 0 });
    return g;
  }

  path(d, style = {}) {
    this.children.push({ kind: 'path', d, style, bbox: estimatePathBBox(d), zIndex: style.zIndex || 0 });
    return this;
  }

  rect(x, y, w, h, style = {}) {
    this.children.push({
      kind: 'rect',
      x, y, w, h,
      style,
      bbox: { minX: x, minY: y, maxX: x + w, maxY: y + h },
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  circle(cx, cy, r, style = {}) {
    const rad = Math.max(0, r);
    this.children.push({
      kind: 'circle',
      cx, cy, r: rad,
      style,
      bbox: { minX: cx - rad, minY: cy - rad, maxX: cx + rad, maxY: cy + rad },
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  ellipse(cx, cy, rx, ry, style = {}) {
    const rx0 = Math.max(0, rx);
    const ry0 = Math.max(0, ry);
    this.children.push({
      kind: 'ellipse',
      cx, cy, rx: rx0, ry: ry0,
      style,
      bbox: { minX: cx - rx0, minY: cy - ry0, maxX: cx + rx0, maxY: cy + ry0 },
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  line(x1, y1, x2, y2, style = {}) {
    this.children.push({
      kind: 'line',
      x1, y1, x2, y2,
      style,
      bbox: {
        minX: Math.min(x1, x2),
        minY: Math.min(y1, y2),
        maxX: Math.max(x1, x2),
        maxY: Math.max(y1, y2),
      },
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  polygon(points, style = {}) {
    const pts = points.map((pt) => (Array.isArray(pt) ? pt : [pt.x, pt.y]));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    this.children.push({
      kind: 'polygon',
      points: pts,
      style,
      bbox: pts.length ? { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) } : null,
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  polyline(points, style = {}) {
    const pts = points.map((pt) => (Array.isArray(pt) ? pt : [pt.x, pt.y]));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    this.children.push({
      kind: 'polyline',
      points: pts,
      style,
      bbox: pts.length ? { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) } : null,
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  roundedPoly(points, radius = 8, style = {}) {
    const d = buildRoundedPolyD(points, radius);
    return this.path(d, style);
  }

  text(content, x, y, style = {}) {
    this.children.push({
      kind: 'text',
      content: String(content),
      x, y,
      style,
      bbox: { minX: x, minY: y - (style.fontSize || 32), maxX: x + String(content).length * (style.fontSize || 32) * 0.6, maxY: y },
      zIndex: style.zIndex || 0,
    });
    return this;
  }

  draw(fn, opts = {}) {
    this.children.push({
      kind: 'custom',
      fn,
      bbox: opts.bbox || null,
      zIndex: opts.zIndex || 0,
    });
    return this;
  }

  _buildLocalMatrix() {
    const { x = 0, y = 0, rot = 0, scale = 1, scaleX, scaleY, pivot } = this.props;
    const sx = scaleX !== undefined ? scaleX : scale;
    const sy = scaleY !== undefined ? scaleY : scale;
    const m = new DOMMatrix();
    if (x !== 0 || y !== 0) m.translateSelf(x, y);
    if (rot !== 0) m.rotateSelf(rot);
    if (sx !== 1 || sy !== 1) m.scaleSelf(sx, sy);
    if (pivot && (pivot[0] !== 0 || pivot[1] !== 0)) {
      m.translateSelf(-pivot[0], -pivot[1]);
    }
    return m;
  }

  _svgTransformAttr() {
    const { x = 0, y = 0, rot = 0, scale = 1, scaleX, scaleY, pivot } = this.props;
    const sx = scaleX !== undefined ? scaleX : scale;
    const sy = scaleY !== undefined ? scaleY : scale;
    const parts = [];
    if (x !== 0 || y !== 0) parts.push(`translate(${x.toFixed(2)}, ${y.toFixed(2)})`);
    if (rot !== 0) parts.push(`rotate(${rot.toFixed(3)})`);
    if (sx !== 1 || sy !== 1) parts.push(`scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`);
    if (pivot && (pivot[0] !== 0 || pivot[1] !== 0)) parts.push(`translate(${(-pivot[0]).toFixed(2)}, ${(-pivot[1]).toFixed(2)})`);
    return parts.join(' ');
  }

  toSVG(indent = '  ') {
    if (this.props.visible === false || this.props.opacity <= 0) return '';
    const attrs = [`id="${escXml(this.name)}"`];
    const tf = this._svgTransformAttr();
    if (tf) attrs.push(`transform="${tf}"`);
    if (this.props.opacity < 0.999) attrs.push(`opacity="${this.props.opacity.toFixed(3)}"`);

    const ordered = this._orderedChildren();
    const lines = [`${indent}<g ${attrs.join(' ')}>`];
    const sub = indent + '  ';

    for (const item of ordered) {
      if (item.kind === 'group') {
        const xml = item.node.toSVG(sub);
        if (xml) lines.push(xml);
      } else {
        lines.push(this._itemToSVG(item, sub));
      }
    }
    lines.push(`${indent}</g>`);
    return lines.join('\n');
  }

  _itemToSVG(item, indent) {
    const s = item.style || {};
    const stAttrs = [];
    const fillVal = s.fill === undefined ? (item.kind === 'line' || item.kind === 'polyline' ? 'none' : '#000000') : (s.fill || 'none');
    stAttrs.push(`fill="${escXml(fillVal)}"`);
    if (s.stroke && s.stroke !== 'none') {
      stAttrs.push(`stroke="${escXml(s.stroke)}"`);
      stAttrs.push(`stroke-width="${s.strokeWidth ?? 2}"`);
      if (s.lineCap) stAttrs.push(`stroke-linecap="${s.lineCap}"`);
      if (s.lineJoin) stAttrs.push(`stroke-linejoin="${s.lineJoin}"`);
      if (s.dash) stAttrs.push(`stroke-dasharray="${Array.isArray(s.dash) ? s.dash.join(' ') : s.dash}"`);
    }
    if (s.opacity !== undefined && s.opacity < 0.999) stAttrs.push(`opacity="${s.opacity.toFixed(3)}"`);
    if (s.fillRule) stAttrs.push(`fill-rule="${s.fillRule}"`);
    if (s.paintOrder) stAttrs.push(`paint-order="${s.paintOrder}"`);
    const sa = stAttrs.join(' ');

    switch (item.kind) {
      case 'path':
        return `${indent}<path d="${escXml(item.d)}" ${sa}/>`;
      case 'rect': {
        const rx = s.rx !== undefined ? ` rx="${s.rx}" ry="${s.ry ?? s.rx}"` : '';
        return `${indent}<rect x="${item.x}" y="${item.y}" width="${item.w}" height="${item.h}"${rx} ${sa}/>`;
      }
      case 'circle':
        return `${indent}<circle cx="${item.cx}" cy="${item.cy}" r="${item.r}" ${sa}/>`;
      case 'ellipse':
        return `${indent}<ellipse cx="${item.cx}" cy="${item.cy}" rx="${item.rx}" ry="${item.ry}" ${sa}/>`;
      case 'line':
        return `${indent}<line x1="${item.x1}" y1="${item.y1}" x2="${item.x2}" y2="${item.y2}" ${sa}/>`;
      case 'polygon':
        return `${indent}<polygon points="${pointsToString(item.points)}" ${sa}/>`;
      case 'polyline':
        return `${indent}<polyline points="${pointsToString(item.points)}" ${sa}/>`;
      case 'text':
        return `${indent}<text x="${item.x}" y="${item.y}" font-size="${s.fontSize || 32}" font-family="${escXml(s.fontFamily || 'sans-serif')}" text-anchor="${s.anchor || 'start'}" ${sa}>${escXml(item.content)}</text>`;
      default:
        return `${indent}<!-- custom procedural layer -->`;
    }
  }

  _orderedChildren() {
    if (this.children.length <= 1) return this.children;
    let needsSort = false;
    for (let i = 1; i < this.children.length; i++) {
      if ((this.children[i].zIndex || 0) < (this.children[i - 1].zIndex || 0)) {
        needsSort = true;
        break;
      }
    }
    if (!needsSort) return this.children;
    return this.children
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => (a.item.zIndex || 0) - (b.item.zIndex || 0) || a.idx - b.idx)
      .map((entry) => entry.item);
  }
}

export class SvgScene {
  constructor(width = 1920, height = 1080, opts = {}) {
    this.width = width;
    this.height = height;
    this.isGreenscreen = Boolean(opts.greenscreen);
    this.defs = { linearGrads: new Map(), radialGrads: new Map(), clipPaths: new Map() };
    this.root = new SvgGroup(this, 'Root', { auditTrack: false });
    this.telemetry = [];
    this._bgSpec = null;
  }

  /** Set pure chroma #00FF00 background and enforce sharp vector edge discipline (cutout mode). */
  greenscreen(hex = '#00FF00') {
    this.isGreenscreen = true;
    this._bgSpec = { type: 'solid', color: hex };
    return this;
  }

  /** Set standard full-frame background color or linear gradient id/object. */
  bg(fillSpec) {
    this.isGreenscreen = false;
    this._bgSpec = typeof fillSpec === 'string' ? { type: 'solid', color: fillSpec } : fillSpec;
    return this;
  }

  linearGrad(id, { x1 = 0, y1 = 0, x2 = 0, y2 = 1, units = 'objectBoundingBox', stops = [] } = {}) {
    this.defs.linearGrads.set(id, { id, x1, y1, x2, y2, units, stops });
    return `url(#${id})`;
  }

  radialGrad(id, { cx = 0.5, cy = 0.5, r = 0.5, units = 'objectBoundingBox', stops = [] } = {}) {
    this.defs.radialGrads.set(id, { id, cx, cy, r, units, stops });
    return `url(#${id})`;
  }

  layer(name, props = {}) {
    return this.root.group(name, props);
  }

  _resolveFill(ctx, fillVal, bbox) {
    if (!fillVal || fillVal === 'none') return null;
    if (typeof fillVal === 'string' && fillVal.startsWith('url(#') && fillVal.endsWith(')')) {
      const id = fillVal.slice(5, -1);
      const lg = this.defs.linearGrads.get(id);
      if (lg) {
        const bx = bbox || { minX: 0, minY: 0, maxX: this.width, maxY: this.height };
        const bw = Math.max(1, bx.maxX - bx.minX);
        const bh = Math.max(1, bx.maxY - bx.minY);
        const u = lg.units === 'userSpaceOnUse';
        const g = ctx.createLinearGradient(
          u ? lg.x1 : bx.minX + lg.x1 * bw,
          u ? lg.y1 : bx.minY + lg.y1 * bh,
          u ? lg.x2 : bx.minX + lg.x2 * bw,
          u ? lg.y2 : bx.minY + lg.y2 * bh,
        );
        for (const [offset, color] of lg.stops) g.addColorStop(offset, color);
        return g;
      }
      const rg = this.defs.radialGrads.get(id);
      if (rg) {
        const bx = bbox || { minX: 0, minY: 0, maxX: this.width, maxY: this.height };
        const bw = Math.max(1, bx.maxX - bx.minX);
        const bh = Math.max(1, bx.maxY - bx.minY);
        const u = rg.units === 'userSpaceOnUse';
        const cx = u ? rg.cx : bx.minX + rg.cx * bw;
        const cy = u ? rg.cy : bx.minY + rg.cy * bh;
        const rad = u ? rg.r : rg.r * Math.max(bw, bh);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, rad));
        for (const [offset, color] of rg.stops) g.addColorStop(offset, color);
        return g;
      }
    }
    return fillVal;
  }

  _applyShape(ctx, item) {
    const s = item.style || {};
    const prevAlpha = ctx.globalAlpha;
    if (s.opacity !== undefined && s.opacity < 1) {
      ctx.globalAlpha = prevAlpha * Math.max(0, s.opacity);
    }

    // Protect chroma key #00FF00 background from blurred edge haloes in cutout mode
    const allowBlur = !this.isGreenscreen && s.shadowBlur;
    if (allowBlur) {
      ctx.shadowColor = s.shadowColor || 'rgba(0,0,0,0.25)';
      ctx.shadowBlur = s.shadowBlur;
      ctx.shadowOffsetX = s.shadowOffsetX || 0;
      ctx.shadowOffsetY = s.shadowOffsetY || 0;
    }

    let pathObj = null;
    switch (item.kind) {
      case 'path':
        pathObj = getCachedPath2D(item.d);
        break;
      case 'rect':
        ctx.beginPath();
        if (s.rx > 0 && ctx.roundRect) {
          ctx.roundRect(item.x, item.y, item.w, item.h, s.rx);
        } else {
          ctx.rect(item.x, item.y, item.w, item.h);
        }
        break;
      case 'circle':
        ctx.beginPath();
        ctx.arc(item.cx, item.cy, item.r, 0, Math.PI * 2);
        break;
      case 'ellipse':
        ctx.beginPath();
        ctx.ellipse(item.cx, item.cy, item.rx, item.ry, s.rotRad || 0, 0, Math.PI * 2);
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo(item.x1, item.y1);
        ctx.lineTo(item.x2, item.y2);
        break;
      case 'polygon':
      case 'polyline':
        if (!item.points.length) break;
        ctx.beginPath();
        ctx.moveTo(item.points[0][0], item.points[0][1]);
        for (let i = 1; i < item.points.length; i++) ctx.lineTo(item.points[i][0], item.points[i][1]);
        if (item.kind === 'polygon') ctx.closePath();
        break;
      case 'text': {
        ctx.font = `${s.fontWeight || '700'} ${s.fontSize || 32}px ${s.fontFamily || 'sans-serif'}`;
        ctx.textAlign = s.anchor === 'middle' ? 'center' : s.anchor === 'end' ? 'right' : 'left';
        ctx.textBaseline = s.baseline || 'alphabetic';
        const hasStroke = s.stroke && s.stroke !== 'none';
        const doStrokeFirst = s.paintOrder === 'stroke fill' || s.paintOrder === 'stroke';
        if (hasStroke && doStrokeFirst) {
          ctx.strokeStyle = this._resolveFill(ctx, s.stroke, item.bbox);
          ctx.lineWidth = s.strokeWidth ?? 2;
          ctx.lineJoin = s.lineJoin || 'round';
          ctx.strokeText(item.content, item.x, item.y);
        }
        if (s.fill !== 'none') {
          ctx.fillStyle = this._resolveFill(ctx, s.fill || '#000000', item.bbox);
          ctx.fillText(item.content, item.x, item.y);
        }
        if (hasStroke && !doStrokeFirst) {
          ctx.strokeStyle = this._resolveFill(ctx, s.stroke, item.bbox);
          ctx.lineWidth = s.strokeWidth ?? 2;
          ctx.strokeText(item.content, item.x, item.y);
        }
        break;
      }
      case 'custom':
        ctx.save();
        try {
          item.fn(ctx);
        } finally {
          ctx.restore();
        }
        break;
    }

    if (item.kind !== 'text' && item.kind !== 'custom') {
      const hasFill = s.fill !== 'none' && item.kind !== 'line' && item.kind !== 'polyline';
      const hasStroke = Boolean(s.stroke && s.stroke !== 'none');
      const fillRule = s.fillRule === 'evenodd' ? 'evenodd' : 'nonzero';
      const paintStrokeFirst = s.paintOrder === 'stroke fill' || s.paintOrder === 'stroke';

      const execStroke = () => {
        ctx.strokeStyle = this._resolveFill(ctx, s.stroke, item.bbox);
        ctx.lineWidth = s.strokeWidth ?? 2;
        ctx.lineCap = s.lineCap || 'round';
        ctx.lineJoin = s.lineJoin || 'round';
        if (s.dash && ctx.setLineDash) {
          ctx.setLineDash(Array.isArray(s.dash) ? s.dash : String(s.dash).split(/[\s,]+/).map(Number));
        }
        if (pathObj) ctx.stroke(pathObj);
        else ctx.stroke();
        if (s.dash && ctx.setLineDash) ctx.setLineDash([]);
      };

      const execFill = () => {
        ctx.fillStyle = this._resolveFill(ctx, s.fill || '#000000', item.bbox);
        if (pathObj) ctx.fill(pathObj, fillRule);
        else ctx.fill(fillRule);
      };

      if (hasStroke && paintStrokeFirst) execStroke();
      if (hasFill) execFill();
      if (hasStroke && !paintStrokeFirst) execStroke();
    }

    if (allowBlur) {
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
    }
    ctx.globalAlpha = prevAlpha;
  }

  _renderGroup(ctx, group, parentWorldMat) {
    if (group.props.visible === false || group.props.opacity <= 0) return null;

    const localMat = group._buildLocalMatrix();
    const worldMat = parentWorldMat.multiply(localMat);
    const needPrecomp = group.props.opacity < 0.999 || group.props.precomp;

    let targetCtx = ctx;
    let offCanvas = null;
    const pixelW = ctx.canvas?.width || this.width;
    const pixelH = ctx.canvas?.height || this.height;

    if (needPrecomp) {
      offCanvas = getOffscreenCanvas(pixelW, pixelH);
      targetCtx = offCanvas.getContext('2d');
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.clearRect(0, 0, pixelW, pixelH);
      // Replicate exact base device scaling * world matrix
      const m = ctx.getTransform();
      targetCtx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    }

    targetCtx.save();
    // Apply group transform relative to current targetCtx transform
    const { x = 0, y = 0, rot = 0, scale = 1, scaleX, scaleY, pivot } = group.props;
    const sx = scaleX !== undefined ? scaleX : scale;
    const sy = scaleY !== undefined ? scaleY : scale;
    if (x !== 0 || y !== 0) targetCtx.translate(x, y);
    if (rot !== 0) targetCtx.rotate(rot * DEG2RAD);
    if (sx !== 1 || sy !== 1) targetCtx.scale(sx, sy);
    if (pivot && (pivot[0] !== 0 || pivot[1] !== 0)) targetCtx.translate(-pivot[0], -pivot[1]);

    if (group.props.clipRect) {
      const [cx, cy, cw, ch] = group.props.clipRect;
      targetCtx.beginPath();
      targetCtx.rect(cx, cy, cw, ch);
      targetCtx.clip();
    } else if (group.props.clipPath) {
      targetCtx.clip(getCachedPath2D(group.props.clipPath));
    }

    let combinedWorldBBox = null;
    const ordered = group._orderedChildren();
    for (const item of ordered) {
      if (item.kind === 'group') {
        const subBox = this._renderGroup(targetCtx, item.node, worldMat);
        combinedWorldBBox = mergeBBox(combinedWorldBBox, subBox);
      } else {
        this._applyShape(targetCtx, item);
        if (item.bbox) {
          combinedWorldBBox = mergeBBox(combinedWorldBBox, transformBBox(item.bbox, worldMat));
        }
      }
    }

    targetCtx.restore();

    if (needPrecomp && offCanvas) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = Math.max(0, Math.min(1, group.props.opacity));
      ctx.drawImage(offCanvas, 0, 0);
      ctx.restore();
      releaseOffscreenCanvas(pixelW, pixelH, offCanvas);
    }

    if (group.props.auditTrack !== false) {
      const origin = new DOMPoint(0, 0).matrixTransform(worldMat);
      const unitX = new DOMPoint(1, 0).matrixTransform(worldMat);
      const worldRotDeg = (Math.atan2(unitX.y - origin.y, unitX.x - origin.x) * 180) / Math.PI;
      const worldScaleX = Math.hypot(unitX.x - origin.x, unitX.y - origin.y);
      this.telemetry.push({
        name: group.name,
        x: origin.x,
        y: origin.y,
        rot: worldRotDeg,
        scale: worldScaleX,
        opacity: group.props.opacity,
        bbox: combinedWorldBBox,
      });
    }

    return combinedWorldBBox;
  }

  /** Render entire SVG scene graph onto Canvas 2D context and return group telemetry. */
  render(ctx) {
    this.telemetry = [];
    if (this._bgSpec) {
      ctx.save();
      ctx.fillStyle = this._resolveFill(ctx, this._bgSpec.color || this._bgSpec, {
        minX: 0,
        minY: 0,
        maxX: this.width,
        maxY: this.height,
      });
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
    const idMat = new DOMMatrix();
    this._renderGroup(ctx, this.root, idMat);
    ctx.__bmTelemetry = this.telemetry;
    ctx.__bmScene = this;
    return this.telemetry;
  }

  /** Export clean standard SVG XML document for external inspection or static output. */
  toSVG() {
    const defLines = [];
    for (const lg of this.defs.linearGrads.values()) {
      const stops = lg.stops.map(([o, c]) => `<stop offset="${(o * 100).toFixed(1)}%" stop-color="${escXml(c)}"/>`).join('');
      defLines.push(
        `    <linearGradient id="${escXml(lg.id)}" gradientUnits="${lg.units}" x1="${lg.x1}" y1="${lg.y1}" x2="${lg.x2}" y2="${lg.y2}">${stops}</linearGradient>`,
      );
    }
    for (const rg of this.defs.radialGrads.values()) {
      const stops = rg.stops.map(([o, c]) => `<stop offset="${(o * 100).toFixed(1)}%" stop-color="${escXml(c)}"/>`).join('');
      defLines.push(
        `    <radialGradient id="${escXml(rg.id)}" gradientUnits="${rg.units}" cx="${rg.cx}" cy="${rg.cy}" r="${rg.r}">${stops}</radialGradient>`,
      );
    }

    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}">`];
    if (defLines.length) parts.push('  <defs>\n' + defLines.join('\n') + '\n  </defs>');
    if (this._bgSpec?.color) parts.push(`  <rect width="${this.width}" height="${this.height}" fill="${escXml(this._bgSpec.color)}"/>`);

    for (const item of this.root._orderedChildren()) {
      if (item.kind === 'group') {
        const xml = item.node.toSVG('  ');
        if (xml) parts.push(xml);
      }
    }
    parts.push('</svg>');
    return parts.join('\n');
  }
}
