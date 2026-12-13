// Stillwater — the game itself: cast, wait, hook, reel, sell, upgrade.
// A day runs dawn to dusk; spots, phases, depth and bait decide what bites,
// and the tension needle decides whether it reaches the bucket.

import { SPECIES, SPOTS, GEAR, pickSpecies, rollCatch } from './species.js';
import { drawScene, drawPowerMeter, drawTensionGauge, rodTip, W, H } from './scene.js';
import { initAudio, setMuted, isMuted, sfx, setLineTension } from './audio.js';
import * as ui from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const DAY_LEN = 240; // four real minutes from dawn to dusk
const demo = new URLSearchParams(location.search).get('demo');

const g = {
  mode: 'title', time: 0, dayLeft: DAY_LEN, dayT: 0, phase: 0,
  coins: 40, gear: { rod: 0, line: 0, bait: 0 },
  spot: SPOTS[0], unlockedSpots: new Set(['dock']),
  log: Object.fromEntries(SPECIES.map(sp => [sp.id, { count: 0, best: 0, earned: 0 }])),
  today: { count: 0, earned: 0, best: null },
  power: 0, powerDir: 1, aim: { x: 820, y: 512 }, mouse: { x: 820, y: 512 },
  bobber: null, castFrom: null, castTo: null, castT: 0, depth01: 0,
  shadows: [], ripples: [], particles: [],
  biteIn: 0, nibbleAt: [], biteWindow: 0, biteFlash: 0, pending: null,
  reel: null, holding: false, panelTab: null, bucketFish: SPECIES[0],
  birdIn: 6,
};

const gearTier = id => GEAR.find(x => x.id === id).tiers[g.gear[id]];
const rand = Math.random;

// ---------- persistence (skipped in demo scenes) ----------
function save() {
  if (demo) return;
  try {
    localStorage.setItem('stillwater-save', JSON.stringify({
      coins: g.coins, gear: g.gear, spots: [...g.unlockedSpots], log: g.log,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  if (demo) return;
  try {
    const s = JSON.parse(localStorage.getItem('stillwater-save'));
    if (!s) return;
    g.coins = s.coins ?? g.coins;
    Object.assign(g.gear, s.gear);
    g.unlockedSpots = new Set(s.spots || ['dock']);
    for (const sp of SPECIES) if (s.log?.[sp.id]) g.log[sp.id] = s.log[sp.id];
  } catch { /* a fresh dawn */ }
}

// ---------- helpers ----------
function splash(x, y, n = 16, color = 'rgba(240,252,248,0.95)', power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const sp = (60 + rand() * 170) * power;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.55 + rand() * 0.5, size: 1.6 + rand() * 2.8, color });
  }
  g.ripples.push({ x, y, r: 8, alpha: 0.75 });
  g.ripples.push({ x, y, r: 3, alpha: 0.9 });
}
function sparkle(x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, sp = 24 + rand() * 90;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: 0.8 + rand() * 0.7, size: 1.8 + rand() * 2.6, color: 'rgba(255,216,120,0.95)' });
  }
}
function hintForMode() {
  ui.setHint({
    title: 'A quiet lake at dawn — press <b>Start fishing</b>',
    idle: '<b>Hold</b> to charge your cast, <b>release</b> to throw · farther water, rarer fish',
    charging: 'Release in the <b>green band</b> for the far rings…',
    casting: 'Away it goes…',
    waiting: 'Watch the shadows circle. Wait for the plunge…',
    bite: '<b>It bites! Click now to hook!</b>',
    reeling: '<b>Hold</b> to reel — <b>ease off</b> when the needle hits the red',
    caught: 'Into the bucket it goes.',
  }[g.mode] || '');
}
function setMode(m) { g.mode = m; hintForMode(); }

// ---------- the loop of a cast ----------
function startCharge() {
  if (g.mode !== 'idle') return;
  g.power = 0; g.powerDir = 1;
  setMode('charging');
}
function releaseCast() {
  if (g.mode !== 'charging') return;
  const reach = gearTier('rod').cast;
  g.depth01 = Math.max(0.06, g.power * reach);
  const tx = 520 + g.depth01 * 650 + (rand() - 0.5) * 36;
  const ty = 612 - g.depth01 * 198 + (rand() - 0.5) * 16;
  g.castFrom = rodTip(view());
  g.castTo = { x: tx, y: ty };
  g.castT = 0;
  g.bobber = { x: g.castFrom.x, y: g.castFrom.y, baseY: ty, tilt: 0 };
  setMode('casting');
  sfx.cast();
}
function landBobber() {
  const b = g.bobber;
  b.x = g.castTo.x; b.y = g.castTo.y; b.baseY = g.castTo.y;
  splash(b.x, b.y, 12, 'rgba(240,252,248,0.9)', 0.55);
  sfx.plip();
  const bait = gearTier('bait');
  g.biteIn = (2.4 + rand() * 3.6) * bait.lure * g.spot.biteSpeed;
  g.nibbleAt = [g.biteIn * (0.35 + rand() * 0.2), g.biteIn * (0.68 + rand() * 0.18)];
  g.shadows = [];
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    g.shadows.push({
      species: pickSpecies(g.spot.id, g.phase, g.depth01, g.spot.rareBoost + bait.rare, rand),
      angle: rand() * Math.PI * 2, radius: 130 + rand() * 130,
      speed: (0.25 + rand() * 0.4) * (rand() < 0.5 ? -1 : 1),
      size: 62 + rand() * 62, phase: rand() * 9, alpha: 0.5, x: 0, y: 0, vx: 1,
    });
  }
  setMode('waiting');
}
function startBite() {
  const bait = gearTier('bait');
  const sp = pickSpecies(g.spot.id, g.phase, g.depth01, g.spot.rareBoost + bait.rare, rand);
  g.pending = rollCatch(sp, rand);
  g.biteWindow = sp.rarity >= 2 ? 0.9 : 1.1;
  g.biteFlash = 1;
  splash(g.bobber.x, g.bobber.y, 24, 'rgba(245,253,250,0.98)', 0.9);
  sfx.bite();
  setMode('bite');
}
function missBite() {
  sfx.escape();
  ui.toast('Too slow — it spat the hook and slipped away.');
  g.bobber = null; g.shadows = []; g.pending = null;
  setMode('idle');
}
function hookFish() {
  if (g.mode !== 'bite') return;
  const caught = g.pending;
  const startDist = 46 + g.depth01 * 54;
  g.reel = {
    caught, dist: startDist, startDist, tension: 0.38,
    danger: 0, slack: 0, surgeIn: 1.4 + rand() * 1.6, surge: 0,
    x: g.bobber.x, y: g.bobber.y, surfaceY: g.bobber.y, leap: 0,
  };
  g.shadows = [];
  splash(g.bobber.x, g.bobber.y, 26, 'rgba(245,253,250,0.98)', 1.1);
  sfx.hook();
  setMode('reeling');
}
function loseFish(reason) {
  const sp = g.reel.caught.species;
  splash(g.reel.x, g.reel.surfaceY, 30, 'rgba(240,252,248,0.95)', 1.15);
  if (reason === 'snap') { sfx.snap(); ui.toast(`The line snapped! The ${sp.name} keeps your hook as a souvenir.`); }
  else { sfx.escape(); ui.toast(`Too much slack — the ${sp.name} shook free.`); }
  g.reel = null; g.bobber = null; g.pending = null;
  setLineTension(0);
  setMode('idle');
}
function landFish() {
  const caught = g.reel.caught;
  const sp = caught.species;
  splash(428, 592, 34, 'rgba(245,253,250,0.98)', 1.25);
  if (sp.rarity >= 2) sparkle(428, 540, sp.rarity === 3 ? 42 : 24);
  sfx.land();
  if (sp.rarity >= 2) sfx.rare(); else sfx.coin();
  const entry = g.log[sp.id];
  caught.isNew = entry.count === 0;
  caught.isBest = caught.len > entry.best;
  entry.count++; entry.best = Math.max(entry.best, caught.len); entry.earned += caught.value;
  g.coins += caught.value;
  g.today.count++; g.today.earned += caught.value;
  if (!g.today.best || caught.value > g.today.best.value) g.today.best = caught;
  g.bucketFish = sp;
  g.reel = null; g.bobber = null; g.pending = null;
  setLineTension(0);
  setMode('caught');
  ui.showCatch(g, caught);
  ui.updateHud(g);
  save();
}

// ---------- per-frame updates ----------
function update(dt) {
  g.time += dt;
  for (const r of g.ripples) { r.r += dt * 46; r.alpha -= dt * 0.55; }
  g.ripples = g.ripples.filter(r => r.alpha > 0);
  for (const p of g.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt * 1.15;
  }
  g.particles = g.particles.filter(p => p.life > 0);
  if (g.biteFlash > 0) g.biteFlash = Math.max(0, g.biteFlash - dt * 0.55);
  g.birdIn -= dt;
  if (g.birdIn < 0) { g.birdIn = 7 + rand() * 12; if (g.mode !== 'title') sfx.bird(); }
  if (demo) return; // demo scenes hold their pose; only water and light move

  if (!['title', 'panel', 'dayend'].includes(g.mode)) {
    g.dayLeft -= dt;
    g.dayT = Math.min(1, 1 - g.dayLeft / DAY_LEN);
    g.phase = Math.min(3, Math.floor(g.dayT * 4));
    ui.updateHud(g);
    if (g.dayLeft <= 0) {
      g.reel = null; g.bobber = null; setLineTension(0);
      ui.hideCatch();
      setMode('dayend');
      ui.showDayEnd(g);
      return;
    }
  }

  switch (g.mode) {
    case 'charging': {
      g.power += g.powerDir * dt / 1.05;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      const d = g.power * gearTier('rod').cast;
      g.aim = { x: 520 + d * 650, y: 612 - d * 198 };
      break;
    }
    case 'casting': {
      g.castT += dt / 0.72;
      const t = Math.min(1, g.castT);
      g.bobber.x = g.castFrom.x + (g.castTo.x - g.castFrom.x) * t;
      g.bobber.y = g.castFrom.y + (g.castTo.y - g.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
      if (t >= 1) landBobber();
      break;
    }
    case 'waiting': {
      const b = g.bobber;
      b.y = b.baseY + Math.sin(g.time * 1.8) * 2.4;
      b.tilt = Math.sin(g.time * 1.3) * 0.08;
      for (const s of g.shadows) {
        s.angle += s.speed * dt;
        s.radius = Math.max(34, s.radius - dt * 13);
        const nx = b.x + Math.cos(s.angle) * s.radius;
        s.vx = nx - s.x; s.x = nx;
        s.y = b.baseY + 16 + Math.sin(s.angle) * s.radius * 0.3;
        s.alpha = Math.min(0.62, s.alpha + dt * 0.2);
      }
      g.biteIn -= dt;
      if (g.nibbleAt.length && g.biteIn <= g.nibbleAt[0]) {
        g.nibbleAt.shift();
        b.y += 7; b.tilt = 0.35;
        g.ripples.push({ x: b.x, y: b.baseY, r: 6, alpha: 0.65 });
        sfx.nibble();
      }
      if (g.biteIn <= 0) startBite();
      break;
    }
    case 'bite': {
      const b = g.bobber;
      b.y = b.baseY + 13 + Math.sin(g.time * 22) * 2.5;
      b.tilt = 0.5;
      if (rand() < dt * 9) splash(b.x, b.baseY, 3, 'rgba(245,253,250,0.9)', 0.5);
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) missBite();
      break;
    }
    case 'reeling': {
      const r = g.reel;
      const fight = r.caught.species.fight * (0.75 + r.caught.sizeT * 0.6);
      r.surgeIn -= dt;
      if (r.surgeIn <= 0 && r.surge <= 0) { r.surge = 0.7 + rand() * 0.5; r.surgeIn = 1.7 + rand() * 1.8; }
      const surging = r.surge > 0;
      if (surging) r.surge -= dt;
      if (g.holding) {
        const inSafe = r.tension >= 0.2 && r.tension <= 0.78;
        r.dist -= dt * 13.5 * gearTier('rod').reel * (inSafe ? 1 : 0.5) / (0.8 + fight * 0.35);
        r.tension += dt * (0.42 + fight * 0.22);
      } else {
        r.tension -= dt * 0.72;
        r.dist += dt * 1.1; // it drifts back out while you rest
      }
      if (surging) {
        r.tension += dt * 0.34 * fight;
        r.dist += dt * 4.2 * fight;
        if (rand() < dt * 14) splash(r.x, r.surfaceY, 4, 'rgba(245,253,250,0.92)', 0.8);
      }
      r.tension = Math.max(0, Math.min(1.12, r.tension));
      r.danger = r.tension > 0.9 ? r.danger + dt / gearTier('line').strength : Math.max(0, r.danger - dt * 1.6);
      r.slack = r.tension < 0.07 ? r.slack + dt : 0;
      setLineTension(r.tension);
      const progress = 1 - r.dist / r.startDist;
      r.x = g.castTo.x + (436 - g.castTo.x) * Math.min(1, progress);
      r.surfaceY = g.castTo.y + (592 - g.castTo.y) * Math.min(1, progress);
      r.leap += dt * (surging ? 2.6 : 1.5);
      const leapArc = Math.max(0, Math.sin(r.leap)) ** 3;
      r.y = r.surfaceY - leapArc * (34 + r.caught.len * 0.55);
      if (r.danger > 0.85) return loseFish('snap');
      if (r.slack > 1.7) return loseFish('slack');
      if (r.dist <= 0) return landFish();
      break;
    }
  }
}

function view() {
  const r = g.reel;
  let lineTarget = null, bobber = null, fightFish = null;
  if (g.mode === 'casting' || g.mode === 'waiting' || g.mode === 'bite') {
    bobber = g.bobber;
    lineTarget = g.bobber ? { x: g.bobber.x, y: g.bobber.y - 14 } : null;
  }
  if (g.mode === 'reeling' && r) {
    lineTarget = { x: r.x, y: r.y };
    fightFish = {
      x: r.x, y: r.y, surfaceY: r.surfaceY, species: r.caught.species,
      size: 92 + r.caught.len * 1.55, angle: Math.sin(g.time * 6) * 0.16 - 0.1,
      flip: r.x > 760,
    };
  }
  if (demo === 'rare' && g.bobber) {
    bobber = g.bobber;
    lineTarget = { x: g.bobber.x, y: g.bobber.y - 14 };
  }
  const bend = { charging: 0.3, casting: 0.55, waiting: 0.14, bite: 0.55,
    reeling: r ? r.tension * 0.95 : 0.4, caught: 0.18 }[g.mode] ?? 0.08;
  return {
    time: g.time, dayT: g.dayT, spot: g.spot, shadows: g.shadows,
    ripples: g.ripples, particles: g.particles, bobber, lineTarget, fightFish,
    rodBend: bend, charging: g.mode === 'charging', casting: g.mode === 'casting',
    taut: g.mode === 'reeling' || g.mode === 'bite',
    showRings: g.mode === 'idle' || g.mode === 'charging',
    aim: g.mode === 'idle' || g.mode === 'charging' ? g.aim : null,
    castReach: gearTier('rod').cast,
    biteFlash: g.biteFlash, caughtToday: g.today.count, bucketFish: g.bucketFish,
  };
}

function draw() {
  drawScene(ctx, view());
  if (g.mode === 'charging') drawPowerMeter(ctx, g.power, [0.7, 0.96]);
  if (g.mode === 'reeling' && g.reel) {
    drawTensionGauge(ctx, g.reel.tension, Math.min(1, g.reel.danger / 0.85),
      1 - g.reel.dist / g.reel.startDist, g.reel.surge > 0);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------- input ----------
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
}
canvas.addEventListener('pointermove', e => {
  g.mouse = canvasPos(e);
  if (g.mode === 'idle' && g.mouse.x > 430 && g.mouse.y > 350) g.aim = { ...g.mouse };
});
canvas.addEventListener('pointerdown', e => {
  initAudio();
  if (g.mode === 'idle') startCharge();
  else if (g.mode === 'bite') hookFish();
  else if (g.mode === 'reeling') g.holding = true;
});
window.addEventListener('pointerup', () => {
  if (g.mode === 'charging') releaseCast();
  g.holding = false;
});
window.addEventListener('keydown', e => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    initAudio();
    if (g.mode === 'idle') startCharge();
    else if (g.mode === 'bite') hookFish();
    else if (g.mode === 'reeling') g.holding = true;
    else if (g.mode === 'title') startDay();
    else if (g.mode === 'caught') keepFishing();
  }
  if (e.key >= '1' && e.key <= '4') pickSpot(SPOTS[Number(e.key) - 1]);
  if (e.key === 's' || e.key === 'S') openPanel('shop');
  if (e.key === 'l' || e.key === 'L') openPanel('log');
  if (e.key === 'm' || e.key === 'M') toggleMute();
  if (e.key === 'Escape') closePanel();
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') {
    if (g.mode === 'charging') releaseCast();
    g.holding = false;
  }
});

// ---------- shop / spots / panels ----------
function pickSpot(spot) {
  if (!g.unlockedSpots.has(spot.id)) {
    ui.toast(`${spot.name} is locked — unlock it in the shop for ${spot.cost} coins.`);
    return;
  }
  if (!['idle', 'title', 'caught', 'panel'].includes(g.mode)) {
    ui.toast('Finish this cast before moving spots.');
    return;
  }
  g.spot = spot;
  ui.hideCatch();
  closePanel();
  if (g.mode !== 'title') setMode('idle');
  ui.renderSpots(g, pickSpot);
  ui.toast(`Now fishing: ${spot.name}. ${spot.blurb}`);
}
const actions = {
  buyGear(id) {
    const next = GEAR.find(x => x.id === id).tiers[g.gear[id] + 1];
    if (!next || g.coins < next.cost) return;
    g.coins -= next.cost; g.gear[id]++;
    sfx.buy(); save();
    ui.updateHud(g); ui.renderPanel(g, 'shop', actions);
    ui.toast(`${next.name} is yours.`);
  },
  buySpot(spot) {
    if (g.coins < spot.cost) return;
    g.coins -= spot.cost; g.unlockedSpots.add(spot.id);
    sfx.buy(); save();
    ui.updateHud(g); ui.renderSpots(g, pickSpot); ui.renderPanel(g, 'shop', actions);
    ui.toast(`${spot.name} unlocked — press its button to go.`);
  },
  pickSpot,
};
function openPanel(tab) {
  if (['reeling', 'bite', 'casting', 'charging'].includes(g.mode)) {
    ui.toast('Not while a fish is on — land it first!');
    return;
  }
  initAudio();
  g.panelTab = tab;
  if (g.mode === 'waiting') { g.bobber = null; g.shadows = []; }
  ui.hideCatch();
  setMode('panel');
  ui.renderPanel(g, tab, actions);
}
function closePanel() {
  if (g.mode !== 'panel') return;
  ui.hidePanel();
  setMode('idle');
}
function keepFishing() {
  ui.hideCatch();
  setMode('idle');
}
function toggleMute() {
  initAudio();
  setMuted(!isMuted());
  document.getElementById('btn-mute').textContent = isMuted() ? 'Sound off' : 'Sound on';
}
function startDay() {
  initAudio();
  document.getElementById('title').classList.add('hidden');
  ui.hideDayEnd();
  g.dayLeft = DAY_LEN; g.dayT = 0; g.phase = 0;
  g.today = { count: 0, earned: 0, best: null };
  setMode('idle');
  ui.updateHud(g);
  ui.toast('Dawn on Stillwater. The perch are already rising.');
}

document.getElementById('btn-start').onclick = startDay;
document.getElementById('btn-keep').onclick = keepFishing;
document.getElementById('btn-shop').onclick = () => openPanel('shop');
document.getElementById('btn-log').onclick = () => openPanel('log');
document.getElementById('btn-mute').onclick = toggleMute;
document.getElementById('btn-close').onclick = closePanel;
document.getElementById('btn-nextday').onclick = startDay;
document.getElementById('tab-shop').onclick = () => { g.panelTab = 'shop'; ui.renderPanel(g, 'shop', actions); };
document.getElementById('tab-log').onclick = () => { g.panelTab = 'log'; ui.renderPanel(g, 'log', actions); };

// ---------- demo scenes (deterministic poses for screenshots) ----------
function setupDemo(name) {
  document.getElementById('title').classList.add('hidden');
  g.gear = { rod: 1, line: 1, bait: 1 };
  g.unlockedSpots = new Set(['dock', 'reeds', 'pool', 'cove']);
  const seedLog = (id, count, best, earned) => { g.log[id] = { count, best, earned }; };
  seedLog('perch', 14, 28, 168); seedLog('dace', 9, 22, 81); seedLog('bass', 6, 44, 156);
  seedLog('trout', 4, 41, 132); seedLog('catfish', 2, 66, 118); seedLog('koi', 1, 49, 96);
  if (name === 'cover') {
    g.spot = SPOTS[1]; g.dayT = 0.05; g.phase = 0; g.dayLeft = 228;
    g.coins = 184; g.today = { count: 7, earned: 164, best: null };
    g.bucketFish = SPECIES[0];
    g.castTo = { x: 1010, y: 448 }; g.depth01 = 0.75;
    const koi = SPECIES.find(s => s.id === 'koi');
    g.reel = { caught: { species: koi, len: 49, kg: 1.62, value: 96, sizeT: 0.68 },
      dist: 40, startDist: 88, tension: 0.63, danger: 0, slack: 0,
      surgeIn: 9, surge: 0.8, x: 742, y: 478, surfaceY: 528, leap: 1.2 };
    g.mode = 'reeling';
    splash(742, 528, 20, 'rgba(245,253,250,0.95)', 1);
    ui.setHint('<b>Hold</b> to reel — <b>ease off</b> when the needle hits the red');
  } else if (name === 'bite') {
    g.spot = SPOTS[0]; g.dayT = 0.3; g.phase = 1; g.dayLeft = 168;
    g.coins = 96; g.today = { count: 4, earned: 71, best: null };
    g.bobber = { x: 868, y: 512, baseY: 499, tilt: 0.5 };
    g.castTo = { x: 868, y: 499 }; g.depth01 = 0.55; g.biteFlash = 1;
    const bass = SPECIES.find(s => s.id === 'bass');
    const perch = SPECIES.find(s => s.id === 'perch');
    g.shadows = [
      { species: bass, x: 812, y: 540, vx: 1, size: 118, phase: 2, alpha: 0.62 },
      { species: perch, x: 934, y: 552, vx: -1, size: 84, phase: 5, alpha: 0.55 },
      { species: perch, x: 880, y: 576, vx: 1, size: 72, phase: 8, alpha: 0.45 },
    ];
    g.mode = 'bite';
    splash(868, 499, 18, 'rgba(245,253,250,0.98)', 0.9);
    ui.setHint('<b>It bites! Click now to hook!</b>');
  } else if (name === 'shop') {
    g.spot = SPOTS[1]; g.dayT = 0.08; g.phase = 0; g.dayLeft = 221;
    g.coins = 326; g.today = { count: 9, earned: 212, best: null };
    g.unlockedSpots = new Set(['dock', 'reeds']);
    g.mode = 'panel';
    ui.renderPanel(g, 'shop', actions);
    ui.setHint('Spend the day\'s earnings — farther water, stronger line, glowing bait');
  } else if (name === 'rare') {
    g.spot = SPOTS[3]; g.dayT = 0.93; g.phase = 3; g.dayLeft = 17;
    g.coins = 512; g.today = { count: 11, earned: 388, best: null };
    g.bucketFish = SPECIES.find(s => s.id === 'moon');
    seedLog('moon', 1, 48, 265); seedLog('pike', 3, 71, 171);
    g.bobber = { x: 952, y: 470, baseY: 470, tilt: 0.06 };
    g.castTo = { x: 952, y: 470 }; g.depth01 = 0.85;
    g.mode = 'caught';
    const moon = SPECIES.find(s => s.id === 'moon');
    ui.showCatch(g, { species: moon, len: 48, kg: 1.74, value: 265, sizeT: 0.72, isNew: true, isBest: true });
    sparkle(500, 520, 26);
    ui.setHint('Dusk in the Moonlit Cove — the <b>Golden Moonfish</b> rises');
  }
  ui.updateHud(g);
  ui.renderSpots(g, pickSpot);
}

load();
ui.updateHud(g);
ui.renderSpots(g, pickSpot);
if (demo) setupDemo(demo);
else hintForMode();
requestAnimationFrame(frame);

// A small handle for automated play-testing.
window.__stillwater = {
  g, startDay, startCharge, releaseCast, hookFish,
  setHolding(v) { g.holding = v; },
  skipToBite() { if (g.mode === 'waiting') { g.biteIn = 0.01; g.nibbleAt = []; } },
};
