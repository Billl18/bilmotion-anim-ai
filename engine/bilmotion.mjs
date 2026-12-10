/**
 * Unified BilMotion Runtime Bundle (`bm`) injected into every animation script
 * and shared cleanly between render_anim.mjs and audit_anim.mjs.
 */
import * as physics from './motionPhysics.mjs';
import { SvgScene, buildRoundedPolyD } from './svgMotion.mjs';

export const bm = {
  SvgScene,
  buildRoundedPolyD,
  ...physics,
};

export function installBilMotionGlobals(target = globalThis) {
  target.SvgScene = SvgScene;
  target.bm = bm;
  return bm;
}

export { SvgScene, buildRoundedPolyD, physics };
