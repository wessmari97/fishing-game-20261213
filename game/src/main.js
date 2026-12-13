// main.js — input, frame loop, and the deterministic screenshot scenes
// (?shot=title|wait|fight|catch&seed=N) so the entry's screenshots are
// real renders of this exact code, posed at each beat of the loop.

import { createGame, update, openShop, closeShop, buyGear, surfaceY, W, H } from './world.js';
import { render } from './render.js';
import { SPECIES, coinValue } from './species.js';
import { playEvent, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000);
const shot = params.get('shot');
const g = createGame(seed);

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fit); fit();

// ---- input: keyboard and mouse drive the same hold/release verb ----------
const input = { held: false, pressed: false, aimX: null, move: 0 };
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') { input.held = true; input.pressed = true; e.preventDefault(); }
  if (e.code === 'KeyB') { g.phase === 'shop' ? closeShop(g) : openShop(g); }
  if (e.code === 'Escape') closeShop(g);
  if (e.code === 'KeyM') setMuted(!isMuted());
  if (g.phase === 'shop' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    buyGear(g, Number(e.code.slice(-1)) - 1);
  }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') input.held = false;
});
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointermove', (e) => { input.aimX = canvasPos(e).x; });
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e);
  input.aimX = p.x;
  if (g.phase === 'shop') {
    for (let i = 0; i < 3; i++) {
      const ry = 120 + 140 + i * 104;
      if (p.x > 326 && p.x < 954 && p.y > ry && p.y < ry + 88) buyGear(g, i);
    }
    return;
  }
  input.held = true; input.pressed = true;
});
addEventListener('pointerup', () => { input.held = false; });

// ---- screenshot scenes: pose the real state machine at each beat ---------
function poseShot(name) {
  g.coins = 214; g.caught = 9; g.totalKg = 18.6;
  g.best = { name: 'Brine Pike', kg: 3.84 };
  g.gear = { rod: 2, line: 1, lure: 2 };
  for (const id of ['minnow', 'perch', 'dace', 'mullet', 'eel', 'pike']) {
    g.collection[id] = 1 + (id.length % 3);
  }
  if (name === 'title') { g.phase = 'title'; g.t = 2.0; }
  if (name === 'wait') {
    g.phase = 'wait'; g.t = 3.1; g.phaseT = 2.2;
    g.bobber = { x: 872, y: surfaceY(872), dip: 0.42 };
    g.fish = { species: SPECIES[3], kg: 1.6, spot: 1, behaviour: 'calm', behT: 1,
               distM: 13, tension: 0, stamina: 1, leap: 0, slack: 0 };
    g.shadows[0].x = 800; g.shadows[0].y = surfaceY(872) + 30; g.shadows[0].s = 1.25;
    g.shadows[1].x = 1020; g.shadows[1].y = 586; g.shadows[1].s = 1.1;
  }
  if (name === 'fight') {
    g.phase = 'fight'; g.t = 5.4; g.rodBend = 0.88; g.splash = 0.8;
    g.fish = { species: SPECIES[5], kg: 3.84, spot: 2, behaviour: 'sprint', behT: 0.7,
               distM: 9.5, tension: 0.88, stamina: 0.8, leap: 0.55, slack: 0 };
  }
  if (name === 'catch') {
    g.phase = 'catch'; g.t = 1.0; g.phaseT = 1;
    const sp = SPECIES[7];
    g.lastCatch = { species: sp, kg: 7.42, coins: coinValue(sp, 7.42), isNew: true };
    g.collection.sturgeon = 1; g.caught = 10; g.totalKg = 26.0;
    g.best = { name: sp.name, kg: 7.42 };
  }
}

if (shot) {
  poseShot(shot);
  render(ctx, g);
  document.title = `Dawnwater shot: ${shot}`;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    input.move = (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0)
               + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
    update(g, dt, input);
    input.pressed = false;
    for (const ev of g.events.splice(0)) playEvent(ev);
    render(ctx, g);
    status.textContent = `${g.phase}, day ${g.day}, ${g.caught} caught, ${g.coins} coins`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
