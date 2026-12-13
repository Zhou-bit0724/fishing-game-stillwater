// Stillwater's fish, fishing spots and tackle — the game's data tables,
// plus the hand-drawn-feeling fish painter used on catch cards and the log.

export const RARITY = [
  { name: 'Common',   color: '#7a8b6f' },
  { name: 'Uncommon', color: '#2e7d6b' },
  { name: 'Rare',     color: '#2b6cb0' },
  { name: 'Legendary', color: '#b97f1e' },
];

// phases: which parts of the day the fish feeds in (0 dawn, 1 morning, 2 afternoon, 3 dusk)
// spots:  which waters it lives in;  depth: how far out it likes the bobber (0 near, 1 far)
export const SPECIES = [
  { id:'perch',   name:'Sun Perch',      rarity:0, base:9,   len:[14,30],  kg:0.012, fight:0.55, depth:0.25,
    phases:[0,1,2,3], spots:['dock','reeds','pool','cove'],
    body:'#e8a13c', belly:'#f7dc9a', fin:'#c96a2e', pattern:'stripes', shape:'round' },
  { id:'dace',    name:'Silver Dace',    rarity:0, base:7,   len:[12,24],  kg:0.008, fight:0.45, depth:0.4,
    phases:[0,1,2,3], spots:['dock','reeds','pool'],
    body:'#b9c9c9', belly:'#eef4f2', fin:'#7fa3a3', pattern:'shine', shape:'slim' },
  { id:'bass',    name:'Pond Bass',      rarity:1, base:20,  len:[26,48],  kg:0.02,  fight:0.9,  depth:0.45,
    phases:[1,2,3],   spots:['dock','reeds','pool'],
    body:'#5d7d4a', belly:'#d9e2b8', fin:'#415c33', pattern:'band', shape:'round' },
  { id:'trout',   name:'Speckled Trout', rarity:1, base:26,  len:[24,44],  kg:0.016, fight:1.0,  depth:0.65,
    phases:[0,1,3],   spots:['pool','cove','reeds'],
    body:'#8a7a5c', belly:'#efe3c2', fin:'#b0653a', pattern:'spots', shape:'slim' },
  { id:'catfish', name:'Marble Catfish', rarity:2, base:44,  len:[40,78],  kg:0.045, fight:1.25, depth:0.7,
    phases:[2,3],     spots:['pool','reeds','cove'],
    body:'#5a5f6e', belly:'#c9cdd6', fin:'#3e4350', pattern:'marble', shape:'broad', whiskers:true },
  { id:'pike',    name:'Reed Pike',      rarity:2, base:52,  len:[45,85],  kg:0.028, fight:1.45, depth:0.55,
    phases:[0,2,3],   spots:['reeds','cove'],
    body:'#4f7a52', belly:'#e3ecc4', fin:'#a84f35', pattern:'beans', shape:'long' },
  { id:'koi',     name:'Ember Koi',      rarity:2, base:85,  len:[32,58],  kg:0.03,  fight:1.15, depth:0.6,
    phases:[0,1,3],   spots:['cove','pool'],
    body:'#f3ead8', belly:'#fffaf0', fin:'#e08a4c', pattern:'patches', shape:'round' },
  { id:'moon',    name:'Golden Moonfish',rarity:3, base:240, len:[36,55],  kg:0.035, fight:1.7,  depth:0.85,
    phases:[0,3],     spots:['cove','pool'],
    body:'#f2c14e', belly:'#ffedb8', fin:'#d99a26', pattern:'crescent', shape:'round', glow:true },
];

export const SPOTS = [
  { id:'dock',  name:'Old Dock',     cost:0,   blurb:'Perch and dace under the planks. Honest, easy water.',
    skyShift:0,    rareBoost:0,   biteSpeed:1 },
  { id:'reeds', name:'Reed Beds',    cost:60,  blurb:'Pike lurk in the green. Bass at first light.',
    skyShift:0.12, rareBoost:0.7, biteSpeed:0.95 },
  { id:'pool',  name:'Deep Pool',    cost:150, blurb:'Cold, dark and deep — trout, catfish, koi.',
    skyShift:0.3,  rareBoost:1.3, biteSpeed:0.9 },
  { id:'cove',  name:'Moonlit Cove', cost:300, blurb:'Still black water. Something golden rises at dusk.',
    skyShift:0.55, rareBoost:2.1, biteSpeed:0.85 },
];

export const GEAR = [
  { id:'rod', name:'Rod', tiers:[
    { name:'Willow Switch',  cost:0,   desc:'A bent branch and hope. Casts to the near rings.', cast:0.62, reel:1 },
    { name:'Split-Cane Rod', cost:70,  desc:'Reaches the middle water; reels 25% faster.',      cast:0.82, reel:1.25 },
    { name:'Dawnlight Rod',  cost:190, desc:'Casts to the far rings where the old fish wait.',  cast:1,    reel:1.55 },
  ]},
  { id:'line', name:'Line', tiers:[
    { name:'Cotton Thread', cost:0,   desc:'Snaps if you bully it. Mind the red zone.',   strength:1 },
    { name:'Braided Silk',  cost:60,  desc:'Forgives a longer fight in the red.',         strength:1.6 },
    { name:'Moonspun Line', cost:170, desc:'Nearly unbreakable, sings when taut.',        strength:2.4 },
  ]},
  { id:'bait', name:'Bait', tiers:[
    { name:'Bread Crumb',   cost:0,   desc:'Perch love it. Everything else tolerates it.', lure:1,   rare:0 },
    { name:'Garden Worms',  cost:50,  desc:'Bites come quicker, better fish nose closer.', lure:0.72, rare:0.5 },
    { name:'Firefly Lure',  cost:150, desc:'Glows under water. Rare fish cannot resist.',  lure:0.52, rare:1.2 },
  ]},
];

// Weighted pick for a bite: spot, day phase, cast depth and bait all pull the odds.
export function pickSpecies(spotId, phase, depth01, rareBoost, rand) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    let w = [46, 24, 11, 2.6][sp.rarity];
    if (!sp.phases.includes(phase)) w *= 0.12;                    // wrong time of day
    w *= 1 - Math.min(0.85, Math.abs(sp.depth - depth01) * 1.15); // wrong depth
    if (sp.rarity >= 2) w *= 1 + rareBoost;
    if (sp.rarity === 3) w *= 1 + rareBoost * 0.8;
    pool.push([sp, Math.max(w, 0.05)]);
  }
  let total = pool.reduce((s, p) => s + p[1], 0);
  let roll = rand() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[0][0];
}

export function rollCatch(sp, rand) {
  const t = Math.pow(rand(), 1.4);                       // big ones are rarer
  const len = Math.round(sp.len[0] + (sp.len[1] - sp.len[0]) * t);
  const kg = +(sp.kg * len * (0.85 + rand() * 0.4)).toFixed(2);
  const value = Math.max(3, Math.round(sp.base * (0.55 + t * 1.15)));
  return { species: sp, len, kg, value, sizeT: t };
}

// Paint one fish, facing left, centred on (x, y); size = body length in px.
export function drawFish(ctx, x, y, size, sp, wiggle = 0, silhouette = false) {
  const L = size, H = size * (sp.shape === 'long' ? 0.26 : sp.shape === 'slim' ? 0.34 : sp.shape === 'broad' ? 0.42 : 0.46);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(wiggle) * 0.06);
  const body = silhouette ? 'rgba(10,40,44,0.85)' : sp.body;
  const belly = silhouette ? 'rgba(10,40,44,0.85)' : sp.belly;
  const fin = silhouette ? 'rgba(10,40,44,0.7)' : sp.fin;
  if (sp.glow && !silhouette) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.85);
    g.addColorStop(0, 'rgba(255,214,110,0.55)'); g.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, 7); ctx.fill();
  }
  // tail, sweeping with the wiggle
  const sweep = Math.sin(wiggle * 2) * H * 0.35;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.34, 0);
  ctx.quadraticCurveTo(L * 0.52, -H * 0.55 + sweep, L * 0.62, -H * 0.72 + sweep);
  ctx.quadraticCurveTo(L * 0.54, sweep * 0.4, L * 0.62, H * 0.72 + sweep);
  ctx.quadraticCurveTo(L * 0.52, H * 0.55 + sweep, L * 0.34, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.12, -H * 0.85, L * 0.3, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.1, -H * 0.3, -L * 0.05, -H * 0.42);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, 0);
  ctx.quadraticCurveTo(-L * 0.34, -H * 0.58, L * 0.05, -H * 0.5);
  ctx.quadraticCurveTo(L * 0.36, -H * 0.42, L * 0.42, 0);
  ctx.quadraticCurveTo(L * 0.36, H * 0.42, L * 0.05, H * 0.5);
  ctx.quadraticCurveTo(-L * 0.34, H * 0.58, -L * 0.5, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (!silhouette) paintPattern(ctx, L, H, sp);
  ctx.restore();
  // pectoral fin over the body
  ctx.fillStyle = fin; ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, H * 0.12);
  ctx.quadraticCurveTo(-L * 0.02, H * 0.55, L * 0.1, H * 0.5);
  ctx.quadraticCurveTo(-L * 0.04, H * 0.22, -L * 0.18, H * 0.12);
  ctx.fill(); ctx.globalAlpha = 1;
  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(30,40,35,0.35)'; ctx.lineWidth = Math.max(1.4, L * 0.012);
  ctx.beginPath(); ctx.arc(-L * 0.2, 0, H * 0.42, -1.1, 1.1); ctx.stroke();
  if (!silhouette) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-L * 0.36, -H * 0.14, L * 0.045, 0, 7); ctx.fill();
    ctx.fillStyle = '#1d2a2a'; ctx.beginPath(); ctx.arc(-L * 0.37, -H * 0.14, L * 0.026, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-L * 0.385, -H * 0.2, L * 0.01, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,40,35,0.5)';
  ctx.beginPath(); ctx.arc(-L * 0.47, H * 0.1, L * 0.045, 0.4, 2.2); ctx.stroke();
  if (sp.whiskers && !silhouette) {
    ctx.strokeStyle = 'rgba(40,45,55,0.75)'; ctx.lineWidth = Math.max(1.2, L * 0.01);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.47, s * H * 0.08);
      ctx.quadraticCurveTo(-L * 0.66, s * H * (0.25 + i * 0.22), -L * (0.78 - i * 0.08), s * H * (0.4 + i * 0.3));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function paintPattern(ctx, L, H, sp) {
  const ink = 'rgba(40,45,30,0.4)';
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = ink;
    for (let i = 0; i < 5; i++) {
      const x = -L * 0.22 + i * L * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -H * 0.55); ctx.quadraticCurveTo(x + L * 0.05, 0, x, H * 0.55);
      ctx.lineTo(x + L * 0.045, H * 0.55); ctx.quadraticCurveTo(x + L * 0.09, 0, x + L * 0.045, -H * 0.55);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'beans') {
    ctx.fillStyle = sp.pattern === 'spots' ? 'rgba(70,45,30,0.55)' : 'rgba(235,242,200,0.6)';
    let seed = 7;
    for (let i = 0; i < 26; i++) {
      seed = (seed * 37 + 11) % 997;
      const x = -L * 0.42 + (seed % 80) / 80 * L * 0.78;
      seed = (seed * 37 + 11) % 997;
      const y = -H * 0.4 + (seed % 80) / 80 * H * 0.8;
      ctx.beginPath(); ctx.ellipse(x, y, L * 0.022, L * 0.014, 0.4, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = '#d96f32';
    const blobs = [[-0.3,-0.18,0.16],[-0.02,0.12,0.2],[0.22,-0.15,0.14],[0.05,-0.32,0.11]];
    for (const [bx, by, r] of blobs) {
      ctx.beginPath(); ctx.ellipse(bx * L, by * H * 2, r * L * 0.62, r * H * 0.9, 0.5, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'band') {
    ctx.strokeStyle = 'rgba(35,55,30,0.55)'; ctx.lineWidth = H * 0.16;
    ctx.beginPath(); ctx.moveTo(-L * 0.42, H * 0.05);
    ctx.quadraticCurveTo(0, -H * 0.05, L * 0.4, 0); ctx.stroke();
  } else if (sp.pattern === 'marble') {
    ctx.fillStyle = 'rgba(210,215,225,0.35)';
    const blobs = [[-0.25,-0.2,0.2],[0.05,0.18,0.24],[0.28,-0.12,0.16]];
    for (const [bx, by, r] of blobs) {
      ctx.beginPath(); ctx.ellipse(bx * L, by * H * 2, r * L * 0.7, r * H, -0.4, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'crescent') {
    ctx.fillStyle = 'rgba(255,250,225,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.02, -H * 0.05, H * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.arc(L * 0.02 + H * 0.16, -H * 0.14, H * 0.26, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    for (const [sx, sy] of [[-0.3,-0.25],[0.26,0.2],[-0.12,0.3]]) {
      ctx.beginPath(); ctx.arc(sx * L, sy * H, L * 0.016, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'shine') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(0, -H * 0.22, L * 0.34, H * 0.13, 0, 0, 7); ctx.fill();
  }
}
