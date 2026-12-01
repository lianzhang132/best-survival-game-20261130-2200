// Ashen Vale — tuning constants. One place for every number the game balances on.
export const WORLD = {
  width: 2600,
  height: 2600,
  tile: 64,
  seed: 20261201,
};

export const DAY = {
  // One full day in seconds of real time. Dawn 0.00, noon 0.25, dusk 0.50, midnight 0.75.
  lengthSec: 300,
  // Fraction of the day that counts as night (wolves hunt, dark falls).
  nightStart: 0.52,
  nightEnd: 0.96,
};

export const PLAYER = {
  radius: 18,
  speed: 205,
  maxHp: 100,
  maxHunger: 100,
  // Hunger lost per second; faster at night (cold) and while sprinting is free.
  hungerPerSec: 0.55,
  hungerNightPerSec: 0.85,
  starveDps: 3,
  attackRange: 62,
  attackArc: 1.5,
  attackDamage: 34,
  attackCooldownSec: 0.42,
  gatherRange: 74,
  gatherTimeSec: 0.55,
};

export const WOLF = {
  radius: 15,
  speed: 148,
  huntSpeed: 178,
  maxHp: 60,
  damage: 9,
  attackCooldownSec: 0.9,
  // Wolves keep this distance from a lit campfire.
  fireKeepAway: 150,
  // Spawn ring around the player at nightfall.
  spawnDistance: 620,
  maxPack: 5,
};

export const RESOURCES = {
  tree: { hp: 3, yields: { wood: 3 }, label: 'Pine', color: '#2f6b34' },
  rock: { hp: 4, yields: { stone: 3 }, label: 'Boulder', color: '#8d8d94' },
  bush: { hp: 2, yields: { berries: 4 }, label: 'Berry bush', color: '#7a3b8f' },
  tuft: { hp: 1, yields: { fibre: 2 }, label: 'Flax tuft', color: '#b8a13c' },
};

// Crafting and usable items. Keys 1-5 in the HUD, in this order.
export const RECIPES = [
  {
    key: '1', id: 'campfire', name: 'Campfire', icon: '🔥',
    cost: { wood: 5, stone: 3 },
    desc: 'Light, warmth, cooks food. Wolves keep away.',
  },
  {
    key: '2', id: 'torch', name: 'Torch', icon: '🕯️',
    cost: { wood: 2, fibre: 1 },
    desc: 'A portable light for the dark hours.',
  },
  {
    key: '3', id: 'spikes', name: 'Spike trap', icon: '🗡️',
    cost: { wood: 4, stone: 1 },
    desc: 'Set where wolves prowl. Hurts what steps on it.',
  },
  {
    key: '4', id: 'bandage', name: 'Bandage', icon: '🩹',
    cost: { fibre: 2 },
    desc: 'Use: restores 30 health.',
    use: 'heal',
  },
  {
    key: '5', id: 'cook', name: 'Cook meal', icon: '🍲',
    cost: { berries: 2 },
    desc: 'Use at a campfire: a hot meal, +45 hunger.',
    use: 'cook',
  },
];

export const ITEMS = {
  wood: { name: 'Wood', icon: '🪵' },
  stone: { name: 'Stone', icon: '🪨' },
  berries: { name: 'Berries', icon: '🫐' },
  fibre: { name: 'Fibre', icon: '🌾' },
  meat: { name: 'Wolf meat', icon: '🍖' },
};

export const SCORE = {
  perDawn: 100,
  perWolf: 25,
  perCraft: 10,
};
