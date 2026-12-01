// Ashen Vale — the valley itself: terrain, resource nodes, and the day/night clock.
import { WORLD, DAY, RESOURCES } from './config.js';
import { mulberry32, range, int, makeNoise, clamp } from './rng.js';

export function isNight(dayFrac) {
  return dayFrac >= DAY.nightStart && dayFrac < DAY.nightEnd;
}

export function phaseName(dayFrac) {
  if (dayFrac < 0.08) return 'Dawn';
  if (dayFrac < 0.30) return 'Morning';
  if (dayFrac < 0.48) return 'Afternoon';
  if (dayFrac < 0.56) return 'Dusk';
  if (dayFrac < 0.96) return 'Night';
  return 'Dawn';
}

// 0 = full daylight, 1 = deepest night. Smooth ramps at dusk and dawn.
export function darkness(dayFrac) {
  const { nightStart, nightEnd } = DAY;
  if (dayFrac < nightStart - 0.05) return 0;
  if (dayFrac < nightStart + 0.05) return (dayFrac - (nightStart - 0.05)) / 0.1;
  if (dayFrac < nightEnd - 0.05) return 1;
  if (dayFrac < nightEnd + 0.05) return 1 - (dayFrac - (nightEnd - 0.05)) / 0.1;
  return 0;
}

export function makeWorld(seed) {
  const rand = mulberry32(seed);
  const noise = makeNoise(seed ^ 0x9e3779b9);
  const { width, height } = WORLD;

  // The lake: one wide ellipse in the north-west, ringed with reeds.
  const lake = { x: width * 0.26, y: height * 0.24, rx: 330, ry: 210 };
  // Forest patches: a few soft circles scattered across the vale.
  const forests = [];
  for (let i = 0; i < 9; i++) {
    forests.push({
      x: range(rand, 180, width - 180),
      y: range(rand, 180, height - 180),
      r: range(rand, 150, 320),
    });
  }
  // Rocky ground: a ridge along the east edge.
  const ridge = { x: width * 0.86, y: height * 0.5, rx: 260, ry: 900 };

  const inEllipse = (x, y, e) => {
    const dx = (x - e.x) / e.rx;
    const dy = (y - e.y) / e.ry;
    return dx * dx + dy * dy < 1;
  };

  const groundAt = (x, y) => {
    if (inEllipse(x, y, lake)) return 'water';
    if (inEllipse(x, y, ridge)) return 'rock';
    for (const f of forests) {
      if (inEllipse(x, y, { x: f.x, y: f.y, rx: f.r, ry: f.r * 0.8 })) return 'forest';
    }
    return noise(x, y, 700) > 0.62 ? 'dry' : 'meadow';
  };

  const clearOf = (x, y, margin) => {
    if (inEllipse(x, y, { x: lake.x, y: lake.y, rx: lake.rx + margin, ry: lake.ry + margin })) return false;
    return x > 60 && x < width - 60 && y > 60 && y < height - 60;
  };

  // Resource nodes, kept apart so gathering means walking.
  const nodes = [];
  const place = (kind, count, minGap) => {
    let tries = 0;
    while (nodes.filter((n) => n.kind === kind).length < count && tries < count * 40) {
      tries++;
      const x = range(rand, 90, width - 90);
      const y = range(rand, 90, height - 90);
      if (!clearOf(x, y, 30)) continue;
      const g = groundAt(x, y);
      if (kind === 'tree' && g !== 'forest' && g !== 'meadow') continue;
      if (kind === 'rock' && g !== 'rock' && g !== 'dry') continue;
      if (kind === 'bush' && g === 'water') continue;
      if (kind === 'tuft' && g === 'water') continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < minGap)) continue;
      nodes.push({
        kind,
        x,
        y,
        hp: RESOURCES[kind].hp,
        maxHp: RESOURCES[kind].hp,
        sway: rand() * Math.PI * 2,
        size: range(rand, 0.85, 1.25),
      });
    }
  };
  place('tree', 90, 70);
  place('rock', 34, 90);
  place('bush', 42, 80);
  place('tuft', 70, 55);

  // Flowers and pebbles: pure decoration, scattered by the same seed.
  const decor = [];
  for (let i = 0; i < 260; i++) {
    const x = range(rand, 60, width - 60);
    const y = range(rand, 60, height - 60);
    if (!clearOf(x, y, 10)) continue;
    if (groundAt(x, y) === 'water') continue;
    decor.push({ x, y, kind: rand() < 0.6 ? 'flower' : 'pebble', hue: int(rand, 0, 3) });
  }

  // The warden starts in a clearing near the middle, by an old stone circle.
  const start = { x: width * 0.5, y: height * 0.55 };
  const stoneCircle = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    stoneCircle.push({ x: start.x + Math.cos(a) * 90, y: start.y + Math.sin(a) * 90 });
  }

  return {
    seed, lake, forests, ridge, groundAt, nodes, decor, start, stoneCircle,
    // Walkable unless in water or on a rock ridge.
    walkable(x, y) {
      if (x < 24 || y < 24 || x > width - 24 || y > height - 24) return false;
      const g = groundAt(x, y);
      return g !== 'water';
    },
    clampToWorld(x, y) {
      return { x: clamp(x, 30, width - 30), y: clamp(y, 30, height - 30) };
    },
  };
}
