// Ashen Vale — the game itself: state, loop, input, HUD, and the day/night rhythm.
import { WORLD, DAY, PLAYER, WOLF, RECIPES, ITEMS, SCORE } from './config.js';
import { makeWorld, isNight, phaseName } from './world.js';
import {
  makePlayer, makeWolf, makeParticles, updateParticles, playerAttack,
  updateWolves, gatherTick, starveTick, clampPlayer,
} from './entities.js';
import { craft, eatBerry } from './craft.js';
import {
  drawWorld, drawNodes, drawStructures, drawPlayer, drawWolves,
  drawParticles, drawLighting, drawMinimapHint,
} from './render.js';
import { unlockAudio, sfx } from './audio.js';
import { clamp } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const $ = (id) => document.getElementById(id);

class Game {
  constructor() {
    this.world = makeWorld(WORLD.seed);
    this.player = makePlayer(this.world.start);
    this.wolves = [];
    this.fires = [];
    this.traps = [];
    this.particles = makeParticles();
    this.texts = [];
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this.state = 'menu';
    this.day = 1;
    this.dayFrac = 0.06; // start at dawn
    this.time = 0;
    this.night = false;
    this.score = 0;
    this.spawnedTonight = 0;
    this.toastT = null;
    this.deathReason = '';
    this.scene = new URLSearchParams(location.search).get('scene');
    this.sceneToast = null;
    this.view = { camX: 0, camY: 0, w: canvas.width, h: canvas.height, zoom: 1.35 };
  }

  start() {
    this.state = 'playing';
    $('menu').classList.add('hidden');
    $('gameover').classList.add('hidden');
    $('hud').classList.remove('hidden');
    unlockAudio();
    this.applyScene();
    this.toast(this.sceneToast || 'Dawn breaks over the Vale. Gather before dark.');
  }

  // Screenshot staging: ?scene=day|dusk|night|build sets time, gear and neighbours.
  applyScene() {
    if (!this.scene) return;
    const p = this.player;
    if (this.scene === 'day') {
      this.dayFrac = 0.18;
      p.inventory = { wood: 6, stone: 4, berries: 5, fibre: 3, meat: 0 };
    } else if (this.scene === 'dusk') {
      this.dayFrac = 0.53;
      p.inventory = { wood: 8, stone: 5, berries: 3, fibre: 4, meat: 0 };
      this.fires.push({ x: p.x + 120, y: p.y + 60, fuel: 100, lit: true, flicker: 2 });
      this.spawnWolves(2);
    } else if (this.scene === 'night') {
      this.dayFrac = 0.78;
      p.torch = true;
      p.torchT = 240;
      p.inventory = { wood: 4, stone: 2, berries: 2, fibre: 1, meat: 2 };
      this.fires.push({ x: p.x - 140, y: p.y + 90, fuel: 100, lit: true, flicker: 5 });
      this.spawnWolves(3);
      p.hp = 78;
    } else if (this.scene === 'build') {
      this.dayFrac = 0.32;
      p.inventory = { wood: 12, stone: 9, berries: 6, fibre: 6, meat: 1 };
      this.fires.push({ x: p.x + 90, y: p.y - 70, fuel: 100, lit: true, flicker: 1 });
      this.traps.push({ x: p.x - 190, y: p.y + 60, armed: true, triggerT: 0 });
      this.day = 3;
      this.score = 340;
      this.sceneToast = 'Day 3 — campfire lit, trap set, stores full. The Vale provides.';
    }
    this.night = isNight(this.dayFrac);
  }

  spawnWolves(n) {
    const p = this.player;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const x = p.x + Math.cos(a) * WOLF.spawnDistance * (0.7 + Math.random() * 0.4);
      const y = p.y + Math.sin(a) * WOLF.spawnDistance * (0.7 + Math.random() * 0.4);
      const c = this.world.clampToWorld(x, y);
      this.wolves.push(makeWolf(c.x, c.y));
    }
  }

  toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => el.classList.remove('show'), 3200);
  }

  die(reason) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.deathReason = reason;
    sfx.death();
    $('dead-text').textContent = `${reason} You survived ${this.day - 1} day${this.day - 1 === 1 ? '' : 's'}.`;
    $('dead-score').textContent = `Score ${this.score}`;
    $('gameover').classList.remove('hidden');
  }

  restart() {
    this.world = makeWorld(WORLD.seed);
    this.player = makePlayer(this.world.start);
    this.wolves = [];
    this.fires = [];
    this.traps = [];
    this.particles = makeParticles();
    this.texts = [];
    this.day = 1;
    this.dayFrac = 0.06;
    this.score = 0;
    this.spawnedTonight = 0;
    this.state = 'playing';
    $('gameover').classList.add('hidden');
    $('hud').classList.remove('hidden');
    this.applyScene();
    this.toast(this.sceneToast || 'Dawn breaks over the Vale. Gather before dark.');
  }

  update(dt) {
    if (this.state !== 'playing') return;
    const p = this.player;
    this.time += dt;

    // The clock turns; a new dawn is a new day and a point of pride.
    const prevFrac = this.dayFrac;
    this.dayFrac = (this.dayFrac + dt / DAY.lengthSec) % 1;
    if (prevFrac > this.dayFrac) {
      this.day += 1;
      this.score += SCORE.perDawn;
      this.spawnedTonight = 0;
      sfx.dawn();
      this.toast(`Dawn of day ${this.day}. +${SCORE.perDawn} score. The Vale is quiet — for now.`);
    }
    const wasNight = this.night;
    this.night = isNight(this.dayFrac);
    if (this.night && !wasNight) {
      this.toast('Night falls. The wolves are out — stay near firelight.');
      this.spawnWolves(2);
    }

    // Movement.
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    const len = Math.hypot(mx, my);
    p.moving = len > 0;
    if (len > 0) {
      mx /= len;
      my /= len;
      const nx = p.x + mx * PLAYER.speed * dt;
      const ny = p.y + my * PLAYER.speed * dt;
      if (this.world.walkable(nx, p.y)) p.x = nx;
      if (this.world.walkable(p.x, ny)) p.y = ny;
      p.facing = Math.atan2(my, mx);
    }

    // Aim follows the mouse (through the camera zoom).
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const zoom = this.view.zoom;
    const wx = this.view.camX + ((this.mouse.x - rect.left) * scaleX) / zoom;
    const wy = this.view.camY + ((this.mouse.y - rect.top) * scaleY) / zoom;
    if (this.mouse.moved) p.facing = Math.atan2(wy - p.y, wx - p.x);
    if (this.mouse.down) playerAttack(this, wx, wy);

    if (p.attackT > 0) p.attackT -= dt;
    if (p.attackAnim > 0) p.attackAnim -= dt;
    if (p.torch) {
      p.torchT -= dt;
      if (p.torchT <= 0) { p.torch = false; this.toast('Your torch burns out.'); }
    }

    // Night spawns: up to a full pack across the night.
    if (this.night && this.wolves.length < WOLF.maxPack && this.spawnedTonight < 3) {
      this.spawnWolves(1);
      this.spawnedTonight += 1;
    }

    gatherTick(this, dt);
    updateWolves(this, dt, this.night);
    starveTick(this, dt, this.night);
    updateParticles(this.particles, this.texts, dt);

    // Campfires burn down; a dead fire is just stones.
    for (const f of this.fires) {
      if (f.lit) {
        f.fuel -= dt * 0.55;
        if (f.fuel <= 0) { f.lit = false; this.toast('A campfire burns out.'); }
      }
    }
    clampPlayer(this);

    // Camera follows, clamped to the world (in zoomed world units).
    const vw = this.view.w / this.view.zoom;
    const vh = this.view.h / this.view.zoom;
    this.view.camX = clamp(p.x - vw / 2, 0, WORLD.width - vw);
    this.view.camY = clamp(p.y - vh / 2, 0, WORLD.height - vh);
    this.renderHud();
  }

  renderHud() {
    const p = this.player;
    $('hp-fill').style.width = `${p.hp}%`;
    $('hp-num').textContent = Math.ceil(p.hp);
    $('food-fill').style.width = `${p.hunger}%`;
    $('food-num').textContent = Math.ceil(p.hunger);
    $('day-label').textContent = `Day ${this.day}`;
    $('time-label').textContent = phaseName(this.dayFrac);
    $('score-label').textContent = `Score ${this.score}`;

    const bar = $('hotbar');
    const order = ['wood', 'stone', 'berries', 'fibre', 'meat'];
    if (bar.children.length !== order.length) {
      bar.innerHTML = '';
      for (const item of order) {
        const div = document.createElement('div');
        div.className = 'slot';
        div.dataset.item = item;
        div.innerHTML = `<div class="icon">${ITEMS[item].icon}</div><div class="name">${ITEMS[item].name}</div><div class="count">0</div>`;
        bar.appendChild(div);
      }
    }
    for (const div of bar.children) {
      const item = div.dataset.item;
      const n = p.inventory[item] || 0;
      div.querySelector('.count').textContent = n;
      div.classList.toggle('empty', n === 0);
    }

    const list = $('craft-list');
    if (list.children.length !== RECIPES.length) {
      list.innerHTML = '';
      for (const r of RECIPES) {
        const div = document.createElement('div');
        div.className = 'craft-item';
        div.dataset.id = r.id;
        div.innerHTML = `<span><span class="key">${r.key}</span>${r.icon} ${r.name}</span><span class="cost"></span>`;
        div.title = r.desc;
        list.appendChild(div);
      }
    }
    for (const div of list.children) {
      const r = RECIPES.find((x) => x.id === div.dataset.id);
      const afford = Object.entries(r.cost).every(([k, v]) => (p.inventory[k] || 0) >= v);
      div.classList.toggle('cant', !afford);
      div.querySelector('.cost').textContent = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    }
  }

  render() {
    const view = this.view;
    const zoom = view.zoom;
    ctx.clearRect(0, 0, view.w, view.h);
    // Sky tint shifts with the hour, even before the night overlay.
    const d = this.dayFrac;
    let tint = 'rgba(0,0,0,0)';
    if (d >= 0.48 && d < 0.56) tint = 'rgba(255, 120, 40, 0.10)';
    if (d >= 0.90) tint = 'rgba(40, 60, 160, 0.10)';
    ctx.save();
    ctx.scale(zoom, zoom);
    drawWorld(ctx, this, view);
    drawNodes(ctx, this, view);
    drawStructures(ctx, this, view);
    drawWolves(ctx, this, view);
    drawPlayer(ctx, this, view);
    drawParticles(ctx, this, view);
    ctx.restore();
    if (tint !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, view.w, view.h);
    }
    drawLighting(ctx, this, view);
    drawMinimapHint(ctx, this, view);
  }

  loop = (now) => {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.state === 'playing') this.update(dt);
    this.render();
  };
}

const game = new Game();
window.__game = game;

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  game.keys.add(e.code);
  if (game.state === 'menu' && (e.code === 'Enter' || e.code === 'Space')) {
    game.start();
    return;
  }
  if (game.state === 'dead' && e.code === 'KeyR') {
    game.restart();
    return;
  }
  if (game.state !== 'playing') return;
  if (e.code === 'KeyH') eatBerry(game);
  const recipe = RECIPES.find((r) => r.key === e.key);
  if (recipe) craft(game, recipe);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => game.keys.delete(e.code));
canvas.addEventListener('mousemove', (e) => {
  game.mouse.x = e.clientX;
  game.mouse.y = e.clientY;
  game.mouse.moved = true;
});
canvas.addEventListener('mousedown', (e) => {
  game.mouse.x = e.clientX;
  game.mouse.y = e.clientY;
  game.mouse.down = true;
  unlockAudio();
});
window.addEventListener('mouseup', () => { game.mouse.down = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

$('start-btn').addEventListener('click', () => game.start());
$('again-btn').addEventListener('click', () => game.restart());

// The menu still shows the valley behind it: render once behind the overlay.
game.view.camX = clamp(game.world.start.x - canvas.width / game.view.zoom / 2, 0, WORLD.width - canvas.width / game.view.zoom);
game.view.camY = clamp(game.world.start.y - canvas.height / game.view.zoom / 2, 0, WORLD.height - canvas.height / game.view.zoom);
game.renderHud();
requestAnimationFrame(game.loop);

// Auto-start for screenshot scenes (?scene=...&autostart=1).
if (game.scene) {
  const params = new URLSearchParams(location.search);
  if (params.get('autostart') === '1') game.start();
}
