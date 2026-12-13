// Canvas rendering: lagoon scene, fisher, fish, HUD panels, shop and log.
// One typographic system, one palette per tide phase; the screenshot is the face.
import { W, H, WATER_Y, PHASES, SPOTS, BAITS, GEAR, GEAR_COST, FEATS, DEPTH_NAMES } from './config.js';
import { dayValue, dayCount, phaseName } from './state.js';

export let buttons = [];
const PANEL_X = 768;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(8,20,38,0.82)') {
  rr(c, x, y, w, h, 10); c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1; c.stroke();
}
function text(c, s, x, y, size = 13, color = '#eaf6ff', bold = false, align = 'left') {
  c.fillStyle = color;
  c.font = `${bold ? '700 ' : ''}${size}px "Trebuchet MS", Verdana, sans-serif`;
  c.textAlign = align; c.textBaseline = 'alphabetic';
  c.fillText(s, x, y);
}
function bar(c, x, y, w, h, frac, color, label) {
  rr(c, x, y, w, h, h / 2); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) { rr(c, x, y, fw, h, h / 2); c.fillStyle = color; c.fill(); }
  if (label) text(c, label, x + 6, y + h - 3, 10, '#ffffff', true);
}

export function drawFish(c, sp, x, y, scale, dir = 1, alpha = 1, flop = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(flop) * 0.14);
  c.scale(dir * scale, scale);
  c.globalAlpha = alpha;
  // tail
  c.fillStyle = sp.fin;
  c.beginPath(); c.moveTo(-34, 0); c.lineTo(-56, -18); c.lineTo(-52, 0); c.lineTo(-56, 18); c.closePath(); c.fill();
  // body
  const grad = c.createLinearGradient(0, -20, 0, 20);
  grad.addColorStop(0, sp.body); grad.addColorStop(1, sp.fin);
  c.fillStyle = grad;
  c.beginPath(); c.ellipse(0, 0, 42, 19, 0, 0, Math.PI * 2); c.fill();
  // dorsal + pectoral fins
  c.fillStyle = sp.fin;
  c.beginPath(); c.moveTo(-8, -16); c.lineTo(10, -30); c.lineTo(20, -14); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(4, 10); c.lineTo(20, 26); c.lineTo(26, 8); c.closePath(); c.fill();
  // stripes / sheen
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3;
  for (const sx of [-18, -4, 10]) { c.beginPath(); c.arc(sx, 0, 14, -1.1, 1.1); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath(); c.ellipse(8, -8, 24, 6, -0.2, 0, Math.PI * 2); c.fill();
  // eye + mouth
  c.fillStyle = '#10222e'; c.beginPath(); c.arc(28, -5, 4.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(29.5, -6.5, 1.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(16,34,46,0.7)'; c.lineWidth = 2;
  c.beginPath(); c.arc(38, 3, 6, 0.4, 2.2); c.stroke();
  c.restore();
}

function drawScene(c, g) {
  const ph = PHASES[g.phase];
  const sky = c.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, ph.sky[0]); sky.addColorStop(0.62, ph.sky[1]); sky.addColorStop(1, ph.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, PANEL_X, WATER_Y);
  // stars at night/dawn
  if (g.phase === 3 || g.phase === 0) {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5) % PANEL_X, sy = (i * 71.3) % 210;
      c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(g.time * 0.7 + i));
      c.fillRect(sx, sy, 2, 2);
    }
    c.globalAlpha = 1;
  }
  // sun / moon + halo
  const sunX = 620;
  const halo = c.createRadialGradient(sunX, ph.sunY, 8, sunX, ph.sunY, 130);
  halo.addColorStop(0, 'rgba(255,240,200,0.75)'); halo.addColorStop(1, 'rgba(255,240,200,0)');
  c.fillStyle = halo; c.fillRect(sunX - 140, ph.sunY - 140, 280, 280);
  c.fillStyle = ph.sun; c.beginPath(); c.arc(sunX, ph.sunY, g.phase === 3 ? 30 : 36, 0, Math.PI * 2); c.fill();
  if (g.phase === 3) { c.fillStyle = ph.sky[0]; c.beginPath(); c.arc(sunX + 16, ph.sunY - 8, 26, 0, Math.PI * 2); c.fill(); }
  // far hills + mangrove silhouettes
  c.fillStyle = 'rgba(18,42,58,0.55)';
  c.beginPath(); c.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 32) c.lineTo(x, WATER_Y - 46 - 34 * Math.sin(x * 0.011 + 2) - 14 * Math.sin(x * 0.031));
  c.lineTo(PANEL_X, WATER_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(10,34,40,0.9)';
  for (const tx of [36, 96, 700, 742]) {
    c.fillRect(tx, WATER_Y - 92, 7, 92);
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.ellipse(tx + 4 + Math.cos(i * 1.05) * 30, WATER_Y - 104 + Math.sin(i * 1.05) * 16, 34, 17, i * 0.5, 0, Math.PI * 2);
      c.fill();
    }
  }
  // water
  const wat = c.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, g.phase === 1 ? '#1b7f9e' : '#123f63');
  wat.addColorStop(0.35, g.phase === 1 ? '#14607f' : '#0d2f4f');
  wat.addColorStop(1, '#071c30');
  c.fillStyle = wat; c.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // moon/sun glitter path
  c.fillStyle = 'rgba(255,236,180,0.5)';
  for (let i = 0; i < 46; i++) {
    const yy = WATER_Y + 8 + i * 6.4;
    const spread = 14 + i * 2.1;
    const xx = sunX + Math.sin(g.time * 1.6 + i * 1.7) * spread * 0.5;
    c.globalAlpha = 0.16 + 0.4 * Math.abs(Math.sin(g.time * 2 + i));
    c.fillRect(xx - spread / 2, yy, spread, 2.4);
  }
  c.globalAlpha = 1;
  // surface wave lines
  c.strokeStyle = 'rgba(190,235,255,0.35)'; c.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    c.beginPath();
    for (let x = 0; x <= PANEL_X; x += 16) {
      const y = WATER_Y + 4 + r * 26 + Math.sin(x * 0.035 + g.time * 1.8 + r * 2) * 3;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
  // depth bands + labels
  for (let d = 0; d < 3; d++) {
    const y = 350 + d * 62;
    c.strokeStyle = g.depth === d ? 'rgba(255,209,102,0.55)' : 'rgba(255,255,255,0.10)';
    c.setLineDash([6, 8]); c.beginPath(); c.moveTo(330, y); c.lineTo(PANEL_X - 8, y); c.stroke(); c.setLineDash([]);
    text(c, DEPTH_NAMES[d].toUpperCase(), PANEL_X - 12, y - 5, 9, g.depth === d ? '#ffd166' : 'rgba(220,240,255,0.55)', true, 'right');
  }
  // ambient fish shadows
  for (const a of g.ambient) drawFish(c, a.sp, a.x, a.y, a.sp.size * 0.62, a.dir, 0.30, g.time * 4 + a.seed);
  // rain
  if (g.weather === 'rain') {
    c.strokeStyle = 'rgba(190,225,255,0.55)'; c.lineWidth = 1.4;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 83 + g.time * 260) % PANEL_X), y = ((i * 57 + g.time * 430) % H);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 15); c.stroke();
    }
  }
  drawJettyAndFisher(c, g);
}

function drawJettyAndFisher(c, g) {
  // jetty planks + posts + lantern
  c.fillStyle = '#5e4028'; c.fillRect(0, 296, 300, 14);
  c.fillStyle = '#77522f';
  for (let x = 4; x < 296; x += 34) c.fillRect(x, 296, 29, 14);
  c.fillStyle = '#46301d';
  for (const px of [26, 120, 214, 282]) c.fillRect(px, 310, 12, 92);
  c.strokeStyle = '#3a2a18'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(66, 296); c.lineTo(66, 206); c.lineTo(104, 206); c.stroke();
  const lampGlow = c.createRadialGradient(104, 224, 4, 104, 224, 78);
  lampGlow.addColorStop(0, 'rgba(255,196,86,0.85)'); lampGlow.addColorStop(1, 'rgba(255,196,86,0)');
  c.fillStyle = lampGlow; c.fillRect(20, 140, 170, 170);
  rr(c, 94, 206, 20, 30, 5); c.fillStyle = '#2b2118'; c.fill();
  rr(c, 98, 211, 12, 20, 3); c.fillStyle = '#ffd166'; c.fill();
  // bucket + tackle box (the day's worth, on the planks)
  c.fillStyle = '#38618c'; c.beginPath(); c.moveTo(150, 296); c.lineTo(158, 266); c.lineTo(190, 266); c.lineTo(198, 296); c.closePath(); c.fill();
  c.fillStyle = '#8ecae6'; c.fillRect(156, 266, 36, 6);
  text(c, `${dayCount(g)} fish`, 174, 288, 11, '#ffffff', true, 'center');
  rr(c, 112, 272, 34, 24, 4); c.fillStyle = '#b23a48'; c.fill();
  c.fillStyle = '#ffd166'; c.fillRect(124, 272, 10, 6);

  // fisher: hat, body, legs, arms to rod grip
  const fx = 238, fy = 296;
  const lean = g.mode === 'fight' && g.fight ? (g.fight.pullDir * -6) : 0;
  c.strokeStyle = '#22303c'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(fx, fy - 52); c.lineTo(fx - 16, fy - 2); c.stroke();
  c.beginPath(); c.moveTo(fx, fy - 52); c.lineTo(fx + 20, fy - 2); c.stroke();
  c.strokeStyle = '#e76f51'; c.lineWidth = 17;
  c.beginPath(); c.moveTo(fx, fy - 52); c.lineTo(fx + 8 + lean, fy - 104); c.stroke();
  c.fillStyle = '#f2c29b'; c.beginPath(); c.arc(fx + 12 + lean, fy - 122, 14, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e9c46a';
  c.beginPath(); c.ellipse(fx + 12 + lean, fy - 132, 26, 7, -0.08, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(fx + 12 + lean, fy - 133, 14, Math.PI, 0); c.fill();
  const gripX = fx + 34 + lean, gripY = fy - 88;
  c.strokeStyle = '#f2c29b'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(fx + 8 + lean, fy - 98); c.lineTo(gripX, gripY); c.stroke();
  c.beginPath(); c.moveTo(fx + 6 + lean, fy - 92); c.lineTo(gripX - 12, gripY + 10); c.stroke();

  // rod: bends with tension / charge
  const bend = g.mode === 'fight' && g.fight ? g.fight.tension * 46
    : g.mode === 'charging' ? g.power * 34 : 8 + Math.sin(g.time * 1.4) * 3;
  const tipX = 318 + bend * 0.55, tipY = 196 + bend * 0.75;
  c.strokeStyle = ['#a9744f', '#7fb069', '#4361ee', '#f9c74f'][g.gear.rod];
  c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(gripX - 16, gripY + 14);
  c.quadraticCurveTo(gripX + 44, gripY - 52, tipX, tipY); c.stroke();
  g._tip = { x: tipX, y: tipY };
  // reel
  c.fillStyle = '#ced4da'; c.beginPath(); c.arc(gripX + 2, gripY + 12, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#495057'; c.beginPath(); c.arc(gripX + 2, gripY + 12, 3.4, 0, Math.PI * 2); c.fill();
}

function drawLineAndFish(c, g) {
  const tip = g._tip || { x: 318, y: 196 };
  // aim ring + trajectory hint
  if (g.mode === 'aim' || g.mode === 'charging') {
    const reach = 0.72 + g.gear.rod * 0.12;
    const tx = Math.min(760, Math.max(380, 330 + (g.aimX - 330) * reach * (g.mode === 'charging' ? 0.55 + g.power * 0.55 : 1)));
    c.strokeStyle = 'rgba(255,209,102,0.9)'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(tx, WATER_Y + 10, 30 + Math.sin(g.time * 4) * 4, 9, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(tx, WATER_Y + 10, 12, 4, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.setLineDash([3, 7]);
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + tx) / 2, 120 - g.power * 40, tx, WATER_Y + 8); c.stroke(); c.setLineDash([]);
    if (g.mode === 'charging') {
      panel(c, 330, 540, 330, 44);
      text(c, 'CAST POWER — release in the gold!', 346, 558, 12, '#ffd166', true);
      bar(c, 346, 566, 298, 12, g.power, g.power > 0.72 && g.power < 0.92 ? '#ffd166' : '#4cc9f0');
      c.fillStyle = 'rgba(255,209,102,0.35)'; c.fillRect(346 + 298 * 0.72, 566, 298 * 0.2, 12);
    }
  }
  const b = g.bobber;
  if (!b) return;
  let bx = b.tx, by = WATER_Y + 8;
  if (g.mode === 'flying') {
    const t = Math.min(1, b.t);
    bx = tip.x + (b.tx - tip.x) * t;
    by = tip.y + (WATER_Y + 8 - tip.y) * t - Math.sin(t * Math.PI) * 120;
  } else if (g.mode === 'waiting' || g.mode === 'bite') {
    const dip = g.mode === 'bite' ? 13 : (g.nibbles > 0 ? Math.sin(g.time * 18) * 3.5 : Math.sin(g.time * 2.2) * 2.5);
    by = WATER_Y + 8 + dip;
    // ripples
    c.strokeStyle = g.mode === 'bite' ? 'rgba(255,209,102,0.95)' : 'rgba(190,235,255,0.5)';
    c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 12 + ((g.time * 26 + i * 16) % 48);
      c.globalAlpha = 1 - r / 60;
      c.beginPath(); c.ellipse(bx, WATER_Y + 10, r, r * 0.3, 0, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
    // approaching fish (visible shadow — read its tell)
    if (g.fish) {
      const fx = g.fish.x + (bx - g.fish.x) * Math.min(1, g.fish.approach);
      drawFish(c, g.fish.sp, fx, g.fish.y, g.fish.sp.size * 0.8, bx >= g.fish.x ? 1 : -1, 0.75, g.time * 6);
      text(c, `tell: ${g.fish.sp.tell}`, bx, WATER_Y - 34, 11, 'rgba(255,244,214,0.95)', true, 'center');
    }
    if (g.mode === 'bite') {
      const pulse = 1 + Math.sin(g.time * 16) * 0.16;
      c.save(); c.translate(bx, WATER_Y - 66); c.scale(pulse, pulse);
      rr(c, -66, -20, 132, 34, 9); c.fillStyle = '#ffd166'; c.fill();
      text(c, '! BITE — HOOK !', 0, 3, 15, '#5b3413', true, 'center');
      c.restore();
    }
  }
  // line
  const tension = g.mode === 'fight' && g.fight ? g.fight.tension : 0.15;
  c.strokeStyle = tension > 0.82 ? '#ff5964' : tension > 0.55 ? '#ffb703' : 'rgba(245,250,255,0.92)';
  c.lineWidth = tension > 0.55 ? 3 : 2;
  let endX = bx, endY = by;
  if (g.mode === 'fight' && g.fight) { endX = g.fight.fishX; endY = g.fight.fishY; }
  if (g.mode === 'caught' && g.lastCatch) { endX = 430; endY = 250; }
  const sag = g.mode === 'fight' ? 6 : 42;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  c.quadraticCurveTo((tip.x + endX) / 2, Math.min(tip.y, endY) + sag, endX, endY);
  c.stroke();
  // bobber
  if (g.mode !== 'fight' && g.mode !== 'caught') {
    c.fillStyle = '#ef476f'; c.beginPath(); c.arc(bx, by, 8, Math.PI, 0); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(bx, by, 8, 0, Math.PI); c.fill();
    c.fillStyle = '#ffd166'; c.fillRect(bx - 1.5, by - 17, 3, 10);
  }
  // hooked fish, thrashing
  if (g.mode === 'fight' && g.fight && g.fish) {
    const f = g.fight;
    drawFish(c, g.fish.sp, f.fishX, f.fishY, g.fish.sp.size * 1.05, f.pullDir, 1, g.time * 11);
    if (f.surge > 0) {
      text(c, '⚠ SURGE — EASE OFF!', f.fishX, f.fishY - 58, 16, '#ff5964', true, 'center');
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(f.fishX, WATER_Y + 10, 22 + i * 15 + Math.sin(g.time * 9 + i) * 4, 7 + i * 4, 0, 0, Math.PI * 2); c.stroke();
      }
    } else {
      text(c, f.pullDir < 0 ? '◀ pulls LEFT — lean D' : 'pulls RIGHT — lean A ▶', f.fishX, f.fishY - 52, 13, '#ffe8a3', true, 'center');
    }
  }
}

function drawFightHud(c, g) {
  if (g.mode !== 'fight' || !g.fight) return;
  const f = g.fight;
  panel(c, 18, 16, 452, 96);
  text(c, `🎣 ${g.fish.sp.name} · ${g.fish.kg} kg · ${g.fish.sp.rarity.toUpperCase()}`, 34, 40, 16, '#ffffff', true);
  text(c, 'TENSION', 34, 60, 10, '#a9d6e5', true);
  bar(c, 104, 50, 340, 13, f.tension / 1.18, f.tension > 0.82 ? '#ff5964' : f.tension > 0.55 ? '#ffb703' : '#06d6a0',
    f.tension > 0.82 ? 'RED LINE!' : '');
  text(c, 'LINE OUT', 34, 82, 10, '#a9d6e5', true);
  bar(c, 104, 72, 340, 13, f.dist / 118, '#4cc9f0', `${Math.max(0, f.dist).toFixed(0)} m`);
  text(c, 'STAMINA', 34, 104, 10, '#a9d6e5', true);
  bar(c, 104, 94, 340, 13, f.stamina / (55 + g.fish.sp.pull * 60), '#c77dff');
}

function drawSidePanel(c, g) {
  c.fillStyle = '#0a1a2e'; c.fillRect(PANEL_X, 0, W - PANEL_X, H);
  c.fillStyle = '#ffd166'; c.fillRect(PANEL_X, 0, 3, H);
  const x = PANEL_X + 14, w = W - PANEL_X - 28;
  text(c, 'MOONLIT TACKLE', x, 30, 19, '#ffd166', true);
  text(c, 'fish the tide · read the fight', x, 48, 11, '#a9d6e5');
  text(c, `🪙 ${g.coins}c`, x, 74, 16, '#ffffff', true);
  text(c, `★ ${g.score}`, x + 96, 74, 15, '#ffe8a3', true);
  text(c, `best ${g.best}`, x + w, 74, 11, '#8fb8cc', false, 'right');
  text(c, `Day ${g.day} · ${phaseName(g)} · ${g.weather}`, x, 96, 13, '#eaf6ff', true);
  text(c, `casts left ${g.castsLeft}/12`, x + w, 96, 12, '#a9d6e5', false, 'right');
  // tide clock: 4 phases
  PHASES.forEach((p, i) => {
    const bx = x + i * ((w - 18) / 4 + 6);
    rr(c, bx, 104, (w - 18) / 4, 20, 6);
    c.fillStyle = i === g.phase ? '#ffd166' : 'rgba(255,255,255,0.12)'; c.fill();
    text(c, p.name, bx + (w - 18) / 8, 118, 10.5, i === g.phase ? '#5b3413' : '#cfe8f5', true, 'center');
  });
  // spot tabs (clickable)
  text(c, 'SPOT  (click / 1·2·3)', x, 144, 10, '#8fb8cc', true);
  SPOTS.forEach((s, i) => {
    const by = 150 + i * 27;
    rr(c, x, by, w, 23, 6);
    c.fillStyle = i === g.spot ? s.hue : 'rgba(255,255,255,0.08)'; c.fill();
    if (i === g.spot) { c.strokeStyle = '#ffd166'; c.lineWidth = 1.6; c.stroke(); }
    text(c, `${i + 1}. ${s.name}`, x + 9, by + 16, 12.5, '#ffffff', i === g.spot);
    buttons.push({ x, y: by, w, h: 23, action: 'spot' + i });
  });
  text(c, SPOTS[g.spot].blurb, x, 244, 10.5, '#a9d6e5');
  // bait + depth
  text(c, `BAIT ${BAITS[g.bait].name} ${BAITS[g.bait].cost}c (Z/X)`, x, 266, 12, '#ffffff', true);
  text(c, BAITS[g.bait].blurb, x, 281, 10.5, '#a9d6e5');
  text(c, `DEPTH ${DEPTH_NAMES[g.depth]} (Q/E)`, x, 301, 12, '#ffffff', true);
  // order checklist
  panel(c, x - 4, 310, w + 8, 52, 'rgba(255,209,102,0.12)');
  text(c, g.orderDone ? '☑ ORDER DONE' : '☐ TODAY’S ORDER', x + 4, 330, 11, '#ffd166', true);
  text(c, g.order.text, x + 4, 347, 11.5, '#ffffff');
  text(c, `${Math.min(g.orderProgress, g.order.need)}/${g.order.need} · +${g.order.reward}c`, x + w - 4, 347, 11, '#ffe8a3', true, 'right');
  // catch log — counted, with the day's worth
  text(c, `CATCH LOG — ${g.log.length} counted · today ${dayCount(g)} fish = ${dayValue(g)}c`, x, 384, 11, '#ffd166', true);
  const recent = g.log.slice(-5).reverse();
  if (!recent.length) text(c, 'Nothing yet — first cast is free.', x, 404, 11.5, '#a9d6e5');
  recent.forEach((e, i) => {
    const y = 404 + i * 19;
    drawFish(c, e.species, x + 22, y - 4, 0.34, 1, 1, 0);
    text(c, `${e.species.name} ${e.kg}kg`, x + 52, y, 11.5, '#eaf6ff');
    text(c, `+${e.coins}c`, x + w, y, 11.5, '#ffe8a3', true, 'right');
  });
  const dexCount = Object.keys(g.dex).length;
  text(c, `DEX ${dexCount}/12 species · feats ${g.feats.size}/8`, x, 508, 11, '#a9d6e5', true);
  // shop mini (clickable gear rows)
  text(c, 'TACKLE SHOP  (B for full shop)', x, 530, 10, '#8fb8cc', true);
  GEAR.forEach((gear, i) => {
    const by = 536 + i * 27, tier = g.gear[gear.id];
    rr(c, x, by, w, 23, 6); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill();
    text(c, `${gear.name}: ${gear.tiers[tier]}`, x + 9, by + 16, 11.5, '#ffffff');
    text(c, tier >= 3 ? 'MAX' : `${GEAR_COST[tier + 1]}c ⬆`, x + w - 8, by + 16, 11.5, '#ffd166', true, 'right');
    buttons.push({ x, y: by, w, h: 23, action: 'buy:' + gear.id });
  });
  text(c, 'H help · M mute · R restart day', x, 632, 10.5, '#8fb8cc');
}

function drawOverlays(c, g) {
  // message bar
  panel(c, 18, H - 52, PANEL_X - 36, 38, 'rgba(6,18,32,0.88)');
  text(c, g.message, 34, H - 27, 13.5, '#ffffff', true);

  if (g.mode === 'caught' && g.lastCatch) {
    const e = g.lastCatch;
    panel(c, 190, 120, 390, 240, 'rgba(8,26,44,0.94)');
    c.strokeStyle = '#ffd166'; c.lineWidth = 2; rr(c, 190, 120, 390, 240, 12); c.stroke();
    text(c, e.quality === 'perfect' ? '★ PERFECT CATCH ★' : 'CAUGHT!', 385, 152, 22, '#ffd166', true, 'center');
    drawFish(c, e.species, 385, 216, e.species.size * 1.25, 1, 1, g.time * 9);
    text(c, `${e.species.name} — ${e.kg} kg · ${e.species.rarity}`, 385, 278, 17, '#ffffff', true, 'center');
    text(c, `+${e.coins} coins · log #${g.log.length} · today ${dayValue(g)}c`, 385, 302, 13, '#ffe8a3', false, 'center');
    text(c, g.castsLeft > 0 ? 'SPACE / click — cast again' : 'SPACE — end the day', 385, 336, 13, '#a9d6e5', true, 'center');
  }
  if (g.mode === 'shop') {
    panel(c, 90, 70, 590, 470, 'rgba(8,26,44,0.97)');
    c.strokeStyle = '#ffd166'; c.lineWidth = 2; rr(c, 90, 70, 590, 470, 14); c.stroke();
    text(c, '🛒 TACKLE SHOP', 120, 112, 26, '#ffd166', true);
    text(c, `🪙 ${g.coins}c — gear changes the cast, the reel and the red line`, 120, 138, 13, '#a9d6e5');
    GEAR.forEach((gear, i) => {
      const y = 162 + i * 104, tier = g.gear[gear.id];
      panel(c, 116, y, 538, 92, 'rgba(255,255,255,0.06)');
      text(c, `${gear.name} — ${gear.tiers[tier]}`, 136, y + 30, 17, '#ffffff', true);
      text(c, gear.blurb, 136, y + 52, 12, '#a9d6e5');
      for (let t = 0; t < 4; t++) {
        rr(c, 136 + t * 34, y + 62, 28, 12, 6);
        c.fillStyle = t <= tier ? '#ffd166' : 'rgba(255,255,255,0.16)'; c.fill();
      }
      const label = tier >= 3 ? 'MAXED' : `BUY ${gear.tiers[tier + 1]} · ${GEAR_COST[tier + 1]}c`;
      rr(c, 440, y + 22, 196, 44, 9);
      c.fillStyle = tier < 3 && g.coins >= GEAR_COST[tier + 1] ? '#06d6a0' : 'rgba(255,255,255,0.18)'; c.fill();
      text(c, label, 538, y + 50, 13, '#06281e', true, 'center');
      buttons.push({ x: 440, y: y + 22, w: 196, h: 44, action: 'buy:' + gear.id });
    });
    text(c, 'B / ESC — back to the water', 385, 522, 13, '#a9d6e5', true, 'center');
  }
  if (g.mode === 'dayend') {
    panel(c, 120, 90, 530, 420, 'rgba(8,26,44,0.97)');
    c.strokeStyle = '#ffd166'; c.lineWidth = 2; rr(c, 120, 90, 530, 420, 14); c.stroke();
    text(c, `🌙 DAY ${g.day} — THE LOG`, 385, 140, 26, '#ffd166', true, 'center');
    text(c, `${dayCount(g)} fish counted · worth ${dayValue(g)}c · order ${g.orderDone ? 'done ☑' : 'missed ☐'}`, 385, 172, 15, '#ffffff', false, 'center');
    g.log.filter(e => e.day === g.day).slice(0, 8).forEach((e, i) => {
      const y = 206 + i * 26;
      drawFish(c, e.species, 210, y - 5, 0.4, 1, 1, 0);
      text(c, `${e.species.name} ${e.kg}kg (${e.species.rarity})`, 248, y, 13, '#eaf6ff');
      text(c, `+${e.coins}c`, 580, y, 13, '#ffe8a3', true, 'right');
    });
    text(c, `Score ★ ${g.score} · best ${g.best} · dex ${Object.keys(g.dex).length}/12`, 385, 440, 14, '#a9d6e5', true, 'center');
    text(c, `SPACE — Day ${g.day + 1}: new order, new weather, quota rises`, 385, 476, 14, '#ffd166', true, 'center');
  }
  if (g.mode === 'help') {
    panel(c, 90, 60, 590, 500, 'rgba(8,26,44,0.97)');
    text(c, 'HOW TO FISH MOONLIT TACKLE', 120, 104, 24, '#ffd166', true);
    const lines = [
      '1 · AIM — mouse moves the gold ring. Spot (1/2/3), bait (Z/X),',
      '     depth (Q/E) decide who is down there. Tide phase turns',
      '     every 3 casts: dawn koi, day tuna, night moon rays.',
      '2 · CAST — hold SPACE/click to charge, release in the gold.',
      '3 · READ THE TELL — a shadow circles; nibbles are not the bite.',
      '     Hook on the ! BITE ! flash. Early = spooked, late = gone.',
      '4 · FIGHT — hold to reel. When it SURGES (red), ease off or',
      '     the line snaps. Lean A/D against its pull arrow to tire it.',
      '5 · LOG & SHOP — every catch is counted and priced. Spend on',
      '     rod / reel / line (B). Beat the daily order for bonus coins.',
      '',
      '12 casts a day. Fill the 12-species dex, chase the Gilded Carp',
      'at dawn and the Ghost Sturgeon at night. Beat your best score,',
      'then send a friend your log: “beat my day.”',
      '',
      'H / ESC — back',
    ];
    lines.forEach((l, i) => text(c, l, 120, 140 + i * 25, 14.5, '#eaf6ff'));
  }
  // particles + popups
  for (const p of g.particles) {
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (const p of g.popups) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life));
    text(c, p.text, p.x, p.y, p.size, p.color, true, 'center');
  }
  c.globalAlpha = 1;
}

export function draw(c, g) {
  buttons = [];
  c.save();
  if (g.shake > 0) c.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawScene(c, g);
  drawLineAndFish(c, g);
  drawFightHud(c, g);
  c.restore();
  drawSidePanel(c, g);
  drawOverlays(c, g);
  // title ribbon on scene (cover reads at a glance)
  if (g.mode === 'aim' || g.mode === 'waiting' || g.mode === 'bite') {
    text(c, 'MOONLIT TACKLE', 22, 38, 24, 'rgba(255,255,255,0.95)', true);
    text(c, '3 spots · 12 species · tide clock · tackle shop', 22, 58, 12, 'rgba(255,244,214,0.95)', true);
  }
}
