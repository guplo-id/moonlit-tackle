// Game state and rules: days, tide clock, casting, the bite, the fight,
// the log, the shop and the order book. Rendering never mutates this.
import { SPECIES, SPOTS, BAITS, GEAR, GEAR_COST, ORDERS, FEATS, CASTS_PER_DAY, RARITY_RANK } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function newGame(seed = 7) {
  return {
    rng: makeRng(seed),
    mode: 'aim',            // aim | charging | flying | waiting | bite | fight | caught | shop | dayend | help
    day: 1,
    castsLeft: CASTS_PER_DAY,
    phase: 0,               // index into PHASES, advances every 3 casts
    castsThisPhase: 0,
    spot: 0,
    bait: 0,
    depth: 0,
    gear: { rod: 0, reel: 0, line: 0 },
    coins: 40,
    score: 0,
    best: Number(localStorage.getItem('moonlit-best') || 0),
    log: [],                // {species, kg, coins, phase, spot}
    dex: {},                // speciesId -> count
    feats: new Set(),
    order: ORDERS[0],
    orderProgress: 0,
    orderDone: false,
    aimX: 620, aimY: 330,
    power: 0,
    bobber: null,           // {x,y,vx,vy,landed,sink}
    fish: null,             // the hooked / approaching fish
    biteAt: 0, biteWindow: 0, nibbles: 0,
    fight: null,            // {dist, tension, stamina, pullDir, surge, lean}
    lastCatch: null,
    message: 'Aim with the mouse. Hold to charge, release to cast.',
    messageT: 0,
    time: 0,
    shake: 0,
    particles: [],
    popups: [],
    ambient: [],            // decorative fish shadows
    weather: 'clear',       // clear | breeze | rain (rain wakes surface fish)
    totalCasts: 0,
  };
}

export function phaseName(g) { return ['Dawn', 'Day', 'Dusk', 'Night'][g.phase]; }
export function baitDef(g) { return BAITS[g.bait]; }
export function spotDef(g) { return SPOTS[g.spot]; }

export function dayValue(g) {
  return g.log.filter(e => e.day === g.day).reduce((a, e) => a + e.coins, 0);
}
export function dayCount(g) {
  return g.log.filter(e => e.day === g.day).length;
}

// Which species can bite here, now, on this bait at this depth — weighted.
export function biteTable(g) {
  const rows = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(g.spot)) continue;
    if (!sp.phases.includes(g.phase)) continue;
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 16 : sp.rarity === 'rare' ? 6 : sp.rarity === 'legendary' ? 1.6 : 3;
    if (sp.depth === g.depth) w *= 3.2;
    else if (Math.abs(sp.depth - g.depth) === 1) w *= 0.55;
    else w *= 0.08;
    if (sp.bait === baitDef(g).id) w *= 2.6;
    else if (sp.bait !== 'any') w *= 0.35;
    if (g.weather === 'rain' && sp.depth === 0) w *= 1.7;
    if (g.weather === 'breeze' && sp.depth === 2) w *= 1.4;
    rows.push({ sp, w });
  }
  return rows;
}

export function pickSpecies(g) {
  const rows = biteTable(g);
  const total = rows.reduce((a, r) => a + r.w, 0);
  let roll = g.rng() * total;
  for (const r of rows) { roll -= r.w; if (roll <= 0) return r.sp; }
  return rows[rows.length - 1].sp;
}

export function startCast(g) {
  const bait = baitDef(g);
  if (g.coins < bait.cost) {
    g.message = `Not enough coins for ${bait.name} (${bait.cost}c). Pick Crumb (Z/X).`;
    return false;
  }
  g.coins -= bait.cost;
  g.castsLeft--;
  g.totalCasts++;
  g.feats.add('First cast');
  const reach = 0.72 + g.gear.rod * 0.12;
  const tx = 330 + (g.aimX - 330) * reach * (0.55 + g.power * 0.55);
  g.bobber = { x: 318, y: 196, tx: Math.min(760, Math.max(380, tx)), t: 0, landed: false, sink: 0 };
  g.mode = 'flying';
  g.fish = null;
  return true;
}

export function landBobber(g) {
  const b = g.bobber;
  b.landed = true;
  const sp = pickSpecies(g);
  g.fish = {
    sp, x: b.tx + (g.rng() < 0.5 ? -190 : 190), y: 350 + sp.depth * 62,
    approach: 0, kg: +(sp.size * (0.7 + g.rng() * 0.9)).toFixed(1),
  };
  g.biteAt = g.time + 1.6 + g.rng() * 3.2;
  g.nibbles = 0;
  g.mode = 'waiting';
  g.message = `${spotDef(g).name} · ${phaseName(g)} · ${['surface', 'mid-water', 'deep'][g.depth]} — watch the float…`;
}

// Returns 'perfect' | 'good' | 'early' | 'late'
export function hookAttempt(g) {
  if (g.mode !== 'bite') return 'early';
  const left = g.biteWindow - g.time;
  if (left < 0) return 'late';
  const total = 0.85;
  const frac = left / total;
  const quality = frac > 0.55 ? 'perfect' : 'good';
  const sp = g.fish.sp;
  g.fight = {
    dist: 62 + sp.size * 22,       // metres of line out
    tension: 0.35,
    stamina: 55 + sp.pull * 60,
    pullDir: g.rng() < 0.5 ? -1 : 1,
    pullT: 0,
    surge: 0, surgeT: 1.2 + g.rng() * 1.6,
    lean: 0,
    quality,
    fishX: g.bobber.tx, fishY: 350 + sp.depth * 62,
  };
  if (quality === 'perfect') { g.feats.add('Perfect hook'); g.fight.stamina *= 0.82; }
  g.mode = 'fight';
  g.message = quality === 'perfect'
    ? `PERFECT HOOK! ${sp.name} — hold to reel, lean A/D against its pull!`
    : `Hooked: ${sp.name}! Hold to reel — ease off when it surges red!`;
  return quality;
}

// One fight tick. input: {reeling, lean:-1|0|1}. Returns 'fighting'|'caught'|'snapped'|'escaped'
export function fightStep(g, dt, input) {
  const f = g.fight, sp = g.fish.sp;
  f.pullT -= dt;
  if (f.pullT <= 0) { f.pullDir = g.rng() < 0.5 ? -1 : 1; f.pullT = 1.4 + g.rng() * 1.8; }
  f.surgeT -= dt;
  if (f.surgeT <= 0 && f.surge <= 0) { f.surge = 0.9 + g.rng() * 0.7; f.surgeT = 2.2 + g.rng() * 2.2; }
  if (f.surge > 0) f.surge -= dt;

  const surging = f.surge > 0;
  const countered = input.lean === -f.pullDir;
  const reelPower = 7.5 + g.gear.reel * 2.2;
  const lineStrength = 1 + g.gear.line * 0.22;

  if (input.reeling) {
    f.dist -= reelPower * dt * (surging ? 0.25 : 1);
    f.tension += dt * (surging ? 0.85 : 0.34) * sp.pull / lineStrength;
    f.stamina -= dt * (surging ? 4 : 11);
  } else {
    f.dist += dt * (surging ? 6.5 * sp.pull : 1.1);
    f.tension -= dt * 0.55;
    f.stamina -= dt * 1.6;
  }
  if (countered) { f.tension -= dt * 0.30; f.stamina -= dt * 5; f.dist -= dt * 1.6; }
  else if (input.lean === f.pullDir) f.tension += dt * 0.22;

  f.tension = Math.max(0, Math.min(1.25, f.tension));
  f.fishX += (f.pullDir * (surging ? 46 : 20) * dt);
  f.fishX = Math.max(360, Math.min(780, f.fishX));
  f.fishY += Math.sin(g.time * 3.1) * 14 * dt + (surging ? -26 * dt : 4 * dt);
  f.fishY = Math.max(332, Math.min(560, f.fishY));

  if (f.tension >= 1.18) return 'snapped';
  if (f.dist > 118) return 'escaped';
  if (f.dist <= 4 || f.stamina <= 0) return 'caught';
  return 'fighting';
}

export function landCatch(g) {
  const sp = g.fish.sp;
  const kg = g.fish.kg;
  const perfectBonus = g.fight.quality === 'perfect' ? 1.25 : 1;
  const coins = Math.max(1, Math.round(sp.coins * (0.75 + kg / (sp.size * 2.4)) * perfectBonus));
  const entry = { species: sp, kg, coins, day: g.day, phase: g.phase, spot: g.spot, quality: g.fight.quality };
  g.log.push(entry);
  g.dex[sp.id] = (g.dex[sp.id] || 0) + 1;
  g.coins += coins;
  g.score += coins * 10 + (RARITY_RANK[sp.rarity] * 150);
  g.lastCatch = entry;
  if (g.log.length >= 10) g.feats.add('Ten in the log');
  if (RARITY_RANK[sp.rarity] >= 3) g.feats.add('Rare catch');
  if (sp.rarity === 'legendary') g.feats.add('Legendary catch');
  if (Object.keys(g.dex).length >= 8) g.feats.add('Full dex page');
  updateOrder(g, entry);
  g.mode = 'caught';
  return entry;
}

export function updateOrder(g, entry) {
  if (g.orderDone) return;
  const o = g.order;
  if (o.kind === 'count') g.orderProgress = dayCount(g);
  if (o.kind === 'coins') g.orderProgress = dayValue(g);
  if (o.kind === 'rare' && RARITY_RANK[entry.species.rarity] >= 3) g.orderProgress = 1;
  if (o.kind === 'night' && entry.phase === 3) g.orderProgress = 1;
  if (g.orderProgress >= o.need) {
    g.orderDone = true;
    g.coins += o.reward;
    g.score += o.reward * 10;
    g.feats.add('Beat the order');
  }
}

export function buyGear(g, id) {
  const tier = g.gear[id];
  if (tier >= 3) return 'maxed';
  const cost = GEAR_COST[tier + 1];
  if (g.coins < cost) return 'poor';
  g.coins -= cost;
  g.gear[id]++;
  return 'bought';
}

export function nextCastOrDayEnd(g) {
  g.bobber = null; g.fish = null; g.fight = null; g.power = 0;
  g.castsThisPhase++;
  if (g.castsThisPhase >= 3) { g.castsThisPhase = 0; g.phase = (g.phase + 1) % 4; }
  if (g.castsLeft <= 0) {
    g.mode = 'dayend';
    if (g.score > g.best) { g.best = g.score; localStorage.setItem('moonlit-best', String(g.best)); }
    return 'dayend';
  }
  g.mode = 'aim';
  g.message = `${g.castsLeft} casts left today · ${phaseName(g)} · aim, hold, release.`;
  return 'aim';
}

export function nextDay(g) {
  g.day++;
  g.castsLeft = CASTS_PER_DAY;
  g.phase = 0; g.castsThisPhase = 0;
  g.order = ORDERS[(g.day - 1) % ORDERS.length];
  g.orderProgress = 0; g.orderDone = false;
  g.weather = ['clear', 'breeze', 'rain'][Math.floor(g.rng() * 3)];
  if (g.day >= 3) g.feats.add('Three-day streak');
  g.mode = 'aim';
  g.message = `Day ${g.day} — ${g.weather}. New order: ${g.order.text} (+${g.order.reward}c)`;
}

export { SPECIES, SPOTS, BAITS, GEAR, GEAR_COST, FEATS };
