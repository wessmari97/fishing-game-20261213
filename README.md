# Dawnwater — the estuary ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wessmari97/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wessmari97/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

![genre: fishing](https://img.shields.io/badge/genre-fishing-0d6e82) ![players: 1](https://img.shields.io/badge/players-1-e8b34b) ![tech: canvas, no deps](https://img.shields.io/badge/tech-canvas%20%C2%B7%20no%20deps-123332) ![license: MIT](https://img.shields.io/badge/license-MIT-blue)

**Fish the dawn, keep the ledger.** A bright estuary at first light: reeds,
a broken jetty, a deep channel, and eight species that each keep their own
hours. Every cast is a small story — charge it true, sit through the nibble
fake-outs, strike on the gold **!**, then read the fish through a
hold-and-release tension fight until it lands in the day ledger.

## The day

- 🎯 **Three spots that matter** — Reed Shallows, Broken Jetty, Deep Channel.
  Where the bobber lands decides what can bite, and how far out the fight
  starts. Release the cast charge in the green to land where you aimed.
- 🕐 **Hours that matter** — Dawn → Morning → Midday → Golden Hour → Dusk,
  one cast at a time. The Lantern Eel and Moon Koi keep dawn/dusk hours;
  the Gilded Sturgeon barely shows at midday. Sky and water follow the hour.
- 🎣 **A bite you have to read** — nibbles dip the bobber as fake-outs;
  striking early spooks the fish. The real bite plunges it under a gold **!**
- ⚖️ **Tension-band fight** — hold to reel, release to vent. The huge gauge
  runs green → yellow → red; stay in the red and the line snaps. Fish
  telegraph their mood: **SPRINT** (ease off), **HEAD-SHAKE** (short reels),
  **CHARGING YOU** (reel or the hook shakes free).
- 📖 **Catch card + day ledger** — rarity banner, portrait, weight, coins,
  a collection strip with dark silhouettes of the species still missing,
  and what the day was worth so far.
- 🛒 **Tackle shop** — spend coins on Rod (faster reel, quicker vent),
  Line (forgives deeper into the red) and Lure (rare fish bite sooner).

## Controls

| Input | Action |
| --- | --- |
| Mouse / ← → | aim the cast ring across the three spots |
| Hold SPACE / mouse, release | charge the cast, release in the green |
| SPACE / click on the gold ! | strike |
| Hold / release SPACE or mouse | reel / vent tension during the fight |
| B | tackle shop (1 · 2 · 3 or click to buy) |
| M | mute the synthesised plips and splashes |

## Play it

Static files, no build step, no network: open `game/index.html` in desktop
Chrome, or serve the folder:

```sh
node serve.ts        # http://localhost:8080
```

Screenshot scenes used for the entry's own screenshots are built in:
`game/index.html?shot=title|wait|fight|catch&seed=20261213`.
The full loop is also proven headlessly — an auto-angler plays whole days
through cast → nibble → bite → fight → catch card on 40 seeds:

```sh
node tests/simulate.mjs
```

## Layout

- `game/src/species.js` — the eight fish: shapes, rarity, spot/time tables, catch roll
- `game/src/world.js` — rules and state machine, seeded, no DOM (testable headless)
- `game/src/render.js` — all canvas art: estuary, angler, fish, gauge, ledger
- `game/src/audio.js` — every sound synthesised, no audio files
- `game/src/main.js` — input, frame loop, screenshot scenes
- `tests/simulate.mjs` — headless full-loop simulation over 40 seeds
- `main.ts` — hands `game/` + `screenshots/` in with a dossier (make.fun kit)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Original idea, art, names and code. MIT licensed.
