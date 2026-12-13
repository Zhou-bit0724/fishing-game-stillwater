// Paper-card interface for Stillwater: HUD pills, spot buttons, the tackle
// shop, the catch log, the catch card and the end-of-day tally.

import { SPECIES, SPOTS, GEAR, RARITY, drawFish } from './species.js';

const $ = id => document.getElementById(id);
export const PHASE_NAMES = ['Dawn', 'Morning', 'Afternoon', 'Dusk'];

export function updateHud(g) {
  $('coins').textContent = g.coins;
  $('caught').textContent = g.today.count;
  $('clock').textContent = PHASE_NAMES[g.phase];
  const left = Math.max(0, Math.ceil(g.dayLeft));
  $('dayleft').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
}

export function setHint(html) { $('hint').innerHTML = html; }

let toastTimer = 0;
export function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, ms);
}

export function renderSpots(g, onPick) {
  const box = $('spots');
  box.innerHTML = '';
  SPOTS.forEach((spot, i) => {
    const b = document.createElement('button');
    const owned = g.unlockedSpots.has(spot.id);
    b.textContent = owned ? `${i + 1} · ${spot.name}` : `${spot.name} · ${spot.cost}c`;
    b.className = g.spot.id === spot.id ? 'on' : '';
    b.title = spot.blurb;
    b.onclick = () => onPick(spot);
    box.appendChild(b);
  });
}

export function showCatch(g, caught) {
  const sp = caught.species;
  $('catch-rarity').textContent = RARITY[sp.rarity].name + (caught.isNew ? ' · new species!' : '');
  $('catch-rarity').style.color = RARITY[sp.rarity].color;
  $('catch-name').textContent = sp.name;
  $('catch-len').textContent = `${caught.len} cm`;
  $('catch-wt').textContent = `${caught.kg} kg`;
  $('catch-best').textContent = caught.isBest ? 'new best!' : `${g.log[sp.id].best} cm`;
  $('catch-worth').textContent = `+${caught.value} coins  ·  ${g.today.count} caught today`;
  const cv = $('catch-fish');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  // a little watercolour pond behind the fish
  const grad = ctx.createLinearGradient(0, 0, 0, cv.height);
  grad.addColorStop(0, 'rgba(126,196,190,0.35)');
  grad.addColorStop(1, 'rgba(20,99,95,0.45)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(230, 112, 216, 96, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (const r of [70, 120, 172]) {
    ctx.beginPath(); ctx.ellipse(230, 128, r, r * 0.3, 0, 0, 7); ctx.stroke();
  }
  drawFish(ctx, 230, 104, 330, sp, 0.6);
  $('catch').classList.add('show');
}
export function hideCatch() { $('catch').classList.remove('show'); }

// One overlay, two tabs: shop and log. Both show what the day was worth.
export function renderPanel(g, tab, actions) {
  $('panel').classList.add('show');
  $('tab-shop').className = tab === 'shop' ? 'on' : '';
  $('tab-log').className = tab === 'log' ? 'on' : '';
  $('panel-worth').textContent =
    `Today: ${g.today.count} fish · ${g.today.earned} coins earned · purse ${g.coins}`;
  const body = $('panel-body');
  body.innerHTML = '';
  if (tab === 'shop') {
    $('panel-title').textContent = 'The Tackle Shop';
    $('panel-lede').textContent = 'Better gear reaches farther water and holds stronger fish.';
    for (const gear of GEAR) {
      const level = g.gear[gear.id];
      const cur = gear.tiers[level];
      const next = gear.tiers[level + 1];
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<div class="grow">
          <div class="name">${gear.name}: ${cur.name} <span class="lvl">${'●'.repeat(level + 1)}${'○'.repeat(2 - level)}</span></div>
          <div class="desc">${next ? 'Next: ' + next.name + ' — ' + next.desc : cur.desc + ' (the best there is)'}</div>
        </div>`;
      const btn = document.createElement('button');
      if (next) {
        btn.textContent = `Upgrade · ${next.cost}c`;
        btn.disabled = g.coins < next.cost;
        btn.onclick = () => actions.buyGear(gear.id);
      } else { btn.textContent = 'Maxed'; btn.disabled = true; }
      row.appendChild(btn);
      body.appendChild(row);
    }
    for (const spot of SPOTS.slice(1)) {
      const owned = g.unlockedSpots.has(spot.id);
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<div class="grow">
          <div class="name">Spot: ${spot.name}</div>
          <div class="desc">${spot.blurb}</div>
        </div>`;
      const btn = document.createElement('button');
      if (owned) {
        btn.textContent = g.spot.id === spot.id ? 'Fishing here' : 'Go there';
        btn.disabled = g.spot.id === spot.id;
        btn.onclick = () => actions.pickSpot(spot);
      } else {
        btn.textContent = `Unlock · ${spot.cost}c`;
        btn.disabled = g.coins < spot.cost;
        btn.onclick = () => actions.buySpot(spot);
      }
      row.appendChild(btn);
      body.appendChild(row);
    }
  } else {
    $('panel-title').textContent = 'Catch Log';
    const found = SPECIES.filter(sp => g.log[sp.id].count > 0).length;
    $('panel-lede').textContent =
      `${found} of ${SPECIES.length} species found. Dawn and dusk hide the rarest.`;
    const grid = document.createElement('div');
    grid.className = 'loggrid';
    for (const sp of SPECIES) {
      const entry = g.log[sp.id];
      const cell = document.createElement('div');
      cell.className = 'logcell' + (entry.count ? '' : ' unknown');
      const cv = document.createElement('canvas');
      cv.width = 300; cv.height = 128;
      const ctx = cv.getContext('2d');
      if (entry.count) drawFish(ctx, 150, 62, 215, sp, 0.4);
      else drawFish(ctx, 150, 62, 215, sp, 0.4, true);
      cell.appendChild(cv);
      const label = document.createElement('div');
      label.innerHTML = entry.count
        ? `<div class="n" style="color:${RARITY[sp.rarity].color}">${sp.name}</div>
           <div class="d">caught ×${entry.count} · best ${entry.best} cm<br>${entry.earned} coins all-time</div>`
        : `<div class="n">???</div><div class="d">${RARITY[sp.rarity].name} — not yet caught</div>`;
      cell.appendChild(label);
      grid.appendChild(cell);
    }
    body.appendChild(grid);
  }
}
export function hidePanel() { $('panel').classList.remove('show'); }

export function showDayEnd(g) {
  const best = g.today.best;
  $('dayend-lede').textContent = g.today.count
    ? 'The lantern is lit, the bucket is heavy, the lake goes quiet.'
    : 'No fish today — but the lake was beautiful, and tomorrow is another dawn.';
  $('dayend-body').innerHTML =
    `Fish caught: <b>${g.today.count}</b><br>` +
    `Coins earned: <b>${g.today.earned}</b> &nbsp;·&nbsp; purse: <b>${g.coins}</b><br>` +
    (best ? `Best of the day: <b>${best.species.name}</b>, ${best.len} cm (${best.value} coins)<br>` : '') +
    `Species in your log: <b>${SPECIES.filter(sp => g.log[sp.id].count > 0).length} / ${SPECIES.length}</b>`;
  $('dayend').classList.add('show');
}
export function hideDayEnd() { $('dayend').classList.remove('show'); }
