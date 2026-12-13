// render.js — all of Dawnwater's canvas art: a bright estuary that changes
// with the hour, a big angler on the jetty, fish that look like their
// species, and a HUD built to read at thumbnail size. No image files.

import { W, H, WATER_Y, SPOTS, TIMES, GEAR, surfaceY, spotAt, mulberry32 } from './world.js';
import { SPECIES, RARITY } from './species.js';

const PALETTES = [ // dawn, morning, midday, golden hour, dusk — always bright
  { sky: ['#7fc4e8', '#ffd9a0', '#ffb37a'], sun: '#fff3c4', sunY: 338, water: ['#2a9db0', '#0d6e82'], hill: '#2e7d74' },
  { sky: ['#6ec1ee', '#bfe8f7', '#e8f7ee'], sun: '#fffbe0', sunY: 190, water: ['#25a7b8', '#0b7285'], hill: '#35857a' },
  { sky: ['#4fb2ec', '#a5ddf5', '#dff6ef'], sun: '#ffffff', sunY: 120, water: ['#1fa8bc', '#096a7d'], hill: '#2f8a7c' },
  { sky: ['#7fb6e0', '#ffc98a', '#ff9e64'], sun: '#ffe9b0', sunY: 330, water: ['#2b93a8', '#0d6478'], hill: '#2c7568' },
  { sky: ['#8a7fd0', '#f2a7b8', '#ffb37a'], sun: '#ffd9a0', sunY: 372, water: ['#3a7fa5', '#155e78'], hill: '#2a5f66' },
];
const INK = '#123332', CREAM = '#fff8ea', GOLD = '#ffc93c', CORAL = '#e4572e';
const drops = (() => { const r = mulberry32(99); return Array.from({ length: 46 }, () => ({ a: r() * 6.28, d: 0.3 + r() * 0.9, s: 2 + r() * 4 })); })();

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, str, x, y, size, color = CREAM, align = 'center', weight = 800, font = 'system-ui, sans-serif') {
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 9); c.strokeStyle = 'rgba(18,51,50,0.55)';
  c.strokeText(str, x, y); c.fillStyle = color; c.fillText(str, x, y);
}
function pill(c, x, y, w, h, fill = 'rgba(18,51,50,0.72)') {
  rr(c, x, y, w, h, h / 2); c.fillStyle = fill; c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,248,234,0.35)'; c.stroke();
}

// ---- scenery -------------------------------------------------------------
function drawSky(c, g, p) {
  const grad = c.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, p.sky[0]); grad.addColorStop(0.62, p.sky[1]); grad.addColorStop(1, p.sky[2]);
  c.fillStyle = grad; c.fillRect(0, 0, W, WATER_Y);
  // sun + halo, right of centre so the rod arc can lead to it
  const sx = 905, sy = p.sunY;
  const halo = c.createRadialGradient(sx, sy, 10, sx, sy, 240);
  halo.addColorStop(0, 'rgba(255,243,196,0.85)'); halo.addColorStop(1, 'rgba(255,243,196,0)');
  c.fillStyle = halo; c.fillRect(sx - 240, sy - 240, 480, 480);
  c.beginPath(); c.arc(sx, sy, 52, 0, 6.29); c.fillStyle = p.sun; c.fill();
  // clouds drifting
  c.fillStyle = 'rgba(255,252,245,0.92)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * (6 + i * 2)) % 1420) - 70, cy = 56 + (i % 3) * 52, s = 0.8 + (i % 3) * 0.35;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      c.beginPath(); c.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, 6.29); c.fill();
    }
  }
  // birds
  c.strokeStyle = 'rgba(18,51,50,0.7)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 240 + i * 150 + Math.sin(g.t * 0.4 + i) * 18, by = 92 + (i % 3) * 34 + Math.cos(g.t * 0.9 + i * 2) * 5;
    const flap = Math.sin(g.t * 6 + i * 1.7) * 6;
    c.beginPath(); c.moveTo(bx - 13, by + flap); c.quadraticCurveTo(bx - 4, by - 5, bx, by);
    c.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); c.stroke();
  }
  // far mangrove shore
  c.fillStyle = p.hill;
  c.beginPath(); c.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) c.lineTo(x, WATER_Y - 26 - Math.abs(Math.sin(x * 0.011 + 2)) * 44 - Math.sin(x * 0.05) * 6);
  c.lineTo(W, WATER_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,248,234,0.16)';
  for (let x = 30; x < W; x += 90) { c.beginPath(); c.ellipse(x, WATER_Y - 40 - Math.abs(Math.sin(x * 0.011 + 2)) * 36, 30, 12, 0, 0, 6.29); c.fill(); }
}

function drawWater(c, g, p) {
  const grad = c.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, p.water[0]); grad.addColorStop(1, p.water[1]);
  c.fillStyle = grad; c.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const r = mulberry32(7);
  c.fillStyle = 'rgba(255,240,190,0.5)';
  for (let i = 0; i < 90; i++) {
    const y = WATER_Y + 12 + r() * 250, spread = 26 + (y - WATER_Y) * 0.55;
    const x = 905 + (r() - 0.5) * 2 * spread + Math.sin(g.t * 2 + i) * 4;
    c.fillRect(x, y, 10 + r() * 26, 3);
  }
  // rolling wave strokes
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 34 + row * 38;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 173 + row * 61 + g.t * (14 + row * 5)) % 1360) - 40;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 6, x + 44, y); c.stroke();
    }
  }
  // spot zone tints + signs, so where you cast is a readable choice
  const labels = ['REEDS', 'JETTY', 'DEEP'];
  SPOTS.forEach((s, i) => {
    const active = (g.phase === 'aim' && spotAt(g.aimX) === i);
    c.fillStyle = active ? 'rgba(255,201,60,0.20)' : 'rgba(255,255,255,0.05)';
    c.fillRect(s.x0, WATER_Y + 52, s.x1 - s.x0, H - WATER_Y - 52);
    const px = (s.x0 + s.x1) / 2, py = WATER_Y + 66;
    c.fillStyle = '#6b4423'; c.fillRect(px - 4, py, 8, 44);
    rr(c, px - 52, py - 30, 104, 34, 6); c.fillStyle = active ? GOLD : '#8a5a30'; c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(18,51,50,0.5)'; c.stroke();
    text(c, labels[i], px, py - 12, 19, active ? INK : CREAM);
  });
  // fish shadows cruising under the surface
  for (const s of g.shadows) {
    c.save(); c.translate(s.x, s.y); c.scale(s.vx >= 0 ? 1 : -1, 1);
    c.fillStyle = 'rgba(8,60,72,0.5)';
    const wig = Math.sin(s.ph * 3) * 5;
    c.beginPath(); c.ellipse(0, 0, 34 * s.s, 11 * s.s, 0, 0, 6.29); c.fill();
    c.beginPath(); c.moveTo(-30 * s.s, 0); c.lineTo(-50 * s.s, -13 * s.s + wig);
    c.lineTo(-50 * s.s, 13 * s.s + wig); c.closePath(); c.fill();
    c.restore();
  }
}

function drawJetty(c, g) {
  // posts into the water
  c.fillStyle = '#5d3d20';
  for (const x of [40, 170, 300, 392]) c.fillRect(x, 548, 20, 130);
  // plank deck, slight perspective
  for (let i = 0; i < 7; i++) {
    const y = 540 + i * 17;
    c.fillStyle = i % 2 ? '#9a6a3b' : '#a97744';
    c.beginPath(); c.moveTo(-10, y); c.lineTo(430 - i * 9, y + 4); c.lineTo(424 - i * 9, y + 19); c.lineTo(-10, y + 16); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(70,42,18,0.55)'; c.lineWidth = 2; c.stroke();
  }
  // creel basket + bucket of bait at the angler's feet
  c.fillStyle = '#c9974f';
  c.beginPath(); c.moveTo(52, 560); c.lineTo(122, 560); c.lineTo(112, 622); c.lineTo(62, 622); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,58,24,0.7)'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(56, 574 + i * 13); c.lineTo(118, 574 + i * 13); c.stroke(); }
  c.beginPath(); c.arc(87, 560, 34, Math.PI, 0); c.stroke();
  c.fillStyle = '#d9534f'; c.beginPath(); c.moveTo(318, 588); c.lineTo(368, 588); c.lineTo(360, 640); c.lineTo(326, 640); c.closePath(); c.fill();
  c.fillStyle = '#f2d5a0'; c.beginPath(); c.ellipse(343, 588, 25, 7, 0, 0, 6.29); c.fill();
  // reeds framing both edges, swaying
  for (const baseX of [6, 30, 54, 1216, 1244, 1270]) {
    for (let i = 0; i < 4; i++) {
      const x = baseX + i * 7, sway = Math.sin(g.t * 1.3 + x) * 7, hgt = 120 + (i % 3) * 34;
      c.strokeStyle = i % 2 ? '#2e7d5b' : '#3d9970'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); c.stroke();
      c.fillStyle = '#7a4a21'; c.beginPath(); c.ellipse(x + sway, H - hgt - 12, 6, 17, sway * 0.02, 0, 6.29); c.fill();
    }
  }
}

// ---- creatures -----------------------------------------------------------
// One fish painter for every species: silhouette mode for the collection
// strip, full colour with its pattern for leaps and the catch portrait.
export function drawFish(c, sp, x, y, len, angle = 0, opts = {}) {
  const { silhouette = false, flip = false, wiggle = 0 } = opts;
  const hgt = len * sp.tall;
  const body = silhouette ? '#14424d' : sp.body;
  const belly = silhouette ? '#14424d' : sp.belly;
  const fin = silhouette ? '#0e333d' : sp.fin;
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(flip ? -1 : 1, 1);
  // forked tail, wagging
  const wag = Math.sin(wiggle) * len * 0.06;
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-len * 0.36, 0);
  c.quadraticCurveTo(-len * 0.58, -hgt * 0.72 + wag, -len * 0.62, -hgt * 0.78 + wag);
  c.quadraticCurveTo(-len * 0.5, wag * 0.5, -len * 0.62, hgt * 0.78 + wag);
  c.quadraticCurveTo(-len * 0.58, hgt * 0.72 + wag, -len * 0.36, 0);
  c.closePath(); c.fill();
  // dorsal fin
  c.beginPath();
  c.moveTo(-len * 0.18, -hgt * 0.42);
  c.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.22, -hgt * 0.4);
  c.quadraticCurveTo(0, -hgt * 0.28, -len * 0.18, -hgt * 0.42);
  c.closePath(); c.fill();
  // body
  const bodyPath = () => {
    c.beginPath();
    c.moveTo(len * 0.5, 0);
    c.quadraticCurveTo(len * 0.34, -hgt * 0.62, -len * 0.05, -hgt * 0.52);
    c.quadraticCurveTo(-len * 0.42, -hgt * 0.34, -len * 0.44, 0);
    c.quadraticCurveTo(-len * 0.42, hgt * 0.34, -len * 0.05, hgt * 0.52);
    c.quadraticCurveTo(len * 0.34, hgt * 0.62, len * 0.5, 0);
    c.closePath();
  };
  bodyPath(); c.fillStyle = body; c.fill();
  c.save(); bodyPath(); c.clip();
  c.fillStyle = belly; c.beginPath(); c.ellipse(len * 0.02, hgt * 0.52, len * 0.46, hgt * 0.42, 0, 0, 6.29); c.fill();
  if (!silhouette) {
    if (sp.pattern === 'stripe') {
      c.fillStyle = fin; c.fillRect(-len * 0.44, -hgt * 0.1, len * 0.9, hgt * 0.2);
    } else if (sp.pattern === 'bars') {
      c.fillStyle = 'rgba(24,60,34,0.55)';
      for (let i = 0; i < 5; i++) c.fillRect(-len * 0.32 + i * len * 0.15, -hgt * 0.55, len * 0.07, hgt * 1.1);
    } else if (sp.pattern === 'spots' || sp.pattern === 'scales') {
      c.fillStyle = sp.pattern === 'spots' ? 'rgba(230,240,190,0.8)' : 'rgba(255,225,190,0.65)';
      const r = mulberry32(sp.id.length * 31 + 5);
      for (let i = 0; i < 26; i++) {
        c.beginPath(); c.arc((r() - 0.42) * len * 0.85, (r() - 0.5) * hgt * 0.8, len * 0.022 + r() * len * 0.02, 0, 6.29); c.fill();
      }
    } else if (sp.pattern === 'patch') {
      c.fillStyle = '#e4572e';
      for (const [px, py, pr] of [[0.18, -0.18, 0.16], [-0.16, 0.1, 0.13], [0.34, 0.16, 0.1]]) {
        c.beginPath(); c.ellipse(px * len, py * hgt * 2, pr * len, pr * hgt * 1.6, 0.4, 0, 6.29); c.fill();
      }
    } else if (sp.pattern === 'glow') {
      c.fillStyle = '#aef2d8';
      for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-len * 0.36 + i * len * 0.12, hgt * 0.18, len * 0.028, 0, 6.29); c.fill(); }
    } else if (sp.pattern === 'plates') {
      c.strokeStyle = 'rgba(140,90,8,0.65)'; c.lineWidth = Math.max(2, len * 0.012);
      for (let i = 0; i < 6; i++) {
        c.beginPath(); c.arc(-len * 0.3 + i * len * 0.13, 0, hgt * 0.5, -1.2, 1.2); c.stroke();
      }
      c.fillStyle = '#fff3c4';
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-len * 0.3 + i * len * 0.13, -hgt * 0.34, len * 0.03, 0, 6.29); c.fill(); }
    }
  }
  c.restore();
  bodyPath(); c.strokeStyle = 'rgba(18,51,50,0.35)'; c.lineWidth = Math.max(2, len * 0.01); c.stroke();
  // pectoral fin + gill curve
  c.fillStyle = fin;
  c.beginPath(); c.moveTo(len * 0.16, hgt * 0.12);
  c.quadraticCurveTo(len * 0.02, hgt * 0.62, -len * 0.1, hgt * 0.5);
  c.quadraticCurveTo(len * 0.04, hgt * 0.2, len * 0.16, hgt * 0.12); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(18,51,50,0.4)'; c.lineWidth = Math.max(2, len * 0.012);
  c.beginPath(); c.arc(len * 0.2, 0, hgt * 0.44, -1.1, 1.1); c.stroke();
  // jaw (pike / sturgeon get teeth)
  if (sp.jaw && !silhouette) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const tx = len * (0.34 + i * 0.032);
      c.beginPath(); c.moveTo(tx, hgt * 0.1); c.lineTo(tx + len * 0.014, hgt * 0.26); c.lineTo(tx + len * 0.028, hgt * 0.1); c.closePath(); c.fill();
    }
  }
  c.strokeStyle = 'rgba(18,51,50,0.65)'; c.lineWidth = Math.max(2, len * 0.014); c.lineCap = 'round';
  c.beginPath(); c.moveTo(len * 0.5, hgt * 0.04); c.quadraticCurveTo(len * 0.4, hgt * 0.14, len * 0.33, hgt * 0.1); c.stroke();
  // eye
  c.beginPath(); c.arc(len * 0.34, -hgt * 0.18, Math.max(3, len * 0.045), 0, 6.29);
  c.fillStyle = silhouette ? '#0e333d' : '#ffffff'; c.fill();
  c.beginPath(); c.arc(len * 0.355, -hgt * 0.18, Math.max(2, len * 0.026), 0, 6.29);
  c.fillStyle = '#123332'; c.fill();
  c.restore();
}

// The angler: large on the left third, coral coat against teal water.
// Returns the rod tip so the line can be strung from it.
function drawAngler(c, g) {
  const lean = g.phase === 'fight' ? -g.rodBend * 0.1 : g.charging ? 0.06 : 0;
  c.save(); c.translate(205, 556); c.rotate(lean);
  // waders + boots
  c.fillStyle = '#1d5c63';
  c.beginPath(); c.moveTo(-34, -118); c.lineTo(-8, -118); c.lineTo(-12, -14); c.lineTo(-38, -14); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(6, -118); c.lineTo(34, -118); c.lineTo(46, -14); c.lineTo(16, -14); c.closePath(); c.fill();
  c.fillStyle = '#3a2a18';
  rr(c, -46, -20, 42, 20, 6); c.fill(); rr(c, 10, -20, 48, 20, 6); c.fill();
  // coral coat, belly and all
  const coat = c.createLinearGradient(0, -260, 0, -100);
  coat.addColorStop(0, '#f0713f'); coat.addColorStop(1, CORAL);
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-52, -108); c.quadraticCurveTo(-66, -200, -44, -252);
  c.quadraticCurveTo(0, -272, 46, -252); c.quadraticCurveTo(68, -196, 54, -108);
  c.quadraticCurveTo(0, -92, -52, -108); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,40,14,0.5)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(2, -258); c.lineTo(2, -104); c.stroke();
  c.fillStyle = '#ffd9a0'; rr(c, -44, -168, 34, 26, 5); c.fill();   // pocket
  // head, beard, straw hat
  c.fillStyle = '#c98a5e'; c.beginPath(); c.arc(4, -288, 34, 0, 6.29); c.fill();
  c.fillStyle = '#f4efe2';
  c.beginPath(); c.moveTo(-28, -282); c.quadraticCurveTo(-30, -226, 4, -204);
  c.quadraticCurveTo(38, -226, 36, -282); c.quadraticCurveTo(20, -262, 4, -262);
  c.quadraticCurveTo(-14, -262, -28, -282); c.closePath(); c.fill();
  c.fillStyle = '#123332'; c.beginPath(); c.arc(18, -294, 4.5, 0, 6.29); c.fill();
  c.strokeStyle = '#8a5a3b'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(16, -278, 9, 0.3, 2.2); c.stroke();          // grin
  c.fillStyle = '#e8c26a';
  c.beginPath(); c.ellipse(2, -316, 62, 15, -0.06, 0, 6.29); c.fill();
  c.beginPath(); c.moveTo(-34, -316); c.quadraticCurveTo(0, -362, 38, -316); c.closePath(); c.fill();
  c.fillStyle = '#1d7a6e'; c.fillRect(-36, -326, 74, 11);          // hat band
  // arms reaching to the rod grip
  c.strokeStyle = CORAL; c.lineWidth = 27; c.lineCap = 'round';
  c.beginPath(); c.moveTo(38, -238); c.quadraticCurveTo(88, -216, 116, -178); c.stroke();
  c.beginPath(); c.moveTo(-40, -232); c.quadraticCurveTo(30, -196, 84, -158); c.stroke();
  c.fillStyle = '#c98a5e';
  c.beginPath(); c.arc(118, -176, 14, 0, 6.29); c.fill();
  c.beginPath(); c.arc(86, -156, 13, 0, 6.29); c.fill();
  c.restore();

  // rod: grip at the hands, tip high right; bend grows with tension/charge
  const grip = { x: 322, y: 382 };
  const bend = g.rodBend;
  const tip = { x: 596 - bend * 66, y: 196 + bend * 96 };
  const ctrl = { x: 470, y: 232 + bend * 118 };
  c.strokeStyle = '#5d3d20'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(288, 402); c.lineTo(grip.x, grip.y); c.stroke();
  c.strokeStyle = '#7a4a21'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(grip.x, grip.y); c.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); c.stroke();
  // reel
  c.beginPath(); c.arc(318, 404, 17, 0, 6.29); c.fillStyle = '#c8ccd2'; c.fill();
  c.lineWidth = 3; c.strokeStyle = '#5a6068'; c.stroke();
  c.beginPath(); c.arc(318, 404, 7, 0, 6.29); c.fillStyle = GOLD; c.fill();
  return tip;
}

function drawLine(c, tip, to, taut) {
  c.strokeStyle = 'rgba(255,252,240,0.92)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  if (taut) c.lineTo(to.x, to.y);
  else c.quadraticCurveTo((tip.x + to.x) / 2, Math.max(tip.y, to.y) + 46, to.x, to.y);
  c.stroke();
}

function drawBobber(c, g) {
  const { x, y, dip } = g.bobber;
  const by = y + dip * 17 + Math.sin(g.t * 2.4) * 2.5;
  // expanding ripple rings
  for (let i = 0; i < 3; i++) {
    const k = ((g.t * 0.55 + i / 3) % 1);
    c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y + 6, 16 + k * 62, (16 + k * 62) * 0.3, 0, 0, 6.29); c.stroke();
  }
  c.strokeStyle = '#8a5a30'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, by - 26); c.lineTo(x, by + 4); c.stroke();
  c.beginPath(); c.arc(x, by, 15, 0, 6.29); c.fillStyle = '#ffffff'; c.fill();
  c.beginPath(); c.arc(x, by, 15, Math.PI, 0); c.fillStyle = '#e23b3b'; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = 'rgba(18,51,50,0.45)';
  c.beginPath(); c.arc(x, by, 15, 0, 6.29); c.stroke();
  return { x, y: by - 24 };
}

function splashAt(c, x, y, strength, t) {
  if (strength <= 0) return;
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const d of drops) {
    const k = 1 - strength;
    const px = x + Math.cos(d.a) * d.d * 120 * (0.4+k);
    const py = y - Math.abs(Math.sin(d.a)) * 46 * strength + k * k * 30;
    c.beginPath(); c.arc(px, py, d.s * (0.35 + strength * 0.45), 0, 6.29); c.fill();
  }
  c.strokeStyle = `rgba(255,255,255,${0.7 * strength})`; c.lineWidth = 4;
  c.beginPath(); c.ellipse(x, y + 4, 30 + (1 - strength) * 66, 10 + (1 - strength) * 20, 0, 0, 6.29); c.stroke();
}

// ---- HUD -----------------------------------------------------------------
function drawHUD(c, g) {
  if (g.phase === 'title') return;
  pill(c, 22, 20, 196, 52);
  c.beginPath(); c.arc(52, 46, 15, 0, 6.29); c.fillStyle = GOLD; c.fill();
  text(c, '¢', 52, 47, 21, INK);
  text(c, `${g.coins}`, 76, 47, 30, CREAM, 'left');
  pill(c, 232, 20, 216, 52);
  text(c, `🐟 × ${g.caught}`, 340, 47, 29);
  pill(c, 462, 20, 356, 52);
  text(c, `Day ${g.day} · ${TIMES[g.timeIdx]}`, 640, 47, 29);
  const found = SPECIES.filter((s) => g.collection[s.id] > 0).length;
  pill(c, 1032, 20, 226, 52);
  text(c, `Log ${found}/${SPECIES.length}`, 1145, 47, 29);
}

function prompt(c, str, y = 668) {
  const w = Math.min(980, 44 + str.length * 15.5);
  pill(c, (W - w) / 2, y - 27, w, 54, 'rgba(18,51,50,0.82)');
  text(c, str, W / 2, y + 1, 27);
}

function drawCharge(c, g) {
  const x = 390, y = 626, w = 500, h = 40;
  pill(c, x - 14, y - 44, w + 28, 104, 'rgba(18,51,50,0.82)');
  text(c, 'CAST POWER — release in the green!', W / 2, y - 22, 24);
  rr(c, x, y, w, h, 12); c.fillStyle = '#e8e3d8'; c.fill();
  const sweet = 0.62, band = 0.16 + g.gear.rod * 0.05;
  c.fillStyle = '#3fae6a'; c.fillRect(x + (sweet - band) * w, y, band * 2 * w, h);
  c.fillStyle = CORAL; c.fillRect(x, y, g.charge * w, h);
  rr(c, x, y, w, h, 12); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
}

function drawGauge(c, g) {
  const f = g.fish;
  const x = 330, y = 622, w = 620, h = 52;
  pill(c, x - 18, y - 66, w + 36, 152, 'rgba(18,51,50,0.85)');
  text(c, `TENSION`, x + 4, y - 40, 25, CREAM, 'left');
  text(c, `${f.species.name} · ${Math.max(0, f.distM).toFixed(1)} m out`, x + w - 4, y - 40, 25, GOLD, 'right');
  // zones: green / yellow / red, needle + fill readable at a glance
  const zones = [[0, 0.55, '#3fae6a'], [0.55, 0.8, '#f2c531'], [0.8, 1, '#e23b3b']];
  for (const [a, b, col] of zones) { c.fillStyle = col; c.fillRect(x + a * w, y, (b - a) * w, h); }
  const t01 = Math.min(1, f.tension);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, t01 * w, h);
  rr(c, x, y, w, h, 12); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  const nx = x + t01 * w;
  c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.moveTo(nx, y - 14); c.lineTo(nx - 13, y - 34); c.lineTo(nx + 13, y - 34); c.closePath();
  c.fill(); c.stroke();
  c.fillRect(nx - 3, y, 6, h);
  const hint = f.tension > 0.8 ? '⚠ RELEASE! The line is about to snap!'
    : f.behaviour === 'charge' ? 'It charges you — REEL or the hook shakes free!'
    : f.behaviour === 'sprint' ? 'SPRINT! Ease off, let it run…'
    : f.behaviour === 'shake' ? 'Head-shake! Short, careful reels…'
    : 'HOLD to reel — release to vent tension';
  text(c, hint, W / 2, y + h + 26, 26, f.tension > 0.8 ? '#ff8a7a' : CREAM);
}

function drawCatchCard(c, g) {
  const lc = g.lastCatch; if (!lc) return;
  const rar = RARITY[lc.species.rarity];
  // dim the estuary a touch so the card owns the frame
  c.fillStyle = 'rgba(10,40,48,0.26)'; c.fillRect(0, 0, W, H);
  const x = 470, y = 96, w = 660, h = 470;
  rr(c, x, y, w, h, 26); c.fillStyle = CREAM; c.fill();
  c.lineWidth = 6; c.strokeStyle = rar.color; c.stroke();
  // rarity banner
  rr(c, x, y, w, 64, 26); c.fillStyle = rar.color; c.fill();
  c.fillRect(x, y + 38, w, 26);
  text(c, lc.isNew ? `★ NEW SPECIES · ${rar.label} ★` : rar.label, x + w / 2, y + 33, 34, INK);
  // portrait in a sunburst pool
  const cx = x + w / 2, cy = y + 196;
  const burst = c.createRadialGradient(cx, cy, 20, cx, cy, 240);
  burst.addColorStop(0, '#bfeaf2'); burst.addColorStop(1, '#5fb8c9');
  rr(c, x + 36, y + 84, w - 72, 224, 20); c.fillStyle = burst; c.fill();
  c.save(); rr(c, x + 36, y + 84, w - 72, 224, 20); c.clip();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    c.beginPath(); c.ellipse(cx, cy + 92, 60 + i * 34, 16 + i * 10, 0, 0, 6.29); c.stroke();
  }
  const bob = Math.sin(g.t * 2.2) * 7;
  drawFish(c, lc.species, cx, cy + bob, Math.min(545, 185 / lc.species.tall) * (0.72 + lc.species.len * 0.18), Math.sin(g.t * 2.2) * 0.05,
           { wiggle: g.t * 7 });
  c.restore();
  text(c, lc.species.name, cx, y + 352, 52, INK);
  text(c, `${lc.kg.toFixed(2)} kg   ·   +${lc.coins} coins`, cx, y + 406, 36, '#0d6e82');
  text(c, 'SPACE / click — cast again      B — tackle shop', cx, y + 448, 23, '#5a6b68', 'center', 700);

  // day ledger + collection strip, bottom-left: what the day was worth
  const lx = 36, ly = 372, lw = 398, lh = 318;
  rr(c, lx, ly, lw, lh, 22); c.fillStyle = 'rgba(18,51,50,0.9)'; c.fill();
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,201,60,0.65)'; c.stroke();
  text(c, '📖 DAY LEDGER', lx + lw / 2, ly + 36, 30, GOLD);
  text(c, `Caught ${g.caught}  ·  ${g.totalKg.toFixed(1)} kg  ·  ${g.coins} coins`, lx + lw / 2, ly + 78, 22);
  text(c, g.best ? `Best: ${g.best.name} ${g.best.kg.toFixed(2)} kg` : 'Best: —', lx + lw / 2, ly + 112, 24, '#bfe8d8');
  // collection: colour for caught, dark silhouette for still-missing
  SPECIES.forEach((sp, i) => {
    const px = lx + 56 + (i % 4) * 96, py = ly + 168 + Math.floor(i / 4) * 78;
    const got = g.collection[sp.id] > 0;
    drawFish(c, sp, px, py, 66 * sp.len, 0, { silhouette: !got });
    text(c, got ? `×${g.collection[sp.id]}` : '?', px, py + 30, 20, got ? GOLD : '#7fa8a0');
  });
  text(c, `Rod ${'●'.repeat(g.gear.rod)}${'○'.repeat(3 - g.gear.rod)}  Line ${'●'.repeat(g.gear.line)}${'○'.repeat(3 - g.gear.line)}  Lure ${'●'.repeat(g.gear.lure)}${'○'.repeat(3 - g.gear.lure)} — B for shop`,
       lx + lw / 2, ly + lh - 24, 19, '#bfe8d8');
}

function drawShop(c, g) {
  c.fillStyle = 'rgba(10,40,48,0.5)'; c.fillRect(0, 0, W, H);
  const x = 290, y = 120, w = 700, h = 470;
  rr(c, x, y, w, h, 26); c.fillStyle = CREAM; c.fill();
  c.lineWidth = 6; c.strokeStyle = '#8a5a30'; c.stroke();
  text(c, '🎣 TACKLE SHOP', x + w / 2, y + 52, 44, INK);
  text(c, `You have ${g.coins} coins — press 1 · 2 · 3 to buy, B to leave`, x + w / 2, y + 96, 24, '#5a6b68', 'center', 700);
  GEAR.forEach((gear, i) => {
    const ry = y + 140 + i * 104, lvl = g.gear[gear.id];
    rr(c, x + 36, ry, w - 72, 88, 16);
    c.fillStyle = i % 2 ? '#f3e8cf' : '#eaf3ec'; c.fill();
    text(c, `${i + 1}`, x + 76, ry + 44, 40, CORAL);
    text(c, gear.name, x + 116, ry + 30, 32, INK, 'left');
    text(c, gear.blurb, x + 116, ry + 62, 21, '#5a6b68', 'left', 600);
    text(c, '●'.repeat(lvl) + '○'.repeat(3 - lvl), x + w - 210, ry + 44, 30, '#0d6e82');
    if (lvl >= 3) text(c, 'MAX', x + w - 104, ry + 44, 30, '#3fae6a');
    else {
      const price = gear.prices[lvl];
      pill(c, x + w - 168, ry + 20, 124, 48, g.coins >= price ? GOLD : '#c9c2b2');
      text(c, `${price} ¢`, x + w - 106, ry + 45, 28, INK);
    }
  });
}

function drawTitle(c, g) {
  // giant gilded sturgeon leaping to meet the line — the cover moment
  const sturgeon = SPECIES[SPECIES.length - 1];
  const leapK = 0.5 + Math.sin(g.t * 1.1) * 0.5;
  const fx = 920, fy = 470 - leapK * 190;
  splashAt(c, fx - 60, 560, 0.75, g.t);
  drawFish(c, sturgeon, fx, fy, 470, -0.42 + leapK * 0.2, { flip: true, wiggle: g.t * 6 });
  // sparkles off the gold scales
  c.fillStyle = GOLD;
  for (let i = 0; i < 14; i++) {
    const sx = fx - 190 + ((i * 67 + g.t * 90) % 380), sy = fy - 70 + ((i * 41) % 130);
    const s = 3 + Math.abs(Math.sin(g.t * 4 + i)) * 5;
    c.beginPath();
    c.moveTo(sx, sy - s * 2); c.lineTo(sx + s * 0.6, sy); c.lineTo(sx, sy + s * 2); c.lineTo(sx - s * 0.6, sy);
    c.closePath(); c.fill();
  }
  text(c, 'DAWNWATER', 640, 118, 118, CREAM, 'center', 900, 'Georgia, "Times New Roman", serif');
  text(c, '— the estuary ledger —', 640, 188, 36, GOLD, 'center', 700, 'Georgia, serif');
  prompt(c, 'HOLD to charge a cast · release in the green · strike on the gold !', 640);
  text(c, 'SPACE or click to begin  ·  mouse / ← → aim  ·  B shop  ·  M mute', 640, 690, 23, CREAM);
  return { x: fx - 215, y: fy + 26 };   // the hero fish's mouth, for the line
}

// ---- frame ---------------------------------------------------------------
export function render(c, g) {
  const p = PALETTES[g.timeIdx];
  drawSky(c, g, p);
  drawWater(c, g, p);
  drawJetty(c, g);

  // aim ring on the water
  if (g.phase === 'aim') {
    const y = surfaceY(g.aimX), spot = SPOTS[spotAt(g.aimX)];
    const pulse = 1 + Math.sin(g.t * 5) * 0.08;
    c.strokeStyle = GOLD; c.lineWidth = 5;
    c.beginPath(); c.ellipse(g.aimX, y + 8, 62 * pulse, 19 * pulse, 0, 0, 6.29); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(g.aimX, y + 8, 34 * pulse, 11 * pulse, 0, 0, 6.29); c.stroke();
    pill(c, g.aimX - 150, y - 92, 300, 48, 'rgba(18,51,50,0.85)');
    text(c, `${spot.name} · ${spot.depth}`, g.aimX, y - 67, 25);
  }

  const tip = drawAngler(c, g);

  if (g.phase === 'title') {
    const mouth = drawTitle(c, g);
    drawLine(c, tip, mouth, true);
  } else if (g.phase === 'cast') {
    drawLine(c, tip, g.bobber, false);
    drawBobber(c, g);
  } else if (g.phase === 'wait' || g.phase === 'bite') {
    const top = drawBobber(c, g);
    drawLine(c, tip, top, g.phase === 'bite');
    splashAt(c, g.bobber.x, g.bobber.y + 8, g.splash, g.t);
    if (g.phase === 'bite') {
      // the gold ! — the one accent that means STRIKE
      const bounce = Math.abs(Math.sin(g.t * 14)) * 16;
      c.beginPath(); c.arc(g.bobber.x, g.bobber.y - 118 - bounce, 40, 0, 6.29);
      c.fillStyle = GOLD; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
      text(c, '!', g.bobber.x, g.bobber.y - 114 - bounce, 62, INK);
      prompt(c, 'STRIKE!  Press SPACE / click NOW!');
    } else if (g.bobber.dip > 0.12) {
      prompt(c, '…a nibble. Patience — wait for the gold !');
    } else {
      prompt(c, `Watching the ${SPOTS[g.fish.spot].name}… wait for the gold !`);
    }
  } else if (g.phase === 'fight') {
    const f = g.fish;
    const fx = 430 + Math.max(0, f.distM) * 40;
    const fy = surfaceY(fx) - Math.sin(Math.min(1, 1 - f.leap) * Math.PI) * (f.leap > 0 ? 150 : 0) - 6;
    const angle = f.leap > 0 ? -0.5 + (1 - f.leap) * 0.9 : Math.sin(g.t * 3) * 0.06;
    splashAt(c, fx, surfaceY(fx) + 10, Math.max(g.splash, f.leap * 0.9), g.t);
    const len = 178 * f.species.len + f.kg * 10;
    drawFish(c, f.species, fx, fy, len, angle, { flip: true, wiggle: g.t * 11 });
    drawLine(c, tip, { x: fx - len * 0.48, y: fy + 6 }, true);
    const label = { sprint: '💨 SPRINT!', shake: '〰 HEAD-SHAKE', charge: '➤ CHARGING YOU!', calm: '· calm ·' }[f.behaviour];
    pill(c, fx - 118, fy - 118, 236, 46, f.behaviour === 'calm' ? 'rgba(18,51,50,0.6)' : 'rgba(228,87,46,0.92)');
    text(c, label, fx, fy - 94, 25);
    drawGauge(c, g);
  } else if (g.phase === 'aim') {
    drawLine(c, tip, { x: tip.x + 26, y: tip.y + 74 }, false);   // lure dangling
    c.beginPath(); c.arc(tip.x + 26, tip.y + 82, 9, 0, 6.29); c.fillStyle = CORAL; c.fill();
    if (g.charging) drawCharge(c, g);
    else prompt(c, 'Aim with mouse / ← →  ·  HOLD SPACE or mouse to charge the cast  ·  B shop');
  }

  drawHUD(c, g);
  if (g.phase === 'catch') drawCatchCard(c, g);
  if (g.phase === 'shop') drawShop(c, g);
  if (g.toastT > 0 && g.phase !== 'catch') {
    pill(c, 340, 92, 600, 54, 'rgba(228,87,46,0.94)');
    text(c, g.toast, 640, 120, 27);
  }
}
