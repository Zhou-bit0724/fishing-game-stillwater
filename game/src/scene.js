// Painting Stillwater: gradient sky and layered water that carry the mood,
// hills and mist, a wooden dock, the angler, reeds and lily pads — all canvas,
// all procedural, shifting colour as the day runs dawn to dusk.

import { drawFish } from './species.js';

export const W = 1280, H = 720, HORIZON = 332;
export const ROD_HANDLE = { x: 318, y: 492 };

// Day palettes: dawn, morning, afternoon, dusk.
const PALETTES = [
  { skyTop:'#7d9bb8', skyMid:'#f2b183', skyLow:'#ffd9a0', sun:'#fff0c0', sunY:0.7,
    waterTop:'#2e7d7a', waterDeep:'#0e4048', hill:'#4a6b63', hillFar:'#7d9b8d', glow:0.95 },
  { skyTop:'#6fa8cf', skyMid:'#bfe0ea', skyLow:'#fdf3d8', sun:'#fff7d6', sunY:0.4,
    waterTop:'#2b8a86', waterDeep:'#114e55', hill:'#4f7a5e', hillFar:'#8fb09a', glow:0.55 },
  { skyTop:'#5f9fd0', skyMid:'#a8d4e8', skyLow:'#fdeec9', sun:'#fff3c4', sunY:0.34,
    waterTop:'#27807e', waterDeep:'#0f474f', hill:'#4a7358', hillFar:'#87a891', glow:0.5 },
  { skyTop:'#4a4a7d', skyMid:'#c96f5a', skyLow:'#ffb26b', sun:'#ffd9a0', sunY:0.9,
    waterTop:'#2a5f6e', waterDeep:'#0a2e3d', hill:'#33475a', hillFar:'#5d6b7d', glow:1 },
];

function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function paletteAt(dayT, skyShift = 0) {
  const t = Math.min(0.999, Math.max(0, dayT)) * 3;
  const i = Math.floor(t), f = t - i;
  const A = PALETTES[i], B = PALETTES[Math.min(3, i + 1)];
  const out = {};
  for (const k of ['skyTop','skyMid','skyLow','sun','waterTop','waterDeep','hill','hillFar'])
    out[k] = mix(A[k], B[k], f);
  out.sunY = A.sunY + (B.sunY - A.sunY) * f;
  out.glow = A.glow + (B.glow - A.glow) * f;
  if (skyShift > 0) { // the cove is shadier, the pool a little darker
    for (const k of ['skyTop','skyMid','waterTop','waterDeep','hill'])
      out[k] = mix(rgbToHex(out[k]), '#16283d', skyShift * 0.45);
  }
  return out;
}
function rgbToHex(rgb) {
  const m = rgb.match(/\d+/g).map(Number);
  return '#' + m.map(v => v.toString(16).padStart(2, '0')).join('');
}

// Deterministic scatter so reeds, pads and sparkles sit still between frames.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function drawScene(ctx, v) {
  const pal = paletteAt(v.dayT, v.spot.skyShift);
  const t = v.time;
  drawSky(ctx, pal, t, v);
  drawHills(ctx, pal, t);
  drawWater(ctx, pal, t, v);
  if (v.showRings) drawDepthRings(ctx, v);
  drawLilyPads(ctx, t, v.spot.id);
  drawShadows(ctx, v);
  drawRipples(ctx, v.ripples);
  if (v.fightFish) drawFightFish(ctx, v);
  drawDock(ctx, pal, t, v);
  drawLineAndBobber(ctx, v, pal);
  drawReeds(ctx, t, v.spot.id);
  drawParticles(ctx, v.particles);
  // soft vignette to seat the scene
  const vg = ctx.createRadialGradient(W/2, H/2, H*0.42, W/2, H/2, H*0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,26,30,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawSky(ctx, pal, t, v) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 30);
  // sun, low and warm at dawn and dusk
  const sunX = 880, sunY = 40 + pal.sunY * (HORIZON - 70);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300);
  glow.addColorStop(0, `rgba(255,236,180,${0.75 * pal.glow})`);
  glow.addColorStop(0.25, `rgba(255,205,140,${0.35 * pal.glow})`);
  glow.addColorStop(1, 'rgba(255,205,140,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, HORIZON + 40);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  if (v.spot.id === 'cove' || v.dayT > 0.82) { // a pale moon rises over the cove
    ctx.fillStyle = 'rgba(250,246,225,0.92)';
    ctx.beginPath(); ctx.arc(1120, 92, 24, 0, 7); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(1132, 84, 20, 0, 7); ctx.fill();
  }
  // drifting clouds, lit from beneath
  const rnd = seeded(1234);
  for (let i = 0; i < 7; i++) {
    const cx = ((rnd() * 1500 + t * (4 + i)) % 1500) - 120;
    const cy = 36 + rnd() * 150, s = 0.7 + rnd() * 1.1;
    ctx.fillStyle = `rgba(255,244,226,${0.2 + pal.glow * 0.14})`;
    for (const [ox, oy, r] of [[0,0,58],[-58,7,40],[58,8,44],[10,-13,42],[-24,-9,36]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s, r * s, r * 0.3 * s, 0, 0, 7); ctx.fill();
    }
  }
  // distant birds
  ctx.strokeStyle = 'rgba(40,55,60,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((t * 14 + i * 330) % 1500) - 100;
    const by = 84 + i * 26 + Math.sin(t * 0.7 + i * 2) * 7;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, pal, t) {
  const ridge = (base, amp, seed, color) => {
    const rnd = seeded(seed);
    const pts = [];
    for (let x = 0; x <= W; x += 80) pts.push([x, base - rnd() * amp]);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 4);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(W, HORIZON + 4); ctx.closePath(); ctx.fill();
    return pts;
  };
  ridge(HORIZON - 46, 92, 77, pal.hillFar);
  const near = ridge(HORIZON - 6, 54, 31, pal.hill);
  // pine silhouettes along the near ridge
  ctx.fillStyle = pal.hill;
  const rnd = seeded(99);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W;
    const seg = Math.min(near.length - 2, Math.floor(x / 80));
    const y = near[seg][1] + (near[seg + 1][1] - near[seg][1]) * ((x % 80) / 80);
    const h = 20 + rnd() * 26;
    ctx.beginPath();
    ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.24, y + 2); ctx.lineTo(x + h * 0.24, y + 2);
    ctx.closePath(); ctx.fill();
  }
  // morning mist over the far shore
  for (let i = 0; i < 3; i++) {
    const y = HORIZON - 26 + i * 13;
    const g = ctx.createLinearGradient(0, y - 12, 0, y + 12);
    g.addColorStop(0, 'rgba(255,248,232,0)');
    g.addColorStop(0.5, `rgba(255,248,232,${0.20 - i * 0.045})`);
    g.addColorStop(1, 'rgba(255,248,232,0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.sin(t * 0.05 + i) * 30 - 30, y - 12, W + 60, 24);
  }
}

function drawWater(ctx, pal, t, v) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, pal.waterTop); g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // sky reflection sheen near the horizon
  const sheen = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 120);
  sheen.addColorStop(0, 'rgba(255,220,170,0.34)'); sheen.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = sheen; ctx.fillRect(0, HORIZON, W, 120);
  // sun glitter path
  const rnd = seeded(555);
  for (let i = 0; i < 90; i++) {
    const y = HORIZON + 8 + Math.pow(rnd(), 1.4) * (H - HORIZON - 30);
    const spread = 26 + (y - HORIZON) * 0.42;
    const x = 880 + (rnd() - 0.5) * 2 * spread + Math.sin(t * 1.6 + i * 2.3) * 7;
    const wdt = 8 + rnd() * 30 * ((y - HORIZON) / 380 + 0.3);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + i * 1.37));
    ctx.fillStyle = `rgba(255,226,160,${0.30 * tw * pal.glow})`;
    ctx.beginPath(); ctx.ellipse(x, y, wdt / 2, 1.7, 0, 0, 7); ctx.fill();
  }
  // slow horizontal ripple strokes everywhere
  const rnd2 = seeded(808);
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const y = HORIZON + 14 + rnd2() * (H - HORIZON - 26);
    const x = rnd2() * W + Math.sin(t * 0.5 + i) * 12;
    const len = 18 + rnd2() * 54;
    ctx.strokeStyle = `rgba(220,245,240,${0.05 + rnd2() * 0.08})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
}

function drawDepthRings(ctx, v) {
  const rings = [
    { x: 590, y: 596, rx: 120, label: 'near' },
    { x: 820, y: 512, rx: 150, label: 'middle' },
    { x: 1065, y: 428, rx: 165, label: 'far — rarer fish' },
  ];
  ctx.save();
  ctx.font = '700 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  rings.forEach((r, i) => {
    const reachable = (i + 1) / 3 <= v.castReach + 0.01;
    const pulse = 1 + Math.sin(v.time * 2 + i) * 0.012;
    ctx.strokeStyle = reachable ? 'rgba(255,238,200,0.55)' : 'rgba(255,238,200,0.18)';
    ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.rx * pulse, r.rx * 0.3 * pulse, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = reachable ? 'rgba(255,244,214,0.85)' : 'rgba(255,244,214,0.4)';
    ctx.fillText(reachable ? r.label : r.label + ' (better rod)', r.x, r.y + r.rx * 0.3 + 22);
  });
  // aim marker
  if (v.aim) {
    ctx.strokeStyle = 'rgba(255,201,120,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(v.aim.x, v.aim.y, 26, 9, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(v.aim.x, v.aim.y, 7, 3, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function drawLilyPads(ctx, t, spotId) {
  const rnd = seeded(spotId === 'reeds' ? 41 : 23);
  const count = spotId === 'reeds' ? 13 : spotId === 'cove' ? 7 : 9;
  for (let i = 0; i < count; i++) {
    const x = 430 + rnd() * 810, y = 470 + rnd() * 220, r = 17 + rnd() * 26;
    const bob = Math.sin(t * 0.9 + i * 1.9) * 2;
    ctx.fillStyle = 'rgba(38,92,62,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.arc(x, y + bob, r, 0.5 + i, Math.PI * 2 - 0.35 + i);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,190,130,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y + bob, r * 0.72, 0.7 + i, Math.PI * 1.7 + i); ctx.stroke();
    if (i % 4 === 0) { // a small pink lotus
      ctx.fillStyle = '#f2a7bb';
      for (let p = -1; p <= 1; p++) {
        ctx.beginPath();
        ctx.ellipse(x + p * 6, y + bob - 6 - (p === 0 ? 4 : 0), 5.5, 9, p * 0.45, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#f7d774';
      ctx.beginPath(); ctx.arc(x, y + bob - 7, 3.4, 0, 7); ctx.fill();
    }
  }
}

function drawShadows(ctx, v) {
  for (const s of v.shadows) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.translate(s.x, s.y + 14);
    ctx.scale(s.vx >= 0 ? -1 : 1, 0.62);
    drawFish(ctx, 0, 0, s.size, s.species, v.time * 5 + s.phase, true);
    ctx.restore();
  }
}

function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    ctx.strokeStyle = `rgba(235,250,245,${r.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 7); ctx.stroke();
  }
}

function drawFightFish(ctx, v) {
  const f = v.fightFish;
  // churned water where the fish fights
  ctx.strokeStyle = 'rgba(240,252,248,0.75)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const r = 22 + i * 15 + Math.sin(v.time * 7 + i * 2) * 4;
    ctx.beginPath(); ctx.ellipse(f.x, f.surfaceY, r, r * 0.3, 0, 0, 7); ctx.stroke();
  }
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  if (f.flip) ctx.scale(-1, 1);
  drawFish(ctx, 0, 0, f.size, f.species, v.time * 11);
  ctx.restore();
}

function drawDock(ctx, pal, t, v) {
  // posts into the water
  ctx.fillStyle = '#4c3626';
  for (const [x, y, h] of [[70, 612, 96], [205, 596, 104], [340, 580, 108]]) {
    ctx.fillRect(x, y, 17, h);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y + h - 12, 17, 3);
    ctx.fillStyle = '#4c3626';
  }
  // planks, running from the left edge to the angler's seat
  const topY = 566, endX = 392;
  for (let i = 0; i < 7; i++) {
    const y = topY + i * 17, inset = i * 9;
    ctx.fillStyle = ['#8a5f3c', '#7d5534', '#94663f'][i % 3];
    ctx.beginPath();
    ctx.moveTo(0, y + 16); ctx.lineTo(endX - inset, y + 4);
    ctx.lineTo(endX - inset, y + 19); ctx.lineTo(0, y + 33);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(50,32,18,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // grain lines + nails
  ctx.strokeStyle = 'rgba(60,38,20,0.35)'; ctx.lineWidth = 1.2;
  const rnd = seeded(64);
  for (let i = 0; i < 22; i++) {
    const y = topY + 6 + rnd() * 108, x = rnd() * 300;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 42 + rnd() * 70, y - 3); ctx.stroke();
  }
  // bucket with the day's catch peeking out
  ctx.fillStyle = '#5d6d72';
  ctx.beginPath();
  ctx.moveTo(196, 548); ctx.lineTo(248, 548); ctx.lineTo(240, 596); ctx.lineTo(204, 596);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#74868c'; ctx.fillRect(193, 542, 58, 9);
  if (v.caughtToday > 0) {
    ctx.save(); ctx.translate(222, 540); ctx.rotate(-0.7);
    drawFish(ctx, 0, 0, 52, v.bucketFish, t * 2);
    ctx.restore();
  }
  // lantern, lit as the light fades
  const lit = 0.35 + pal.glow * 0.65;
  const lg = ctx.createRadialGradient(96, 512, 4, 96, 512, 86);
  lg.addColorStop(0, `rgba(255,196,100,${0.55 * lit})`); lg.addColorStop(1, 'rgba(255,196,100,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 420, 200, 190);
  ctx.fillStyle = '#3a2c20'; ctx.fillRect(84, 488, 24, 6); ctx.fillRect(84, 532, 24, 6);
  ctx.fillRect(86, 488, 4, 50); ctx.fillRect(102, 488, 4, 50);
  ctx.fillStyle = `rgba(255,205,110,${0.55 + lit * 0.45})`;
  ctx.fillRect(90, 496, 12, 34);
  ctx.beginPath(); ctx.arc(96, 484, 8, Math.PI, 0); ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 3; ctx.stroke();

  drawAngler(ctx, v);
}

function drawAngler(ctx, v) {
  const hip = { x: 318, y: 556 };
  const bend = v.rodBend; // 0 relaxed .. 1 fully loaded
  // legs, seated at the dock's edge, boots dangling
  ctx.strokeStyle = '#3d4a52'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(hip.x + 34, hip.y + 12); ctx.lineTo(hip.x + 36, hip.y + 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hip.x - 6, hip.y + 4); ctx.lineTo(hip.x + 20, hip.y + 18); ctx.lineTo(hip.x + 18, hip.y + 56); ctx.stroke();
  ctx.fillStyle = '#2c2119';
  ctx.beginPath(); ctx.ellipse(hip.x + 42, hip.y + 56, 13, 6, 0.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hip.x + 24, hip.y + 60, 13, 6, 0.2, 0, 7); ctx.fill();
  // coat
  const lean = bend * 7 + (v.charging ? -6 : 0);
  ctx.fillStyle = '#b5563c';
  ctx.beginPath();
  ctx.moveTo(hip.x - 24, hip.y + 8);
  ctx.quadraticCurveTo(hip.x - 28 + lean, hip.y - 58, hip.x - 4 + lean, hip.y - 76);
  ctx.quadraticCurveTo(hip.x + 22 + lean, hip.y - 70, hip.x + 20, hip.y + 6);
  ctx.quadraticCurveTo(hip.x, hip.y + 16, hip.x - 24, hip.y + 8);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0'; // scarf
  ctx.beginPath(); ctx.ellipse(hip.x + 2 + lean, hip.y - 74, 17, 8, 0.15, 0, 7); ctx.fill();
  // head + wide hat
  const head = { x: hip.x + 4 + lean, y: hip.y - 96 };
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(head.x, head.y, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath(); ctx.ellipse(head.x + 3, head.y - 10, 30, 7, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(head.x, head.y - 17, 17, 11, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b5563c'; ctx.fillRect(head.x - 17, head.y - 19, 34, 5);
  // arms to the rod handle
  ctx.strokeStyle = '#a34c34'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(hip.x + 8 + lean, hip.y - 62);
  ctx.quadraticCurveTo(hip.x + 26, hip.y - 46, ROD_HANDLE.x + 16, ROD_HANDLE.y + 8); ctx.stroke();
  ctx.strokeStyle = '#b5563c';
  ctx.beginPath(); ctx.moveTo(hip.x + 2 + lean, hip.y - 56);
  ctx.quadraticCurveTo(hip.x + 14, hip.y - 38, ROD_HANDLE.x - 4, ROD_HANDLE.y + 14); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x + 14, ROD_HANDLE.y + 8, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x - 5, ROD_HANDLE.y + 14, 7, 0, 7); ctx.fill();
  // the rod itself, bending under load; tip position is shared with the line
  const tip = rodTip(v);
  ctx.strokeStyle = '#6d4a2c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(ROD_HANDLE.x - 26, ROD_HANDLE.y + 26);
  ctx.quadraticCurveTo(ROD_HANDLE.x + 74, ROD_HANDLE.y - 62, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(ROD_HANDLE.x + 30, ROD_HANDLE.y - 30);
  ctx.quadraticCurveTo(ROD_HANDLE.x + 96, ROD_HANDLE.y - 84 - bend * 6, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#3a3f45';
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x + 2, ROD_HANDLE.y + 24, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9cfd4';
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x + 2, ROD_HANDLE.y + 24, 5.5, 0, 7); ctx.fill();
}

export function rodTip(v) {
  const bend = v.rodBend;
  const lift = v.charging ? -46 : v.casting ? -70 : 0;
  return {
    x: ROD_HANDLE.x + 196 - bend * 46,
    y: ROD_HANDLE.y - 128 + bend * 58 + lift + Math.sin(v.time * 1.4) * 2.5,
  };
}

function drawLineAndBobber(ctx, v, pal) {
  const tip = rodTip(v);
  const target = v.lineTarget; // {x,y} or null when no cast is out
  if (!target) return;
  const sag = v.taut ? 4 : Math.max(18, (target.x - tip.x) * 0.16);
  ctx.strokeStyle = 'rgba(245,250,248,0.85)'; ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag * 0.4, target.x, target.y);
  ctx.stroke();
  if (v.bobber) {
    const b = v.bobber;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.tilt || 0);
    ctx.fillStyle = '#c9503c';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,25,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -20); ctx.stroke();
    ctx.fillStyle = '#e9b44c';
    ctx.beginPath(); ctx.arc(0, -22, 4, 0, 7); ctx.fill();
    ctx.restore();
    if (v.biteFlash > 0) { // the unmistakable "!" over a bite
      const s = 1 + (1 - v.biteFlash) * 0.25;
      ctx.save();
      ctx.translate(b.x, b.y - 58);
      ctx.scale(s, s);
      ctx.fillStyle = '#c9503c';
      ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 7;
      ctx.font = '900 54px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }
}

function drawReeds(ctx, t, spotId) {
  const clumps = spotId === 'reeds'
    ? [[36, 720], [1210, 720], [1140, 720], [90, 720], [468, 720]]
    : [[30, 720], [1226, 720], [1160, 720]];
  const rnd = seeded(2024);
  for (const [cx, base] of clumps) {
    const blades = 16;
    for (let i = 0; i < blades; i++) {
      const x = cx + (rnd() - 0.5) * 86;
      const h = 120 + rnd() * 150;
      const sway = Math.sin(t * 1.1 + x * 0.05) * 9;
      ctx.strokeStyle = `rgba(${34 + rnd() * 30},${96 + rnd() * 40},${58 + rnd() * 22},0.95)`;
      ctx.lineWidth = 4.5 - (i % 3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway * 0.4, base - h * 0.6, x + sway + (rnd() - 0.5) * 22, base - h);
      ctx.stroke();
      if (i % 5 === 0) { // cattail head
        const hx = x + sway, hy = base - h;
        ctx.fillStyle = '#6d4a2c';
        ctx.beginPath(); ctx.ellipse(hx, hy + 16, 6, 20, sway * 0.01, 0, 7); ctx.fill();
      }
    }
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- gauges drawn over the scene: cast power and line tension ----
export function drawPowerMeter(ctx, power, sweet) {
  const x = 470, y = 648, w = 340, h = 22;
  ctx.save();
  ctx.fillStyle = 'rgba(10,42,44,0.72)';
  roundRect(ctx, x - 14, y - 34, w + 28, h + 50, 14); ctx.fill();
  ctx.fillStyle = '#ffeecb'; ctx.font = '700 15px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 12);
  ctx.fillStyle = 'rgba(255,247,232,0.25)';
  roundRect(ctx, x, y, w, h, 11); ctx.fill();
  // sweet-spot band for the far rings
  ctx.fillStyle = 'rgba(120,220,150,0.55)';
  ctx.fillRect(x + w * sweet[0], y, w * (sweet[1] - sweet[0]), h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc98a'); grad.addColorStop(0.65, '#e9b44c'); grad.addColorStop(1, '#c9503c');
  ctx.fillStyle = grad;
  if (power > 0.01) { roundRect(ctx, x, y, Math.max(h, w * power), h, 11); ctx.fill(); }
  ctx.restore();
}

export function drawTensionGauge(ctx, tension, danger, progress, surging) {
  const x = 1196, y = 190, w = 30, h = 330;
  ctx.save();
  ctx.fillStyle = 'rgba(10,42,44,0.72)';
  roundRect(ctx, x - 52, y - 46, w + 104, h + 96, 16); ctx.fill();
  ctx.fillStyle = '#ffeecb'; ctx.font = '700 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LINE', x + w / 2, y - 24);
  ctx.fillText('TENSION', x + w / 2, y - 6);
  // zones: slack (blue), safe (green), danger (red)
  const zones = [[0, 0.22, '#5b8fc9'], [0.22, 0.72, '#69b96f'], [0.72, 1, '#c9503c']];
  for (const [a, b, c] of zones) {
    ctx.fillStyle = c; ctx.globalAlpha = 0.85;
    ctx.fillRect(x, y + h * (1 - b), w, h * (b - a));
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,247,232,0.7)'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // needle
  const ny = y + h * (1 - Math.min(1, tension));
  ctx.fillStyle = surging ? '#ff5a3c' : '#fff7e8';
  ctx.beginPath();
  ctx.moveTo(x - 14, ny); ctx.lineTo(x - 2, ny - 9); ctx.lineTo(x - 2, ny + 9);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 2, ny - 2.5, w + 4, 5);
  if (danger > 0) { // line about to snap
    ctx.fillStyle = `rgba(255,80,50,${0.35 + danger * 0.6})`;
    ctx.font = '900 17px Verdana, sans-serif';
    ctx.fillText('SNAPPING!', x + w / 2, y + h + 26);
  } else {
    ctx.fillStyle = '#ffeecb'; ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillText(surging ? 'IT RUNS!' : tension < 0.22 ? 'too slack' : 'hold… ease…', x + w / 2, y + h + 26);
  }
  // reel-in progress under the gauge label
  ctx.fillStyle = 'rgba(255,247,232,0.25)';
  roundRect(ctx, x - 40, y + h + 36, w + 80, 12, 6); ctx.fill();
  ctx.fillStyle = '#e9b44c';
  if (progress > 0.01) { roundRect(ctx, x - 40, y + h + 36, Math.max(12, (w + 80) * progress), 12, 6); ctx.fill(); }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
