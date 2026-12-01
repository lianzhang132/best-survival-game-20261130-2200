// Ashen Vale — crafting, cooking and using items.
import { RECIPES, SCORE, PLAYER } from './config.js';
import { dist } from './rng.js';
import { makeCampfire, makeTrap, burst, floatText } from './entities.js';
import { sfx } from './audio.js';

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([item, n]) => (inv[item] || 0) >= n);
}

export function pay(inv, cost) {
  for (const [item, n] of Object.entries(cost)) inv[item] -= n;
}

export function craft(game, recipe) {
  const p = game.player;
  if (game.state !== 'playing') return;
  if (!canAfford(p.inventory, recipe.cost)) {
    game.toast(`Need ${Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join(', ')}`);
    return;
  }
  if (recipe.use === 'heal') {
    if (p.hp >= PLAYER.maxHp) { game.toast('Already at full health.'); return; }
    pay(p.inventory, recipe.cost);
    p.hp = Math.min(PLAYER.maxHp, p.hp + 30);
    floatText(game.texts, p.x, p.y - 26, '+30 hp', '#8aff9a');
    sfx.eat();
    game.toast('Bandage applied. +30 health.');
    return;
  }
  if (recipe.use === 'cook') {
    const nearFire = game.fires.some((f) => f.lit && dist(p.x, p.y, f.x, f.y) < 130);
    if (!nearFire) { game.toast('Cook at a lit campfire — stand close to one.'); return; }
    pay(p.inventory, recipe.cost);
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 45);
    floatText(game.texts, p.x, p.y - 26, '+45 hunger', '#ffd98a');
    sfx.eat();
    game.toast('A hot meal. +45 hunger.');
    game.score += SCORE.perCraft;
    return;
  }
  // Placed items: campfire, torch, spike trap.
  pay(p.inventory, recipe.cost);
  const a = p.facing;
  const px = p.x + Math.cos(a) * 52;
  const py = p.y + Math.sin(a) * 52;
  if (recipe.id === 'campfire') {
    game.fires.push(makeCampfire(px, py));
    burst(game.particles, px, py, '#ff9a3c', 20, 120);
    sfx.fire();
    game.toast('Campfire built — its light holds the wolves back.');
  } else if (recipe.id === 'torch') {
    p.torch = true;
    p.torchT = 240;
    sfx.fire();
    game.toast('Torch lit. It burns for a while — watch it at night.');
  } else if (recipe.id === 'spikes') {
    game.traps.push(makeTrap(px, py));
    sfx.craft();
    game.toast('Spike trap set. Something will regret stepping here.');
  }
  game.score += SCORE.perCraft;
}

export function eatBerry(game) {
  const p = game.player;
  if (game.state !== 'playing') return;
  if ((p.inventory.berries || 0) <= 0) { game.toast('No berries. Find a berry bush.'); return; }
  if (p.hunger >= PLAYER.maxHunger) { game.toast('Already full.'); return; }
  p.inventory.berries -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 18);
  floatText(game.texts, p.x, p.y - 26, '+18 hunger', '#ffd98a');
  sfx.eat();
}

export function eatMeat(game) {
  const p = game.player;
  if (game.state !== 'playing') return;
  if ((p.inventory.meat || 0) <= 0) { game.toast('No meat. Wolves drop it.'); return; }
  if (p.hunger >= PLAYER.maxHunger) { game.toast('Already full.'); return; }
  p.inventory.meat -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 12);
  floatText(game.texts, p.x, p.y - 26, '+12 hunger', '#ffd98a');
  sfx.eat();
  game.toast('Raw meat. It helps, barely. Cook it at a fire next time.');
}
