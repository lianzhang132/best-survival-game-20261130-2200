# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/lianzhang132/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/lianzhang132/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Ashen Vale** — a tiny original top-down survival game. One warden, one valley, and the long night. Gather wood, stone, berries and fibre; craft a campfire before dark, cook what you find, and keep the wolves at bay with your spear. Each dawn survived is a point of pride.

## The game

- **A living valley** — meadow, pine forest, a lake in the north-west and a rocky ridge in the east, all grown from one seed, with flowers, pebbles and an old stone circle where the warden wakes.
- **Day and night** — a full day runs about five minutes. Dusk turns to a dark night lit only by your torch and your campfires; wolves hunt after dark and keep their distance from firelight.
- **Health and hunger** — both drain; hunger drains faster in the cold night, and starving hurts. Eat berries, cook meals at a campfire, bandage your wounds.
- **Gather and build** — chop pines for wood, mine boulders for stone, pick berry bushes, pull flax for fibre. Craft campfires, torches, spike traps, bandages and hot meals.
- **Threats** — wolves stalk by day and hunt by night. Your spear answers them; a kill drops meat, and a spike trap answers louder.
- **Score** — dawns survived, wolves driven off, things built.

## Controls

- **WASD / arrows** — move
- **Mouse + click** — aim and spear attack
- **E** — gather / chop / mine what is near
- **1–5** — craft or use: campfire, torch, spike trap, bandage, cook meal
- **H** — eat a berry
- **R** — try again after the Vale claims you

## Run it

```sh
npx serve game
# or: python3 -m http.server --directory game 8080
# then open http://localhost:8080 (or :8000) in desktop Chrome
```

No build step, no network: `game/` is plain static files, every script and style local. Screenshots in `screenshots/` were taken from the game running in headless Chromium; `?scene=day|dusk|night|build&autostart=1` stages each one.

## Layout

- `game/index.html` + `game/style.css` — page and HUD
- `game/src/config.js` — every tuning number
- `game/src/rng.js` — seeded random helpers
- `game/src/world.js` — terrain, the lake, the ridge, day/night clock
- `game/src/entities.js` — the warden, wolves, campfires, traps, gathering
- `game/src/craft.js` — recipes, cooking, healing
- `game/src/audio.js` — synthesized sounds, no audio files
- `game/src/render.js` — all canvas drawing and night lighting
- `game/src/game.js` — state, loop, input, HUD
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged from the kit

---

<sub>Entered on [make.fun](https://make.fun/?ref=0n38ct21&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
