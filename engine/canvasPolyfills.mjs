/**
 * Canvas 2D and Path2D Runtime Immunity Polyfills (from BilMotionSvg)
 */
export function applyCanvasPolyfills(CanvasCtxProto, Path2DProto) {
  if (typeof Math.clamp === 'undefined') {
    Math.clamp = function (v, min, max) { return Math.min(Math.max(v, min), max); };
  }
  if (typeof Math.lerp === 'undefined') {
    Math.lerp = function (a, b, t) { return a + (b - a) * t; };
  }

  const globalScope = typeof globalThis !== 'undefined' ? globalThis : self;
  if (typeof globalScope.rgba === 'undefined') {
    globalScope.rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a !== undefined ? a : 1})`;
  }
  if (typeof globalScope.rgb === 'undefined') {
    globalScope.rgb = (r, g, b) => `rgb(${r},${g},${b})`;
  }
  if (typeof globalScope.hsl === 'undefined') {
    globalScope.hsl = (h, s, l) => `hsl(${h},${s},${l})`;
  }
  if (typeof globalScope.hsla === 'undefined') {
    globalScope.hsla = (h, s, l, a) => `hsla(${h},${s},${l},${a !== undefined ? a : 1})`;
  }
  if (typeof globalScope.val === 'undefined') globalScope.val = 0;
  if (typeof globalScope.progress === 'undefined') globalScope.progress = 0;

  function patchProto(proto) {
    if (!proto || proto.__bilPatched) return;
    proto.__bilPatched = true;
    if (!proto.cubicTo) {
      proto.cubicTo = function (cp1x, cp1y, cp2x, cp2y, x, y) {
        return this.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y);
      };
    }
    if (!proto.quadTo) {
      proto.quadTo = function (cpx, cpy, x, y) {
        return this.quadraticCurveTo(cpx, cpy, x, y);
      };
    }
    if (!proto.drawCircle) {
      proto.drawCircle = function (x, y, r) {
        this.beginPath();
        this.arc(x, y, r, 0, Math.PI * 2);
        this.fill();
      };
    }
    if (!proto.circle) {
      proto.circle = function (x, y, r) {
        return this.arc(x, y, r, 0, Math.PI * 2);
      };
    }
    if (!proto.line) {
      proto.line = function (x1, y1, x2, y2) {
        this.beginPath();
        this.moveTo(x1, y1);
        this.lineTo(x2, y2);
        this.stroke();
      };
    }
    if (proto.quadraticCurveTo) {
      const orig = proto.quadraticCurveTo;
      proto.quadraticCurveTo = function (cpx, cpy, x, y) {
        if (arguments.length < 4) return arguments.length >= 2 ? this.lineTo(cpx, cpy) : undefined;
        return orig.apply(this, arguments);
      };
    }
    if (proto.bezierCurveTo) {
      const orig = proto.bezierCurveTo;
      proto.bezierCurveTo = function (cp1x, cp1y, cp2x, cp2y, x, y) {
        if (arguments.length < 6) {
          if (arguments.length >= 4) return this.quadraticCurveTo(cp1x, cp1y, cp2x, cp2y);
          if (arguments.length >= 2) return this.lineTo(cp1x, cp1y);
          return undefined;
        }
        return orig.apply(this, arguments);
      };
    }
    if (proto.arc) {
      const orig = proto.arc;
      proto.arc = function (x, y, r, sa, ea, ccw) {
        return orig.call(this, x, y, Math.max(0, isNaN(r) ? 0 : Number(r)), sa, ea, ccw);
      };
    }
    if (proto.arcTo) {
      const orig = proto.arcTo;
      proto.arcTo = function (x1, y1, x2, y2, r) {
        return orig.call(this, x1, y1, x2, y2, Math.max(0, isNaN(r) ? 0 : Number(r)));
      };
    }
    if (proto.ellipse) {
      const orig = proto.ellipse;
      proto.ellipse = function (x, y, rx, ry, rot, sa, ea, ccw) {
        return orig.call(
          this,
          x,
          y,
          Math.max(0, isNaN(rx) ? 0 : Number(rx)),
          Math.max(0, isNaN(ry) ? 0 : Number(ry)),
          rot,
          sa,
          ea,
          ccw
        );
      };
    }
    if (proto.createRadialGradient) {
      const orig = proto.createRadialGradient;
      proto.createRadialGradient = function (x0, y0, r0, x1, y1, r1) {
        return orig.call(
          this,
          isNaN(x0) ? 0 : Number(x0),
          isNaN(y0) ? 0 : Number(y0),
          Math.max(0, isNaN(r0) ? 0 : Number(r0)),
          isNaN(x1) ? 0 : Number(x1),
          isNaN(y1) ? 0 : Number(y1),
          Math.max(0, isNaN(r1) ? 0 : Number(r1))
        );
      };
    }
    if (proto.createLinearGradient) {
      const orig = proto.createLinearGradient;
      proto.createLinearGradient = function (x0, y0, x1, y1) {
        return orig.call(
          this,
          isNaN(x0) ? 0 : Number(x0),
          isNaN(y0) ? 0 : Number(y0),
          isNaN(x1) ? 0 : Number(x1),
          isNaN(y1) ? 0 : Number(y1)
        );
      };
    }
    if (proto.roundRect) {
      const orig = proto.roundRect;
      proto.roundRect = function (x, y, w, h, radii) {
        const safeW = Math.max(0, isNaN(w) ? 0 : Number(w));
        const safeH = Math.max(0, isNaN(h) ? 0 : Number(h));
        let safeRadii = radii;
        if (typeof radii === 'number') safeRadii = Math.max(0, isNaN(radii) ? 0 : radii);
        else if (Array.isArray(radii)) safeRadii = radii.map((r) => Math.max(0, isNaN(r) ? 0 : Number(r)));
        return orig.call(this, x, y, safeW, safeH, safeRadii);
      };
    }
  }

  if (Path2DProto) patchProto(Path2DProto);
  if (CanvasCtxProto) patchProto(CanvasCtxProto);
}
