// simulate.mjs — headless full-loop proof: an auto-angler plays whole days
// through cast → nibble → bite → tension fight → catch card on many seeds.
// Run: node tests/simulate.mjs
import { createGame, update } from '../game/src/world.js';

const DT = 1 / 60;
let failures = 0;

for (let seed = 1; seed <= 40; seed++) {
  const g = createGame(seed * 7919);
  const input = { held: false, pressed: false, aimX: null, move: 0 };
  const seen = new Set();
  let casts = 0, snaps = 0, escapes = 0, t = 0;
  const aimSpots = [580, 815, 1065];

  while (g.caught < 5 && t < 900) {
    seen.add(g.phase);
    input.pressed = false;
    switch (g.phase) {
      case 'title':
        input.pressed = true; input.held = false;
        break;
      case 'aim':
        input.aimX = aimSpots[casts % 3];
        if (!g.armed) input.held = false;            // lift the opening press first
        else if (!g.charging && !input.held) input.held = true;
        else if (g.charge >= 0.62) { input.held = false; casts++; }
        break;
      case 'wait':
        input.held = false;               // patience: ignore every nibble
        break;
      case 'bite':
        input.pressed = true; input.held = true;
        break;
      case 'fight': {
        const f = g.fish;
        // Read the fish: reel when safe, vent in the red, never slack a charge.
        input.held = f.behaviour === 'charge' ? true : f.tension < 0.72;
        break;
      }
      case 'catch':
        input.held = false;
        if (g.phaseT > 0.5) input.pressed = true;
        break;
      default:
        input.held = false;
    }
    update(g, DT, input);
    for (const ev of g.events.splice(0)) {
      if (ev === 'snap') snaps++;
      if (ev === 'escape' || ev === 'miss' || ev === 'scare') escapes++;
    }
    t += DT;
  }

  const loop = ['cast', 'wait', 'bite', 'fight', 'catch'].every((p) => seen.has(p));
  const ok = g.caught >= 5 && loop;
  if (!ok) failures++;
  console.log(`seed ${seed}: ${ok ? 'OK ' : 'FAIL'} caught=${g.caught} casts=${casts} ` +
              `snaps=${snaps} lost=${escapes} coins=${g.coins} kg=${g.totalKg} ` +
              `day=${g.day} sim=${t.toFixed(0)}s loop=${[...seen].join('>')}`);
}

console.log(failures === 0 ? '\nALL 40 SEEDS: full loop completes' : `\n${failures} SEED(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
