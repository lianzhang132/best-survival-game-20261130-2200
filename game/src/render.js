// Ashen Vale — all canvas drawing: the valley, its creatures, and the night's dark.
import { WORLD, PLAYER, WOLF, RESOURCES } from './config.js';
import { darkness } from './world.js';

const GROUND_BASE = {
  meadow: '#5d7a3a',
  dry: '#8a7a4a',
  forest: '#42632f',
  rock: '#7a7568',
  water: '#2e5d6e',
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function groundColor(world, x, y) {
  const g = world.groundAt(x, y);
  // A gentle per-tile brightness wobble instead of hard palette steps.
  const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  return shade(GROUND_BASE[g], 0.94 + n * 0.12);
}

export function drawWorld(ctx, game, view) {
  const { world } = game;
  const { camX, camY, w, h } = view;
  const t = game.time;
  const tile = WORLD.tile;

  const x0 = Math.max(0, Math.floor(camX / tile) * tile);
  const y0 = Math.max(0, Math.floor(camY / tile) * tile);
  const x1 = Math.min(WORLD.width, camX + w + tile);
  const y1 = Math.min(WORLD.height, camY + h + tile);
  for (let y = y0; y < y1; y += tile) {
    for (let x = x0; x < x1; x += tile) {
      ctx.fillStyle = groundColor(world, x, y);
      ctx.fillRect(x - camX, y - camY, tile + 1, tile + 1);
      // Speckles: grass blades and pebbles baked into the tile.
      const g = world.groundAt(x, y);
      if (g === 'meadow' || g === 'forest') {
        ctx.strokeStyle = 'rgba(20, 40, 12, 0.25)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          const bx = x + ((i * 37 + 11) % tile);
          const by = y + ((i * 53 + 7) % tile);
          ctx.beginPath();
          ctx.moveTo(bx - camX, by - camY);
          ctx.lineTo(bx - camX + 2, by - camY - 6);
          ctx.stroke();
        }
      }
    }
  }

  // The lake: animated shimmer on top of its tiles.
  const lake = world.lake;
  ctx.save();
  ctx.fillStyle = 'rgba(120, 200, 220, 0.10)';
  for (let i = 0; i < 8; i++) {
    const yy = lake.y + Math.sin(t * 0.7 + i * 1.7) * 6 + (i - 4) * 22;
    const ww = lake.rx * 2 * (1 - Math.pow((yy - lake.y) / lake.ry, 2));
    if (ww <= 0) continue;
    ctx.fillRect(lake.x - ww / 2 - camX, yy - camY, ww, 3);
  }
  ctx.restore();

  // Decor: flowers and pebbles.
  for (const d of world.decor) {
    if (d.x < camX - 20 || d.x > camX + w + 20 || d.y < camY - 20 || d.y > camY + h + 20) continue;
    const sx = d.x - camX;
    const sy = d.y - camY;
    if (d.kind === 'flower') {
      const cols = ['#e86a8a', '#f2d06b', '#b678e8', '#f2f2f2'];
      ctx.fillStyle = cols[d.hue % cols.length];
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f6b2a';
      ctx.fillRect(sx - 1, sy + 2, 2, 5);
    } else {
      ctx.fillStyle = 'rgba(60, 55, 45, 0.5)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The old stone circle where the warden wakes.
  ctx.fillStyle = '#6f6a60';
  for (const s of world.stoneCircle) {
    ctx.beginPath();
    ctx.ellipse(s.x - camX, s.y - camY, 10, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8474';
    ctx.beginPath();
    ctx.ellipse(s.x - camX - 2, s.y - camY - 3, 6, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f6a60';
  }
}

export function drawNodes(ctx, game, view) {
  const { camX, camY, w, h } = view;
  const t = game.time;
  for (const n of game.world.nodes) {
    if (n.x < camX - 60 || n.x > camX + w + 60 || n.y < camY - 60 || n.y > camY + h + 60) continue;
    const sx = n.x - camX;
    const sy = n.y - camY;
    const sway = Math.sin(t * 1.1 + n.sway) * 0.03;
    const s = n.size;
    if (n.kind === 'tree') {
      // Trunk, then three tiers of pine.
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(sx - 4 * s, sy - 6, 8 * s, 26);
      ctx.fillStyle = RESOURCES.tree.color;
      for (let i = 0; i < 3; i++) {
        const tierW = (34 - i * 9) * s;
        const tierY = sy - 14 - i * 16 * s;
        ctx.beginPath();
        ctx.moveTo(sx - tierW / 2 + sway * 20, tierY);
        ctx.lineTo(sx + sway * 20, tierY - 22 * s);
        ctx.lineTo(sx + tierW / 2 + sway * 20, tierY);
        ctx.closePath();
        ctx.fill();
      }
      // Hit points show as a thinning crown.
      if (n.hp < n.maxHp) {
        ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
        ctx.font = 'bold 12px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText('×'.repeat(n.hp), sx, sy - 62 * s);
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#7c7c84';
      ctx.beginPath();
      ctx.moveTo(sx - 20 * s, sy + 10);
      ctx.lineTo(sx - 12 * s, sy - 18 * s);
      ctx.lineTo(sx + 8 * s, sy - 22 * s);
      ctx.lineTo(sx + 20 * s, sy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a5a5ad';
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, sy - 18 * s);
      ctx.lineTo(sx + 8 * s, sy - 22 * s);
      ctx.lineTo(sx + 2 * s, sy - 4);
      ctx.closePath();
      ctx.fill();
      if (n.hp < n.maxHp) {
        ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
        ctx.font = 'bold 12px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText('×'.repeat(n.hp), sx, sy - 28 * s);
      }
    } else if (n.kind === 'bush') {
      ctx.fillStyle = '#3f6b2a';
      ctx.beginPath();
      ctx.arc(sx - 10 * s, sy, 13 * s, 0, Math.PI * 2);
      ctx.arc(sx + 10 * s, sy, 13 * s, 0, Math.PI * 2);
      ctx.arc(sx, sy - 8 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a4a9e';
      const berries = n.hp + 1;
      for (let i = 0; i < berries; i++) {
        const a = (i / berries) * Math.PI * 2 + n.sway;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * 11 * s, sy + Math.sin(a) * 8 * s - 2, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Flax tuft: a few golden blades.
      ctx.strokeStyle = '#c9a83c';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 5 * s, sy + 6);
        ctx.quadraticCurveTo(sx + i * 7 * s + sway * 30, sy - 8, sx + i * 9 * s + sway * 40, sy - 16 * s);
        ctx.stroke();
      }
    }
    // Gather hint ring on the nearest node.
    if (game.player.gatherTarget === n) {
      ctx.strokeStyle = 'rgba(255, 233, 176, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 30 * s, -Math.PI / 2, -Math.PI / 2 + (game.player.gatherT / 0.55) * Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawStructures(ctx, game, view) {
  const { camX, camY } = view;
  const t = game.time;
  for (const f of game.fires) {
    const sx = f.x - camX;
    const sy = f.y - camY;
    // Stone ring.
    ctx.fillStyle = '#6f6a60';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx - 12, sy + 4); ctx.lineTo(sx + 12, sy - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 12, sy - 4); ctx.lineTo(sx + 12, sy + 4); ctx.stroke();
    if (f.lit) {
      const fl = 1 + Math.sin(t * 9 + f.flicker) * 0.15;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(sx - 9 * fl, sy + 2);
      ctx.quadraticCurveTo(sx - 4, sy - 22 * fl, sx, sy - 30 * fl);
      ctx.quadraticCurveTo(sx + 4, sy - 22 * fl, sx + 9 * fl, sy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.moveTo(sx - 5 * fl, sy + 2);
      ctx.quadraticCurveTo(sx, sy - 14 * fl, sx + 5 * fl, sy + 2);
      ctx.closePath();
      ctx.fill();
      // Embers rising.
      ctx.fillStyle = 'rgba(255, 150, 60, 0.8)';
      for (let i = 0; i < 3; i++) {
        const ey = sy - 34 - ((t * 22 + i * 17 + f.flicker * 10) % 40);
        ctx.fillRect(sx + Math.sin(t * 3 + i * 2) * 6 - 1, ey, 2, 2);
      }
    }
  }
  for (const tr of game.traps) {
    const sx = tr.x - camX;
    const sy = tr.y - camY;
    ctx.strokeStyle = tr.armed ? '#c9b896' : '#6f6a60';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 10, sy + 8);
      ctx.lineTo(sx + i * 12, sy - 10);
      ctx.stroke();
    }
  }
}

export function drawPlayer(ctx, game, view) {
  const p = game.player;
  const sx = p.x - view.camX;
  const sy = p.y - view.camY;
  const t = game.time;
  const bob = p.moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 0.8;

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spear (drawn behind or ahead by facing).
  const spearA = p.facing + (p.attackAnim > 0 ? (0.22 - p.attackAnim) * 9 : 0);
  const hx = sx + Math.cos(p.facing) * 10;
  const hy = sy + Math.sin(p.facing) * 10 + bob * 0.4;
  const tipX = sx + Math.cos(spearA) * 40;
  const tipY = sy + Math.sin(spearA) * 40 + bob * 0.4;
  ctx.strokeStyle = '#8a6f45';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - Math.cos(spearA) * 14, sy - Math.sin(spearA) * 14);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#cfd6dd';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(spearA) * 10 + Math.cos(spearA + 1.2) * 5, tipY - Math.sin(spearA) * 10 + Math.sin(spearA + 1.2) * 5);
  ctx.lineTo(tipX - Math.cos(spearA) * 10 + Math.cos(spearA - 1.2) * 5, tipY - Math.sin(spearA) * 10 + Math.sin(spearA - 1.2) * 5);
  ctx.closePath();
  ctx.fill();

  // Cloak: a hooded warden in ember-red.
  ctx.fillStyle = '#a03d22';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 12 + bob * 0.4);
  ctx.quadraticCurveTo(sx - 14, sy - 6, sx - 6, sy - 12 + bob * 0.4);
  ctx.lineTo(sx + 6, sy - 12 + bob * 0.4);
  ctx.quadraticCurveTo(sx + 14, sy - 6, sx + 12, sy + 12 + bob * 0.4);
  ctx.closePath();
  ctx.fill();
  // Hood.
  ctx.fillStyle = '#7e2f1a';
  ctx.beginPath();
  ctx.arc(hx, hy - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  // Face, turned toward the aim.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(p.facing) * 3, hy - 4 + Math.sin(p.facing) * 3, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Torch glow in hand.
  if (p.torch) {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(sx - Math.cos(p.facing) * 12, sy - Math.sin(p.facing) * 12, 4 + Math.sin(t * 8) * 1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gather progress ring.
  if (p.gatherTarget && p.gatherT > 0) {
    ctx.fillStyle = 'rgba(255, 233, 176, 0.95)';
    ctx.font = 'bold 12px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('Gathering…', sx, sy - 30);
  }
}

export function drawWolves(ctx, game, view) {
  const t = game.time;
  for (const w of game.wolves) {
    const sx = w.x - view.camX;
    const sy = w.y - view.camY;
    const run = w.state === 'hunt' ? Math.sin(t * 14) * 3 : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = w.flash > 0 ? '#d8d0c0' : '#5a5a63';
    ctx.beginPath();
    ctx.ellipse(sx, sy + run * 0.3, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head toward the player.
    const a = Math.atan2(game.player.y - w.y, game.player.x - w.x);
    const hx = sx + Math.cos(a) * 14;
    const hy = sy + Math.sin(a) * 8 + run * 0.3;
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy - 6); ctx.lineTo(hx - 8, hy - 13); ctx.lineTo(hx - 1, hy - 8);
    ctx.moveTo(hx + 5, hy - 6); ctx.lineTo(hx + 8, hy - 13); ctx.lineTo(hx + 1, hy - 8);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = '#4a4a52';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 16, sy);
    ctx.quadraticCurveTo(sx - 26, sy - 4, sx - 28, sy - 10 + run);
    ctx.stroke();
    // Eyes: they glow at night.
    const eyeGlow = game.night ? '#ff5a3c' : '#ffd23c';
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(hx + Math.cos(a + 0.5) * 4, hy + Math.sin(a + 0.5) * 4 - 2, 1.8, 0, Math.PI * 2);
    ctx.arc(hx + Math.cos(a - 0.5) * 4, hy + Math.sin(a - 0.5) * 4 - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Health bar when hurt.
    if (w.hp < WOLF.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - 14, sy - 26, 28, 4);
      ctx.fillStyle = '#e2574c';
      ctx.fillRect(sx - 14, sy - 26, 28 * (w.hp / WOLF.maxHp), 4);
    }
  }
}

export function drawParticles(ctx, game, view) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - view.camX, p.y - view.camY, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px Georgia';
  ctx.textAlign = 'center';
  for (const t of game.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x - view.camX, t.y - view.camY);
  }
  ctx.globalAlpha = 1;
}

export function drawLighting(ctx, game, view) {
  const { w, h } = view;
  const zoom = view.zoom || 1;
  const dark = darkness(game.dayFrac);
  if (dark <= 0.02 && !game.night) return;
  // Night overlay with holes of light: an offscreen canvas is cheapest and exact.
  const light = document.createElement('canvas');
  light.width = w;
  light.height = h;
  const lctx = light.getContext('2d');
  lctx.fillStyle = `rgba(6, 8, 26, ${0.82 * dark})`;
  lctx.fillRect(0, 0, w, h);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [];
  const p = game.player;
  holes.push({ x: (p.x - view.camX) * zoom, y: (p.y - view.camY) * zoom, r: (p.torch ? 240 : 150) * zoom });
  for (const f of game.fires) {
    if (f.lit) holes.push({ x: (f.x - view.camX) * zoom, y: (f.y - view.camY) * zoom, r: (230 + Math.sin(game.time * 7 + f.flicker) * 14) * zoom });
  }
  for (const hole of holes) {
    const g = lctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.drawImage(light, 0, 0);
  // Warm tint around fires, drawn additively over the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of game.fires) {
    if (!f.lit) continue;
    const sx = (f.x - view.camX) * zoom;
    const sy = (f.y - view.camY) * zoom;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120 * zoom);
    g.addColorStop(0, 'rgba(255, 140, 40, 0.20)');
    g.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, 120 * zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Vignette: the dark closes in at the edges of the screen.
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${0.35 * dark + 0.12})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

export function drawMinimapHint(ctx, game, view) {
  // A small compass note, not a map: the lake is north-west, the ridge east.
  const { w } = view;
  ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
  ctx.font = '13px Georgia';
  ctx.textAlign = 'right';
  ctx.fillText('Lake NW · Ridge E · Stone circle: home', w - 14, view.h - 14);
}
