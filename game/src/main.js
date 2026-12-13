// Moonlit Tackle — engine: input, update loop, shot staging, bot playtest.
// Cast by charge-and-release, hook on the bite flash, fight by reading
// surge + pull direction. Depth, bait, spot and tide decide the species.
import { W, H, WATER_Y, SPECIES } from './config.js';
import {
  newGame, startCast, landBobber, hookAttempt, fightStep, landCatch,
  buyGear, nextCastOrDayEnd, nextDay, baitDef,
} from './state.js';
import { draw, buttons } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const g = newGame(seed);
const keys = new Set();
let holding = false;
let prevMode = g.mode;

function splash(x, y, n = 22, color = '#cfeeff') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (Math.random() - 0.5) * 190, vy: -Math.random() * 190 - 30,
      r: 1.6 + Math.random() * 2.8, life: 0.7 + Math.random() * 0.5, color,
    });
  }
}
function popup(x, y, text, color = '#ffd166', size = 20) {
  g.popups.push({ x, y, text, color, size, life: 1.5 });
}
function seedAmbient() {
  g.ambient = [];
  for (let i = 0; i < 9; i++) {
    const sp = SPECIES[Math.floor(g.rng() * 10)];
    g.ambient.push({
      sp, x: 360 + g.rng() * 380, y: 352 + sp.depth * 62 + (g.rng() - 0.5) * 26,
      dir: g.rng() < 0.5 ? -1 : 1, speed: 14 + g.rng() * 26, seed: g.rng() * 9,
    });
  }
}
seedAmbient();

function pressAction() {
  if (g.mode === 'aim') { g.mode = 'charging'; g.power = 0; }
  else if (g.mode === 'waiting') {
    g.message = 'Too early — that was a nibble. Wait for the ! BITE ! flash.';
    g.biteAt += 1.4; // spooked: it circles again
    sfx.deny();
  } else if (g.mode === 'bite') {
    const q = hookAttempt(g);
    if (q === 'perfect' || q === 'good') { sfx.hook(); splash(g.bobber.tx, WATER_Y + 8, 30); g.shake = 5; }
  } else if (g.mode === 'caught') {
    const r = nextCastOrDayEnd(g);
    if (r === 'dayend') sfx.dayEnd();
  } else if (g.mode === 'dayend') {
    nextDay(g); seedAmbient();
  }
}
function releaseAction() {
  if (g.mode === 'charging') {
    if (startCast(g)) { sfx.cast(); }
    else { g.mode = 'aim'; sfx.deny(); }
  }
}

function update(dt) {
  g.time += dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 22);
  for (const a of g.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > 770) a.dir = -1;
    if (a.x < 345) a.dir = 1;
  }
  g.particles = g.particles.filter(p => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
    return p.life > 0;
  });
  g.popups = g.popups.filter(p => { p.y -= 34 * dt; p.life -= dt; return p.life > 0; });

  if (g.mode === 'charging') {
    g.power = Math.min(1, g.power + dt * 0.85);
    if (g.power >= 1) releaseAction();
  }
  if (g.mode === 'flying' && g.bobber) {
    g.bobber.t += dt * 1.5;
    if (g.bobber.t >= 1) {
      landBobber(g);
      sfx.splash();
      splash(g.bobber.tx, WATER_Y + 8, 26);
    }
  }
  if (g.mode === 'waiting') {
    if (g.fish) g.fish.approach = Math.min(1, g.fish.approach + dt * 0.32);
    const until = g.biteAt - g.time;
    if (until < 1.15 && g.nibbles === 0) { g.nibbles = 1; sfx.nibble(); }
    if (until < 0.55 && g.nibbles === 1) { g.nibbles = 2; sfx.nibble(); }
    if (until <= 0) {
      g.mode = 'bite';
      g.biteWindow = g.time + 0.85;
      sfx.bite();
      splash(g.bobber.tx, WATER_Y + 8, 18, '#ffd166');
    }
  }
  if (g.mode === 'bite' && g.time > g.biteWindow) {
    g.message = `${g.fish.sp.name} slipped the hook… cast again.`;
    sfx.snap();
    nextCastOrDayEnd(g);
  }
  if (g.mode === 'fight') {
    const lean = keys.has('a') || keys.has('arrowleft') ? -1
      : keys.has('d') || keys.has('arrowright') ? 1 : 0;
    const wasSurge = g.fight.surge > 0;
    const result = fightStep(g, dt, { reeling: holding, lean });
    if (!wasSurge && g.fight.surge > 0) sfx.surge();
    if (holding && Math.random() < 0.5) sfx.reel();
    if (Math.random() < 0.35) splash(g.fight.fishX, WATER_Y + 8, 2);
    if (result === 'caught') {
      const e = landCatch(g);
      if (e.species.rarity === 'rare' || e.species.rarity === 'legendary') sfx.rare(); else sfx.catch();
      sfx.coin();
      splash(430, WATER_Y, 44, '#ffd166');
      popup(430, 210, `+${e.coins}c`, '#ffd166', 30);
      if (g.orderDone) popup(430, 176, 'ORDER DONE!', '#06d6a0', 22);
      g.shake = 6;
      g.message = `${e.species.name} in the log — #${g.log.length} counted.`;
    } else if (result === 'snapped') {
      sfx.snap(); g.shake = 9;
      g.message = `SNAP! The ${g.fish.sp.name} broke the line. Ease off on surges; upgrade Line (B).`;
      nextCastOrDayEnd(g);
    } else if (result === 'escaped') {
      sfx.snap();
      g.message = `The ${g.fish.sp.name} ran to deep water and shook free.`;
      nextCastOrDayEnd(g);
    }
  }
  if (g.mode !== prevMode) { prevMode = g.mode; }
}

// ---- input ----
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', ev => {
  const p = canvasPos(ev);
  g.aimX = Math.max(380, Math.min(760, p.x));
  g.aimY = p.y;
});
canvas.addEventListener('mousedown', ev => {
  const p = canvasPos(ev);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.action);
      return;
    }
  }
  holding = true;
  pressAction();
});
window.addEventListener('mouseup', () => { holding = false; releaseAction(); });
canvas.addEventListener('wheel', ev => {
  ev.preventDefault();
  g.depth = Math.max(0, Math.min(2, g.depth + (ev.deltaY > 0 ? 1 : -1)));
}, { passive: false });

function handleButton(action) {
  if (action.startsWith('spot')) {
    g.spot = Number(action.slice(4));
    seedAmbient();
    g.message = `Moved to the spot — check the tell before you cast.`;
  } else if (action.startsWith('buy:')) {
    const id = action.slice(4);
    const r = buyGear(g, id);
    if (r === 'bought') { sfx.buy(); g.message = `Upgraded ${id}! Gear changes the next cast.`; }
    else if (r === 'poor') { sfx.deny(); g.message = 'Not enough coins yet — log a few more fish.'; }
    else { sfx.deny(); g.message = 'That gear is maxed.'; }
  }
}

window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (ev.repeat) return;
  keys.add(k);
  if (k === ' ' || k === 'enter') { ev.preventDefault(); holding = true; pressAction(); }
  else if (k === '1' || k === '2' || k === '3') handleButton('spot' + (Number(k) - 1));
  else if (k === 'z') { g.bait = (g.bait + 3) % 4; g.message = `Bait: ${baitDef(g).name} — ${baitDef(g).blurb}`; }
  else if (k === 'x') { g.bait = (g.bait + 1) % 4; g.message = `Bait: ${baitDef(g).name} — ${baitDef(g).blurb}`; }
  else if (k === 'q') g.depth = Math.max(0, g.depth - 1);
  else if (k === 'e') g.depth = Math.min(2, g.depth + 1);
  else if (k === 'b') g.mode = g.mode === 'shop' ? 'aim' : 'shop';
  else if (k === 'h') g.mode = g.mode === 'help' ? 'aim' : 'help';
  else if (k === 'escape') { if (g.mode === 'shop' || g.mode === 'help') g.mode = 'aim'; }
  else if (k === 'm') { setMuted(!isMuted()); g.message = isMuted() ? 'Muted.' : 'Sound on.'; }
  else if (k === 'r') { Object.assign(g, newGame(seed)); seedAmbient(); }
});
window.addEventListener('keyup', ev => {
  const k = ev.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' || k === 'enter') { holding = false; releaseAction(); }
});

// ---- shot staging: real states, seeded, for screenshots/ ----
function stageShot(name) {
  // mid-progress day: log counted, dex growing, order nearly done
  g.day = 2; g.coins = 186; g.score = 2480; g.best = 3120;
  g.gear = { rod: 1, reel: 1, line: 0 };
  g.castsLeft = 7; g.phase = 2; g.spot = 2; g.bait = 2; g.depth = 2;
  g.weather = 'breeze';
  const caught = [
    ['sprat', 0.4, 7], ['perch', 0.9, 14], ['snapper', 1.3, 41],
    ['eel', 1.5, 36], ['pike', 1.8, 63], ['koi', 1.1, 30],
  ];
  for (const [id, kg, coins] of caught) {
    const sp = SPECIES.find(s => s.id === id);
    g.log.push({ species: sp, kg, coins, day: 2, phase: 1, spot: 1, quality: 'good' });
    g.dex[id] = (g.dex[id] || 0) + 1;
  }
  g.orderProgress = 2;
  g.feats = new Set(['First cast', 'Perfect hook', 'Rare catch']);
  seedAmbient();
  if (name === 'cover' || name === 'fight') {
    const sp = SPECIES.find(s => s.id === 'ray');
    g.phase = 3; g.spot = 2; g.depth = 2; g.bait = 2;
    g.fish = { sp, x: 640, y: 474, approach: 1, kg: 2.6 };
    g.bobber = { x: 640, y: WATER_Y + 8, tx: 640, t: 1, landed: true, sink: 0 };
    g.fight = {
      dist: 34, tension: 0.68, stamina: 62, pullDir: 1, pullT: 2,
      surge: 0, surgeT: 3, lean: 0, quality: 'perfect', fishX: 648, fishY: 452,
    };
    g.mode = 'fight';
    g.message = 'PERFECT HOOK! Moon Ray — hold to reel, lean A against its pull!';
  } else if (name === 'bite') {
    g.phase = 0; g.spot = 0; g.depth = 0; g.bait = 0;
    const sp = SPECIES.find(s => s.id === 'koi');
    g.fish = { sp, x: 470, y: 350, approach: 0.92, kg: 1.2 };
    g.bobber = { x: 590, y: WATER_Y + 8, tx: 590, t: 1, landed: true, sink: 0 };
    g.mode = 'bite';
    g.biteWindow = g.time + 99;
    g.message = 'Ember Koi at dawn — hook on the flash, not the nibble!';
  } else if (name === 'shop') {
    g.mode = 'shop';
    g.message = 'Tackle shop — gear changes the cast.';
  } else if (name === 'log') {
    g.castsLeft = 0;
    g.mode = 'dayend';
    g.orderDone = true;
    g.message = 'Day 2 log — every catch counted and priced.';
  }
}

// ---- bot playtest: full days through the real rules ----
function autoPlay() {
  let casts = 0, caught = 0, snapped = 0, escaped = 0, missed = 0;
  for (let day = 0; day < 3; day++) {
    while (g.castsLeft > 0) {
      g.spot = Math.floor(g.rng() * 3);
      g.bait = Math.floor(g.rng() * 4);
      g.depth = Math.floor(g.rng() * 3);
      g.aimX = 480 + g.rng() * 260;
      g.power = 0.55 + g.rng() * 0.4;
      g.mode = 'aim';
      if (!startCast(g)) { g.bait = 0; if (!startCast(g)) break; }
      casts++;
      g.bobber.t = 1; landBobber(g);
      g.mode = 'bite'; g.biteWindow = g.time + 0.7;
      hookAttempt(g);
      let guard = 0, result = 'fighting';
      while (result === 'fighting' && guard++ < 4000) {
        const f = g.fight;
        const reeling = f.surge <= 0 && f.tension < 0.78;
        result = fightStep(g, 1 / 30, { reeling, lean: -f.pullDir });
        g.time += 1 / 30;
      }
      if (result === 'caught') { landCatch(g); caught++; }
      else if (result === 'snapped') snapped++;
      else if (result === 'escaped') escaped++;
      else missed++;
      nextCastOrDayEnd(g);
      if (g.coins > 160) buyGear(g, ['rod', 'reel', 'line'][Math.floor(g.rng() * 3)]);
    }
    if (day < 2) nextDay(g);
  }
  const ok = caught >= 18 && g.log.length === caught && g.score > 0;
  document.title = `AUTO ${ok ? 'PASS' : 'FAIL'} casts=${casts} caught=${caught} snapped=${snapped} escaped=${escaped} score=${g.score} coins=${g.coins} dex=${Object.keys(g.dex).length}`;
  g.message = document.title;
  g.mode = 'aim';
  return ok;
}

const shot = params.get('shot');
if (shot) stageShot(shot);
if (params.get('auto')) autoPlay();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else { g.time += dt; }
  draw(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
