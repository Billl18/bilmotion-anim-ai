/**
 * BilMotion Analytical Motion & Physics Engine
 * Eliminates piecewise phase snapping (guarantees C0/C1 continuity) and provides
 * analytical physics (bounce + squash/stretch, damped spring, centripetal Catmull-Rom
 * & Bezier curve steering with tangent orientation and centrifugal banking).
 */

export const TAU = Math.PI * 2;
export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, u) {
  return a + (b - a) * u;
}

export function normalizeDeg(deg) {
  let d = ((deg % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

export function lerpDeg(aDeg, bDeg, u) {
  const diff = normalizeDeg(bDeg - aDeg);
  return aDeg + diff * u;
}

/** Smooth 0 -> 1 -> 0 window with zero slope at u=0 and u=1 (ideal for safe overlays/bobbing). */
export function smoothWindow(u) {
  const x = clamp(u, 0, 1);
  return 0.5 - 0.5 * Math.cos(TAU * x);
}

/** 0 -> 1 -> 0 half-sine hump that starts and ends cleanly at 0. */
export function smoothPulse(u) {
  const x = clamp(u, 0, 1);
  return Math.sin(Math.PI * x);
}

export const ease = {
  linear: (u) => clamp(u, 0, 1),
  inQuad: (u) => { const x = clamp(u, 0, 1); return x * x; },
  outQuad: (u) => { const x = clamp(u, 0, 1); return 1 - (1 - x) * (1 - x); },
  inOutQuad: (u) => {
    const x = clamp(u, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  },
  inCubic: (u) => { const x = clamp(u, 0, 1); return x * x * x; },
  outCubic: (u) => { const x = clamp(u, 0, 1); return 1 - Math.pow(1 - x, 3); },
  inOutCubic: (u) => {
    const x = clamp(u, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  inOutQuart: (u) => {
    const x = clamp(u, 0, 1);
    return x < 0.5 ? 8 * Math.pow(x, 4) : 1 - Math.pow(-2 * x + 2, 4) / 2;
  },
  inOutSine: (u) => -(Math.cos(Math.PI * clamp(u, 0, 1)) - 1) / 2,
  smootherstep: (u) => {
    const x = clamp(u, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  },
  outBack: (u, s = 1.45) => {
    const x = clamp(u, 0, 1) - 1;
    return 1 + (s + 1) * x * x * x + s * x * x;
  },
  inOutBack: (u, s = 1.45) => {
    const x = clamp(u, 0, 1);
    const c2 = s * 1.525;
    return x < 0.5
      ? (Math.pow(2 * x, 2) * ((c2 + 1) * 2 * x - c2)) / 2
      : (Math.pow(2 * x - 2, 2) * ((c2 + 1) * (2 * x - 2) + c2) + 2) / 2;
  },
};

function resolveEase(easeSpec) {
  if (typeof easeSpec === 'function') return easeSpec;
  if (typeof easeSpec === 'string' && ease[easeSpec]) return ease[easeSpec];
  return ease.inOutCubic;
}

/**
 * Analytical closed-form damped spring step from `from` (with initial velocity `v0`) to `to`.
 * Exact C1 continuity at dt = 0 when chaining velocity across phases.
 */
export function stepSpring(from, to, dt, opts = {}) {
  const { freqHz = 2.2, zeta = 0.55, v0 = 0 } = opts;
  if (dt <= 0) return { value: from, velocity: v0 };
  const wn = TAU * Math.max(0.05, freqHz);
  const z = Math.max(0.05, zeta);
  const x0 = from - to;

  if (z < 0.999) {
    const wd = wn * Math.sqrt(1 - z * z);
    const A = x0;
    const B = (v0 + z * wn * x0) / wd;
    const env = Math.exp(-z * wn * dt);
    const c = Math.cos(wd * dt);
    const s = Math.sin(wd * dt);
    const disp = env * (A * c + B * s);
    const vel = env * ((B * wd - z * wn * A) * c - (A * wd + z * wn * B) * s);
    return { value: to + disp, velocity: vel };
  }
  if (z <= 1.001) {
    const env = Math.exp(-wn * dt);
    const c1 = x0;
    const c2 = v0 + wn * x0;
    const disp = env * (c1 + c2 * dt);
    const vel = env * (c2 - wn * (c1 + c2 * dt));
    return { value: to + disp, velocity: vel };
  }
  const gamma = wn * Math.sqrt(z * z - 1);
  const r1 = -z * wn + gamma;
  const r2 = -z * wn - gamma;
  const c1 = (v0 - r2 * x0) / (r1 - r2);
  const c2 = x0 - c1;
  const e1 = Math.exp(r1 * dt);
  const e2 = Math.exp(r2 * dt);
  return {
    value: to + c1 * e1 + c2 * e2,
    velocity: c1 * r1 * e1 + c2 * r2 * e2,
  };
}

/**
 * Analytical gravity bounce with restitution & squash-and-stretch on impact.
 * Deterministic for any t (FPS-independent), never drifts.
 */
export function bounceTrajectory(opts, t) {
  const {
    startY = -400,
    groundY = 0,
    v0 = 0,
    gravity = 2400,
    restitution = 0.62,
    squashFactor = 0.24,
    impactWindow = 0.09,
    startTime = 0,
  } = opts || {};

  const localT = t - startTime;
  if (localT <= 0) {
    return { y: startY, vy: v0, scaleX: 1, scaleY: 1, bounceCount: 0, isResting: false };
  }

  const g = Math.max(10, gravity);
  const e = clamp(restitution, 0.05, 0.96);
  const dropDist = Math.max(0, groundY - startY);
  // First impact time solving: 0.5*g*t^2 + v0*t - dropDist = 0
  const disc = Math.max(0, v0 * v0 + 2 * g * dropDist);
  const tFirst = (-v0 + Math.sqrt(disc)) / g;

  if (localT < tFirst) {
    const y = startY + v0 * localT + 0.5 * g * localT * localT;
    const vy = v0 + g * localT;
    const stretch = clamp(Math.abs(vy) / 2800, 0, 0.14);
    return {
      y: Math.min(groundY, y),
      vy,
      scaleX: 1 - stretch * 0.45,
      scaleY: 1 + stretch,
      bounceCount: 0,
      isResting: false,
    };
  }

  let vImpact = Math.sqrt(disc);
  let elapsed = localT - tFirst;
  let bounceCount = 1;
  let vUp = vImpact * e;
  let airTime = (2 * vUp) / g;

  // Iterate finite bounces until settled (< 1.5 px bounce height)
  while (elapsed > airTime && bounceCount < 32 && (vUp * vUp) / (2 * g) > 1.5) {
    elapsed -= airTime;
    bounceCount += 1;
    vUp *= e;
    airTime = (2 * vUp) / g;
  }

  if ((vUp * vUp) / (2 * g) <= 1.5 && elapsed > airTime) {
    return { y: groundY, vy: 0, scaleX: 1, scaleY: 1, bounceCount, isResting: true };
  }

  const vy = -vUp + g * elapsed;
  const y = Math.min(groundY, groundY - vUp * elapsed + 0.5 * g * elapsed * elapsed);

  // Squash strictly around t ≈ 0 of each bounce (volume-conserving scaleX * scaleY ≈ 1)
  const decay = Math.pow(e, bounceCount - 1);
  const win = impactWindow * Math.max(0.4, decay);
  let scaleY = 1;
  let scaleX = 1;
  if (elapsed < win && airTime > 0.01) {
    const sq = Math.sin((Math.PI * (win - elapsed)) / win) * squashFactor * Math.min(1, decay + 0.15);
    scaleY = Math.max(0.6, 1 - sq);
    scaleX = 1 / scaleY;
  } else {
    const stretch = clamp((Math.abs(vy) / 2800) * 0.7, 0, 0.12);
    scaleX = 1 - stretch * 0.45;
    scaleY = 1 + stretch;
  }

  return { y, vy, scaleX, scaleY, bounceCount, isResting: false };
}

/**
 * Sample a 2D Cubic Bezier curve at parameter s in [0, 1].
 */
export function evalCubicBezier(p0, p1, p2, p3, s) {
  const u = clamp(s, 0, 1);
  const m = 1 - u;
  const x = m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0];
  const y = m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1];
  const dx = 3 * m * m * (p1[0] - p0[0]) + 6 * m * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]);
  const dy = 3 * m * m * (p1[1] - p0[1]) + 6 * m * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1]);
  const ddx = 6 * m * (p2[0] - 2 * p1[0] + p0[0]) + 6 * u * (p3[0] - 2 * p2[0] + p1[0]);
  const ddy = 6 * m * (p2[1] - 2 * p1[1] + p0[1]) + 6 * u * (p3[1] - 2 * p2[1] + p1[1]);
  return { x, y, dx, dy, ddx, ddy };
}

/**
 * Evaluate a continuous multi-waypoint Catmull-Rom steering track with arc-length
 * parameterization, analytical heading rotation, and curvature banking ("belok sambil melaju").
 * Points: array of [x, y] or { x, y }.
 */
export function steeringTrack(rawPoints, u, opts = {}) {
  const {
    closed = false,
    orientToTangent = true,
    headingOffsetDeg = 0,
    bankStrength = 1800,
    maxBankDeg = 18,
    arcSamplesPerSeg = 24,
  } = opts;

  const pts = rawPoints.map((p) => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y]));
  if (pts.length === 0) return { x: 0, y: 0, rot: 0, bankDeg: 0, speed: 0, progress: 0 };
  if (pts.length === 1) return { x: pts[0][0], y: pts[0][1], rot: headingOffsetDeg, bankDeg: 0, speed: 0, progress: clamp(u, 0, 1) };

  const progress = closed ? ((u % 1) + 1) % 1 : clamp(u, 0, 1);

  function catmullPt(i) {
    if (closed) return pts[((i % pts.length) + pts.length) % pts.length];
    if (i < 0) return [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]];
    if (i >= pts.length) {
      const n = pts.length;
      return [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]];
    }
    return pts[i];
  }

  function evalSeg(segIdx, s) {
    const p0 = catmullPt(segIdx - 1);
    const p1 = catmullPt(segIdx);
    const p2 = catmullPt(segIdx + 1);
    const p3 = catmullPt(segIdx + 2);
    const s2 = s * s;
    const s3 = s2 * s;
    const evalAxis = (a0, a1, a2, a3) =>
      0.5 * ((2 * a1) + (-a0 + a2) * s + (2 * a0 - 5 * a1 + 4 * a2 - a3) * s2 + (-a0 + 3 * a1 - 3 * a2 + a3) * s3);
    const derivAxis = (a0, a1, a2, a3) =>
      0.5 * ((-a0 + a2) + 2 * (2 * a0 - 5 * a1 + 4 * a2 - a3) * s + 3 * (-a0 + 3 * a1 - 3 * a2 + a3) * s2);
    const secondAxis = (a0, a1, a2, a3) =>
      (2 * a0 - 5 * a1 + 4 * a2 - a3) + 3 * (-a0 + 3 * a1 - 3 * a2 + a3) * s;

    return {
      x: evalAxis(p0[0], p1[0], p2[0], p3[0]),
      y: evalAxis(p0[1], p1[1], p2[1], p3[1]),
      dx: derivAxis(p0[0], p1[0], p2[0], p3[0]),
      dy: derivAxis(p0[1], p1[1], p2[1], p3[1]),
      ddx: secondAxis(p0[0], p1[0], p2[0], p3[0]),
      ddy: secondAxis(p0[1], p1[1], p2[1], p3[1]),
    };
  }

  const numSegs = closed ? pts.length : pts.length - 1;
  const table = [{ sGlobal: 0, dist: 0 }];
  let totalDist = 0;
  let prev = evalSeg(0, 0);

  for (let seg = 0; seg < numSegs; seg++) {
    for (let k = 1; k <= arcSamplesPerSeg; k++) {
      const sLocal = k / arcSamplesPerSeg;
      const cur = evalSeg(seg, sLocal);
      totalDist += Math.hypot(cur.x - prev.x, cur.y - prev.y);
      table.push({ sGlobal: seg + sLocal, dist: totalDist });
      prev = cur;
    }
  }

  // Arc-length uniform mapping so speed is physically natural across varying control point gaps
  let mappedGlobal = progress * numSegs;
  if (totalDist > 1e-4) {
    const targetDist = progress * totalDist;
    let lo = 0;
    let hi = table.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (table[mid].dist <= targetDist) lo = mid;
      else hi = mid;
    }
    const d0 = table[lo].dist;
    const d1 = table[hi].dist;
    const frac = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;
    mappedGlobal = lerp(table[lo].sGlobal, table[hi].sGlobal, frac);
  }

  const segIdx = Math.min(numSegs - 1, Math.floor(mappedGlobal));
  const sLocal = clamp(mappedGlobal - segIdx, 0, 1);
  const sample = evalSeg(segIdx, sLocal);
  const speed = Math.hypot(sample.dx, sample.dy);
  const headingDeg = speed > 1e-4 ? Math.atan2(sample.dy, sample.dx) * RAD2DEG + headingOffsetDeg : headingOffsetDeg;
  // Signed curvature kappa = (x' y'' - y' x'') / |r'|^3
  const denom = Math.max(1e-3, Math.pow(speed, 3));
  const curvature = (sample.dx * sample.ddy - sample.dy * sample.ddx) / denom;
  const bankDeg = clamp(-curvature * bankStrength, -maxBankDeg, maxBankDeg);

  return {
    x: sample.x,
    y: sample.y,
    rot: orientToTangent ? headingDeg : 0,
    headingDeg,
    bankDeg,
    speed,
    progress,
  };
}

/**
 * Guarantee exact C0/C1 continuity across motion phases!
 * Every segment automatically inherits the exact mathematical end state (s = 1)
 * of the previous segment — ZERO manual phase coordinate matching errors.
 *
 * Segment options:
 *   duration: number (seconds, required > 0)
 *   to?: { x?, y?, rot?, scale?, scaleX?, scaleY?, opacity?, ... }
 *   delta?: { x?, y?, rot?, scale?, ... }  // relative offset added to previous end state
 *   ease?: string | fn (default 'inOutCubic')
 *   arcHeight?: number                     // parabolic lift (-Y in Canvas coords) during transition
 *   track?: { points: [[x,y],...], ease?, orientToTangent?, bankStrength?, headingOffsetDeg?, closed? }
 *   spring?: { to: {...}, freqHz?, zeta? } // overshoot settle into `to`
 *   hover?: { ampX?, ampY?, ampRot?, cycles? } // smooth zero-endpoint secondary motion (pop-free!)
 *   custom?: (prevState, u, localT, stateOut) => stateOut
 */
export function sequence(initialState, segments, t, opts = {}) {
  const totalDur = segments.reduce((acc, s) => acc + Math.max(0.001, s.duration || 0), 0);
  const localT = opts.loop && totalDur > 0 ? ((t % totalDur) + totalDur) % totalDur : clamp(t, 0, totalDur);

  // Deep-clone numeric state keys
  const baseKeys = ['x', 'y', 'rot', 'scale', 'scaleX', 'scaleY', 'opacity'];
  let state = {
    x: 0,
    y: 0,
    rot: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    ...initialState,
  };

  function resolveTarget(seg, startState) {
    const out = { ...startState };
    if (seg.to) {
      for (const [k, v] of Object.entries(seg.to)) {
        if (typeof v === 'number') out[k] = v;
      }
    }
    if (seg.delta) {
      for (const [k, v] of Object.entries(seg.delta)) {
        if (typeof v === 'number') out[k] = (startState[k] ?? 0) + v;
      }
    }
    if (seg.spring?.to) {
      for (const [k, v] of Object.entries(seg.spring.to)) {
        if (typeof v === 'number') out[k] = v;
      }
    }
    if (seg.track?.points?.length) {
      const endSample = steeringTrack(seg.track.points, 1, seg.track);
      out.x = endSample.x;
      out.y = endSample.y;
      if (seg.track.orientToTangent !== false) out.rot = endSample.rot;
    }
    if (seg.customEnd) {
      Object.assign(out, seg.customEnd(startState));
    }
    return out;
  }

  let cursorTime = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const dur = Math.max(0.001, seg.duration || 0);
    const segEnd = cursorTime + dur;

    if (localT >= segEnd && i < segments.length - 1) {
      state = resolveTarget(seg, state);
      cursorTime = segEnd;
      continue;
    }

    const rawU = clamp((localT - cursorTime) / dur, 0, 1);
    const segElapsed = clamp(localT - cursorTime, 0, dur);
    const easeFn = resolveEase(seg.ease || seg.track?.ease);
    const u = easeFn(rawU);
    const endState = resolveTarget(seg, state);
    const out = { ...state, phaseIndex: i, phaseU: rawU };

    if (seg.track?.points?.length) {
      // Prepend previous point only when caller didn't explicitly start track at state
      const pts = seg.track.prependStart ? [[state.x, sampleYOrZero(state)], ...seg.track.points] : seg.track.points;
      const tr = steeringTrack(pts, easeFn(rawU), seg.track);
      out.x = tr.x;
      out.y = tr.y;
      if (seg.track.orientToTangent !== false) {
        out.rot = tr.rot + (seg.track.applyBank ? tr.bankDeg : 0);
      } else if (endState.rot !== state.rot) {
        out.rot = lerpDeg(state.rot, endState.rot, u);
      }
      out.bankDeg = tr.bankDeg;
      // Interpolate non-spatial props normally
      for (const k of ['scale', 'scaleX', 'scaleY', 'opacity']) {
        if (endState[k] !== state[k]) out[k] = lerp(state[k], endState[k], u);
      }
    } else if (seg.spring) {
      const spOpts = seg.spring;
      for (const k of Object.keys(endState)) {
        if (typeof state[k] !== 'number' || typeof endState[k] !== 'number') continue;
        if (endState[k] === state[k]) continue;
        // Blend cleanly to exact target at rawU -> 1 so next segment sees zero residual error
        const res = stepSpring(state[k], endState[k], segElapsed, spOpts);
        const snapBlend = rawU > 0.88 ? ease.inOutSine((rawU - 0.88) / 0.12) : 0;
        out[k] = lerp(res.value, endState[k], snapBlend);
      }
    } else {
      const allKeys = new Set([...Object.keys(state), ...Object.keys(endState), ...baseKeys]);
      for (const k of allKeys) {
        if (typeof state[k] !== 'number' || typeof endState[k] !== 'number') continue;
        if (k === 'rot' && seg.shortestRot !== false) {
          out[k] = lerpDeg(state[k], endState[k], u);
        } else {
          out[k] = lerp(state[k], endState[k], u);
        }
      }
      if (seg.arcHeight) {
        out.y -= seg.arcHeight * Math.sin(Math.PI * clamp(rawU, 0, 1));
      }
    }

    // Pop-free smooth hover/breathing inside segment (envelope = 0 at rawU = 0 and rawU = 1)
    if (seg.hover) {
      const env = smoothWindow(rawU);
      const cyc = seg.hover.cycles ?? 1;
      const osc = Math.sin(TAU * cyc * rawU);
      if (seg.hover.ampX) out.x += seg.hover.ampX * env * osc;
      if (seg.hover.ampY) out.y += seg.hover.ampY * env * osc;
      if (seg.hover.ampRot) out.rot += seg.hover.ampRot * env * osc;
    }

    if (typeof seg.custom === 'function') {
      const merged = seg.custom(state, u, segElapsed, out, rawU);
      if (merged && typeof merged === 'object') Object.assign(out, merged);
    }

    return out;
  }

  return { ...state, phaseIndex: segments.length - 1, phaseU: 1 };
}

function sampleYOrZero(st) {
  return typeof st.y === 'number' ? st.y : 0;
}

/**
 * Simple secondary lag / follow-through spring chain (dragged tails, ribbons, antennas).
 */
export function pendulumAngle(t, { maxDeg = 12, freqHz = 0.8, damping = 0, phaseDeg = 0 } = {}) {
  const env = damping > 0 ? Math.exp(-damping * t) : 1;
  return maxDeg * env * Math.sin(TAU * freqHz * t + phaseDeg * DEG2RAD);
}
