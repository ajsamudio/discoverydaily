// Shared camera + layout math, so the Earth canvas and the Dot canvas
// agree on where things are on screen.

export const CAM = { fov: 38, z: 6.2, y: 0.4 };

/** Half-extents of the world at z = 0, in world units. */
export function viewSize(aspect) {
  const halfH = Math.tan((CAM.fov / 2) * Math.PI / 180) * CAM.z;
  return { halfH, halfW: halfH * aspect };
}

/** Where the Earth sits, given canvas pixel size. */
export function earthAnchor(w, h) {
  const wide = w / h > 1.05;
  return { x: wide ? 1.55 : 0, y: wide ? -0.05 : -0.9, scale: wide ? 1 : 0.78 };
}

/** Convert a viewport pixel position to world coords on the z = 0 plane. */
export function pxToWorld(xpx, ypx, w, h) {
  const { halfW, halfH } = viewSize(w / h);
  return {
    x: (xpx / w * 2 - 1) * halfW,
    y: CAM.y - (ypx / h * 2 - 1) * halfH,
  };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, m) => a + (b - a) * m;

/** World coords (z = 0 plane) → viewport pixels. */
export function worldToPx(x, y, w, h) {
  const { halfW, halfH } = viewSize(w / h);
  return {
    x: (x / halfW + 1) / 2 * w,
    y: (1 - (y - CAM.y) / halfH) / 2 * h,
  };
}

/** Where the hero Earth appears on screen right now, in viewport pixels. */
export function globeOnScreen({ scrollY, w, h }) {
  const a = earthAnchor(w, h);
  const p = worldToPx(a.x, a.y, w, h);
  const { halfH } = viewSize(w / h);
  return {
    x: p.x,
    y: p.y - scrollY,                       // the hero scrolls away under us
    r: (1.7 * a.scale) / halfH * (h / 2),   // Earth radius in pixels
  };
}

/**
 * Where Dot wants to be, in viewport pixels — pure, so it can be tested headlessly.
 * t=0 → walking its orbit around the hero Earth. t=1 → following you down the page:
 * the right margin on wide screens, the bottom-right corner on narrow ones.
 */
export function dotTargetPx({ scrollY, w, h, time }) {
  const t = clamp((scrollY - h * 0.22) / (h * 0.5), 0, 1);
  const ease = t * t * (3 - 2 * t);

  const g = globeOnScreen({ scrollY, w, h });
  const a = time * 0.42;
  // Orbit hugs the globe, but never wide enough to walk off the viewport edge.
  const orbitR = Math.max(90, Math.min(g.r * 1.34, w - g.x - 64, g.x - 64));
  const orbit = {
    x: g.x + Math.cos(a) * orbitR,
    y: g.y + Math.sin(a * 1.35) * orbitR * 0.42,
  };

  // Below ~1320px the 1100px content column leaves no margin to walk in,
  // so Dot parks in the bottom-right corner like a companion instead.
  const narrow = w < 1320;
  const follow = narrow
    ? { x: w - 62, y: h - 78 }
    : { x: Math.min(w - 62, (w + 1100) / 2 + 46), y: h * 0.34 };

  return {
    t, ease,
    x: lerp(orbit.x, follow.x, ease),
    y: lerp(orbit.y, follow.y, ease),
  };
}
