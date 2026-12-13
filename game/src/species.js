// species.js — the estuary's fish: shapes, colours, rarity, where and when
// each one bites. Pure data plus the weighted catch roll; no DOM, no canvas.

// Rarity tiers: banner colour in the catch card, coin multiplier.
export const RARITY = {
  common:    { label: 'COMMON',    color: '#7fd4c1', coinMul: 1 },
  uncommon:  { label: 'UNCOMMON',  color: '#4db8e8', coinMul: 2.2 },
  rare:      { label: 'RARE',      color: '#c792ff', coinMul: 5 },
  legendary: { label: 'LEGENDARY', color: '#ffc93c', coinMul: 14 },
};

// spots: which casting grounds the fish favours (0 reeds, 1 jetty, 2 channel)
// times: bite windows by time-of-day index (0 dawn … 4 dusk)
// fight: strength 0..1 — how hard it pulls and how often it sprints
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', rarity: 'common', kg: [0.1, 0.4], fight: 0.15,
    spots: [3, 2, 0], times: [1, 1, 1, 1, 1],
    body: '#f2a65a', belly: '#ffe3c2', fin: '#d97b36', pattern: 'stripe', len: 0.55, tall: 0.32 },
  { id: 'perch', name: 'Reed Perch', rarity: 'common', kg: [0.4, 1.2], fight: 0.3,
    spots: [3, 1, 0], times: [1, 1, 1, 0.6, 0.4],
    body: '#5da85f', belly: '#e8f3c8', fin: '#3c7a44', pattern: 'bars', len: 0.75, tall: 0.46 },
  { id: 'dace', name: 'Copper Dace', rarity: 'common', kg: [0.3, 0.9], fight: 0.35,
    spots: [1, 3, 1], times: [0.7, 1, 1, 1, 0.7],
    body: '#c97b4a', belly: '#f7dcc0', fin: '#9c5527', pattern: 'scales', len: 0.8, tall: 0.34 },
  { id: 'mullet', name: 'Silver Mullet', rarity: 'uncommon', kg: [0.8, 2.4], fight: 0.5,
    spots: [0, 2, 3], times: [1, 1, 0.5, 1, 1],
    body: '#b9d6e2', belly: '#ffffff', fin: '#7fa8bc', pattern: 'stripe', len: 1.0, tall: 0.36 },
  { id: 'eel', name: 'Lantern Eel', rarity: 'uncommon', kg: [0.6, 1.8], fight: 0.55,
    spots: [2, 0, 2], times: [1, 0.3, 0.1, 0.6, 1.6],
    body: '#3f6d8e', belly: '#bfe8d8', fin: '#2a4d66', pattern: 'glow', len: 1.35, tall: 0.2 },
  { id: 'pike', name: 'Brine Pike', rarity: 'rare', kg: [1.5, 4.5], fight: 0.75,
    spots: [0, 1, 3], times: [1.2, 0.8, 0.4, 1, 1.2],
    body: '#4e7d5a', belly: '#e6efc9', fin: '#33543d', pattern: 'spots', len: 1.3, tall: 0.3, jaw: true },
  { id: 'koi', name: 'Moon Koi', rarity: 'rare', kg: [1.0, 3.0], fight: 0.65,
    spots: [2, 1, 0], times: [1.6, 0.4, 0.1, 0.8, 1.4],
    body: '#f6ead8', belly: '#ffffff', fin: '#e8b4a0', pattern: 'patch', len: 1.05, tall: 0.44 },
  { id: 'sturgeon', name: 'Gilded Sturgeon', rarity: 'legendary', kg: [4, 11], fight: 0.95,
    spots: [0, 0.4, 3], times: [1.8, 0.3, 0.05, 0.7, 1.5],
    body: '#e8a91c', belly: '#ffe9a8', fin: '#b97e0e', pattern: 'plates', len: 1.55, tall: 0.38, jaw: true },
];

// Weighted roll: spot affinity × time window × lure luck (rare tiers only).
export function rollSpecies(rng, spot, timeIdx, lureLevel) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.spots[spot] * s.times[timeIdx];
    if (s.rarity === 'rare') w *= 0.32 * (1 + lureLevel * 0.55);
    if (s.rarity === 'legendary') w *= 0.07 * (1 + lureLevel * 0.8);
    if (s.rarity === 'uncommon') w *= 0.75;
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.kg;
  // Skew small: a monster of its kind should feel earned.
  return Math.round((lo + (hi - lo) * Math.pow(rng(), 1.6)) * 100) / 100;
}

export function coinValue(species, kg) {
  return Math.max(1, Math.round(kg * 9 * RARITY[species.rarity].coinMul));
}
