import { BANNERS, BOND_STEPS, CAT, CATS, FEATURED_SHARE, PITY, PRICE, RARITY, RATES, REFUND, SHOP, STARTER, THEMES, TYPES, activeBanners, currentTheme, daysLeft } from './data.js';
import { pull } from './gacha.js';
import { addBond, buy, claimDaily, dayKey, owns, hearts, load, parseCode, save, wipe } from './save.js';
import * as H from './sprites.js';
import { catThumb, drawCat, drawCatWalk, prop, shadow } from './sprites.js';
import { HEART, blob, dot, starPath } from './draw/pen.js';
import { drawBackdrop, themeSprites, Weather } from './draw/scene.js';
import { GAMES, runGame } from './games/index.js';
import { LEVELS, bossLevel } from './games/takt.js';
import { DAILY_TAPS, ITEMS, Resort, guestLimit, guests, tapReward, variety } from './resort.js';
import { background, play, setMusic, setSound } from './sound.js';
import { World } from './world.js';
import { ACTIONS, actionsFor, tricksFor } from './interact.js';

const $ = (s, r = document) => r.querySelector(s);
const PAWLI = '<img class="paw" src="assets/welt/pawli.png" alt="">';
const heartSvg = (on) => `<svg viewBox="-17 -16 34 30" aria-hidden="true"><path d="M0 11C-19 -3 -11 -17 0 -7C11 -17 19 -3 0 11Z" fill="${on ? '#ea5f78' : '#efe3d3'}" stroke="#44303f" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
const num = (n) => n.toLocaleString('de-DE');
const stars = (r) => `<span class="stars" aria-label="${r} Sterne">${'★'.repeat(r)}</span>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = load(), page = 'wiese', banner = null, saveOk = true;
const theme = () => currentTheme(new Date(), state.theme);
const persist = () => { saveOk = save(state); hud(); };

/* ---------- Helfer ---------- */
let toastTimer;
function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400); }

/** Leinwand mit logischer Größe w × h (h leer = Seitenverhältnis des Elements). */
function paint(c, w, fn, t = 0, dt = 0) {
  const dpr = Math.min(2, devicePixelRatio || 1), cw = c.clientWidth, ch = c.clientHeight;
  if (!cw || !ch) return;
  const W = Math.round(cw * dpr), Hh = Math.round(ch * dpr);
  if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
  const g = c.getContext('2d'), k = W / w;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, Hh / k); fn(g, w, Hh / k, t, dt);
}
/** Zeichnet laufend, bis die Leinwand aus der Seite verschwindet. */
function live(c, w, fn) {
  let last = performance.now(); const t0 = last;
  const f = (now) => { if (!c.isConnected) return; paint(c, w, fn, (now - t0) / 1000, Math.min(0.05, (now - last) / 1000)); last = now; requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
const place = (g, x, y, s, fn) => { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); };
function cached(id, horizon) {
  let c, key;
  return (g, W, Hh) => {
    const k = g.getTransform().a, now = `${W}|${Math.round(Hh)}|${k}`;
    if (key !== now) { c = document.createElement('canvas'); c.width = W * k; c.height = Hh * k; const q = c.getContext('2d'); q.scale(k, k); if (drawBackdrop(q, W, Hh, id, Hh * horizon)) key = now; }
    g.drawImage(c, 0, 0, W, Hh);
  };
}

function sheet(html, setup) {
  const s = $('#sheet'), back = document.activeElement;
  s.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; s.hidden = false;
  const close = () => { s.hidden = true; s.innerHTML = ''; back?.isConnected && back.focus?.({ preventScroll: true }); };
  s.onclick = (e) => { if (e.target === s || e.target.closest('[data-close]')) close(); };
  s.onkeydown = (e) => { if (e.key === 'Escape') close(); };
  setup?.(s, close);
  s.querySelector('button')?.focus({ preventScroll: true });
}

function hud() {
  if (!state.hero) return;
  const c = $('#coins'); c.innerHTML = `${PAWLI}<span></span>`; c.lastChild.textContent = num(state.coins);
  $('#who b').textContent = state.hero.name;
}
async function avatar() {
  $('#who').innerHTML = '<canvas></canvas><b></b>'; hud(); await H.heroReady(state.hero);
  paint($('#who canvas'), 100, (g) => place(g, 50, 134, 1.02, () => H.drawHero(g, state.hero, { t: 1 })));
}
function applyTheme() {
  const th = THEMES[theme()];
  document.documentElement.style.setProperty('--accent', th.accent);
  document.documentElement.style.setProperty('--deep', th.deep);
  world.setTheme(theme()); hubMusic();
}
/** Wiese und Menüs: jede Saison hat ihre Fassung, Winter und Weihnachten teilen sich eine */
const hubMusic = () => background({ alltag: 'wiese', weihnachten: 'winter' }[theme()] ?? theme());

/* ---------- Welt ---------- */
let petReward = {};
const world = new World($('#world'), {
  state,
  onStation: (id) => { play('tap'); if (id === 'haus') openResort(); else if (id === 'brunnen') go('wuenschen'); else if (id === 'laden') shop(); else gameIntro(id); },
  onCoin: () => { state.coins += 5; play('coin'); persist(); },
  onPet: (id) => {
    play('meow');
    // Streicheln bindet, aber höchstens alle 20 Sekunden pro Katze
    if (Date.now() - (petReward[id] ?? 0) < 20000) return;
    petReward[id] = Date.now();
    if (addBond(state, id, 1)) toast(`${CAT[id].name} hat dich noch lieber gewonnen!`);
    persist();
  },
  sound: play,
  onRest: (id) => { play('purr'); const k = `${id}/bank`; if (Date.now() - (lastAct[k] ?? 0) < 60000) return; lastAct[k] = Date.now(); if (addBond(state, id, 1)) toast(`${CAT[id].name} hat dich noch lieber gewonnen!`); persist(); },
  onSelect: () => catbar(),
  onScene: (kind, id, s, finished = true) => { finished ? sceneDone(kind, id, s) : s.kind === 'feder' && s.count && sceneDone(kind, id, s); catbar(); },
});

/* ---------- Interaktionen mit Katzen ---------- */
const lastAct = {}, trickNo = {}; let searched = 0;
/** Belohnung nach einer Interaktion: Freundschaft höchstens alle 20 Sekunden je Katze und Art, Wünsche bringen mehr */
function sceneDone(kind, id, s) {
  const key = `${id}/${kind}`, c = CAT[id], wished = world.wish === kind && id === state.companion, fresh = Date.now() - (lastAct[key] ?? 0) > 20000; let text = '', love = fresh ? ACTIONS[kind].love : 0, coins = 0;
  if (fresh) lastAct[key] = Date.now();
  if (kind === 'feder') { text = s.count ? `${c.name} hat die Feder ${s.count}× erwischt!` : `${c.name} hat die Feder nicht erwischt.`; if (!s.count) love = 0; }
  if (kind === 'suchen') { searched = Date.now(); coins += s.found ?? 0; text = s.found ? `${c.name} hat ${s.found} Pawli gefunden!` : 'Die Spur ist kalt geworden.'; if (!s.found) love = 0; }
  if (kind === 'geschenk' && state.gift !== dayKey(new Date())) { state.gift = dayKey(new Date()); coins += 25; text = 'Im Geschenk steckten 25 Pawli!'; }
  if (kind === 'huckepack' && s.on) text = `${c.name} reitet mit.`;
  if (wished) { world.wish = null; world.wishTimer = 40 + Math.random() * 30; coins += 10; love += 3; text = `Wunsch erfüllt! ${c.name} schenkt dir 10 Pawli.`; }
  state.coins += coins; if (coins) play('coin'); if (love && addBond(state, id, love)) { const n = hearts(state.cats[id].bond), t = tricksFor(c).find((q) => q.need === n); text = `${c.name} hat dich noch lieber gewonnen!${id === state.companion && t ? ` Neuer Trick: ${t.name}` : ''}`; play('reveal3'); }
  if (text) toast(text); persist();
}
/** Knöpfe zur ausgewählten Katze */
function catbar() {
  const b = $('#catbar'), c = world.selected; b.hidden = !c || !!world.scene || page !== 'wiese'; if (b.hidden) return;
  const cat = CAT[c.id], buddy = c === world.buddy, h = hearts(state.cats[c.id].bond), wait = 60000 - (Date.now() - searched), next = tricksFor(cat).find((t) => t.need > h);
  b.innerHTML = `<div><b>${cat.name}</b><span class="mini" aria-label="Freundschaft ${h} von 5">${[0, 1, 2, 3, 4].map((i) => heartSvg(i < h)).join('')}</span>${buddy ? '' : '<button class="link" data-take>Mitnehmen</button>'}<button class="x" data-x aria-label="Schließen">×</button></div>
    <div class="acts">${actionsFor(theme(), buddy).map((k) => `<button data-act="${k}" ${k === 'suchen' && wait > 0 ? 'disabled' : ''} class="${buddy && world.wish === k ? 'want' : ''}"><img src="assets/welt/${ACTIONS[k].icon}.png" alt="">${k === 'huckepack' && world.riding ? 'Absetzen' : ACTIONS[k].name}</button>`).join('')}</div>
    ${buddy && next ? `<p>Neuer Trick mit ${next.need} ${next.need === 1 ? 'Herz' : 'Herzen'}: ${next.name}</p>` : ''}`; world.panel = b.offsetHeight;
}
$('#catbar').onclick = (e) => {
  const b = e.target.closest('button'), c = world.selected; if (!b || !c) return; play('tap');
  if ('x' in b.dataset) world.select(null); else if ('take' in b.dataset) { state.companion = c.id; persist(); world.select(null); world.cats = [c, ...world.cats.filter((q) => q !== c)]; world.riding = false; world.wish = null; world.syncCats(); buddyFace(); toast(`${CAT[c.id].name} kommt mit!`); } else if (b.dataset.act) {
    const k = b.dataset.act, list = tricksFor(CAT[c.id]).filter((t) => t.need <= hearts(state.cats[c.id].bond)); trickNo[c.id] = (trickNo[c.id] ?? -1) + (k === 'trick');
    world.act(k, c, k === 'trick' ? list[trickNo[c.id] % list.length] : null); catbar(); if (k === 'feder') toast('Führ die Feder mit dem Finger');
  }
};
async function buddyFace() { const b = $('#buddy'), id = state.companion; b.setAttribute('aria-label', `${CAT[id].name} rufen`); try { const q = await catThumb(id); if (id !== state.companion) return; const c = $('canvas', b); c.width = c.height = 256; c.getContext('2d').drawImage(q, 0, 0); } catch { /* Bild fehlt */ } }
$('#buddy').onclick = () => { const c = world.buddy; if (!c || world.scene) return; play('meow'); const h = world.hero; if (!world.riding && !world.bench && Math.hypot(c.x - h.x, c.y - h.y) > 260) { c.x = h.x + 60; c.y = h.y + 10; } c.rest = ''; c.wait = 6; world.select(world.selected === c ? null : c); };
let shownStation;
setInterval(() => {
  const free = page === 'wiese' && !busy(), s = free ? world.scene : null, stop = s && ['feder', 'suchen'].includes(s.kind) && s.phase === 'do', n = stop ? { id: 'stop', label: 'Fertig' } : free && !s && !world.selected ? (world.bench?.sat ? { id: 'auf', label: 'Aufstehen' } : world.near ?? (world.nearBench ? { id: 'bank', label: 'Hinsetzen' } : null)) : null, b = $('#action');
  $('#buddy').hidden = !free || !state.hero || !!s || !!world.selected;
  if (n?.id === shownStation) return;
  shownStation = n?.id; b.hidden = !n; if (n) b.textContent = n.label;
}, 120);
$('#action').onclick = () => { if (world.scene) world.endScene(true); else if (world.bench) world.standUp(); else if (world.nearBench) world.sitDown(world.nearBench); else if (world.near) world.onStation(world.near.id); };
const busy = () => ['#pull', '#game', '#editor', '#resort'].some((s) => !$(s).hidden);

/* ---------- Navigation ---------- */
const ICON = {
  wiese: '<path d="M4 15L15 5L26 15V26H4Z"/><path d="M12 26V18H18V26" fill="currentColor"/>',
  wuenschen: '<path d="M15 3L18.500 11L27 12L20.500 17.500L22.500 26L15 21.500L7.500 26L9.500 17.500L3 12L11.500 11Z"/>',
  katzen: '<path d="M4 14L5 4L12 9H18L25 4L26 14Q26 25 15 25Q4 25 4 14Z"/><path d="M10.500 15V16M19.500 15V16"/>',
  spiele: '<circle cx="15" cy="15" r="11"/><path d="M6 10Q16 12 21 24M10 5Q20 9 25 18M4.500 17Q10 18 13 26"/>',
  profil: '<circle cx="15" cy="10" r="6"/><path d="M4 27Q5 18 15 18Q25 18 26 27Z"/>',
};
const PAGES = { wiese: 'Wiese', wuenschen: 'Wünschen', katzen: 'Katzen', spiele: 'Spiele', profil: 'Profil' };
$('#nav').innerHTML = Object.entries(PAGES).map(([k, v]) => `<button data-p="${k}"><svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICON[k]}</svg>${v}</button>`).join('');
$('#nav').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { play('tap'); go(b.dataset.p); } };

function go(p) {
  page = p;
  for (const b of $('#nav').children) b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const s = $('#screen'); s.className = 'screen'; s.innerHTML = ''; s.scrollTop = 0; s.hidden = p === 'wiese';
  catbar(); if (p === 'wiese') { buddyFace(); world.syncCats(); H.trimCats(world.cats.map((c) => c.id)); world.start(); } else { world.stop(); ({ wuenschen: wishes, katzen: cats, spiele: games, profil: profile })[p](s); }
}

/* ---------- Banner ---------- */
function wishes(s) {
  const list = activeBanners(new Date(), state.theme);
  if (!list.includes(banner)) banner = list[0];
  s.classList.add('banner');
  const own = CATS.filter((c) => c.theme === banner), star = own.find((c) => c.r === 5), side = own.filter((c) => c.r < 5).slice(-3);
  const d = state.theme === 'auto' ? daysLeft(banner, new Date()) : null, forced = state.theme !== 'auto' && banner !== 'alltag';
  const when = banner === 'alltag' ? 'Immer verfügbar' : forced ? 'Vorschau' : d === 1 ? 'Nur noch heute' : `Noch ${d} Tage`;
  const left = PITY - (state.pity[banner] ?? 0);
  s.innerHTML = `<canvas aria-hidden="true"></canvas>
    <div class="tabs">${list.map((b) => `<button data-b="${b}" aria-pressed="${b === banner}">${BANNERS[b].title}</button>`).join('')}</div>
    <div class="bannertext">
      <div><h1>${BANNERS[banner].title}</h1><p>${BANNERS[banner].text}</p></div>
      <div class="meta"><span><b>${star.name}</b> ${stars(5)}</span><span>${when}</span></div>
      <div class="row"><button class="btn alt" data-n="1">1 Wunsch<small>${PAWLI}${PRICE.one}</small></button><button class="btn" data-n="10">10 Wünsche<small>${PAWLI}${PRICE.ten}</small></button></div>
      <div class="meta"><span>5 Sterne spätestens in ${left} ${left === 1 ? 'Wunsch' : 'Wünschen'}</span><button class="link" data-odds>Chancen</button></div>
    </div>`;
  const bg = cached(banner, 0.62), w = new Weather(THEMES[banner].fall, 26);
  live($('canvas', s), 400, (g, W, Hh, t, dt) => {
    bg(g, W, Hh);
    const panel = $('.bannertext', s)?.offsetHeight * (W / s.clientWidth), top = 124, floor = Hh - panel - 26, size = Math.min(2.4, (floor - top) / 128) * (star.type === 'chonk' ? 0.76 : star.type === 'longboi' ? 0.88 : 1);
    place(g, W / 2, floor - 62 * size, 1, () => { g.rotate(t * 0.12); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-24, -300); g.lineTo(24, -300); g.fill(); } });
    side.forEach((c, i) => { const x = [62, 338, 118][i]; if (i === 2) return; shadow(g, x, floor + 4, TYPES[c.type].w * size * 0.6); place(g, x, floor + 4, size * 0.52, () => drawCat(g, c, { t: t + i * 6.7, idle: true })); });
    shadow(g, W / 2, floor, TYPES[star.type].w * 1.15 * size); place(g, W / 2, floor, size, () => drawCat(g, star, { t, idle: true }));
    w.draw(g, W, Hh - panel, t, dt);
  });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || page !== 'wuenschen') return;
    if (b.dataset.b) { banner = b.dataset.b; play('tap'); go('wuenschen'); } else if (b.dataset.n) wish(+b.dataset.n); else if ('odds' in b.dataset) odds();
  };
}
function odds() {
  const p = (x) => `${(x * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })} %`;
  const own = CATS.filter((c) => c.theme === banner).sort((a, b) => b.r - a.r), n = (r) => own.filter((c) => c.r === r).length;
  const share = banner === 'alltag' ? 1 : FEATURED_SHARE;
  sheet(`<h2>Chancen bei ${BANNERS[banner].title}</h2>
    <table><tr><th>Seltenheit</th><th>pro Wunsch</th></tr>${[5, 4, 3].map((r) => `<tr><td>${stars(r)} ${RARITY[r]}</td><td>${p(RATES[r])}</td></tr>`).join('')}</table>
    <table><tr><th>Banner-Katzen</th><th>pro Wunsch</th></tr>${own.map((c) => `<tr><td>${c.name} ${stars(c.r)}</td><td>${p((RATES[c.r] * share) / n(c.r))}</td></tr>`).join('')}</table>
    <p>${banner === 'alltag' ? '' : `In ${p(1 - FEATURED_SHARE)} der Fälle kommt eine gleich seltene Katze aus Samtpfoten. `}Bei 10 Wünschen ist mindestens eine Katze mit 4 Sternen dabei. Nach ${PITY - 1} Wünschen ohne 5 Sterne ist die nächste garantiert. Doppelte Katzen bringen ${REFUND[3]}, ${REFUND[4]} oder ${REFUND[5]} Pawli zurück und stärken die Freundschaft.</p>
    <button class="btn" data-close>Alles klar</button>`);
}
function wish(n) {
  const result = pull(state, banner, n);
  if (!result) {
    const need = (n === 10 ? PRICE.ten : PRICE.one) - state.coins;
    sheet(`<h2>Dir fehlen ${num(need)} Pawli</h2><p>In den Minispielen verdienst du jede Runde neue, und auf der Wiese liegen immer ein paar Kristalle herum.</p><div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-close data-play>Zu den Spielen</button></div>`, (s) => { $('[data-play]', s).onclick = () => setTimeout(() => go('spiele')); });
    return;
  }
  persist(); reveal(result, n);
}

const GLOW = { 3: ['#8fc0e6', '#2f5688'], 4: ['#c3a0ee', '#573a8c'], 5: ['#ffdf86', '#b56a1c'] };
function reveal(result, n) {
  const s = $('#pull'), best = Math.max(...result.map((r) => CAT[r.id].r));
  s.hidden = false;
  s.innerHTML = '<canvas aria-hidden="true"></canvas><div class="stagehud"><i></i><button class="btn alt">Überspringen</button></div><div class="caption" aria-live="polite">Tippe den Pawli an</div>'; H.load(result.map((r) => `katzen/gross/${r.id}`));
  const cv = $('canvas', s), cap = $('.caption', s);
  let i = -1, since = 0, open = 0, sparks = [];
  const next = () => {
    if (i < 0 && !open) { open = 0.001; cap.textContent = ''; play('jump'); return; }
    if (i < 0 || since < 0.25) return;
    i + 1 < result.length ? show(i + 1) : summary();
  };
  const show = (k) => {
    i = k; since = 0; const { id, isNew, refund } = result[k], c = CAT[id]; play(`reveal${c.r}`);
    cap.innerHTML = `${stars(c.r)}<h1>${c.name}</h1>${TYPES[c.type].name} · ${isNew ? 'Neu in deiner Sammlung!' : `Schon bei dir. +${refund} Pawli`}`;
    sparks = calm ? [] : Array.from({ length: c.r * 9 }, () => { const a = Math.random() * 6.3, v = 90 + Math.random() * 230; return { x: Math.cos(a) * v, y: Math.sin(a) * v, r: 4 + Math.random() * 8 }; });
  };
  const summary = () => {
    const news = result.filter((r) => r.isNew).length, back = result.reduce((a, r) => a + r.refund, 0), again = state.coins >= (n === 10 ? PRICE.ten : PRICE.one);
    s.innerHTML = `<div class="summary"><h1>${news ? `${news} neue ${news === 1 ? 'Katze' : 'Katzen'}!` : 'Lauter alte Bekannte'}</h1>
      <div class="grid many" ${n === 1 ? 'style="grid-template-columns:minmax(0,180px);justify-content:center"' : ''}>${result.map((r) => card(CAT[r.id], r.isNew ? 'Neu' : '', 'div')).join('')}</div>
      ${back ? `<p>${back} Pawli für doppelte Katzen zurück</p>` : ''}
      <div class="row"><button class="btn alt" data-x>Fertig</button><button class="btn" data-again ${again ? '' : 'disabled'}>Noch mal<small>${PAWLI}${n === 10 ? PRICE.ten : PRICE.one}</small></button></div></div>`;
    fillCards(s);
    $('[data-x]', s).onclick = () => { s.hidden = true; s.innerHTML = ''; go('wuenschen'); };
    $('[data-again]', s).onclick = () => { s.innerHTML = ''; wish(n); };
  };
  cv.onclick = next; $('button', s).onclick = summary;
  live(cv, 400, (g, W, Hh, t, dt) => {
    const r = i < 0 ? (open ? best : 3) : CAT[result[i].id].r, [a, b] = GLOW[r], cx = W / 2, cy = Hh * 0.46, bg = g.createRadialGradient(cx, cy, 20, cx, cy, Hh * 0.7);
    bg.addColorStop(0, a); bg.addColorStop(1, b); g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
    place(g, cx, cy, 1, () => { g.rotate(t * 0.2); g.fillStyle = `rgba(255,255,255,${r === 5 ? 0.26 : 0.13})`; for (let k = 0; k < 14; k++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -Hh); g.lineTo(30, -Hh); g.fill(); } });
    if (i < 0) {
      if (open) open += dt; const k = open / (calm ? 0.2 : 1.1), sh = open ? Math.sin(t * 46) * 7 * k : 0;
      place(g, cx + sh, cy + 20 + (open ? 0 : -Math.abs(Math.sin(t * 2.6)) * 24), 1 + k * 0.35, () => { g.rotate(Math.sin(t * 1.3) * 0.08); prop(g, 'pawli', 1.9); });
      if (k >= 1) show(0);
      return;
    }
    since += dt;
    const p = calm ? 1 : Math.min(1, since / 0.35), s1 = 2.35 * (1 - (1 - p) ** 3 * 0.8) * (1 + Math.sin(p * Math.PI) * 0.12), fy = cy + 118;
    shadow(g, cx, fy, 90 * p); place(g, cx, fy, s1, () => drawCat(g, CAT[result[i].id], { t, mood: since < 1 ? 'happy' : '' }));
    for (const q of sparks) { const f = Math.min(1, since / 1.1), e = 1 - (1 - f) ** 3; if (f >= 1) continue; g.globalAlpha = 1 - f; blob(g, starPath(cx + q.x * e, cy + q.y * e + f * 40, q.r), '#fff6b8', 0); g.globalAlpha = 1; }
    if (since < 0.16 && !calm) { g.fillStyle = `rgba(255,255,255,${0.8 - since * 5})`; g.fillRect(0, 0, W, Hh); }
  });
}

/* ---------- Sammlung ---------- */
const card = (c, tag = '', el = 'button') => `<${el} class="card r${c.r}" data-cat="${c.id}"><canvas data-draw="${c.id}" aria-hidden="true"></canvas>${c.name}<small>${TYPES[c.type].name}</small>${stars(c.r)}${tag ? `<span class="tag">${tag}</span>` : ''}</${el}>`;
function fillCards(root) {
  const fill = async (c, id, shape) => { try { const q = await catThumb(id, shape); if (c.isConnected) { c.width = c.height = 256; c.getContext('2d').drawImage(q, 0, 0); } } catch { /* Bild fehlt: Karte bleibt ohne Porträt */ } };
  for (const c of root.querySelectorAll('[data-draw]')) fill(c, c.dataset.draw);
  for (const c of root.querySelectorAll('[data-shape]')) fill(c, c.dataset.shape, '#4a3a4e');
}
/** Auswahl mehrerer Katzen, z. B. fürs Team oder als Gäste */
function pickCats({ title, text, max, current, done }) {
  const pick = [...current], own = CATS.filter((c) => state.cats[c.id]);
  sheet(`<h2>${title}</h2><p>${text}</p><div class="grid picks">${own.map((c) => card(c)).join('')}</div><button class="btn" data-ok></button>`, (s, close) => {
    const mark = () => { for (const b of s.querySelectorAll('[data-cat]')) b.setAttribute('aria-pressed', pick.includes(b.dataset.cat)); const b = $('[data-ok]', s); b.textContent = `Fertig (${pick.length}/${max})`; b.disabled = !pick.length; };
    fillCards(s); mark(); const base = s.onclick;
    s.onclick = (e) => { const b = e.target.closest('[data-cat]'); if (b) { const id = b.dataset.cat, i = pick.indexOf(id); play('tap'); if (i >= 0) pick.splice(i, 1); else { if (pick.length >= max) pick.shift(); pick.push(id); } mark(); } else if (e.target.closest('[data-ok]')) { close(); done(pick); } else base(e); };
  });
}
function cats(s) {
  const have = Object.keys(state.cats).length, now = theme();
  const order = [...new Set([now, THEMES[now].season ?? now, 'alltag', ...Object.keys(THEMES)])];
  s.innerHTML = `<div class="head"><h1>Deine Katzen</h1><span>${have} von ${CATS.length}</span></div>` + order.map((th) => {
    const list = CATS.filter((c) => c.theme === th);
    return `<div class="group"><span>${THEMES[th].name}</span><span>${list.filter((c) => state.cats[c.id]).length}/${list.length}</span></div><div class="grid">${list.map((c) => state.cats[c.id] ? card(c, state.companion === c.id ? 'Dabei' : '') : `<div class="card lock"><canvas data-shape="${c.id}" aria-hidden="true"></canvas>???${stars(c.r)}</div>`).join('')}</div>`;
  }).join('');
  fillCards(s);
  s.onclick = (e) => { const b = e.target.closest('button[data-cat]'); if (b) { play('tap'); detail(b.dataset.cat); } };
}
function detail(id) {
  const c = CAT[id], own = state.cats[id], h = hearts(own.bond), is = state.companion === id, next = BOND_STEPS[h];
  sheet(`<canvas aria-hidden="true"></canvas><div class="meta"><h2>${c.name}</h2>${stars(c.r)}</div><p>${c.text}</p>
    <div class="type"><b>${TYPES[c.type].name}</b><p>${TYPES[c.type].text}</p><p>${TYPES[c.type].perk}</p></div>
    <div class="hearts" aria-label="Freundschaft ${h} von 5">${[0, 1, 2, 3, 4].map((i) => heartSvg(i < h)).join('')}<span>&nbsp;${next ? `Noch ${next - own.bond} bis zum nächsten Herz` : 'Beste Freunde'}</span></div>
    <div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-pick ${is ? 'disabled' : ''}>${is ? 'Begleitet dich' : 'Mitnehmen'}</button></div>`, (s, close) => {
    const bg = cached(c.theme, 0.7); let love = 0;
    const cv = $('canvas', s); cv.onclick = () => { love = 1.5; world.onPet(id); };
    live(cv, 360, (g, W, Hh, t, dt) => { love -= dt; bg(g, W, Hh); shadow(g, W / 2, Hh - 24, 58); place(g, W / 2, Hh - 24, Math.min(1.5, Hh / 160), () => drawCat(g, c, { t: t + 4, mood: love > 0 ? 'happy' : '', idle: true })); });
    $('[data-pick]', s).onclick = () => { state.companion = id; persist(); play('meow'); close(); toast(`${c.name} kommt mit!`); if (page !== 'wiese') { const y = $('#screen').scrollTop; go(page); $('#screen').scrollTop = y; } };
  });
}

/* ---------- Minispiele ---------- */
const PLAY = ['takt', 'wahl', 'resort', 'fische', 'lauf', 'streicheln'];
const NAME = (id) => (id === 'resort' ? 'Pfotenresort' : GAMES[id].name);
/** Vier Katzen für den Pfotentakt: eigene Auswahl, dann Begleiterin, dann Nachbarskatzen als Aushilfe */
function team() { const own = (id) => state.cats[id]; return [...new Set([...state.team.filter(own), state.companion, ...Object.keys(state.cats).reverse(), ...CATS.map((c) => c.id)])].slice(0, 4); }
function games(s) {
  const c = CAT[state.companion], info = { takt: state.takt ? `${state.takt} von ${LEVELS} Leveln` : 'Neu', wahl: state.best.wahl ? `${state.best.wahl}× gewonnen` : 'Neu', resort: `${guests(state).length} Gäste` };
  s.innerHTML = `<div class="head"><h1>Minispiele</h1><span>mit ${c.name}</span></div>` + PLAY.map((id) => `<button class="gamecard" data-g="${id}"><canvas aria-hidden="true"></canvas><span><b>${NAME(id)}</b>${info[id] ?? (state.best[id] ? `Rekord ${state.best[id]}` : 'Neu')}</span></button>`).join('')
    + '<button class="btn alt" data-swap style="width:100%">Andere Katze mitnehmen</button>';
  for (const b of s.querySelectorAll('[data-g]')) gameArt($('canvas', b), b.dataset.g);
  s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; play('tap'); if (b.dataset.g === 'resort') openResort(); else if (b.dataset.g) gameIntro(b.dataset.g); else if ('swap' in b.dataset) go('katzen'); };
}
function gameArt(cv, id, floorPad = 58) {
  const bg = cached(theme(), 0.5), c = CAT[state.companion], h = state.hero, crew = team().map((q) => CAT[q]);
  live(cv, 380, (g, W, Hh, t) => {
    bg(g, W, Hh); const f = Hh - floorPad, put = (x, s, fn, y = f) => { shadow(g, x, y, 30 * s); place(g, x, y, s, fn); };
    if (id === 'fische') { [[60, 0], [120, 1.4], [260, 2.2], [325, 0.7]].forEach(([x, o]) => place(g, x, ((t * 60 + o * 60) % (Hh + 30)) - 15, 1, () => { g.rotate(-1.2); prop(g, o === 2.2 ? 'goldfisch' : 'fisch'); })); put(172, 0.7, () => H.drawHero(g, h, { t, arms: 'wave' })); put(228, 0.56, () => drawCat(g, c, { t, mood: 'happy' })); }
    if (id === 'lauf') { put(120, 0.66, () => H.drawHero(g, h, { t, moving: true, phase: t * 13, face: 'right' })); put(205, 0.58, () => drawCatWalk(g, c, { phase: t * 14 })); place(g, 292, f - 14 - Math.abs(Math.sin(t * 4)) * 14, 0.9, () => { g.rotate(t * 6); prop(g, 'wolle1'); }); }
    if (id === 'streicheln') { put(155, 0.7, () => H.drawHero(g, h, { t, face: 1, arms: 'pet' })); put(216, 0.62, () => drawCat(g, c, { t, mood: 'happy' })); [0, 0.5].forEach((o) => { const k = (t * 0.6 + o) % 1; place(g, 240 + o * 30, f - 66 - k * 30, 0.7, () => { g.globalAlpha = 1 - k; blob(g, HEART, '#ea5f78', 2.2); }); }); }
    if (id === 'takt') { g.fillStyle = 'rgba(214,72,82,.55)'; g.fillRect(150, f - 66, 46, 78); const u = (t * 1.7) % 1, hop = Math.sin(u * Math.PI) * 18; crew.slice(0, 2).forEach((q, i) => put(64 + i * 52, 0.56, () => drawCat(g, q, { t, pose: i && u < 0.3 ? 'swipe' : 'side' }), f - 8 + i * 12)); ['maus', 'gurke', 'staub'].forEach((q, i) => { const x = 330 - i * 62 - (u > 0.5 ? (u - 0.5) * 2 : 0) * 20; put(x, 1, () => { g.translate(0, -hop); prop(g, q); }); }); }
    if (id === 'wahl') { put(190, 0.86, () => prop(g, 'buehne'), f + 6); put(152, 0.52, () => drawCat(g, c, { t, mood: Math.sin(t * 3) > 0 ? 'happy' : '' }), f - 14 - Math.abs(Math.sin(t * 3)) * 7); put(232, 0.52, () => drawCat(g, c.id === 'stella' ? CAT.sakura : CAT.stella, { t: t + 1 }), f - 14 - Math.abs(Math.cos(t * 3)) * 7); put(60, 0.6, () => H.drawHero(g, h, { t, arms: 'cheer' })); }
    if (id === 'resort') { put(86, 0.95, () => prop(g, 'kratzbaum')); put(186, 0.95, () => prop(g, 'korb')); place(g, 186, f - 9, 0.5, () => drawCat(g, c, { t, pose: 'sleep' })); put(290, 0.95, () => prop(g, 'feuer')); put(330, 0.5, () => drawCat(g, crew[1], { t, pose: 'side', dir: -1 })); }
  });
  H.load(['fisch', 'goldfisch', 'wolle1', 'maus', 'gurke', 'staub', 'buehne', 'kratzbaum', 'korb', 'feuer'].map((n) => `welt/${n}`));
}
function gameIntro(id) {
  const g = GAMES[id], row = '<div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-go>Los geht’s</button></div>'; let level = Math.min(LEVELS, state.takt + 1);
  const extra = id !== 'takt' ? '' : `<div class="opts two">${[[0, 'Leicht', 'überall tippen'], [1, 'Könner', 'Bahn tippen']].map(([v, n, d]) => `<button data-hard="${v}" aria-pressed="${state.hard === !!v}">${n}<small>${d}</small></button>`).join('')}</div>
    <div class="levels">${Array.from({ length: LEVELS }, (_, i) => i + 1).map((n) => `<button data-level="${n}" ${n > state.takt + 1 ? 'disabled' : ''} aria-label="Level ${n}">${n}<small>${n > state.takt + 1 ? '' : '★'.repeat(state.stars[n] ?? 0) || (bossLevel(n) ? 'Boss' : '·')}</small></button>`).join('')}</div>
    <button class="btn alt" data-team>Team wählen<small>${team().map((q) => CAT[q].name).join(', ')}</small></button>`;
  sheet(`${id === 'takt' ? '' : '<canvas aria-hidden="true"></canvas>'}<h2>${g.name}</h2><p>${g.how}</p>${extra}${id === 'takt' ? '<p>100 Pawli für jedes neue Level, danach bis zu 50.</p>' : `<p>${g.note ?? `${g.time} Sekunden, bis zu 150 Pawli.`}</p>`}${row}`, (s, close) => {
    if (id !== 'takt') gameArt($('canvas', s), id, 30);
    const mark = () => { for (const b of s.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', +b.dataset.level === level); for (const b of s.querySelectorAll('[data-hard]')) b.setAttribute('aria-pressed', !!+b.dataset.hard === state.hard); }; mark();
    const base = s.onclick; s.onclick = (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.level) { level = +b.dataset.level; play('tap'); mark(); } else if (b?.dataset.hard) { state.hard = !!+b.dataset.hard; persist(); play('tap'); mark(); } else if (b && 'team' in b.dataset) { close(); pickCats({ title: 'Dein Katzenteam', text: 'Bis zu vier Katzen, eine pro Bahn. Fehlt eine, hilft eine Nachbarskatze aus.', max: 4, current: team().filter((q) => state.cats[q]), done: (ids) => { state.team = ids; persist(); gameIntro('takt'); } }); } else if (b && 'go' in b.dataset) { close(); startGame(id, { level }); } else base(e);
    };
  });
}
/** Auswertung je Spiel: Überschrift, Text, Pawli und ob gespielt wurde */
function settle(id, game) {
  if (id === 'takt') {
    const r = game.result(), n = game.level, first = r.won && n > state.takt; if (first) state.takt = n; if (r.won) state.stars[n] = Math.max(state.stars[n] ?? 0, r.stars);
    return { title: r.won ? `Level ${n} geschafft!` : 'Die Störenfriede waren schneller', text: `${r.hits} von ${r.all} getroffen, ${r.perfect} davon perfekt. Längste Serie: ${r.best}.`, stars: r.stars, coins: r.won ? (first ? 100 : 20 + r.stars * 10) : Math.min(15, Math.floor(r.hits / 4)), love: r.hits > 5, next: r.won && n < LEVELS ? n + 1 : 0, cats: game.team.map((c) => c.id).filter((q) => state.cats[q]) };
  }
  if (id === 'wahl') { const r = game.result(); if (r.won) state.best.wahl = (state.best.wahl ?? 0) + 1; return { title: r.won ? `${CAT[r.own].name} ist Katze der Herzen!` : `${CAT[r.champion].name} gewinnt die Wahl`, text: r.won ? 'Drei Siege in Folge, das ganze Dorf jubelt.' : r.rounds ? `${CAT[r.own].name} hat ${r.rounds === 1 ? 'eine Runde' : 'zwei Runden'} gewonnen.` : `${CAT[r.own].name} ist früh ausgeschieden, aber der Trostpreis schmeckt.`, coins: r.coins, love: true }; }
  const score = game.score, record = score > (state.best[id] ?? 0); if (record) state.best[id] = score;
  return { title: record ? 'Neuer Rekord!' : score ? 'Gut gespielt!' : 'Das üben wir noch', text: `${score} ${GAMES[id].unit}${record ? '' : `, dein Rekord ist ${state.best[id] ?? 0}`}`, coins: GAMES[id].coins(score), love: score > 0 };
}
function startGame(id, { level = 1 } = {}) {
  const s = $('#game'), crew = team(); world.stop(); if (id === 'takt') background(''); s.hidden = false; play('tap'); H.load([...crew, state.companion].map((q) => `katzen/${q}`));
  s.innerHTML = `<canvas aria-label="${GAMES[id].name}"></canvas><div class="stagehud"><span id="gt" hidden></span><span id="gs" hidden></span><button class="btn alt">Beenden</button></div>`;
  const leave = () => { s.hidden = true; s.innerHTML = ''; hubMusic(); go(page); }, set = (q, v) => { const e = $(q); if (e.textContent !== v) { e.textContent = v; e.hidden = !v; } };
  const stop = runGame($('canvas', s), id, {
    hero: state.hero, catId: state.companion, theme: theme(), level, expert: state.hard, team: crew,
    onTick: (a, b) => { set('#gt', a); set('#gs', b); },
    onEnd: (game) => {
      const r = settle(id, game); if (CAT[state.companion].type === 'klassik') r.coins = Math.round(r.coins * 1.1); const who = r.cats ?? [state.companion], c = CAT[who[0]]; let up = '';
      state.coins += r.coins; if (r.love) for (const q of who) if (addBond(state, q, 4)) up = CAT[q].name; persist(); play(r.coins > 15 ? 'reveal4' : 'bad');
      const bond = up ? `${up} hat dich noch lieber gewonnen!` : !r.love || !c ? 'Beim nächsten Mal klappt es.' : who.length > 1 ? 'Deine Freundschaft mit dem ganzen Team wächst.' : `Deine Freundschaft mit ${c.name} wächst.`;
      sheet(`<h2>${r.title}</h2>${r.stars === undefined ? '' : `<div class="bigstars" aria-label="${r.stars} von 3 Sternen">${[1, 2, 3].map((n) => `<i class="${n <= r.stars ? 'on' : ''}">★</i>`).join('')}</div>`}<p>${r.text}</p><div class="big">${PAWLI}+${r.coins}</div><p>${bond}</p><div class="row"><button class="btn alt" data-done>Fertig</button><button class="btn" data-again>${r.next ? 'Nächstes Level' : 'Noch mal'}</button></div>`, (q, close) => {
        q.onclick = null; q.onkeydown = null;
        $('[data-done]', q).onclick = () => { close(); leave(); };
        $('[data-again]', q).onclick = () => { close(); startGame(id, { level: r.next || level }); };
      });
    },
  });
  $('button', s).onclick = () => { stop(); leave(); };
}

/* ---------- Pfotenresort ---------- */
function openResort() {
  const s = $('#resort'), r = state.resort; world.stop(); s.hidden = false;
  s.innerHTML = '<canvas aria-label="Pfotenresort. Katzen antippen zum Streicheln, auf Möbel ziehen zum Benutzen."></canvas><div class="stagehud"><span class="money"></span><button class="btn alt" data-leave>Zurück</button></div><div class="resortbar"></div>';
  const bar = $('.resortbar', s), money = () => { $('.money', s).innerHTML = `${PAWLI}${num(state.coins)}`; };
  const res = new Resort($('canvas', s), {
    state, theme: theme(), onChange: () => { persist(); draw(); },
    onTap: (id) => { const n = tapReward(state, new Date()); if (n && addBond(state, id, 1)) toast(`${CAT[id].name} hat dich noch lieber gewonnen!`); else if (!n && !res.told) { res.told = true; toast('Für heute sind alle Pawli-Emotes eingesammelt.'); } persist(); money(); return n; },
  });
  const draw = () => {
    money(); const v = variety(r), lim = guestLimit(r);
    if (!res.edit) bar.innerHTML = `<p>Platz für ${lim} Gäste${lim < 8 ? `, ab ${v + 2 - (v % 2)} Möbelarten für ${lim + 1}` : ''}</p><div class="row"><button class="btn alt" data-guests>Gäste</button><button class="btn" data-edit>Einrichten</button></div>`;
    else bar.innerHTML = `<p>${res.brush ? `Tippe auf ein freies Feld für: ${ITEMS[res.brush].name}` : 'Möbel ziehen zum Verschieben, antippen zum Einpacken'}</p><div class="shop">${Object.entries(ITEMS).map(([k, d]) => { const n = r.store[k] ?? 0; return `<button data-item="${k}" aria-pressed="${res.brush === k}" ${!n && state.coins < d.price ? 'disabled' : ''}><img src="assets/welt/${res.src(k)}.png" alt="">${d.name}<small>${n ? `${n} im Lager` : `${PAWLI}${d.price}`}</small></button>`; }).join('')}</div><button class="btn" data-edit>Fertig</button>`;
    res.fit(bar.offsetTop);
  };
  draw(); res.start();
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; play('tap');
    if ('leave' in b.dataset) { res.stop(); persist(); s.hidden = true; s.innerHTML = ''; go(page); } else if ('edit' in b.dataset) { res.edit = !res.edit; res.brush = ''; if (!res.edit) res.sync(); draw(); } else if ('guests' in b.dataset) pickCats({ title: 'Wer darf ins Resort?', text: `Platz für ${guestLimit(r)}. Mehr verschiedene Möbel schaffen mehr Platz.`, max: guestLimit(r), current: guests(state), done: (ids) => { r.guests = ids; res.sync(); persist(); draw(); } }); else if (b.dataset.item) {
      const k = b.dataset.item, x = $('.shop', s).scrollLeft; res.brush = res.brush === k ? '' : k; draw(); $('.shop', s).scrollLeft = x;
    }
  };
}

/* ---------- Profil ---------- */
function profile(s) {
  s.innerHTML = `<div class="head"><h1></h1></div>
    <div class="panel"><canvas style="width:100%;height:190px;border-radius:14px" aria-hidden="true"></canvas><button class="btn" data-edit>Figur ändern</button></div>
    <div class="panel"><h2>Jahreszeit</h2><p>Automatisch folgt dem Kalender. Alles andere ist eine Vorschau für Welt und Banner.</p><div class="opts">${[['auto', 'Automatisch'], ...Object.entries(THEMES).filter(([, v]) => v.from).map(([k, v]) => [k, v.name])].map(([k, v]) => `<button data-theme-id="${k}" aria-pressed="${state.theme === k}">${v}</button>`).join('')}</div></div>
    <div class="panel"><h2>Code einlösen</h2><p>Zum Testen: Eine Zahl und PAWLI, zum Beispiel 100PAWLI, schreibt dir genauso viele Pawli gut.</p><form class="row code"><input type="text" id="code" aria-label="Code" placeholder="100PAWLI" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn">Einlösen</button></form></div>
    <div class="panel"><h2>Spielstand</h2><p>${num(state.pulls)} Wünsche bisher. ${saveOk ? 'Der Stand liegt nur auf diesem Gerät.' : 'Dieser Browser erlaubt kein Speichern, der Stand geht beim Schließen verloren.'}</p><div class="opts"><button data-sound aria-pressed="${state.sound}">Töne ${state.sound ? 'an' : 'aus'}</button><button data-music aria-pressed="${state.music}">Musik ${state.music ? 'an' : 'aus'}</button><button data-wipe>Neu anfangen</button></div></div>${inApp ? '<div class="panel" data-version></div>' : ''}`;
  if (inApp) versionPanel($('[data-version]', s));
  $('h1', s).textContent = state.hero.name;
  $('.code', s).onsubmit = (e) => { e.preventDefault(); const i = $('#code', s), n = parseCode(i.value); if (!n) { play('bad'); toast('Diesen Code gibt es nicht. Versuch 100PAWLI.'); return; } state.coins += n; persist(); play('reveal4'); toast(`${num(n)} Pawli gutgeschrieben`); i.value = ''; i.blur(); };
  const bg = cached(theme(), 0.66), c = CAT[state.companion];
  live($('canvas', s), 340, (g, W, Hh, t) => { bg(g, W, Hh); const f = Hh - 20; shadow(g, 140, f, 34); shadow(g, 222, f, 34); place(g, 140, f, 1.12, () => H.drawHero(g, state.hero, { t, arms: 'wave' })); place(g, 222, f, 0.8, () => drawCat(g, c, { t, idle: true })); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('form')) return; play('tap');
    if ('edit' in b.dataset) editor(); else if (b.dataset.themeId) { state.theme = b.dataset.themeId; banner = null; persist(); applyTheme(); const y = s.scrollTop; go('profil'); s.scrollTop = y; } else if ('sound' in b.dataset) { state.sound = !state.sound; setSound(state.sound); persist(); b.textContent = `Töne ${state.sound ? 'an' : 'aus'}`; b.setAttribute('aria-pressed', state.sound); } else if ('music' in b.dataset) { state.music = !state.music; setMusic(state.music); persist(); b.textContent = `Musik ${state.music ? 'an' : 'aus'}`; b.setAttribute('aria-pressed', state.music); } else if ('wipe' in b.dataset) sheet('<h2>Wirklich neu anfangen?</h2><p>Deine Figur, alle Katzen und alle Pawli werden gelöscht. Das lässt sich nicht rückgängig machen.</p><div class="row"><button class="btn" data-close>Behalten</button><button class="btn alt" data-yes>Alles löschen</button></div>', (q) => { $('[data-yes]', q).onclick = () => { wipe(); location.reload(); }; });
  };
}

/* ---------- Charakter-Editor ---------- */
function editor() {
  const first = !state.hero, s = $('#editor'); let h = { ...(state.hero ?? H.DEFAULT_HERO) }, joy = 0;
  world.stop(); s.hidden = false;
  const mine = (kind, o) => Object.fromEntries(Object.entries(o).filter(([k]) => owns(state, kind, k)));
  const swatch = (key, list, names) => `<div class="opts" data-k="${key}">${list.map((c, i) => `<button class="sw" data-v="${i}" style="background:${c}" aria-label="${names} ${i + 1}"></button>`).join('')}</div>`;
  const words = (key, o) => `<div class="opts" data-k="${key}">${Object.entries(o).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div>`;
  s.innerHTML = `<div class="preview"><canvas aria-hidden="true"></canvas><h1>${first ? 'Wer bist du?' : 'Deine Figur'}</h1><button class="btn alt" data-rand>Zufall</button></div>
    <div class="form"><div><label for="heroname">Name</label><input id="heroname" type="text" maxlength="14" autocomplete="off" placeholder="Wie heißt du?"></div>
    <div><span class="lab">Frisur</span>${words('hair', H.HAIR)}</div><div><span class="lab">Haarfarbe</span>${swatch('hairColor', H.HAIR_COLORS, 'Haarfarbe')}</div>
    <div><span class="lab">Haut</span>${swatch('skin', H.SKIN, 'Hautton')}</div><div><span class="lab">Augen</span>${swatch('eyes', H.EYES, 'Augenfarbe')}</div>
    <div><span class="lab">Kleidung</span>${words('outfit', mine('outfit', H.OUTFITS))}</div><div><span class="lab">Kleiderfarbe</span>${swatch('outfitColor', H.CLOTHES, 'Kleiderfarbe')}</div>
    <div><span class="lab">Extra</span>${words('extra', mine('extra', H.EXTRAS))}</div>${first ? '' : '<button class="btn alt" data-shop>Mehr im Kleiderladen</button>'}</div>
    <div class="foot">${first ? '' : '<button class="btn alt" data-cancel>Abbrechen</button>'}<button class="btn" data-ok>${first ? 'Spiel starten' : 'Speichern'}</button></div>`;
  const input = $('#heroname'); input.value = h.name;
  const mark = () => { for (const o of s.querySelectorAll('.opts')) for (const b of o.children) b.setAttribute('aria-pressed', String(h[o.dataset.k]) === b.dataset.v); };
  mark();
  const bg = cached(theme(), 0.7), w = new Weather(THEMES[theme()].fall, 16);
  live($('canvas', s), 400, (g, W, Hh, t, dt) => { joy -= dt; bg(g, W, Hh); const f = Hh - 26, k = Math.min(1.9, (Hh - 58) / 135); dot(g, W / 2, f + 2, 54 * k, 11 * k, 'rgba(255,255,255,.55)'); shadow(g, W / 2, f, 30 * k); place(g, W / 2, f, k, () => H.drawHero(g, h, { t, mood: joy > 0 ? 'happy' : '', arms: joy > 0 ? 'wave' : '' })); w.draw(g, W, Hh, t, dt); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v !== undefined) { const k = b.parentNode.dataset.k; h[k] = /^\d+$/.test(b.dataset.v) ? +b.dataset.v : b.dataset.v; joy = 0.9; play('tap'); mark(); } else if ('rand' in b.dataset) { h = { ...H.randomHero((kind, id) => owns(state, kind, id)) }; joy = 0.9; play('tap'); mark(); } else if ('shop' in b.dataset) { play('tap'); shop(); } else if ('cancel' in b.dataset) { s.hidden = true; s.innerHTML = ''; go(page); } else if ('ok' in b.dataset) {
      const name = input.value.trim(); if (!name) { toast('Gib deiner Figur noch einen Namen.'); input.focus(); return; }
      $('#toast').classList.remove('on'); state.hero = { ...h, name }; s.hidden = true; s.innerHTML = ''; avatar(); persist(); go(first ? 'wiese' : page); if (first) welcome();
    }
  };
}
/* ---------- Neue Versionen (nur in der Android-App, siehe android/java/…/Updater.java) ---------- */
const inApp = /SamtpfotenApp/.test(navigator.userAgent); let fresh = false;
const ask = (what) => fetch(`app/${what}`, { cache: 'no-store' }).then((r) => r.text(), () => 'fehler');
/** Die App ruft das auf, sobald eine neue Version fertig geladen ist */
window.updateDa = () => { if (fresh) return; fresh = true; if (page === 'profil' && $('#editor').hidden) go('profil'); toast('Eine neue Version ist da. Du startest sie im Profil.'); };
async function versionPanel(box) {
  const v = await fetch('version.json', { cache: 'no-store' }).then((r) => r.json(), () => null);
  box.innerHTML = `<h2>Version</h2><p>${fresh ? 'Eine neue Version ist fertig geladen. Dein Spielstand bleibt erhalten.' : `Du spielst Version ${v?.name ?? 'unbekannt'}. Neue Versionen lädt die App von selbst.`}</p><button class="btn${fresh ? '' : ' alt'}" data-update>${fresh ? 'Neue Version starten' : 'Jetzt nachsehen'}</button>`;
  $('button', box).onclick = async (e) => { e.stopPropagation(); play('tap'); if (fresh) { persist(); location.reload(); return; } const b = e.currentTarget; b.disabled = true; b.textContent = 'Sieht nach …'; const a = await ask('suchen'); if (a === 'neu') fresh = true; else toast(a === 'aktuell' ? 'Du hast schon die neueste Version.' : 'Das hat nicht geklappt. Bist du online?'); versionPanel(box); };
}

/* ---------- Kleiderladen ---------- */
/** Anprobieren kostet nichts. Gekauftes gehört der Figur für immer und steht danach auch im Editor. */
function shop() {
  const s = $('#editor'); world.stop(); s.hidden = false; let color = state.hero.outfitColor, sel = SHOP.find((q) => !owns(state, q.kind, q.id)) ?? SHOP[0], joy = 0;
  const NAMES = { outfit: H.OUTFITS, extra: H.EXTRAS }, name = (q) => NAMES[q.kind][q.id], look = () => ({ ...state.hero, outfitColor: sel.kind === 'outfit' ? color : state.hero.outfitColor, [sel.kind]: sel.id });
  const wares = (kind) => `<div class="wares">${SHOP.map((q, i) => (q.kind === kind ? `<button data-i="${i}"><canvas aria-hidden="true"></canvas><b>${name(q)}</b><small></small></button>` : '')).join('')}</div>`;
  s.innerHTML = `<div class="preview"><canvas aria-hidden="true"></canvas><h1>Kleiderladen</h1><span class="coins money"></span></div>
    <div class="form"><div><span class="lab">Kleidung</span>${wares('outfit')}</div>
    <div data-color><span class="lab">Farbe</span><div class="opts">${H.CLOTHES.map((c, i) => `<button class="sw" data-c="${i}" style="background:${c}" aria-label="Kleiderfarbe ${i + 1}"></button>`).join('')}</div></div>
    <div><span class="lab">Für den Kopf</span>${wares('extra')}</div></div>
    <div class="foot"><button class="btn alt" data-back>Zurück</button><button class="btn" data-ok></button></div>`;
  const paint = (kind) => { for (const b of s.querySelectorAll('.wares button')) { const q = SHOP[b.dataset.i]; if (kind && q.kind !== kind) continue; H.wearThumb(q.kind, q.id, q.kind === 'outfit' ? H.CLOTHES[color] : H.HAIR_COLORS[state.hero.hairColor]).then((c) => { const o = $('canvas', b); o.width = o.height = c.width; o.getContext('2d').drawImage(c, 0, 0); }); } };
  const mark = () => {
    $('.money', s).innerHTML = `${PAWLI}${num(state.coins)}`; for (const b of s.querySelectorAll('.wares button')) { const q = SHOP[b.dataset.i]; b.setAttribute('aria-pressed', q === sel); $('small', b).innerHTML = state.hero[q.kind] === q.id ? 'Angezogen' : owns(state, q.kind, q.id) ? 'Gehört dir' : `${PAWLI}${num(q.price)}`; }
    for (const b of s.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', +b.dataset.c === color);
    const have = owns(state, sel.kind, sel.id), on = have && state.hero[sel.kind] === sel.id && (sel.kind !== 'outfit' || color === state.hero.outfitColor), ok = $('[data-ok]', s); ok.innerHTML = on ? 'Angezogen' : have ? 'Anziehen' : `Kaufen<small>${PAWLI}${num(sel.price)}</small>`; ok.disabled = on;
  };
  mark(); paint();
  const bg = cached(theme(), 0.7), w = new Weather(THEMES[theme()].fall, 16);
  live($('canvas', s), 400, (g, W, Hh, t, dt) => { joy -= dt; bg(g, W, Hh); const f = Hh - 26, k = Math.min(1.9, (Hh - 58) / 142); dot(g, W / 2, f + 2, 54 * k, 11 * k, 'rgba(255,255,255,.55)'); shadow(g, W / 2, f, 30 * k); place(g, W / 2, f, k, () => H.drawHero(g, look(), { t, mood: joy > 0 ? 'happy' : '', arms: joy > 0 ? 'wave' : '' })); w.draw(g, W, Hh, t, dt); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i) { sel = SHOP[b.dataset.i]; joy = 0.9; play('tap'); mark(); } else if (b.dataset.c) { color = +b.dataset.c; if (sel.kind !== 'outfit') sel = SHOP.find((q) => q.kind === 'outfit' && q.id === state.hero.outfit) ?? SHOP[0]; play('tap'); mark(); paint('outfit'); } else if ('back' in b.dataset) { play('tap'); s.hidden = true; s.innerHTML = ''; go(page); } else if ('ok' in b.dataset) {
      const have = owns(state, sel.kind, sel.id); if (!have && !buy(state, sel)) { play('bad'); toast(`Dir fehlen noch ${num(sel.price - state.coins)} Pawli.`); return; }
      state.hero = look(); joy = 1.6; play(have ? 'place' : 'reveal4'); persist(); avatar(); mark(); toast(have ? `${name(sel)} angezogen.` : `${name(sel)} gehört jetzt dir!`);
    }
  };
}
function welcome() {
  play('meow'); claimDaily(state, new Date()); persist();
  sheet(`<canvas aria-hidden="true"></canvas><h2>${CAT[STARTER].name} läuft dir zu!</h2><p>Zieh mit dem Finger über die Wiese, um zu laufen, und tippe Katzen an, um sie zu streicheln, zu füttern und mit ihnen zu spielen. Am Brunnen kannst du dir neue Katzen wünschen, im Haus wartet dein eigenes Resort, und auf den Bänken könnt ihr euch ausruhen. ${num(state.coins)} Pawli hast du schon.</p><button class="btn" data-close>Los geht’s</button>`, (s) => { const bg = cached(theme(), 0.7); live($('canvas', s), 360, (g, W, Hh, t) => { bg(g, W, Hh); place(g, W / 2, Hh - 24, 1.4, () => drawCat(g, CAT[STARTER], { t, mood: t % 3 > 2 ? 'happy' : '' })); }); });
}

/* ---------- Start ---------- */
function daily() { if (!state.hero) return; const n = claimDaily(state, new Date()); if (n) { persist(); toast(`Tagesgeschenk: ${n} Pawli`); } }
setSound(state.sound); setMusic(state.music); applyTheme();
document.addEventListener('visibilitychange', () => { if (document.hidden) save(state); else { daily(); applyTheme(); } });
document.fonts?.load('800 20px "Baloo 2"');
$('#toast').textContent = 'Die Katzen wachen auf …'; $('#toast').classList.add('on');
await Promise.race([Promise.all([H.load([...themeSprites(theme()).slice(0, 4), `katzen/${state.companion}`]), state.hero && H.heroReady(state.hero)]), new Promise((r) => setTimeout(r, 6000))]);
$('#toast').classList.remove('on');
if (state.hero) { avatar(); go('wiese'); daily(); } else editor();
if (inApp) ask('bereit').then((a) => a === 'neu' && window.updateDa());
