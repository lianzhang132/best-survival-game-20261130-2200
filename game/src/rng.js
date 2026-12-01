// Ashen Vale — small deterministic random helpers (mulberry32).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rand, min, max) {
  return min + rand() * (max - min);
}

export function int(rand, min, max) {
  return Math.floor(range(rand, min, max + 1));
}

export function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Smooth value noise over the world, for meadow variation.
export function makeNoise(seed) {
  const rand = mulberry32(seed);
  const grid = 48;
  const vals = new Float32Array((grid + 1) * (grid + 1));
  for (let i = 0; i < vals.length; i++) vals[i] = rand();
  const smooth = (t) => t * t * (3 - 2 * t);
  return function (x, y, scale) {
    const gx = (x / scale) * grid;
    const gy = (y / scale) * grid;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = smooth(gx - x0);
    const fy = smooth(gy - y0);
    const ix = Math.min(x0, grid - 1);
    const iy = Math.min(y0, grid - 1);
    const v00 = vals[iy * (grid + 1) + ix];
    const v10 = vals[iy * (grid + 1) + ix + 1];
    const v01 = vals[(iy + 1) * (grid + 1) + ix];
    const v11 = vals[(iy + 1) * (grid + 1) + ix + 1];
    const a = v00 + (v10 - v00) * fx;
    const b = v01 + (v11 - v01) * fx;
    return a + (b - a) * fy;
  };
}
