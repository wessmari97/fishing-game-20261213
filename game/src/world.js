// world.js — Dawnwater rules and state machine, with no DOM in sight:
// cast → wait (nibble fake-outs) → bite → tension-band fight → catch card.
// Seeded RNG throughout, so a headless driver can play whole days in tests.

import { SPECIES, rollSpecies, rollWeight, coinValue } from './species.js';

export const W = 1280, H = 720;
export const WATER_Y = 438;                 // horizon / far waterline
export const SPOTS = [
  { name: 'Reed Shallows', x0: 470, x1: 690, depth: 'shallow', startM: 8 },
  { name: 'Broken Jetty',  x0: 700, x1: 930, depth: 'mid-water', startM: 13 },
  { name: 'Deep Channel',  x0: 940, x1: 1190, depth: 'deep', startM: 18 },
];
export const TIMES = ['Dawn', 'Morning', 'Midday', 'Golden Hour', 'Dusk'];
export const GEAR = [
  { id: 'rod',  name: 'Rod',  blurb: 'reels faster, vents tension quicker', prices: [45, 110, 240] },
  { id: 'line', name: 'Line', blurb: 'holds deeper into the red before it snaps', prices: [40, 100, 220] },
  { id: 'lure', name: 'Lure', blurb: 'rare fish bite sooner, and bite more', prices: [50, 130, 280] },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function spotAt(x) {
  for (let i = 0; i < SPOTS.length; i++) if (x >= SPOTS[i].x0 && x <= SPOTS[i].x1) return i;
  return x < SPOTS[0].x0 ? 0 : 2;
}
// Water surface height at a cast x: near water sits lower in the frame.
export function surfaceY(x) { return 512 + ((x - 470) / 720) * 96; }

export function createGame(seed = 1) {
  const rng = mulberry32(seed);
  const g = {
    rng, t: 0, phase: 'title', phaseT: 0,
    day: 1, timeIdx: 0, coins: 0, caught: 0, totalKg: 0, best: null,
    collection: Object.fromEntries(SPECIES.map((s) => [s.id, 0])),
    gear: { rod: 0, line: 0, lure: 0 },
    aimX: 820, charge: 0, charging: false,
    bobber: { x: 820, y: surfaceY(820), dip: 0 },
    castFrom: null, castTo: null,
    fish: null,            // {species, kg, behaviour, behT, distM, tension, stamina, leap}
    nibbles: [], biteAt: 0, biteWindow: 0, shadows: [],
    lastCatch: null, toast: '', toastT: 0, events: [], shopReturn: 'aim',
    rodBend: 0, splash: 0,
  };
  seedShadows(g);
  return g;
}

function seedShadows(g) {
  g.shadows = Array.from({ length: 5 }, () => ({
    x: 500 + g.rng() * 660, y: 500 + g.rng() * 130,
    vx: (g.rng() - 0.5) * 26, s: 0.5 + g.rng() * 0.9, ph: g.rng() * 6.28,
  }));
}

function setPhase(g, phase) { g.phase = phase; g.phaseT = 0; if (phase === 'aim') g.armed = false; }
function toast(g, text) { g.toast = text; g.toastT = 2.6; }
function emit(g, ev) { g.events.push(ev); }

export function startDay(g) { setPhase(g, 'aim'); }

function beginCast(g) {
  // Charge near the sweet band lands true; rod upgrades widen the band.
  const sweet = 0.62, band = 0.16 + g.gear.rod * 0.05;
  const err = Math.max(0, Math.abs(g.charge - sweet) - band);
  const scatter = (g.rng() - 0.5) * 2 * err * 520;
  const tx = Math.min(1190, Math.max(470, g.aimX + scatter));
  g.castFrom = { x: 330, y: 250 };
  g.castTo = { x: tx, y: surfaceY(tx) };
  g.bobber.x = g.castFrom.x; g.bobber.y = g.castFrom.y; g.bobber.dip = 0;
  setPhase(g, 'cast');
  emit(g, 'cast');
}

function landBobber(g) {
  const spot = spotAt(g.castTo.x);
  const species = rollSpecies(g.rng, spot, g.timeIdx, g.gear.lure);
  g.fish = { species, kg: rollWeight(g.rng, species), spot,
             behaviour: 'calm', behT: 0, distM: SPOTS[spot].startM,
             tension: 0, stamina: 1, leap: 0, slack: 0 };
  // 1–3 nibble fake-outs, then the real bite. Better lures hurry it along.
  const hurry = 1 - g.gear.lure * 0.13;
  const n = 1 + Math.floor(g.rng() * 3);
  g.nibbles = [];
  let t = 0.9 + g.rng() * 0.9;
  for (let i = 0; i < n; i++) { g.nibbles.push(t); t += 0.8 + g.rng() * 1.1; }
  g.biteAt = (t + 0.7 + g.rng() * 1.2) * hurry;
  g.nibbles = g.nibbles.map((x) => x * hurry);
  setPhase(g, 'wait');
  g.splash = 1;
  emit(g, 'splash');
}

function endCast(g, message) {
  if (message) toast(g, message);
  g.fish = null;
  advanceTime(g);
  setPhase(g, 'aim');
}

function advanceTime(g) {
  g.timeIdx++;
  if (g.timeIdx >= TIMES.length) { g.timeIdx = 0; g.day++; }
}

function hookFish(g) {
  setPhase(g, 'fight');
  g.fish.behaviour = 'sprint';          // every hook-up starts with a run
  g.fish.behT = 1.0;
  g.fish.tension = 0.35;
  g.fish.leap = 1;
  g.splash = 1;
  emit(g, 'hook');
}

function landFish(g) {
  const f = g.fish;
  const coins = coinValue(f.species, f.kg);
  const isNew = g.collection[f.species.id] === 0;
  g.collection[f.species.id]++;
  g.caught++; g.totalKg = Math.round((g.totalKg + f.kg) * 100) / 100;
  g.coins += coins;
  if (!g.best || f.kg > g.best.kg) g.best = { name: f.species.name, kg: f.kg };
  g.lastCatch = { species: f.species, kg: f.kg, coins, isNew };
  emit(g, f.species.rarity === 'legendary' || f.species.rarity === 'rare' ? 'rare' : 'catch');
  advanceTime(g);
  setPhase(g, 'catch');
}

const BEHAVIOURS = ['calm', 'sprint', 'shake', 'charge'];
function nextBehaviour(g) {
  const f = g.fish, str = f.species.fight * f.stamina;
  const w = [1.5 - str, 0.35 + str * 1.5, 0.3 + str, 0.45];
  let r = g.rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) { f.behaviour = BEHAVIOURS[i]; break; } }
  f.behT = { calm: 1.7, sprint: 1.05, shake: 0.85, charge: 1.0 }[f.behaviour]
           * (0.8 + g.rng() * 0.5);
  if (f.behaviour === 'sprint') { f.leap = 1; emit(g, 'leap'); }
}

function updateFight(g, dt, input) {
  const f = g.fish;
  f.behT -= dt;
  if (f.behT <= 0) nextBehaviour(g);
  f.stamina = Math.max(0.35, f.stamina - dt * 0.022);
  const str = f.species.fight * f.stamina;
  const cap = 1 + g.gear.line * 0.13;    // line upgrades forgive the red

  let pull = 0.10 + str * 0.22;          // steady drag on the line
  if (f.behaviour === 'sprint') pull = 0.34 + str * 0.55;
  if (f.behaviour === 'shake') pull = 0.22 + str * 0.3;
  if (f.behaviour === 'charge') pull = -0.55;

  if (input.held) {
    // Reeling gains line but loads the rod; against a sprint it loads fast.
    f.tension += (pull + 0.30) * dt;
    const rate = (2.6 + g.gear.rod * 0.55) * (f.behaviour === 'charge' ? 1.7 : 1)
                 * (1.15 - Math.min(1, f.tension) * 0.55);
    f.distM -= rate * dt;
    f.slack = Math.max(0, f.slack - dt * 2);
  } else {
    f.tension += (pull - 0.62 - g.gear.rod * 0.07) * dt;   // venting
    if (f.behaviour === 'sprint') f.distM += (0.7 + str) * dt;  // it takes line
    if (f.behaviour === 'charge') {
      f.slack += dt;                       // slack line: the hook can shake free
      if (f.slack > 1.15) { emit(g, 'escape'); return endCast(g, 'Slack line — it shook the hook free.'); }
    } else f.slack = Math.max(0, f.slack - dt);
  }
  f.tension = Math.max(0, f.tension);
  f.leap = Math.max(0, f.leap - dt * 1.4);
  g.rodBend = Math.min(1, f.tension);

  if (f.tension >= cap) {
    emit(g, 'snap');
    return endCast(g, 'SNAP! The line gave way in the red.');
  }
  if (f.distM <= 0.6) landFish(g);
}

export function buyGear(g, idx) {
  const gear = GEAR[idx], lvl = g.gear[gear.id];
  if (lvl >= 3) return false;
  const price = gear.prices[lvl];
  if (g.coins < price) { emit(g, 'deny'); return false; }
  g.coins -= price;
  g.gear[gear.id]++;
  emit(g, 'buy');
  return true;
}

// input: { held, pressed, aimX|null, move:-1|0|1 }
export function update(g, dt, input) {
  g.t += dt; g.phaseT += dt;
  g.toastT = Math.max(0, g.toastT - dt);
  g.splash = Math.max(0, g.splash - dt * 1.6);
  for (const s of g.shadows) {
    s.x += s.vx * dt; s.ph += dt * 2;
    if (s.x < 480 || s.x > 1180) s.vx *= -1;
    // During the wait, one shadow drifts in to inspect the bobber.
    if (g.phase === 'wait' && s === g.shadows[0]) {
      s.x += (g.bobber.x - 46 - s.x) * dt * 0.7;
      s.y += (g.bobber.y + 26 - s.y) * dt * 0.7;
    }
  }

  switch (g.phase) {
    case 'title':
      if (input.pressed) { startDay(g); emit(g, 'start'); }
      break;
    case 'aim': {
      if (input.aimX != null) g.aimX = Math.min(1190, Math.max(470, input.aimX));
      if (input.move) g.aimX = Math.min(1190, Math.max(470, g.aimX + input.move * 340 * dt));
      if (!input.held) g.armed = true;   // the press that opened this phase must lift first
      if (input.held && g.armed) {
        g.charging = true;
        g.charge = Math.min(1, g.charge + dt * 0.85);
      } else if (g.charging) {
        g.charging = false;
        beginCast(g);
        g.charge = 0;
      }
      g.rodBend = g.charging ? g.charge * 0.7 : Math.max(0, g.rodBend - dt * 3);
      break;
    }
    case 'cast': {
      const k = Math.min(1, g.phaseT / 0.75);
      g.bobber.x = g.castFrom.x + (g.castTo.x - g.castFrom.x) * k;
      g.bobber.y = g.castFrom.y + (g.castTo.y - g.castFrom.y) * k
                   - Math.sin(k * Math.PI) * 190;
      if (k >= 1) landBobber(g);
      break;
    }
    case 'wait': {
      const t = g.phaseT;
      g.bobber.dip = 0;
      for (const n of g.nibbles) {
        const d = Math.abs(t - n);
        if (d < 0.16) g.bobber.dip = Math.max(g.bobber.dip, (1 - d / 0.16) * 0.45);
      }
      if (input.pressed) {
        if (g.bobber.dip > 0.12 && g.rng() < 0.6) {
          emit(g, 'scare');
          return endCast(g, 'Too eager — that was only a nibble. It spooked.');
        }
        toast(g, 'Not yet… watch the bobber.');
      }
      if (t >= g.biteAt) {
        setPhase(g, 'bite');
        g.biteWindow = 0.9;
        g.splash = 1;
        emit(g, 'bite');
      }
      break;
    }
    case 'bite': {
      g.bobber.dip = 1;
      if (input.pressed || input.held) return hookFish(g);
      if (g.phaseT > g.biteWindow) {
        emit(g, 'miss');
        return endCast(g, 'It spat the hook. Strike on the gold !');
      }
      break;
    }
    case 'fight':
      updateFight(g, dt, input);
      break;
    case 'catch':
      if (input.pressed && g.phaseT > 0.4) { g.fish = null; setPhase(g, 'aim'); }
      break;
    case 'shop':
      break;  // keys/clicks handled by main via buyGear/closeShop
  }
}

export function openShop(g) {
  if (g.phase === 'aim' || g.phase === 'catch') {
    g.shopReturn = g.phase;
    setPhase(g, 'shop');
  }
}
export function closeShop(g) { if (g.phase === 'shop') setPhase(g, g.shopReturn); }
