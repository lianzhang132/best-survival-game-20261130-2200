// Ashen Vale — the living things: the warden, the wolves, campfires, traps, particles.
import { PLAYER, WOLF, RESOURCES, SCORE } from './config.js';
import { dist, angleTo, clamp } from './rng.js';
import { sfx } from './audio.js';

export function makePlayer(start) {
  return {
    x: start.x,
    y: start.y,
    hp: PLAYER.maxHp,
    hunger: PLAYER.maxHunger,
    facing: -Math.PI / 2,
    moving: false,
    attackT: 0,
    attackAnim: 0,
    gatherT: 0,
    gatherTarget: null,
    torch: false,
    torchT: 0,
    inventory: { wood: 0, stone: 0, berries: 2, fibre: 0, meat: 0 },
    swingArc: 0,
  };
}

export function makeWolf(x, y) {
  return {
    x, y,
    hp: WOLF.maxHp,
    state: 'stalk',
    attackT: 0,
    biteT: 0,
    growlT: 0,
    flash: 0,
    wanderA: Math.random() * Math.PI * 2,
    wanderT: 0,
  };
}

export function makeCampfire(x, y) {
  return { x, y, fuel: 100, lit: true, flicker: Math.random() * 10 };
}

export function makeTrap(x, y) {
  return { x, y, armed: true, triggerT: 0 };
}

export function makeParticles() {
  return [];
}

export function burst(particles, x, y, color, n = 10, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3,
    });
  }
}

export function floatText(texts, x, y, text, color = '#ffe9b0') {
  texts.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
}

export function updateParticles(particles, texts, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    t.y -= 26 * dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}

// The player swings the spear: anything in range and inside the arc takes damage.
export function playerAttack(game, mx, my) {
  const p = game.player;
  if (p.attackT > 0 || game.state !== 'playing') return;
  p.attackT = PLAYER.attackCooldownSec;
  p.attackAnim = 0.22;
  p.facing = angleTo(p.x, p.y, mx, my);
  p.swingArc = p.facing;
  sfx.swing();
  let hitAny = false;
  for (const w of game.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d > PLAYER.attackRange + WOLF.radius) continue;
    const a = angleTo(p.x, p.y, w.x, w.y);
    let diff = Math.abs(a - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.attackArc) continue;
    w.hp -= PLAYER.attackDamage;
    w.flash = 0.18;
    w.x += Math.cos(a) * 26;
    w.y += Math.sin(a) * 26;
    burst(game.particles, w.x, w.y, '#c0392b', 12, 130);
    floatText(game.texts, w.x, w.y - 20, `-${PLAYER.attackDamage}`, '#ff8a7a');
    hitAny = true;
    if (w.hp <= 0) killWolf(game, w);
  }
  if (hitAny) sfx.hit();
}

export function killWolf(game, w) {
  const i = game.wolves.indexOf(w);
  if (i >= 0) game.wolves.splice(i, 1);
  game.player.inventory.meat += 2;
  game.score += SCORE.perWolf;
  burst(game.particles, w.x, w.y, '#8a6f45', 18, 120);
  floatText(game.texts, w.x, w.y - 24, '+2 meat', '#ffd98a');
  game.toast('Wolf driven off — +2 meat, +25 score');
}

export function updateWolves(game, dt, night) {
  const p = game.player;
  for (const w of game.wolves) {
    if (w.flash > 0) w.flash -= dt;
    if (w.attackT > 0) w.attackT -= dt;
    if (w.biteT > 0) w.biteT -= dt;
    w.growlT -= dt;

    const dPlayer = dist(w.x, w.y, p.x, p.y);
    // A lit campfire holds wolves off: they circle it instead of closing in.
    let nearestFire = null;
    let fireD = Infinity;
    for (const f of game.fires) {
      if (!f.lit) continue;
      const d = dist(w.x, w.y, f.x, f.y);
      if (d < fireD) { fireD = d; nearestFire = f; }
    }
    const scared = nearestFire && fireD < WOLF.fireKeepAway;

    let tx, ty, speed;
    if (night && !scared) {
      w.state = 'hunt';
      tx = p.x; ty = p.y; speed = WOLF.huntSpeed;
    } else if (scared) {
      w.state = 'wary';
      const a = angleTo(nearestFire.x, nearestFire.y, w.x, w.y);
      tx = nearestFire.x + Math.cos(a) * (WOLF.fireKeepAway + 40);
      ty = nearestFire.y + Math.sin(a) * (WOLF.fireKeepAway + 40);
      speed = WOLF.speed;
    } else {
      w.state = 'stalk';
      w.wanderT -= dt;
      if (w.wanderT <= 0) {
        w.wanderT = 2 + Math.random() * 3;
        w.wanderA = Math.random() * Math.PI * 2;
      }
      tx = w.x + Math.cos(w.wanderA) * 120;
      ty = w.y + Math.sin(w.wanderA) * 120;
      speed = WOLF.speed * 0.45;
      if (dPlayer < 240 && night) { tx = p.x; ty = p.y; speed = WOLF.huntSpeed; }
    }
    if (w.state === 'hunt' && w.growlT <= 0) {
      w.growlT = 6 + Math.random() * 6;
      if (dPlayer < 500) sfx.howl();
    }

    const a = angleTo(w.x, w.y, tx, ty);
    const step = speed * dt;
    const nx = w.x + Math.cos(a) * step;
    const ny = w.y + Math.sin(a) * step;
    if (game.world.walkable(nx, ny)) { w.x = nx; w.y = ny; }
    else if (game.world.walkable(nx, w.y)) w.x = nx;
    else if (game.world.walkable(w.x, ny)) w.y = ny;

    // Bite when close.
    if (dPlayer < PLAYER.radius + WOLF.radius + 6 && w.biteT <= 0) {
      w.biteT = WOLF.attackCooldownSec;
      p.hp = Math.max(0, p.hp - WOLF.damage);
      burst(game.particles, p.x, p.y, '#e2574c', 10, 110);
      floatText(game.texts, p.x, p.y - 26, `-${WOLF.damage}`, '#ff8a7a');
      sfx.hurt();
      game.toast('A wolf bites you!');
      if (p.hp <= 0) game.die('The wolves of the Vale got you.');
    }

    // Spike traps.
    for (const t of game.traps) {
      if (!t.armed) continue;
      if (dist(w.x, w.y, t.x, t.y) < 26) {
        t.armed = false;
        t.triggerT = 0.4;
        w.hp -= 45;
        w.flash = 0.2;
        burst(game.particles, w.x, w.y, '#d8c49a', 14, 150);
        floatText(game.texts, w.x, w.y - 20, '-45 trap!', '#ffe9b0');
        sfx.hit();
        if (w.hp <= 0) killWolf(game, w);
      }
    }
  }
}

export function gatherTick(game, dt) {
  const p = game.player;
  const target = nearestNode(game);
  p.gatherTarget = target;
  if (!target) { p.gatherT = 0; return; }
  if (!game.keys.has('KeyE')) { p.gatherT = 0; return; }
  p.gatherT += dt;
  p.facing = angleTo(p.x, p.y, target.x, target.y);
  if (p.gatherT >= PLAYER.gatherTimeSec) {
    p.gatherT = 0;
    target.hp -= 1;
    const res = RESOURCES[target.kind];
    burst(game.particles, target.x, target.y, res.color, 8, 80);
    sfx.chop();
    if (target.hp <= 0) {
      const idx = game.world.nodes.indexOf(target);
      if (idx >= 0) game.world.nodes.splice(idx, 1);
      for (const [item, n] of Object.entries(res.yields)) {
        p.inventory[item] = (p.inventory[item] || 0) + n;
        floatText(game.texts, target.x, target.y - 18, `+${n} ${item}`, '#bfe3a0');
      }
      sfx.pickup();
      game.toast(`${res.label} gathered.`);
    }
  }
}

export function nearestNode(game) {
  const p = game.player;
  let best = null;
  let bestD = PLAYER.gatherRange;
  for (const n of game.world.nodes) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function starveTick(game, dt, night) {
  const p = game.player;
  const drain = night ? PLAYER.hungerNightPerSec : PLAYER.hungerPerSec;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - PLAYER.starveDps * dt);
    if (p.hp <= 0) game.die('Hunger did what the wolves could not.');
  }
}

export function clampPlayer(game) {
  const p = game.player;
  const c = game.world.clampToWorld(p.x, p.y);
  p.x = c.x;
  p.y = c.y;
  p.hp = clamp(p.hp, 0, PLAYER.maxHp);
  p.hunger = clamp(p.hunger, 0, PLAYER.maxHunger);
}
