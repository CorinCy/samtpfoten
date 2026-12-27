import { HELP, INTRO, loadNews } from './info.js';
import { ALL, BANNERS, BOND_STEPS, CAT, CATS, CO_VELI, FEATURED_SHARE, GLANZ, LADUNG, PITY, PRICE, RARITY, RATES, REFUND, SHOP, STARTER, THEMES, TIERE, TYPES, activeBanners, currentTheme, daysLeft, tierVon } from './data.js';
import { pull } from './gacha.js';
import { SCOUT, addBond, buy, buyGlanz, buyLadung, claimDaily, claimFest, dayKey, glanzDue, owns, hearts, load, parseCode, redeem, save, startScout, taught, teach, tendScout, unlockGlanz, wipe } from './save.js';
import * as H from './sprites.js';
import { catThumb, drawCat, drawCatWalk, prop, shadow } from './sprites.js';
import { HEART, blob, dot, starPath } from './draw/pen.js';
import { drawBackdrop, themeSprites, Weather } from './draw/scene.js';
import { GAMES, runGame } from './games/index.js';
import { LEVELS, bossLevel } from './games/takt.js';
import { DAILY_TAPS, ITEMS, Resort, guestLimit, guests, tapReward, variety } from './resort.js';
import { background, duck as leiser, hush, play, purr, setMusic, setSound } from './sound.js';
import { World } from './world.js';
import { say } from './text.js';
import { prepare, talk } from './dialog.js';
import { bonusCard, newsArticle, newsItem } from './brett.js';
import { ladeInhalte } from './inhalte.js';
import { live, paint } from './draw/live.js';
import { QUESTS, ask as noteAnswer, asks, begin, finish, gefunden, giftsLeft, isDone, openGift, pickUp, progress, ready, running } from './story.js';
import { BONUS, LOHN, ZEITRAEUME, heute, melde, neueTagesquests, offen, passeAn, wuensche } from './aufgaben.js';
import { gruss } from './gruss.js';
import { wishShow } from './wunsch.js';
import { ACTIONS, SEASON, STAR_ACTS, actName, actionsFor, glanzDemo, glitter, shine, tricksFor } from './interact.js';
import { studio } from './studio.js';
import { hanabi } from './hanabi.js';
import { karte, sprungbild } from './karte.js';
import { Regie, neujahr } from './regie.js';

const $ = (s, r = document) => r.querySelector(s);
const PAWLI = '<img class="paw" src="assets/welt/pawli.png" alt="">';
const heartSvg = (on) => `<svg viewBox="-17 -16 34 30" aria-hidden="true"><path d="M0 11C-19 -3 -11 -17 0 -7C11 -17 19 -3 0 11Z" fill="${on ? '#ea5f78' : '#efe3d3'}" stroke="#44303f" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n) => n.toLocaleString('de-DE');
const stars = (r) => `<span class="stars" aria-label="${r} Sterne">${'★'.repeat(r)}</span>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

await ladeInhalte(); // vor allem anderen, denn Boni und Gespräche können geändert sein
let state = load(), page = 'wiese', banner = null, saveOk = true;
const theme = () => currentTheme(new Date(), state.theme);
const persist = () => { for (const k of glanzDue(state)) if (unlockGlanz(state, k)) won.push(k); saveOk = save(state); hud(); };
const won = []; // verdiente Glanz-Tricks, die noch angekündigt werden

/* ---------- Helfer ---------- */
let toastTimer;
function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400); }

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
  $('#who').innerHTML = `${state.photo ? '<img alt="">' : '<canvas></canvas>'}<b></b>`; hud(); if (state.photo) { $('#who img').src = state.photo; return; } await H.heroReady(state.hero);
  if ($('#who canvas')) paint($('#who canvas'), 100, (g) => place(g, 50, 134, 1.02, () => H.drawHero(g, state.hero, { t: 1 })));
}
function applyTheme() {
  if (world.film) return;
  const th = THEMES[theme()];
  document.documentElement.style.setProperty('--accent', th.accent);
  document.documentElement.style.setProperty('--deep', th.deep);
  world.setTheme(theme()); passeAn(state, bitten()); if (state.hero) questSync(); hubMusic();
}
/** Wiese und Menüs: jede Saison hat ihre Fassung, Winter und Weihnachten teilen sich eine */
const hubMusic = () => background({ alltag: 'wiese', weihnachten: 'winter' }[theme()] ?? theme());

/* ---------- Welt ---------- */
let petReward = {};
const world = new World($('#world'), {
  state,
  onStation: (id) => { if (world.hold) return; play('tap'); if (id.startsWith('npc:')) npcTalk(id.slice(4)); else if (id.startsWith('treat:')) unwrap(id.slice(6)); else if (id === 'haus') openResort(); else if (id === 'brunnen') go('wuenschen'); else if (id === 'laden') shop(); else if (id === 'brett') news(); else if (id === 'faehrte') scoutSheet(); else if (id === 'studio') openStudio(); else if (id === 'wunsch') wunschSheet(); else if (id === 'essen') essenSheet(); else if (id === 'hanabi') feuerwerk(); else if (id.startsWith('sprung:')) sprungSheet(); else gameIntro(id); },
  onScout: () => { state.coins += SCOUT.coin; state.scout.sum += SCOUT.coin; persist(); },
  onPurr: purr,
  onCoin: () => { const n = segen() ? 15 : 5; state.coins += n; play('coin'); erledigt('sammeln'); persist(); return n; },
  onArea: (oben) => { if (!oben || state.schrein) return; state.schrein = true; persist(); if (!world.film) toast('Der Katzensprung zum Schrein ist jetzt frei!'); },
  onDoze: (id, bench) => { if (bench === 'laube') erledigt('bank'); },
  onGift: (id, i) => { if (!pickUp(state, id, i)) return; persist(); play('fund'); questSync(); const q = QUESTS[id], n = progress(state, id).asked.length; toast(n === q.talks ? `Alle ${n} gefunden! ${q.steps[2]}` : n === q.talks - 1 ? `${n} von ${q.talks}. Das letzte glitzert ganz unten in der Mitte!` : `${n} von ${q.talks} Geschenken gefunden`); },
  onQuiet: hush,
  onPet: (id) => {
    play('meow', id);
    // Streicheln bindet, aber höchstens alle 20 Sekunden pro Katze
    if (Date.now() - (petReward[id] ?? 0) < 20000) return;
    petReward[id] = Date.now();
    if (addBond(state, id, 1)) toast(`${CAT[id].name} hat dich noch lieber gewonnen!`);
    persist();
  },
  sound: play,
  onRest: (id) => { play('froh', id); const k = `${id}/bank`; if (Date.now() - (lastAct[k] ?? 0) < 60000) return; lastAct[k] = Date.now(); if (addBond(state, id, 1)) toast(`${CAT[id].name} hat dich noch lieber gewonnen!`); persist(); },
  onSelect: () => catbar(),
  onScene: (kind, id, s, finished = true) => { finished ? sceneDone(kind, id, s) : s.kind === 'feder' && s.count && sceneDone(kind, id, s); catbar(); },
});

/* ---------- Interaktionen mit Veli ---------- */
const lastAct = {}, trickNo = {}; let searched = 0;
/** Belohnung nach einer Interaktion: Freundschaft höchstens alle 20 Sekunden je Katze und Art, Wünsche bringen mehr */
function sceneDone(kind, id, s) {
  const key = `${id}/${kind}`, c = CAT[id], wished = world.wish === kind && id === world.buddy.id, fresh = kind === 'naschen' || Date.now() - (lastAct[key] ?? 0) > 20000; let text = '', love = fresh ? ACTIONS[kind].love : 0, coins = 0;
  if (fresh) lastAct[key] = Date.now();
  if (kind === 'feder') { text = s.count ? `${c.name} hat die Feder ${s.count}× erwischt!` : `${c.name} hat die Feder nicht erwischt.`; if (!s.count) love = 0; }
  if (kind === 'suchen') { searched = Date.now(); coins += s.found ?? 0; text = s.found ? `${c.name} hat ${s.found} Pawli gefunden!` : 'Die Spur ist kalt geworden.'; if (!s.found) love = 0; }
  if (kind === 'geschenk' && state.gift !== dayKey(new Date())) { state.gift = dayKey(new Date()); coins += 25; text = 'Im Geschenk steckten 25 Pawli!'; }
  if (kind === 'naschen') text = `${c.name} hat es wunderbar geschmeckt. Eure Freundschaft wächst!`;
  if (kind === 'huckepack' && s.on) text = `${c.name} reitet mit.`;
  if (wished) { world.wish = null; world.wishTimer = 40 + Math.random() * 30; coins += 10; love += 3; text = `Wunsch erfüllt! ${c.name} schenkt dir 10 Pawli.`; }
  state.coins += coins; if (coins) play('coin'); if (love && addBond(state, id, love)) { const n = hearts(state.cats[id].bond), t = tricksFor(c).find((q) => q.need === n); text = `${c.name} hat dich noch lieber gewonnen!${id === world.buddy.id && t ? ` Neuer Trick: ${t.name}` : ''}`; play('reveal3'); }
  if (text) toast(text); erledigt('pflege', { veli: id, act: kind }); persist();
}
/** Knöpfe zur ausgewählten Katze */
function catbar() {
  const b = $('#catbar'), c = world.selected; b.hidden = !c || !!world.scene || page !== 'wiese'; if (b.hidden) return;
  const cat = CAT[c.id], buddy = c === world.buddy, h = hearts(state.cats[c.id].bond), wait = 60000 - (Date.now() - searched), next = tricksFor(cat).find((t) => t.need > h), will = wuensche(state, c.id);
  b.innerHTML = `<div><b>${cat.name}</b><span class="mini" aria-label="Freundschaft ${h} von 5">${[0, 1, 2, 3, 4].map((i) => heartSvg(i < h)).join('')}</span>${buddy ? '' : '<button class="link" data-take>Mitnehmen</button>'}<button class="x" data-x aria-label="Schließen">×</button></div>
    <div class="acts">${asks(state, c.id, theme()) ? '<button class="talk" data-talk><img src="assets/welt/reden.png" alt="">Reden</button>' : ''}${actionsFor(theme(), buddy, cat, taught(state, c.id)).map((k) => `<button data-act="${k}" ${k === 'suchen' && wait > 0 ? 'disabled' : ''} class="${will.includes(k) || (buddy && !will.length && world.wish === k) ? 'want' : ''}${k === 'extra' ? ' star' : ''}${ACTIONS[k].glanz ? ' glanz' : ''}"><img src="assets/welt/${(k === 'extra' ? STAR_ACTS[c.id] : ACTIONS[k]).icon}.png" alt="">${k === 'huckepack' && world.riding ? 'Absetzen' : actName(k, c.id)}</button>`).join('')}</div>
    ${will.length ? `<p class="care">Quest: ${cat.name} wünscht sich ${will.map((k) => `„${ACTIONS[k].name}“`).join(' und ')}.</p>` : buddy && next ? `<p>Neuer Trick mit ${next.need} ${next.need === 1 ? 'Herz' : 'Herzen'}: ${next.name}</p>` : ''}`; world.panel = b.offsetHeight;
}
$('#catbar').onclick = (e) => {
  const b = e.target.closest('button'), c = world.selected; if (!b || !c) return; play('tap');
  if ('x' in b.dataset) world.select(null); else if ('take' in b.dataset) { state.companion = c.id; persist(); world.select(null); world.cats = [c, ...world.cats.filter((q) => q !== c)]; world.riding = false; world.wish = null; world.syncCats(); buddyFace(); toast(`${CAT[c.id].name} kommt mit!`); } else if ('talk' in b.dataset) askCat(c.id); else if (b.dataset.act) {
    const k = b.dataset.act, list = tricksFor(CAT[c.id]).filter((t) => t.need <= hearts(state.cats[c.id].bond)); trickNo[c.id] = (trickNo[c.id] ?? -1) + (k === 'trick');
    world.act(k, c, k === 'trick' ? list[trickNo[c.id] % list.length] : null); catbar(); if (k === 'feder') toast('Führ die Feder mit dem Finger');
  }
};
async function buddyFace() { const b = $('#buddy'), id = world.lead; b.setAttribute('aria-label', `${CAT[id].name} rufen`); try { const q = await catThumb(id); if (id !== world.lead) return; const c = $('canvas', b); c.width = c.height = 256; c.getContext('2d').drawImage(q, 0, 0); } catch { /* Bild fehlt */ } }
$('#buddy').onclick = () => { const c = world.buddy; if (!c || world.scene) return; play('meow', c.id); const h = world.hero; if (!world.riding && !world.bench && Math.hypot(c.x - h.x, c.y - h.y) > 260) { c.x = h.x + 60; c.y = h.y + 10; } c.rest = ''; c.wait = 6; world.select(world.selected === c ? null : c); };
let shownStation;
setInterval(() => {
  const free = page === 'wiese' && !busy(), s = free ? world.scene : null, stop = s && ['feder', 'suchen'].includes(s.kind) && s.phase === 'do', n = stop ? { id: 'stop', label: 'Fertig' } : free && !s && !world.selected ? (world.bench?.sat ? { id: 'auf', label: 'Aufstehen' } : world.near ?? (world.nearBench ? { id: 'bank', label: 'Hinsetzen' } : null)) : null, b = $('#action');
  $('#buddy').hidden = $('#sprung').hidden = !free || !state.hero || !!s || !!world.selected; segenZeit();
  if (state.hero && !s && !busy() && $('#editor').hidden && $('#sheet').hidden) { if (won.length) glanzWon(won.shift()); else if (spaeter.length && page === 'wiese') spaeter.shift()(); }
  if (n?.id === shownStation) return;
  shownStation = n?.id; b.hidden = !n; if (n) b.textContent = n.label;
}, 120);
$('#action').onclick = () => { if (world.scene) world.endScene(true); else if (world.bench) world.standUp(); else if (world.nearBench) world.sitDown(world.nearBench); else if (world.near) world.onStation(world.near.id); };
const busy = () => world.film || ['#talk', '#pull', '#game', '#editor', '#resort', '#show', '#blende'].some((s) => !$(s).hidden);

/* ---------- Navigation ---------- */
const ICON = {
  wiese: '<path d="M4 15L15 5L26 15V26H4Z"/><path d="M12 26V18H18V26" fill="currentColor"/>',
  wuenschen: '<path d="M15 3L18.500 11L27 12L20.500 17.500L22.500 26L15 21.500L7.500 26L9.500 17.500L3 12L11.500 11Z"/>',
  katzen: '<path d="M4 14L5 4L12 9H18L25 4L26 14Q26 25 15 25Q4 25 4 14Z"/><path d="M10.500 15V16M19.500 15V16"/>',
  aktionen: '<rect x="4" y="4" width="9" height="9" rx="2.500"/><rect x="17" y="4" width="9" height="9" rx="4.500"/><rect x="4" y="17" width="9" height="9" rx="4.500"/><rect x="17" y="17" width="9" height="9" rx="2.500"/>',
  story: '<path d="M15 8Q10 4 3 5V24Q10 23 15 27Q20 23 27 24V5Q20 4 15 8V27"/>',
};
const PAGES = { wiese: 'Wiese', story: 'Story', wuenschen: 'Wünschen', katzen: 'Veli', aktionen: 'Aktionen' }; // Das Profil öffnet der Name oben links
$('#nav').innerHTML = Object.entries(PAGES).map(([k, v]) => `<button data-p="${k}"><svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICON[k]}</svg>${v}</button>`).join('');
$('#nav').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { play('tap'); go(b.dataset.p); } };
$('#who').onclick = () => { if (!state.hero) return; play('tap'); go(page === 'profil' ? 'wiese' : 'profil'); };
$('#help').onclick = () => { play('tap'); help(); };
$('#news').onclick = () => { play('tap'); news(); };
$('#quests').onclick = () => { play('tap'); questSheet(); };

const UNTER = { spiele: 'aktionen', saison: 'aktionen' }; // Unterseiten und ihr Eintrag in der Fußleiste
function go(p) {
  if (world.film) return; page = p;
  for (const b of $('#nav').children) b.dataset.p === (UNTER[p] ?? p) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  p === 'profil' ? $('#who').setAttribute('aria-current', 'page') : $('#who').removeAttribute('aria-current'); $('#hud').classList.toggle('hub', p === 'wiese'); $('#toast').classList.toggle('low', p === 'wuenschen'); $('#toast').classList.toggle('slim', p === 'wiese'); $('#toast').classList.remove('on');
  const s = $('#screen'); s.className = 'screen'; s.innerHTML = ''; s.scrollTop = 0; s.hidden = p === 'wiese';
  catbar(); if (p === 'wiese') { tagesquests(); questSync(); buddyFace(); world.syncCats(); H.trimCats([...world.cats.map((c) => c.id), ...world.npcs.map((n) => n.npc), ...world.cast.map((n) => n.id)]); world.start(); } else { world.stop(); ({ wuenschen: wishes, katzen: cats, aktionen: actions, spiele: games, saison: seasons, profil: profile, story: stories })[p](s); }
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
      ${state.tickets ? `<button class="btn ticket" data-ticket><img src="assets/welt/ticket.png" alt=""><span>Pfotenticket einlösen<small>Such dir ein Veli mit 5 Sternen aus${state.tickets > 1 ? `, du hast ${state.tickets}` : ''}</small></span></button>` : ''}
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
    if (b.dataset.b) { banner = b.dataset.b; play('tap'); go('wuenschen'); } else if (b.dataset.n) wish(+b.dataset.n); else if ('odds' in b.dataset) odds(); else if ('ticket' in b.dataset) { play('tap'); ticket(); }
  };
}
/** Pfotenticket: ein Veli mit 5 Sternen frei wählen */
function ticket() {
  const list = CATS.filter((c) => c.r === 5).sort((a, b) => (b.theme === banner) - (a.theme === banner) || !!state.cats[a.id] - !!state.cats[b.id]); let sel = null;
  sheet(`<h2>Wen wünschst du dir?</h2><p>Das Ticket verfällt nicht, du kannst dir Zeit lassen.</p><div class="grid picks">${list.map((c) => card(c, state.cats[c.id] ? 'Schon da' : '')).join('')}</div><p data-text></p><div class="row"><button class="btn alt" data-close>Später</button><button class="btn" data-ok disabled>Auswählen</button></div>`, (s, close) => {
    fillCards(s); const base = s.onclick;
    s.onclick = (e) => {
      const b = e.target.closest('[data-cat]');
      if (b) { sel = b.dataset.cat; play('tap'); for (const q of s.querySelectorAll('[data-cat]')) q.setAttribute('aria-pressed', q === b); $('[data-text]', s).textContent = state.cats[sel] ? `${CAT[sel].name} ist schon bei dir. Du bekämst ${REFUND[5]} Pawli und mehr Freundschaft.` : `${TYPES[CAT[sel].type].name}. ${CAT[sel].text}`; const k = $('[data-ok]', s); k.disabled = false; k.textContent = 'Einlösen'; } else if (e.target.closest('[data-ok]') && sel) { const q = redeem(state, sel); if (!q) return; persist(); close(); reveal([q], 0); } else base(e);
    };
  });
}
function odds() {
  const p = (x) => `${(x * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })} %`;
  const own = CATS.filter((c) => c.theme === banner).sort((a, b) => b.r - a.r), n = (r) => own.filter((c) => c.r === r).length;
  const share = banner === 'alltag' ? 1 : FEATURED_SHARE;
  sheet(`<h2>Chancen bei ${BANNERS[banner].title}</h2>
    <table><tr><th>Seltenheit</th><th>pro Wunsch</th></tr>${[5, 4, 3].map((r) => `<tr><td>${stars(r)} ${RARITY[r]}</td><td>${p(RATES[r])}</td></tr>`).join('')}</table>
    <table><tr><th>Banner-Veli</th><th>pro Wunsch</th></tr>${own.map((c) => `<tr><td>${c.name} ${stars(c.r)}</td><td>${p((RATES[c.r] * share) / n(c.r))}</td></tr>`).join('')}</table>
    <p>${banner === 'alltag' ? '' : `In ${p(1 - FEATURED_SHARE)} der Fälle kommt ein gleich seltenes Veli aus Samtpfoten. ${n(3) ? '' : 'Veli mit 3 Sternen kommen hier immer von dort. '}`}Bei 10 Wünschen ist mindestens ein Veli mit 4 Sternen dabei. Nach ${PITY - 1} Wünschen ohne 5 Sterne ist das nächste garantiert. Doppelte Veli bringen ${REFUND[3]}, ${REFUND[4]} oder ${REFUND[5]} Pawli zurück und stärken die Freundschaft.</p>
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

/** Wunsch in Szene setzen (js/wunsch.js), danach die Übersicht zeigen. n: Anzahl der Wünsche, 0 beim Pfotenticket */
function reveal(result, n) {
  const s = $('#pull'); s.hidden = false; wishShow(s, result, { live, calm, done: summary });
  function summary() {
    const fresh = result.filter((r) => r.isNew).length, back = result.reduce((a, r) => a + r.refund, 0), again = n && state.coins >= (n === 10 ? PRICE.ten : PRICE.one);
    s.innerHTML = `<div class="summary"><h1>${fresh ? `${fresh} ${fresh === 1 ? 'neues' : 'neue'} Veli!` : 'Lauter alte Bekannte'}</h1>
      <div class="grid many" ${n < 2 ? 'style="grid-template-columns:minmax(0,180px);justify-content:center"' : ''}>${result.map((r) => card(CAT[r.id], r.isNew ? 'Neu' : '', 'div')).join('')}</div>
      ${back ? `<p>${back} Pawli für doppelte Veli zurück</p>` : ''}
      <div class="row"><button class="btn alt" data-x>Fertig</button>${n ? `<button class="btn" data-again ${again ? '' : 'disabled'}>Noch mal<small>${PAWLI}${n === 10 ? PRICE.ten : PRICE.one}</small></button>` : ''}</div></div>`;
    fillCards(s);
    $('[data-x]', s).onclick = () => { s.hidden = true; s.innerHTML = ''; go('wuenschen'); };
    if (n) $('[data-again]', s).onclick = () => { s.innerHTML = ''; wish(n); };
  }
}

/* ---------- Sammlung ---------- */
const rank = (c) => (c.ko ? '<span class="ko">Ko-Veli</span>' : stars(c.r));
const card = (c, tag = '', el = 'button') => `<${el} class="card r${c.r}" data-cat="${c.id}"><canvas data-draw="${c.id}" aria-hidden="true"></canvas>${c.name}<small>${TYPES[c.type].name}</small>${rank(c)}${tag ? `<span class="tag">${tag}</span>` : ''}</${el}>`;
function fillCards(root) {
  const fill = async (c, id, shape) => { try { const q = await catThumb(id, shape); if (c.isConnected) { c.width = c.height = 256; c.getContext('2d').drawImage(q, 0, 0); } } catch { /* Bild fehlt: Karte bleibt ohne Porträt */ } };
  for (const c of root.querySelectorAll('[data-draw]')) fill(c, c.dataset.draw);
  for (const c of root.querySelectorAll('[data-shape]')) fill(c, c.dataset.shape, '#4a3a4e');
}
/** Auswahl mehrerer Veli, z. B. fürs Team oder als Gäste */
function pickCats({ title, text, max, current, done, ok = 'Fertig', only = () => true }) {
  const pick = [...current], own = ALL.filter((c) => state.cats[c.id] && only(c.id));
  sheet(`<h2>${title}</h2><p>${text}</p><div class="grid picks">${own.map((c) => card(c)).join('')}</div><button class="btn" data-ok></button>`, (s, close) => {
    const mark = () => { for (const b of s.querySelectorAll('[data-cat]')) b.setAttribute('aria-pressed', pick.includes(b.dataset.cat)); const b = $('[data-ok]', s); b.textContent = max > 1 ? `${ok} (${pick.length}/${max})` : ok; b.disabled = !pick.length; };
    fillCards(s); mark(); const base = s.onclick;
    s.onclick = (e) => { const b = e.target.closest('[data-cat]'); if (b) { const id = b.dataset.cat, i = pick.indexOf(id); play('tap'); if (i >= 0) pick.splice(i, 1); else { if (pick.length >= max) pick.shift(); pick.push(id); } mark(); } else if (e.target.closest('[data-ok]')) { close(); done(pick); } else base(e); };
  });
}
function cats(s) {
  const have = Object.keys(state.cats).length, now = theme();
  const order = [...new Set([now, THEMES[now].season ?? now, 'alltag', ...Object.keys(THEMES)])];
  s.innerHTML = `<div class="head"><h1>Deine Veli</h1><span>${have} von ${ALL.length}</span></div>` + order.map((th) => {
    const list = CATS.filter((c) => c.theme === th);
    return `<div class="group"><span>${THEMES[th].name}</span><span>${list.filter((c) => state.cats[c.id]).length}/${list.length}</span></div><div class="grid">${list.map((c) => state.cats[c.id] ? card(c, state.companion === c.id ? 'Dabei' : '') : `<div class="card lock"><canvas data-shape="${c.id}" aria-hidden="true"></canvas>???${stars(c.r)}</div>`).join('')}</div>`;
  }).join('') + `<div class="group"><span>Ko-Veli</span><span>${CO_VELI.filter((c) => state.cats[c.id]).length}/${CO_VELI.length}</span></div><div class="grid">${CO_VELI.map((c) => (state.cats[c.id] ? card(c, state.companion === c.id ? 'Dabei' : '') : `<div class="card lock"><canvas data-shape="${c.id}" aria-hidden="true"></canvas>???<small>${c.how}</small></div>`)).join('')}</div>`;
  fillCards(s);
  s.onclick = (e) => { const b = e.target.closest('button[data-cat]'); if (b) { play('tap'); detail(b.dataset.cat); } };
}
function detail(id) {
  const c = CAT[id], own = state.cats[id], h = hearts(own.bond), is = state.companion === id, next = BOND_STEPS[h];
  sheet(`<canvas aria-hidden="true"></canvas><div class="meta"><h2>${c.name}</h2>${rank(c)}</div><p>${c.text}</p>
    <div class="type"><b>${TYPES[c.type].name}</b><p>${TYPES[c.type].text}</p><p>${TYPES[c.type].perk}</p></div>${STAR_ACTS[id] ? `<div class="type star"><img src="assets/welt/${STAR_ACTS[id].icon}.png" alt=""><div><b>${STAR_ACTS[id].name}</b><p>${STAR_ACTS[id].text}</p></div></div>` : ''}
    ${state.glanz.own.length ? `<div class="type tricks"><b>Glanz-Tricks</b>${taught(state, id).map((k) => `<span><img src="assets/welt/${GLANZ[k].icon}.png" alt="">${GLANZ[k].name}</span>`).join('')}${taught(state, id).length < state.glanz.own.length ? '<button class="link" data-teach>Beibringen</button>' : ''}</div>` : ''}
    <div class="hearts" aria-label="Freundschaft ${h} von 5">${[0, 1, 2, 3, 4].map((i) => heartSvg(i < h)).join('')}<span>&nbsp;${next ? `Noch ${next - own.bond} bis zum nächsten Herz` : 'Beste Freunde'}</span></div>
    <div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-pick ${is ? 'disabled' : ''}>${is ? 'Begleitet dich' : 'Mitnehmen'}</button></div>`, (s, close) => {
    const bg = cached(c.theme, 0.7); let love = 0;
    const cv = $('canvas', s); cv.onclick = () => { love = 1.5; world.onPet(id); };
    live(cv, 360, (g, W, Hh, t, dt) => { love -= dt; bg(g, W, Hh); shadow(g, W / 2, Hh - 24, 58); place(g, W / 2, Hh - 24, Math.min(1.5, Hh / 160), () => drawCat(g, c, { t: t + 4, mood: love > 0 ? 'happy' : '', idle: true })); });
    if ($('[data-teach]', s)) $('[data-teach]', s).onclick = (e) => { e.stopPropagation(); play('tap'); close(); teachCat(id); };
    $('[data-pick]', s).onclick = () => { state.companion = id; persist(); play('froh', id); close(); toast(`${c.name} kommt mit!`); if (page !== 'wiese') { const y = $('#screen').scrollTop; go(page); $('#screen').scrollTop = y; } };
  });
}

/* ---------- Aktionen ---------- */
const zurueck = '<button class="link back" data-back>‹ Aktionen</button>';
/** Übersicht über alles, was man auch ohne Weg über die Wiese aufrufen kann */
function actions(s) {
  const list = { spiele: ['Minispiele', `${PLAY.length} Spiele`], laden: ['Laden', 'Kleidung und Tricks'], studio: ['Foto-Studio', 'Bilder mit deinen Veli'], saison: ['Saison', state.theme === 'auto' ? 'Automatisch' : THEMES[theme()].name] };
  s.innerHTML = `<div class="head"><h1>Aktionen</h1><span>mit ${CAT[state.companion].name}</span></div>` + Object.entries(list).map(([k, [n, t]]) => `<button class="gamecard" data-a="${k}"><canvas aria-hidden="true"></canvas><span><b>${n}</b>${t}</span></button>`).join('');
  const h = state.hero, c = CAT[state.companion], put = (g, x, f, z, fn) => { shadow(g, x, f, 30 * z); place(g, x, f, z, fn); }, jahr = ['winter', 'fruehling', 'sommer', 'herbst'].map((k) => [k, cached(k, 0.55)]);
  const art = {
    spiele: (g, W, f, t) => { ['fisch', 'wolle1', 'maus', 'schneeball', 'fahne'].forEach((n, i) => put(g, [44, 104, 300, 356, 246][i], f, [1, 0.9, 1, 1, 0.8][i], () => { g.translate(0, -Math.abs(Math.sin(t * 2.6 + i * 1.3)) * 22); prop(g, n); })); put(g, 176, f, 0.66, () => drawCat(g, c, { t, mood: 'happy' })); },
    laden: (g, W, f, t) => { put(g, 244, f + 4, 0.56, () => prop(g, 'laden')); put(g, 120, f, 0.62, () => H.drawHero(g, h, { t, arms: 'wave' })); },
    studio: (g, W, f, t) => { put(g, 262, f + 2, 0.68, () => prop(g, 'studio')); put(g, 152, f, 0.58, () => drawCat(g, c, { t, idle: true })); place(g, 70, f - 30, 0.8, () => prop(g, 'kamera')); },
    saison: (g, W, f, t, Hh) => { jahr.forEach(([, bg], i) => { g.save(); const p = new Path2D(`M${i * 95 + (i ? 12 : 0)} 0H${(i + 1) * 95 + 12}L${(i + 1) * 95 - 12} ${Hh}H${i * 95 - (i ? 12 : 0)}Z`); g.clip(p); g.translate(i * 95 - 142, 0); bg(g, W, Hh); g.restore(); if (i) { g.strokeStyle = '#fffaf0'; g.lineWidth = 4; g.beginPath(); g.moveTo(i * 95 + 12, 0); g.lineTo(i * 95 - 12, Hh); g.stroke(); } }); put(g, 190, f, 0.6, () => drawCat(g, c, { t, idle: true })); },
  };
  for (const b of s.querySelectorAll('[data-a]')) { const bg = cached(theme(), 0.5), k = b.dataset.a; live($('canvas', b), 380, (g, W, Hh, t) => { bg(g, W, Hh); art[k](g, W, Hh - 58, t, Hh); }); }
  H.load(['fisch', 'wolle1', 'maus', 'schneeball', 'fahne', 'laden', 'studio', 'kamera'].map((n) => `welt/${n}`));
  s.onclick = (e) => { const k = e.target.closest('[data-a]')?.dataset.a; if (!k) return; play('tap'); ({ laden: shop, studio: openStudio })[k]?.() ?? (UNTER[k] && go(k)); };
}
/** Jahreszeit im Hub: dem Kalender folgen oder eine Vorschau wählen */
function seasons(s) {
  const tag = ([m, d]) => `${d}.${m}.`, list = [['auto', 'Automatisch', `Jetzt: ${THEMES[currentTheme(new Date())].name}`], ...Object.entries(THEMES).filter(([, v]) => v.from).map(([k, v]) => [k, v.name, v.to[0] === 2 ? `${tag(v.from)} bis Ende Februar` : `${tag(v.from)} bis ${tag(v.to)}`])];
  s.innerHTML = `${zurueck}<div class="head"><h1>Saison</h1><span>${THEMES[theme()].name}</span></div><p class="onred">„Automatisch“ folgt dem Kalender. Alles andere ist eine Vorschau für den ganzen Hub, seine Musik und den Banner.</p><div class="seasons">${list.map(([k, n, d]) => `<button class="gamecard" data-s="${k}" aria-pressed="${state.theme === k}"><canvas aria-hidden="true"></canvas><span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`;
  for (const b of s.querySelectorAll('[data-s]')) { const id = b.dataset.s === 'auto' ? currentTheme(new Date()) : b.dataset.s, bg = cached(id, 0.55), w = new Weather(THEMES[id].fall, 7); live($('canvas', b), 190, (g, W, Hh, t, dt) => { place(g, 0, 0, 0.5, () => bg(g, W * 2, Hh * 2 - 60)); w.draw(g, W, Hh, t, dt); }); }
  s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; play('tap'); if ('back' in b.dataset) { go('aktionen'); return; } state.theme = b.dataset.s; banner = null; persist(); applyTheme(); const y = s.scrollTop; go('saison'); s.scrollTop = y; };
}

/* ---------- Minispiele ---------- */
const PLAY = ['schnee', 'takt', 'wahl', 'resort', 'fische', 'lauf', 'streicheln'];
/** Die Schneeballschlacht braucht Schnee, auch im Sommer */
const gameTheme = (id) => (id === 'schnee' && !THEMES[theme()].snow ? 'winter' : theme());
const NAME = (id) => (id === 'resort' ? 'Pfotenresort' : GAMES[id].name);
/** Vier Veli für den Pfotentakt: eigene Auswahl, dann Begleitung, dann Nachbarn als Aushilfe */
function team() { const own = (id) => state.cats[id]; return [...new Set([...state.team.filter(own), state.companion, ...Object.keys(state.cats).reverse(), ...CATS.map((c) => c.id)])].slice(0, 4); }
function games(s) {
  const c = CAT[state.companion], info = { takt: state.takt ? `${state.takt} von ${LEVELS} Leveln` : 'Neu', wahl: state.best.wahl ? `${state.best.wahl}× gewonnen` : 'Neu', resort: `${guests(state).length} Gäste`, schnee: state.best.schnee ? `${state.best.schnee}× gewonnen` : 'Neu' };
  s.innerHTML = `${zurueck}<div class="head"><h1>Minispiele</h1><span>mit ${c.name}</span></div>` + PLAY.map((id) => `<button class="gamecard" data-g="${id}"><canvas aria-hidden="true"></canvas><span><b>${NAME(id)}</b>${info[id] ?? (state.best[id] ? `Rekord ${state.best[id]}` : 'Neu')}</span></button>`).join('')
    + '<button class="btn alt" data-swap style="width:100%">Anderes Veli mitnehmen</button>';
  for (const b of s.querySelectorAll('[data-g]')) gameArt($('canvas', b), b.dataset.g);
  s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; play('tap'); if ('back' in b.dataset) go('aktionen'); else if (b.dataset.g === 'resort') openResort(); else if (b.dataset.g) gameIntro(b.dataset.g); else if ('swap' in b.dataset) go('katzen'); };
}
function gameArt(cv, id, floorPad = 58) {
  const bg = cached(gameTheme(id), 0.5), c = CAT[state.companion], h = state.hero, crew = team().map((q) => CAT[q]);
  live(cv, 380, (g, W, Hh, t) => {
    bg(g, W, Hh); const f = Hh - floorPad, put = (x, s, fn, y = f) => { shadow(g, x, y, 30 * s); place(g, x, y, s, fn); };
    if (id === 'fische') { [[60, 0], [120, 1.4], [260, 2.2], [325, 0.7]].forEach(([x, o]) => place(g, x, ((t * 60 + o * 60) % (Hh + 30)) - 15, 1, () => { g.rotate(-1.2); prop(g, o === 2.2 ? 'goldfisch' : 'fisch'); })); put(172, 0.7, () => H.drawHero(g, h, { t, arms: 'wave' })); put(228, 0.56, () => drawCat(g, c, { t, mood: 'happy' })); }
    if (id === 'lauf') { put(120, 0.66, () => H.drawHero(g, h, { t, moving: true, phase: t * 13, face: 'right' })); put(205, 0.58, () => drawCatWalk(g, c, { phase: t * 14 })); place(g, 292, f - 14 - Math.abs(Math.sin(t * 4)) * 14, 0.9, () => { g.rotate(t * 6); prop(g, 'wolle1'); }); }
    if (id === 'streicheln') { put(155, 0.7, () => H.drawHero(g, h, { t, face: 1, arms: 'pet' })); put(216, 0.62, () => drawCat(g, c, { t, mood: 'happy' })); [0, 0.5].forEach((o) => { const k = (t * 0.6 + o) % 1; place(g, 240 + o * 30, f - 66 - k * 30, 0.7, () => { g.globalAlpha = 1 - k; blob(g, HEART, '#ea5f78', 2.2); }); }); }
    if (id === 'takt') { const u = (t * 1.7) % 1, beat = (1 - u) ** 2; dot(g, 206, f + 1, 27 + beat * 5, 9 + beat * 2, 'rgba(255,214,120,.85)'); dot(g, 206, f + 1, 21 + beat * 4, 6.500 + beat * 1.500, '#d64852'); const hop = Math.sin(u * Math.PI) * 18; crew.slice(0, 2).forEach((q, i) => put(64 + i * 52, 0.56, () => drawCat(g, q, { t, pose: i && u < 0.3 ? 'swipe' : 'side' }), f - 8 + i * 12)); ['maus', 'gurke', 'staub'].forEach((q, i) => { const x = 330 - i * 62 - (u > 0.5 ? (u - 0.5) * 2 : 0) * 20; put(x, 1, () => { g.translate(0, -hop); prop(g, q); }); }); }
    if (id === 'wahl') { put(190, 0.86, () => prop(g, 'buehne'), f + 6); put(152, 0.52, () => drawCat(g, c, { t, mood: Math.sin(t * 3) > 0 ? 'happy' : '' }), f - 14 - Math.abs(Math.sin(t * 3)) * 7); put(232, 0.52, () => drawCat(g, c.id === 'stella' ? CAT.sakura : CAT.stella, { t: t + 1 }), f - 14 - Math.abs(Math.cos(t * 3)) * 7); put(60, 0.6, () => H.drawHero(g, h, { t, arms: 'cheer' })); }
    if (id === 'schnee') {
      const foe = c.id === 'flocke' ? CAT.bommel : CAT.flocke, u = (t * 0.55) % 1, left = Math.floor(t * 0.55) % 2 === 0;
      for (const [q, x, d, up] of [[c, 78, 1, left], [foe, 302, -1, !left]]) { const e = up ? Math.sin(Math.min(1, u * 1.6) * Math.PI) : 0; g.save(); g.beginPath(); g.rect(x - 90, 0, 180, f + 4); g.clip(); place(g, x, f + 22 - e * 24, 0.62, () => drawCat(g, q, { t, dir: d, pose: e > 0.5 ? 'swipe' : 'side' })); g.restore(); place(g, x + d * 16, f + 10, 0.74, () => prop(g, 'wall3')); }
      if (u > 0.3 && u < 0.9) { const k = (u - 0.3) / 0.6, x = left ? 100 + 180 * k : 280 - 180 * k; place(g, x, f - 52 - Math.sin(k * Math.PI) * 26, 0.95, () => { g.rotate(t * 9); prop(g, 'schneeball'); }); }
    }
    if (id === 'resort') { put(86, 0.95, () => prop(g, 'kratzbaum')); put(186, 0.95, () => prop(g, 'korb')); place(g, 186, f - 9, 0.5, () => drawCat(g, c, { t, pose: 'sleep' })); put(290, 0.95, () => prop(g, 'feuer')); put(330, 0.5, () => drawCat(g, crew[1], { t, pose: 'side', dir: -1 })); }
  });
  H.load(['fisch', 'goldfisch', 'wolle1', 'maus', 'gurke', 'staub', 'buehne', 'kratzbaum', 'korb', 'feuer', 'wall3', 'schneeball'].map((n) => `welt/${n}`));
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
      if (b?.dataset.level) { level = +b.dataset.level; play('tap'); mark(); } else if (b?.dataset.hard) { state.hard = !!+b.dataset.hard; persist(); play('tap'); mark(); } else if (b && 'team' in b.dataset) { close(); pickCats({ title: 'Dein Team', text: 'Bis zu vier Veli, eins pro Bahn. Fehlt eins, hilft jemand aus der Nachbarschaft aus.', max: 4, current: team().filter((q) => state.cats[q]), done: (ids) => { state.team = ids; persist(); gameIntro('takt'); } }); } else if (b && 'go' in b.dataset) { close(); startGame(id, { level }); } else base(e);
    };
  });
}
/** Auswertung je Spiel: Überschrift, Text, Pawli und ob gespielt wurde */
function settle(id, game) {
  if (id === 'takt') {
    const r = game.result(), n = game.level, first = r.won && n > state.takt; if (first) state.takt = n; if (r.won) state.stars[n] = Math.max(state.stars[n] ?? 0, r.stars);
    return { title: r.won ? `Level ${n} geschafft!` : 'Die Störenfriede waren schneller', text: `${r.hits} von ${r.all} getroffen, ${r.perfect} davon perfekt. Längste Serie: ${r.best}.`, stars: r.stars, coins: r.won ? (first ? 100 : 20 + r.stars * 10) : Math.min(15, Math.floor(r.hits / 4)), love: r.hits > 5, next: r.won && n < LEVELS ? n + 1 : 0, cats: game.team.map((c) => c.id).filter((q) => state.cats[q]) };
  }
  if (id === 'wahl') { const r = game.result(); if (r.won) state.best.wahl = (state.best.wahl ?? 0) + 1; return { title: r.won ? `${CAT[r.own].name} ist ${TIERE[tierVon(r.own)].name} der Herzen!` : `${CAT[r.champion].name} gewinnt die Wahl`, text: r.won ? 'Drei Siege in Folge, das ganze Dorf jubelt.' : r.rounds ? `${CAT[r.own].name} hat ${r.rounds === 1 ? 'eine Runde' : 'zwei Runden'} gewonnen.` : `${CAT[r.own].name} ist früh ausgeschieden, aber der Trostpreis schmeckt.`, coins: r.coins, love: true }; }
  if (id === 'schnee') { const r = game.result(), foe = CAT[r.foe].name, me = CAT[state.companion].name; if (r.won) state.best.schnee = (state.best.schnee ?? 0) + 1; return { title: r.won ? `${me} gewinnt!` : r.draw ? 'Unentschieden' : `${foe} war schneller`, text: r.won ? `${r.lives === 3 ? 'Ohne einen einzigen Treffer! ' : ''}${foe} schüttelt sich den Schnee aus dem Fell.` : `${me} hat ${r.hits} von 3 Treffern geschafft. Achte darauf, ob ${foe} einen Ball in der Pfote hat oder nur Schneestaub aufwirbelt.`, coins: r.coins, love: true }; }
  const score = game.score, record = score > (state.best[id] ?? 0); if (record) state.best[id] = score;
  return { title: record ? 'Neuer Rekord!' : score ? 'Gut gespielt!' : 'Das üben wir noch', text: `${score} ${GAMES[id].unit}${record ? '' : `, dein Rekord ist ${state.best[id] ?? 0}`}`, coins: GAMES[id].coins(score), love: score > 0 };
}
/** row: wievielte Runde in Folge, ohne dazwischen auf „Fertig“ zu gehen */
function startGame(id, { level = 1, row = 1 } = {}) {
  const s = $('#game'), crew = team(); world.stop(); if (id === 'takt') background(''); else if (id === 'wahl' || (id === 'schnee' && row > 1)) background('buehne'); s.hidden = false; play('tap'); H.load([...crew, state.companion].map((q) => `katzen/${q}`));
  s.innerHTML = `<canvas aria-label="${GAMES[id].name}"></canvas><div class="stagehud"><span id="gt" hidden></span><span id="gs" hidden></span><button class="btn alt">Beenden</button></div>${id === 'takt' && crew.includes('homura') ? '<button id="glut" aria-label="Homuras Flammen rufen"><img src="assets/welt/glut.png" alt=""><b>Flammen</b></button>' : ''}`;
  const leave = () => { s.hidden = true; s.innerHTML = ''; hubMusic(); go(page); }, set = (q, v) => { const e = $(q); if (e.textContent !== v) { e.textContent = v; e.hidden = !v; } };
  const steuer = {}, stop = runGame($('canvas', s), id, {
    steuer,    hero: state.hero, catId: state.companion, theme: gameTheme(id), level, expert: state.hard, team: crew,
    onTick: (a, b) => { set('#gt', a); set('#gs', b); },
    onEnd: (game) => {
      const r = settle(id, game); if (CAT[state.companion].type === 'klassik') r.coins = Math.round(r.coins * 1.1); const who = r.cats ?? [state.companion], c = CAT[who[0]]; let up = '';
      state.coins += r.coins; if (r.love) for (const q of who) if (addBond(state, q, 4)) up = CAT[q].name; erledigt('spiel', { spiel: id }); persist(); play(r.coins > 15 ? 'reveal4' : 'bad');
      const bond = up ? `${up} hat dich noch lieber gewonnen!` : !r.love || !c ? 'Beim nächsten Mal klappt es.' : who.length > 1 ? 'Deine Freundschaft mit dem ganzen Team wächst.' : `Deine Freundschaft mit ${c.name} wächst.`;
      sheet(`<h2>${r.title}</h2>${r.stars === undefined ? '' : `<div class="bigstars" aria-label="${r.stars} von 3 Sternen">${[1, 2, 3].map((n) => `<i class="${n <= r.stars ? 'on' : ''}">★</i>`).join('')}</div>`}<p>${r.text}</p><div class="big">${PAWLI}+${r.coins}</div><p>${bond}</p><div class="row"><button class="btn alt" data-done>Fertig</button><button class="btn" data-again>${r.next ? 'Nächstes Level' : 'Noch mal'}</button></div>`, (q, close) => {
        q.onclick = null; q.onkeydown = null;
        $('[data-done]', q).onclick = () => { close(); leave(); };
        $('[data-again]', q).onclick = () => { close(); startGame(id, { level: r.next || level, row: row + 1 }); };
      });
    },
  });
  $('.stagehud button', s).onclick = () => { stop(); leave(); }; const glut = $('#glut', s); if (glut) glut.onpointerdown = () => { if (steuer.feuer()) glut.classList.add('leer'); };
}

/* ---------- Pfotenresort ---------- */
function openResort() {
  const s = $('#resort'), r = state.resort; world.stop(); s.hidden = false;
  s.innerHTML = '<canvas aria-label="Pfotenresort. Veli antippen zum Streicheln, auf Möbel ziehen zum Benutzen."></canvas><div class="stagehud"><span class="money"></span><button class="btn alt" data-leave>Zurück</button></div><div class="resortbar"></div>';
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
  s.innerHTML = `<div class="head"><h1></h1><span>Vahti des Wunschbrunnens</span></div>
    <div class="panel"><canvas style="width:100%;height:190px;border-radius:14px" aria-hidden="true"></canvas><button class="btn" data-edit>Figur ändern</button>
      <div class="row trio"><button class="btn alt" data-studio><img src="assets/welt/kamera.png" alt="">Foto-Studio</button><button class="btn alt${board.some(unread) ? ' dot' : ''}" data-news><img src="assets/welt/brett.png" alt="">Infobrett</button><button class="btn alt" data-help><img src="assets/welt/lupe.png" alt="">Hilfe</button></div>${state.photo ? '<button class="link" data-nophoto>Profilbild wieder durch die Figur ersetzen</button>' : ''}</div>
    <div class="panel"><h2>Code einlösen</h2><form class="row code"><input type="text" id="code" aria-label="Code" placeholder="100PAWLI" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn">Einlösen</button></form></div>
    <div class="panel"><h2>Spielstand</h2><p>${num(state.pulls)} Wünsche bisher. ${saveOk ? 'Der Stand liegt nur auf diesem Gerät.' : 'Dieser Browser erlaubt kein Speichern, der Stand geht beim Schließen verloren.'}</p><div class="opts"><button data-sound aria-pressed="${state.sound}">Töne ${state.sound ? 'an' : 'aus'}</button><button data-music aria-pressed="${state.music}">Musik ${state.music ? 'an' : 'aus'}</button><button data-wipe>Neu anfangen</button></div></div>${inApp ? '<div class="panel" data-version></div>' : ''}`;
  if (inApp) versionPanel($('[data-version]', s));
  $('h1', s).textContent = state.hero.name;
  $('.code', s).onsubmit = (e) => { e.preventDefault(); const i = $('#code', s), n = parseCode(i.value); if (!n) { play('bad'); toast('Diesen Code gibt es nicht. Versuch 100PAWLI.'); return; } state.coins += n; persist(); play('reveal4'); toast(`${num(n)} Pawli gutgeschrieben`); i.value = ''; i.blur(); };
  const bg = cached(theme(), 0.66), c = CAT[state.companion];
  live($('canvas', s), 340, (g, W, Hh, t) => { bg(g, W, Hh); const f = Hh - 20; shadow(g, 140, f, 34); shadow(g, 222, f, 34); place(g, 140, f, 1.12, () => H.drawHero(g, state.hero, { t, arms: 'wave' })); place(g, 222, f, 0.8, () => drawCat(g, c, { t, idle: true })); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('form')) return; play('tap');
    if ('edit' in b.dataset) editor(); else if ('studio' in b.dataset) openStudio(); else if ('news' in b.dataset) news(); else if ('help' in b.dataset) help(); else if ('nophoto' in b.dataset) { state.photo = ''; persist(); avatar(); b.remove(); } else if ('sound' in b.dataset) { state.sound = !state.sound; setSound(state.sound); persist(); b.textContent = `Töne ${state.sound ? 'an' : 'aus'}`; b.setAttribute('aria-pressed', state.sound); } else if ('music' in b.dataset) { state.music = !state.music; setMusic(state.music); persist(); b.textContent = `Musik ${state.music ? 'an' : 'aus'}`; b.setAttribute('aria-pressed', state.music); } else if ('wipe' in b.dataset) sheet('<h2>Wirklich neu anfangen?</h2><p>Deine Figur, alle Veli und alle Pawli werden gelöscht. Das lässt sich nicht rückgängig machen.</p><div class="row"><button class="btn" data-close>Behalten</button><button class="btn alt" data-yes>Alles löschen</button></div>', (q) => { $('[data-yes]', q).onclick = () => { wipe(); location.reload(); }; });
  };
}

/* ---------- Charakter-Editor ---------- */
function editor() {
  const first = !state.hero, s = $('#editor'); let h = { ...H.DEFAULT_HERO, ...state.hero }, joy = 0;
  world.stop(); s.hidden = false;
  const mine = (kind, o) => Object.fromEntries(Object.entries(o).filter(([k]) => owns(state, kind, k)));
  const swatch = (key, list, names) => `<div class="opts" data-k="${key}">${list.map((c, i) => `<button class="sw" data-v="${i}" style="background:${c}" aria-label="${names} ${i + 1}"></button>`).join('')}</div>`;
  const words = (key, o) => `<div class="opts" data-k="${key}">${Object.entries(o).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div>`;
  s.innerHTML = `<div class="preview"><canvas aria-hidden="true"></canvas><h1>${first ? 'Wer bist du?' : 'Deine Figur'}</h1><button class="btn alt" data-rand>Zufall</button></div>
    <div class="form"><div><label for="heroname">Name</label><input id="heroname" type="text" maxlength="14" autocomplete="off" placeholder="Wie heißt du?"></div>
    <div><span class="lab">Figur</span>${words('figur', H.FIGUR)}<p class="hint">So sprechen dich die Geschichten an. Auch der Schnitt der Kleidung richtet sich danach. Ändern kannst du das jederzeit.</p></div>
    <div><span class="lab">Frisur</span>${words('hair', H.HAIR)}</div><div><span class="lab">Haarfarbe</span>${swatch('hairColor', H.HAIR_COLORS, 'Haarfarbe')}</div>
    <div><span class="lab">Haut</span>${swatch('skin', H.SKIN, 'Hautton')}</div><div><span class="lab">Augen</span>${swatch('eyes', H.EYES, 'Augenfarbe')}</div>
    <div><span class="lab">Kleidung</span>${words('outfit', Object.fromEntries(Object.keys(mine('outfit', H.OUTFITS)).map((k) => [k, H.outfitName(k, h.figur)])))}</div><div><span class="lab">Kleiderfarbe</span>${swatch('outfitColor', H.CLOTHES, 'Kleiderfarbe')}</div>
    <div><span class="lab">Extra</span>${words('extra', mine('extra', H.EXTRAS))}</div>${first ? '' : '<button class="btn alt" data-shop>Mehr im Kleiderladen</button>'}</div>
    <div class="foot">${first ? '' : '<button class="btn alt" data-cancel>Abbrechen</button>'}<button class="btn" data-ok>${first ? 'Spiel starten' : 'Speichern'}</button></div>`;
  const input = $('#heroname'); input.value = h.name;
  const mark = () => { for (const o of s.querySelectorAll('.opts')) for (const b of o.children) { b.setAttribute('aria-pressed', String(h[o.dataset.k]) === b.dataset.v); if (o.dataset.k === 'outfit') b.textContent = H.outfitName(b.dataset.v, h.figur); } };
  mark();
  const bg = cached(theme(), 0.7), w = new Weather(THEMES[theme()].fall, 16);
  live($('canvas', s), 400, (g, W, Hh, t, dt) => { joy -= dt; bg(g, W, Hh); const f = Hh - 26, k = Math.min(1.9, (Hh - 58) / 135); dot(g, W / 2, f + 2, 54 * k, 11 * k, 'rgba(255,255,255,.55)'); shadow(g, W / 2, f, 30 * k); place(g, W / 2, f, k, () => H.drawHero(g, h, { t, mood: joy > 0 ? 'happy' : '', arms: joy > 0 ? 'wave' : '' })); w.draw(g, W, Hh, t, dt); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v !== undefined) { const k = b.parentNode.dataset.k; if (k === 'figur' && first && Object.entries(H.LOOK[h.figur]).every(([q, v]) => h[q] === v)) Object.assign(h, H.LOOK[b.dataset.v]); h[k] = /^\d+$/.test(b.dataset.v) ? +b.dataset.v : b.dataset.v; joy = 0.9; play('tap'); mark(); } else if ('rand' in b.dataset) { h = { ...H.randomHero((kind, id) => owns(state, kind, id), h.figur) }; joy = 0.9; play('tap'); mark(); } else if ('shop' in b.dataset) { play('tap'); shop(); } else if ('cancel' in b.dataset) { s.hidden = true; s.innerHTML = ''; go(page); } else if ('ok' in b.dataset) {
      const name = input.value.trim(); if (!name) { toast('Gib deiner Figur noch einen Namen.'); input.focus(); return; }
      $('#toast').classList.remove('on'); state.hero = { ...h, name }; s.hidden = true; s.innerHTML = ''; avatar(); persist(); go(first ? 'wiese' : page); if (first) welcome();
    }
  };
}
/* ---------- Neue Versionen (nur in der Android-App, siehe android/java/…/Updater.java) ---------- */
const inApp = /SamtpfotenApp/.test(navigator.userAgent); let fresh = false;
const ask = (what) => fetch(`app/${what}`, { cache: 'no-store' }).then((r) => r.text(), () => 'fehler');
/** Die App ruft das auf, sobald eine neue Version fertig geladen ist */
window.updateDa = () => { if (fresh) return; fresh = true; if (page === 'profil' && $('#editor').hidden) go('profil'); toast('Eine neue Version ist da. Tippe oben auf deinen Namen, um sie zu starten.'); };
async function versionPanel(box) {
  const v = await fetch('version.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
  box.innerHTML = `<h2>Version</h2><p>${fresh ? 'Eine neue Version ist fertig geladen. Dein Spielstand bleibt erhalten.' : `Du spielst Version ${v?.name ?? 'unbekannt'}. Neue Versionen lädt die App von selbst.`}</p><button class="btn${fresh ? '' : ' alt'}" data-update>${fresh ? 'Neue Version starten' : 'Jetzt nachsehen'}</button>`;
  $('button', box).onclick = async (e) => { e.stopPropagation(); play('tap'); if (fresh) { persist(); location.reload(); return; } const b = e.currentTarget; b.disabled = true; b.textContent = 'Sieht nach …'; const a = await ask('suchen'); if (a === 'neu') fresh = true; else toast(a === 'aktuell' ? 'Du hast schon die neueste Version.' : 'Das hat nicht geklappt. Bist du online?'); versionPanel(box); };
}

/* ---------- Laden ---------- */
const shopTabs = (on) => `<div class="opts two">${['Kleidung', 'Glanz-Tricks'].map((n, i) => `<button data-tab="${i}" aria-pressed="${i === on}">${n}</button>`).join('')}</div>`;
/** Anprobieren kostet nichts. Gekauftes gehört der Figur für immer und steht danach auch im Editor. */
function shop() {
  const s = $('#editor'); world.stop(); s.hidden = false; let color = state.hero.outfitColor, sel = SHOP.find((q) => !owns(state, q.kind, q.id)) ?? SHOP[0], joy = 0;
  const name = (q) => (q.kind === 'outfit' ? H.outfitName(q.id, state.hero.figur) : H.EXTRAS[q.id]), look = () => ({ ...state.hero, outfitColor: sel.kind === 'outfit' ? color : state.hero.outfitColor, [sel.kind]: sel.id });
  const wares = (kind) => `<div class="wares">${SHOP.map((q, i) => (q.kind === kind ? `<button data-i="${i}"><canvas aria-hidden="true"></canvas><b>${name(q)}</b><small></small></button>` : '')).join('')}</div>`;
  s.innerHTML = `<div class="preview"><canvas aria-hidden="true"></canvas><h1>Laden</h1><span class="coins money"></span></div>
    <div class="form">${shopTabs(0)}<div><span class="lab">Kleidung</span>${wares('outfit')}</div>
    <div data-color><span class="lab">Farbe</span><div class="opts">${H.CLOTHES.map((c, i) => `<button class="sw" data-c="${i}" style="background:${c}" aria-label="Kleiderfarbe ${i + 1}"></button>`).join('')}</div></div>
    <div><span class="lab">Für den Kopf</span>${wares('extra')}</div></div>
    <div class="foot"><button class="btn alt" data-back>Zurück</button><button class="btn" data-ok></button></div>`;
  const paint = (kind) => { for (const b of s.querySelectorAll('.wares button')) { const q = SHOP[b.dataset.i]; if (kind && q.kind !== kind) continue; H.wearThumb(q.kind, q.id, q.kind === 'outfit' ? H.CLOTHES[color] : H.HAIR_COLORS[state.hero.hairColor], state.hero.figur).then((c) => { const o = $('canvas', b); o.width = o.height = c.width; o.getContext('2d').drawImage(c, 0, 0); }); } };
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
    if (b.dataset.tab) { play('tap'); if (+b.dataset.tab) glanzShop(); } else if (b.dataset.i) { sel = SHOP[b.dataset.i]; joy = 0.9; play('tap'); mark(); } else if (b.dataset.c) { color = +b.dataset.c; if (sel.kind !== 'outfit') sel = SHOP.find((q) => q.kind === 'outfit' && q.id === state.hero.outfit) ?? SHOP[0]; play('tap'); mark(); paint('outfit'); } else if ('back' in b.dataset) { play('tap'); s.hidden = true; s.innerHTML = ''; go(page); } else if ('ok' in b.dataset) {
      const have = owns(state, sel.kind, sel.id); if (!have && !buy(state, sel)) { play('bad'); toast(`Dir fehlen noch ${num(sel.price - state.coins)} Pawli.`); return; }
      state.hero = look(); joy = 1.6; play(have ? 'place' : 'reveal4'); persist(); avatar(); mark(); toast(have ? `${name(sel)} angezogen.` : `${name(sel)} gehört jetzt dir!`);
    }
  };
}
/** Glanz-Tricks kaufen, ansehen und beibringen. Die Vorschau spielt die echte Szene ab */
function glanzShop(sel = 'peace') {
  const s = $('#editor'); world.stop(); s.hidden = false; let demo = glanzDemo(sel);
  s.innerHTML = `<div class="preview"><canvas aria-hidden="true"></canvas><h1>Laden</h1><span class="coins money"></span></div>
    <div class="form">${shopTabs(1)}<p class="hint">Ein Glanz-Trick ist eine Interaktion, die jedes Veli lernen kann. Beibringen kostet eine Glanz-Ladung, die erste liegt jedem Trick bei.</p>
    <div class="glanzlist">${Object.entries(GLANZ).map(([k, q]) => `<button data-k="${k}"><img src="assets/welt/${q.icon}.png" alt=""><span><b>${q.name}</b>${q.text}<small></small></span></button>`).join('')}</div>
    <div class="ladung"><img src="assets/welt/glanz.png" alt=""><span><b>Glanz-Ladung</b><small></small></span><button class="btn alt" data-charge>Kaufen<small>${PAWLI}${LADUNG}</small></button></div></div>
    <div class="foot"><button class="btn alt" data-back>Zurück</button><button class="btn" data-ok></button></div>`;
  const mark = () => {
    $('.money', s).innerHTML = `${PAWLI}${num(state.coins)}`; $('.ladung small', s).textContent = `Du hast ${state.glanz.charge}. Gilt für jeden Trick.`;
    for (const b of s.querySelectorAll('[data-k]')) { const k = b.dataset.k, q = GLANZ[k], n = Object.values(state.glanz.cats).filter((l) => l.includes(k)).length; b.setAttribute('aria-pressed', k === sel); $('small', b).innerHTML = state.glanz.own.includes(k) ? `Freigeschaltet${n ? `, ${n} Veli ${n === 1 ? 'kann' : 'können'} ihn` : ''}` : q.price ? `${PAWLI}${num(q.price)}` : q.how; }
    const q = GLANZ[sel], own = state.glanz.own.includes(sel), ok = $('[data-ok]', s); ok.disabled = !own && !q.price; ok.innerHTML = own ? 'Beibringen' : q.price ? `Kaufen<small>${PAWLI}${num(q.price)}</small>` : 'Noch gesperrt';
  };
  mark(); const bg = cached(theme(), 0.7), c = CAT[state.companion];
  live($('canvas', s), 400, (g, W, Hh, t, dt) => { bg(g, W, Hh); place(g, W / 2, Hh - 30, Math.min(1.7, (Hh - 70) / 120), () => demo.draw(g, c, t, dt)); });
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { play('tap'); if (!+b.dataset.tab) shop(); } else if (b.dataset.k) { sel = b.dataset.k; demo = glanzDemo(sel); play('tap'); mark(); } else if ('back' in b.dataset) { play('tap'); s.hidden = true; s.innerHTML = ''; go(page); } else if ('charge' in b.dataset) { chargeUp() && mark(); } else if ('ok' in b.dataset) {
      if (state.glanz.own.includes(sel)) { play('tap'); teachTrick(sel, mark); return; }
      if (!buyGlanz(state, sel)) { play('bad'); toast(`Dir fehlen noch ${num(GLANZ[sel].price - state.coins)} Pawli.`); return; }
      persist(); play('reveal4'); mark(); glanzWon(sel, mark, 'Gekauft');
    }
  };
}
function chargeUp() { if (!buyLadung(state)) { play('bad'); toast(`Dir fehlen noch ${num(LADUNG - state.coins)} Pawli.`); return false; } persist(); play('ladung'); toast(`Du hast jetzt ${state.glanz.charge} Glanz-${state.glanz.charge === 1 ? 'Ladung' : 'Ladungen'}.`); return true; }
/** Neuer Glanz-Trick: verdient oder gekauft */
function glanzWon(k, done = () => {}, title = 'Neuer Glanz-Trick') {
  const q = GLANZ[k]; play('reveal4'); questSync();
  sheet(`<canvas aria-hidden="true"></canvas><div class="meta"><h2>${title}: ${q.name}</h2></div><p>${q.text}</p><p><b>Dazu gibt es eine Glanz-Ladung.</b> Damit bringst du den Trick einem Veli deiner Wahl bei.</p><div class="row"><button class="btn alt" data-close>Später</button><button class="btn" data-teach>Beibringen</button></div>`, (s, close) => {
    const bg = cached(theme(), 0.7), demo = glanzDemo(k), c = CAT[state.companion]; live($('canvas', s), 360, (g, W, Hh, t, dt) => { bg(g, W, Hh); place(g, W / 2, Hh - 22, 1.05, () => demo.draw(g, c, t, dt)); });
    $('[data-teach]', s).onclick = (e) => { e.stopPropagation(); play('tap'); close(); teachTrick(k, done); };
  });
}
/** Ohne Ladung erst eine anbieten, danach weitermachen */
function needCharge(next) {
  if (state.glanz.charge > 0) { next(); return; }
  sheet(`<div class="step"><img src="assets/welt/glanz.png" alt=""><h2>Keine Glanz-Ladung mehr</h2><p>Jedes Beibringen verbraucht eine Ladung. Du kannst so viele nachkaufen, wie du magst.</p></div><div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-buy>Kaufen<small>${PAWLI}${LADUNG}</small></button></div>`, (s, close) => { $('[data-buy]', s).onclick = (e) => { e.stopPropagation(); if (chargeUp()) { close(); next(); } }; });
}
const learned = (k, id, done) => { if (!teach(state, k, id)) return; persist(); play('ladung'); play('froh', id); toast(`${CAT[id].name} kann jetzt „${GLANZ[k].name}“!`); done(); };
/** Trick steht fest, Veli wählen */
function teachTrick(k, done = () => {}) {
  if (Object.keys(state.cats).every((id) => taught(state, id).includes(k))) { toast('Alle deine Veli können diesen Trick schon.'); return; }
  needCharge(() => { done(); pickCats({ title: `Wer lernt „${GLANZ[k].name}“?`, text: `Kostet 1 Glanz-Ladung, du hast ${state.glanz.charge}. Der Trick bleibt dem Veli für immer.`, max: 1, current: taught(state, state.companion).includes(k) ? [] : [state.companion], ok: 'Beibringen', only: (id) => !taught(state, id).includes(k), done: ([id]) => learned(k, id, done) }); });
}
/** Veli steht fest, Trick wählen */
function teachCat(id) {
  const list = state.glanz.own.filter((k) => !taught(state, id).includes(k));
  needCharge(() => sheet(`<h2>Was soll ${CAT[id].name} lernen?</h2><p>Kostet 1 Glanz-Ladung, du hast ${state.glanz.charge}.</p><div class="glanzlist">${list.map((k) => `<button data-k="${k}"><img src="assets/welt/${GLANZ[k].icon}.png" alt=""><span><b>${GLANZ[k].name}</b>${GLANZ[k].text}</span></button>`).join('')}</div><button class="btn alt" data-close>Zurück</button>`, (s, close) => { for (const b of s.querySelectorAll('[data-k]')) b.onclick = (e) => { e.stopPropagation(); close(); learned(b.dataset.k, id, () => detail(id)); }; }));
}

/* ---------- Foto-Studio ---------- */
function openStudio() {
  world.stop(); const s = $('#editor'); s.hidden = false;
  studio(s, { state, theme: theme(), inApp, live, cached, place, sheet, toast, play, pickCats, onProfile: (url) => { state.photo = url; persist(); avatar(); }, onClose: () => { s.hidden = true; s.innerHTML = ''; go(page); } });
}
/** Kurze Einführung, jederzeit zu überspringen und über das „?“ wiederholbar */
function intro(first = false) {
  let i = 0;
  sheet('<div data-step></div><div class="row"><button class="btn alt" data-close>Überspringen</button><button class="btn" data-next>Weiter</button></div>', (s, close) => {
    const show = () => { const q = INTRO[i]; $('[data-step]', s).innerHTML = `<div class="step"><img src="assets/welt/${q.icon}.png" alt=""><h2></h2><p></p><div class="dots" aria-label="Schritt ${i + 1} von ${INTRO.length}">${INTRO.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div>`; $('h2', s).textContent = say(q.title, state.hero); $('.step p', s).textContent = `${say(q.text, state.hero)}${first && !i ? ` ${CAT[STARTER].name} ist schon da!` : ''}`; $('[data-next]', s).textContent = i === INTRO.length - 1 ? 'Los geht’s' : 'Weiter'; $('[data-close]', s).hidden = i === INTRO.length - 1; };
    show(); const base = s.onclick, end = () => { close(); if (first) daily(); };
    s.onclick = (e) => { if (e.target.closest('[data-next]')) { play('tap'); if (++i < INTRO.length) show(); else end(); } else if (e.target.closest('[data-close]')) end(); else if (e.target !== s) base(e); };
    s.onkeydown = (e) => { if (e.key === 'Escape') end(); };
  });
}
function welcome() { play('meow', STARTER); claimDaily(state, new Date()); state.gruss = state.brettTag = dayKey(new Date()); persist(); intro(true); }

/* ---------- Hilfe ---------- */
function help() {
  const open = page === 'profil' ? 'laden' : UNTER[page] ?? page;
  sheet(`<h2>Wie geht das?</h2><div class="help">${HELP.map((h) => `<details name="hilfe" ${h.id === open ? 'open' : ''}><summary><img src="assets/welt/${h.icon}.png" alt="">${h.title}</summary>${h.text.map((q) => `<p>${q}</p>`).join('')}</details>`).join('')}</div><div class="row"><button class="btn alt" data-intro>Einführung</button><button class="btn" data-close>Alles klar</button></div>`, (s, close) => { $('[data-intro]', s).onclick = (e) => { e.stopPropagation(); play('tap'); close(); intro(); }; });
}

/* ---------- Infobrett ---------- */
let board = [];
const unread = (n) => !state.news.includes(n.id);
function newsDot() { const n = board.filter(unread).length, b = $('#news'); b.classList.toggle('dot', n > 0); b.setAttribute('aria-label', n ? `Infobrett, ${n} neu` : 'Infobrett'); }
const getNews = async () => { try { board = await loadNews(); } catch { /* ohne Nachrichten bleibt das Brett leer */ } newsDot(); };
async function news() {
  await getNews();
  sheet('<div data-body></div><div class="row"><button class="btn alt" data-list hidden>Alle Nachrichten</button><button class="btn" data-close>Schließen</button></div>', (s) => {
    const body = $('[data-body]', s), back = $('[data-list]', s);
    const list = () => {
      back.hidden = true; body.innerHTML = `<h2>Infobrett</h2>${board.length ? '' : '<p>Gerade hängt hier nichts.</p>'}<div class="posts"></div>`;
      for (const n of board) { const b = newsItem(n, state.hero, unread(n)); b.onclick = () => { play('tap'); one(n); }; body.lastChild.append(b); }
    };
    const one = (n) => { if (unread(n)) { state.news = [...state.news, n.id].slice(-200); persist(); newsDot(); } back.hidden = false; body.replaceChildren(newsArticle(n, state.hero)); s.firstChild.scrollTop = 0; };
    back.onclick = (e) => { e.stopPropagation(); play('tap'); list(); }; list();
  });
}

/* ---------- Fährten-Dienst ---------- */
function scoutSheet() {
  tend(); const q = state.scout;
  if (!q) { pickCats({ title: 'Wer geht auf Fährte?', text: 'Dein Veli sammelt 24 Stunden lang die Hälfte der Pawli ein, die auf der Wiese auftauchen, auch während du nicht spielst. Dabei gewinnt es dich langsam lieber und bleibt für alles andere da.', max: 1, current: [state.companion], ok: 'Losschicken', done: ([id]) => { startScout(state, id, new Date()); persist(); play('froh', id); toast(`${CAT[id].name} nimmt die Fährte auf!`); } }); return; }
  const c = CAT[q.id], left = Math.max(0, q.until - Date.now()), h = Math.floor(left / 3600e3), m = Math.ceil((left % 3600e3) / 6e4);
  sheet(`<canvas aria-hidden="true"></canvas><h2>${c.name} ist auf Fährte</h2><div class="big">${PAWLI}${num(q.sum)}</div><p style="text-align:center">Schon gutgeschrieben. Noch ${h ? `${h} ${h === 1 ? 'Stunde' : 'Stunden'} und ` : ''}${m} ${m === 1 ? 'Minute' : 'Minuten'}.</p><div class="row"><button class="btn alt" data-stop>Dienst beenden</button><button class="btn" data-close>Weiter so</button></div>`, (s, close) => {
    const bg = cached(theme(), 0.7); live($('canvas', s), 360, (g, W, Hh, t) => { bg(g, W, Hh); place(g, W / 2 + 74, Hh - 22, 1, () => prop(g, 'katzenhaus')); shadow(g, W / 2 - 34, Hh - 20, 40); place(g, W / 2 - 34, Hh - 20, 1.05, () => drawCat(g, c, { t, pose: t % 5 < 2 ? 'eat' : 'side' })); for (let i = 0; i < 3; i++) place(g, W / 2 - 150 + i * 32, Hh - 30 - Math.abs(Math.sin(t * 2 + i)) * 5, 0.4, () => prop(g, 'pawli')); });
    $('[data-stop]', s).onclick = (e) => { e.stopPropagation(); tend(); const sum = state.scout?.sum ?? q.sum; state.scout = null; persist(); play('meow', c.id); close(); toast(`${c.name} ist zurück und hat ${num(sum)} Pawli gesammelt.`); };
  });
}
/** Verdienst des Fährten-Dienstes nachtragen. back: nach einer Pause kurz erzählen, was dazukam */
function tend(back = false) {
  const q = tendScout(state, new Date()); if (!q || !(q.coins || q.heart || q.done)) return; persist(); const n = CAT[q.id].name;
  const text = q.done ? `${n} ist vom Fährten-Dienst zurück: ${num(q.sum)} Pawli!` : back && q.coins >= 10 ? `${n} hat inzwischen ${q.coins} Pawli gesammelt.` : q.heart ? `${n} hat dich noch lieber gewonnen!` : ''; if (text) setTimeout(() => toast(text), back ? 2700 : 0);
}

/* ---------- Story: Hauptstory und Paraloge ---------- */
let storyTab = null;
function stories(s) {
  const open = running(state, theme()).length, tab = (storyTab ??= open ? 1 : 0);
  s.innerHTML = `<div class="head"><h1>Story</h1></div><div class="tabs2">${['Hauptstory', 'Paraloge'].map((n, i) => `<button data-tab="${i}" aria-pressed="${i === tab}">${n}</button>`).join('')}</div><div data-body></div>`;
  s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; play('tap'); if (b.dataset.tab) { storyTab = +b.dataset.tab; go('story'); } else if ('meadow' in b.dataset) go('wiese'); else if (b.dataset.replay) replay(b.dataset.replay); };
  (tab ? paralogs : mainStory)($('[data-body]', s));
}
/** Vorschau, bis das erste Kapitel fertig ist */
function mainStory(s) {
  s.innerHTML = `<div class="panel story"><canvas aria-hidden="true"></canvas><span class="soon">Bald</span><h2>Das erste Kapitel wird gerade geschrieben</h2><p data-text></p></div>
    ${[1, 2, 3].map((n) => `<div class="chapter"><b>Kapitel ${n}</b><span>???</span></div>`).join('')}`;
  $('[data-text]', s).textContent = say('Hier erlebst du bald Geschichten zum Mitlesen: über {name}, [den/die] Vahti dieses Wunschbrunnens, [seine/ihre] Veli und alle, die ihnen unterwegs begegnen.', state.hero);
  const bg = cached(theme(), 0.62), c = CAT[state.companion]; let shade = null;
  live($('canvas', s), 360, (g, W, Hh, t) => {
    bg(g, W, Hh); const f = Hh - 54, q = (shade ??= document.createElement('canvas')), k = g.getTransform().a; if (q.width !== Math.round(W * k)) { q.width = Math.round(W * k); q.height = Math.round(Hh * k); }
    // Figuren als Schattenriss, dazwischen erscheint das eigene Veli
    const o = q.getContext('2d'); o.setTransform(k, 0, 0, k, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, Hh); place(o, 92, f + 4, 1.05, () => H.drawHero(o, state.hero, { t, face: 1 })); place(o, 268, f + 4, 0.9, () => drawCat(o, CAT.stella, { t, pose: 'side', dir: -1 })); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#2d2340'; o.fillRect(0, 0, W, Hh); g.globalAlpha = 0.9; g.drawImage(q, 0, 0, W, Hh); g.globalAlpha = 1;
    place(g, 180, f + 6, 0.62, () => drawCat(g, c, { t, idle: true }));
    const b = new Path2D(); b.roundRect(12, Hh - 52, W - 24, 42, 14); blob(g, b, 'rgba(255,250,240,.96)', 2); for (let i = 0; i < 3; i++) dot(g, W / 2 - 16 + i * 16, Hh - 31 - Math.max(0, Math.sin(t * 3.4 - i * 0.7)) * 5, 4.2, 4.2, '#75606a');
  });
}
function paralogs(s) {
  const rang = (id) => (isDone(state, id) ? 2 : ready(state, id, theme()) ? 0 : 1); // was gerade geht, steht oben
  s.innerHTML = Object.entries(QUESTS).sort(([a], [b]) => rang(a) - rang(b)).map(([id, q]) => {
    const p = progress(state, id), done = isDone(state, id), on = ready(state, id, theme()), label = done ? 'Abgeschlossen' : on ? (p.step ? 'Läuft' : 'Neu') : p.step ? 'Macht Pause' : 'Noch verschlossen';
    const count = q.suche ? '' : `${p.asked.length} von ${q.talks}${q.fragen && p.asked.length ? `: ${p.asked.map((c) => CAT[c].name).join(', ')}` : ''}${q.gifts && p.asked.length === q.talks - 1 ? '. Das letzte glitzert ganz unten in der Mitte.' : ''}`;
    const steps = q.steps.map((t, i) => (i > p.step ? '' : `<li class="${i < p.step ? 'ok' : 'now'}"><span>${esc(t)}${i === 1 && count ? `<small>${count}</small>` : ''}</span></li>`)).join('');
    return `<div class="panel paralog"><canvas data-q="${id}" aria-hidden="true"></canvas><span class="state${done ? ' done' : ''}">${label}</span><h2>${esc(q.title)}</h2><p>${esc(done ? q.done : on ? q.teaser : q.locked)}</p>${on || p.step ? `<ol>${steps}</ol>` : ''}${done ? `<button class="btn alt" data-replay="${id}">Noch mal lesen</button>` : on ? '<button class="btn" data-meadow>Zur Wiese</button>' : ''}</div>`;
  }).join('');
  for (const cv of s.querySelectorAll('canvas')) { const q = QUESTS[cv.dataset.q], p = progress(state, cv.dataset.q), bg = cached(q.theme ?? theme(), 0.62), v = CAT[q.npc.id], a = CAT[q.guide];
    live(cv, 360, (g, W, Hh, t) => { bg(g, W, Hh); const f = Hh - 20; if (q.gifts) place(g, 180, f + 6, 0.8, () => { shine(g, t, 0.7); prop(g, 'geschenk'); glitter(g, t); }); shadow(g, q.gifts ? 92 : 122, f, 34); place(g, q.gifts ? 92 : 122, f, 0.95, () => drawCat(g, a, { t, idle: true })); shadow(g, q.gifts ? 278 : 240, f, 34); place(g, q.gifts ? 278 : 240, f, 1.05, () => (p.step || q.known ? drawCat(g, v, { t: t + 3, idle: true }) : shape(g, v, t))); }); }
}
/** Schattenriss eines Veli, das man noch nicht kennt */
let riss;
function shape(g, c, t) { const k = 3, q = (riss ??= Object.assign(document.createElement('canvas'), { width: 200 * k, height: 160 * k })), o = q.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, q.width, q.height); o.setTransform(k, 0, 0, k, 100 * k, 140 * k); drawCat(o, c, { t }); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#2d2340'; o.fillRect(0, 0, q.width, q.height); g.drawImage(q, -100, -140, 200, 160); }

/** Wer steht auf der Wiese, wer möchte etwas, was liegt herum? Nach jedem Schritt einer Quest oder eines Paralogs aufrufen */
function questSync() {
  if (world.film) return; const th = theme(), list = running(state, th).map((id) => [id, QUESTS[id], progress(state, id)]), care = offen(state).filter((q) => q.art === 'pflege').map((q) => q.veli);
  world.setQuests({
    cast: list.flatMap(([, q, p]) => auftritt(q, p, care)),
    npcs: list.filter(([, , p]) => p.step < 3).flatMap(([id, q, p]) => [...(q.suche && p.step === 1 ? [{ ...q.suche, rolle: q.suche.id, quest: id, guide: q.guide, name: '???', mark: '' }] : []), { ...q.npc, ...(p.step === 2 && q.dort), quest: id, guide: q.guide, name: p.step || q.known ? CAT[q.npc.id].name : '???', mark: p.step === 1 ? '' : '!' }]),
    talk: Object.keys(state.cats).filter((c) => asks(state, c, th)), care, guests: [...care, ...list.filter(([, , p]) => p.step).map(([, q]) => q.guide)],
    gifts: list.flatMap(([id]) => giftsLeft(state, id).map(([i, x, y]) => ({ quest: id, i, x, y }))), treat: list.filter(([, q, p]) => q.gabe && p.step === 3).map(([id, q]) => ({ quest: id, x: q.gabe[0], y: q.gabe[1] }))[0] ?? null,
  });
  const b = $('#nav [data-p=story]'), neu = list.some(([, , p]) => p.step !== 1); b.classList.toggle('dot', neu); b.setAttribute('aria-label', neu ? 'Story, es gibt etwas Neues' : 'Story');
  const k = $('#quests'), n = offen(state).length; k.classList.toggle('dot', !!state.tag?.neu); k.classList.toggle('done', !!state.tag && !n); k.setAttribute('aria-label', n ? `Quests, ${n} offen` : 'Quests, alle geschafft');
  if (world.lead !== state.companion && !toldAway) { toldAway = true; setTimeout(() => toast(`${CAT[state.companion].name} hat gerade zu tun. ${CAT[world.lead].name} begleitet dich solange.`), 3200); }
}
/** Wer in einem Paralog mit suche herumsteht oder mitläuft */
function auftritt(q, p, care) {
  if (!q.suche || !p.step || p.step > 2) return []; const weg = [q.npc.id, q.suche.id, ...(p.step === 2 ? [q.dazu.id, 'homura'] : []), ...(p.gast ?? [])], dabei = state.companion !== q.guide && !weg.includes(state.companion) && !care.includes(q.guide) ? [{ id: q.guide, follow: true }] : [];
  return p.step === 1 ? [...dabei, ...q.suche.mit.map(([x, y], i) => ({ id: p.gast[i], x, y, look: 'side', side: x < q.suche.x ? 1 : -1 }))] : [{ id: q.suche.id, follow: true }, ...dabei, { ...q.dazu }, { id: 'homura', x: 650, y: -612 }];
}
let toldAway = false;
/** Zeilen aus js/story.js für die Anzeige vorbereiten. veli: angesprochenes Veli, asked: befragte Veli */
function converse(q, lines, { veli = q.npc.id, asked = [], done }) { gespraech(prepare(q, lines, { veli, asked }), q.guide, veli, done); }
/** Gespräch über der Wiese zeigen, solange bleibt dort alles stehen. left und right: Kennung oder 'hero' */
function gespraech(lines, left, right, done) {
  world.hold = true; world.select(null); $('#toast').classList.remove('on'); $('#action').hidden = true; $('#buddy').hidden = true; shownStation = undefined;
  talk($('#talk'), lines, { left, right, hero: state.hero, live, play, calm, say: (t) => say(t, state.hero), done: () => { world.hold = world.film; done?.(); } });
}
/** Hauptperson auf der Wiese ansprechen */
function npcTalk(was) {
  const [id, rolle] = was.split(':'), q = QUESTS[id], p = progress(state, id), sync = () => { persist(); questSync(); world.syncCats(); buddyFace(); };
  if (rolle) { converse(q, q.treffen, { veli: rolle, asked: p.gast, done: () => { gefunden(state, id); sync(); toast(q.steps[2]); } }); return; }
  if (q.suche && p.step === 2) { film(id); return; }
  if (p.step === 0) converse(q, q.start, { done: () => { begin(state, id, theme()); sync(); toast(q.steps[1]); } });
  else if (p.step === 1) converse(q, q.warten[p.asked.length % q.warten.length], { asked: p.asked });
  else converse(q, q.ende, { asked: p.asked, done: () => { const { x, y } = world.npcs.find((n) => n.quest === id); finish(state, id); sync(); if (q.gabe) { world.sleigh.now(); play('fund'); toast(q.steps[3]); return; } const c = world.cats.find((k) => k.id === q.join); if (c) Object.assign(c, { x, y, goal: null, spot: null, wait: 4, rest: '' }); joined(q); } });
}
/** Getaktete Szenen eines Paralogs (js/regie.js), danach ist er abgeschlossen. Wer unterwegs aufhört, fängt wieder an der Treppe an */
async function film(id) {
  const q = QUESTS[id], app = $('#app'), skip = $('#weiter'), blende = (mitte) => sprungbild($('#blende'), { farbe: '#2b2040', live, play, calm, figuren: false, mitte });
  $('#toast').classList.remove('on'); app.classList.add('film'); skip.hidden = false;
  const r = new Regie(world, { play, say: (t) => say(t, state.hero), blende, rede: (lines, right) => new Promise((ok) => gespraech(lines, q.guide, right, ok)), hanabi: (captions) => new Promise((ok) => feuerwerk({ cat: q.npc.id, captions, done: ok })) });
  skip.onclick = () => { play('tap'); skip.hidden = true; r.stopp(); };
  world.npcs = world.npcs.filter((n) => n.quest !== id);
  const alles = await r.spiele(neujahr(q, state, progress(state, id).gast)); skip.hidden = true;
  const ende = () => { app.classList.remove('film'); state.schrein = true; const m = r.veli(q.join), { x, y } = alles && m ? m : { x: 596, y: -470 }; if (!alles) world.jumpTo(650, -462); finish(state, id); persist(); questSync(); world.syncCats(); buddyFace(); const c = world.cats.find((k) => k.id === q.join); if (c) Object.assign(c, { x, y, goal: null, spot: null, wait: 5, rest: '' }); };
  if (alles) ende(); else await blende(ende); joined(q);
}
/** Geschenk am Ende eines Paralogs öffnen */
function unwrap(id) {
  if (!openGift(state, id)) return; const { x, y } = world.treat; play('reveal5'); for (let i = 0; i < 12; i++) world.pops.push({ x: x - 40 + (i % 6) * 16, y: y - 20 - Math.floor(i / 6) * 26, t: -i * 0.05, kind: 'star' });
  world.leave('geschenkauf', x, y); questSync(); setTimeout(() => { persist(); toast(`Paralog „${QUESTS[id].title}“ abgeschlossen`); }, 1300); // persist schaltet den Glanz-Trick frei und kündigt ihn an
}
/** Ein Veli zur laufenden Aufgabe befragen */
function askCat(cat) {
  const id = asks(state, cat, theme()), q = QUESTS[id]; if (!id) return; const n = progress(state, id).asked.length;
  converse(q, q.fragen[n % q.fragen.length], { veli: cat, done: () => { noteAnswer(state, cat, theme()); persist(); questSync(); const k = progress(state, id).asked.length; play('hit'); toast(k < q.talks ? `${k} von ${q.talks} Veli befragt` : q.steps[2]); } });
}
/** Ein Ko-Veli schließt sich an */
function joined(q) {
  const c = CAT[q.join]; play('reveal5');
  sheet(`<canvas aria-hidden="true"></canvas><div class="meta"><h2>${c.name} ist jetzt bei dir!</h2><span class="ko">Ko-Veli</span></div><p>${c.text}</p><p>Ko-Veli kommen nicht durch den Wunschbrunnen, sonst sind sie Veli wie alle anderen: Du kannst ${c.name} mitnehmen, verwöhnen und ins Spiel schicken.</p><p><b>Paralog „${esc(q.title)}“ abgeschlossen</b></p><div class="row"><button class="btn alt" data-close>Schön!</button><button class="btn" data-take>Mitnehmen</button></div>`, (s, close) => {
    const bg = cached(theme(), 0.7); live($('canvas', s), 360, (g, W, Hh, t) => { bg(g, W, Hh); const hop = Math.abs(Math.sin(Math.min(t, 1.8) * 5.2)) * 14; shadow(g, W / 2, Hh - 24, 46); place(g, W / 2, Hh - 24 - hop, 1.35, () => drawCat(g, c, { t, mood: t < 3 ? 'happy' : '', idle: t > 3 })); });
    $('[data-take]', s).onclick = (e) => { e.stopPropagation(); state.companion = c.id; persist(); close(); go('wiese'); play('froh', c.id); toast(`${c.name} kommt mit!`); };
  });
}
/** Abgeschlossenen Paralog noch einmal am Stück lesen */
function replay(id) {
  const q = QUESTS[id], p = progress(state, id), asked = p.gast ?? p.asked, mitte = q.suche ? [[q.treffen, q.suche.id], ...[q.abholen, q.treppe, q.oben, ...q.rundgang, q.feuerwerk].map((l) => [l]), [q.fest, 'homura']] : [], teile = [[q.start], ...(q.fragen ?? []).map((l, i) => [l, asked[i]]), ...mitte, [q.ende]];
  const run = () => { const t = teile.shift(); if (t) converse(q, t[0], { veli: t[1], asked, done: run }); }; run();
}

/* ---------- Schreingebiet ---------- */
const segen = () => state.segen > Date.now(), SEGEN = 5 * 60000;
/** Restzeit des Neujahrswunsches unter der Pawli-Anzeige */
function segenZeit() { const e = $('#segen'), s = Math.ceil((state.segen - Date.now()) / 1000), on = s > 0 && page === 'wiese' && !world.film; e.hidden = !on; const t = on ? `×3 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; if (e.textContent !== t) { e.innerHTML = `${PAWLI}<b></b>`; e.lastChild.textContent = t; } }
const WUENSCHE = ['Viele Schmusestunden', 'Gesundheit für alle Pfoten', 'Ein Jahr voller Abenteuer', 'Jeden Tag ein Leckerli'];
/** Neujahrswunsch auf eine Holztafel schreiben. Er bleibt auf dem Gerät */
function wunschSheet() {
  sheet(`<h2>Dein Neujahrswunsch</h2><p>Schreib deinen Wunsch auf eine Tafel und häng sie auf. Fünf Minuten lang zählt jeder Pawli, den du aufhebst, dreifach, und das Wasser im Wunschbrunnen glitzert bunt.</p><div class="ema"><textarea id="wunschtext" maxlength="60" rows="2" aria-label="Dein Wunsch" placeholder="Ich wünsche mir …"></textarea></div><div class="opts">${WUENSCHE.map((w) => `<button data-w>${w}</button>`).join('')}</div>${segen() ? '<p class="hint">Dein letzter Wunsch wirkt noch. Ein neuer stellt die Zeit wieder auf fünf Minuten.</p>' : ''}<div class="row"><button class="btn alt" data-close>Zurück</button><button class="btn" data-ok>Aufhängen</button></div>`, (s, close) => {
    const i = $('textarea', s), ok = $('[data-ok]', s), base = s.onclick, pruef = () => { ok.disabled = !i.value.trim(); }; i.value = state.wunsch; pruef(); i.oninput = pruef;
    s.onclick = (e) => { const b = e.target.closest('[data-w]'); if (b) { play('tap'); i.value = b.textContent; pruef(); } else if (e.target.closest('[data-ok]')) { state.wunsch = i.value.trim().slice(0, 60); state.segen = world.segen = Date.now() + SEGEN; persist(); close(); play('schrein'); world.joy = world.t + 2.4; for (let k = 0; k < 14; k++) world.pops.push({ x: 236 + (k % 7) * 21, y: -590 - Math.floor(k / 7) * 34, t: -k * 0.06, kind: 'star' }); toast('Dein Wunsch ist unterwegs! Fünf Minuten lang zählt jeder Pawli dreifach.'); } else base(e); };
  });
}
const SUESSES = [['dango', 'Dango', 'Drei weiche Reisbällchen am Spieß'], ['taiyaki', 'Taiyaki', 'Fischwaffel mit süßem Bohnenmus'], ['daifuku', 'Ichigo-Daifuku', 'Erdbeere in zartem Reisteig'], ['dorayaki', 'Dorayaki', 'Zwei Pfannküchlein, innen süß']], TELLER = 50;
/** Süßigkeitenstand: kaufen, teilen, zusammen naschen */
function essenSheet() {
  const c = CAT[world.buddy.id];
  sheet(`<h2>Süßigkeitenstand</h2><p>Alles vegetarisch und frisch gemacht. Teil etwas Süßes mit ${c.name}, das stärkt eure Freundschaft.</p><div class="glanzlist">${SUESSES.map(([k, n, t]) => `<button data-k="${k}" ${state.coins < TELLER ? 'disabled' : ''}><img src="assets/welt/${k}.png" alt=""><span><b>${n}</b>${t}<small>${PAWLI}${TELLER}</small></span></button>`).join('')}</div>${state.coins < TELLER ? `<p class="hint">Dir fehlen noch ${num(TELLER - state.coins)} Pawli.</p>` : ''}<button class="btn alt" data-close>Zurück</button>`, (s, close) => {
    for (const b of s.querySelectorAll('[data-k]')) b.onclick = (e) => { e.stopPropagation(); if (state.coins < TELLER) return; state.coins -= TELLER; persist(); close(); play('coin'); H.load([`welt/${b.dataset.k}`]); world.act('naschen', world.buddy, { food: b.dataset.k }); };
  });
}
/** Feuerwerk ansehen, sonst mit der Begleitung. Die Musik wird solange leiser */
function feuerwerk({ cat = world.buddy.id, captions, done } = {}) {
  world.stop(); hanabi($('#show'), { hero: state.hero, cat, theme: theme(), live, play, duck: leiser, calm, captions, done: () => { world.start(); done?.(); } });
}
/** Karte des Hubs mit allen Zielen der Katzensprünge */
function sprungSheet() {
  sheet('<h2>Katzensprung</h2><p data-ziel aria-live="polite">Tippe auf eine Katze, um das Ziel zu wählen.</p><div data-karte></div><div class="row"><button class="btn alt" data-close>Schließen</button><button class="btn" data-ok disabled>Los geht’s!</button></div>', (s, close) => {
    s.firstChild.classList.add('kartenblatt'); karte($('[data-karte]', s), { world, state, play, los: (ziel) => { close(); world.hold = true; sprungbild($('#blende'), { hero: state.hero, cat: world.buddy.id, farbe: THEMES[theme()].deep, live, play, calm, mitte: () => world.jumpTo(...ziel.at) }).then(() => { world.hold = false; }); } });
  });
}
$('#sprung').onclick = () => { play('tap'); sprungSheet(); };

/* ---------- Quests ---------- */
/** Worum ein Veli bitten kann: überall mögliche Interaktionen und die der Jahreszeit */
const bitten = () => ['streicheln', 'leckerli', 'feder', ...SEASON[theme()]];
/** Neue Tagesquests, falls ein neuer Tag begonnen hat */
function tagesquests() {
  const weg = Object.entries(QUESTS).filter(([id]) => !isDone(state, id)).flatMap(([id, q]) => [q.npc.id, ...(q.suche ? [q.suche.id, q.dazu.id, 'homura', ...(progress(state, id).gast ?? [])] : [])]); // steht vielleicht als Hauptperson herum
  const neu = neueTagesquests(state, new Date(), { spiele: Object.keys(GAMES), veli: Object.keys(state.cats).filter((c) => !weg.includes(c)), acts: bitten() }); if (neu) save(state); return neu;
}
/** Fortschritt melden und feiern. persist() macht danach die aufrufende Stelle */
function erledigt(art, info) {
  const r = melde(state, art, info); if (!r) return; questSync(); const q = r.schritt;
  if (!r.fertig) { if (art === 'pflege') setTimeout(() => toast(`Quest: ${CAT[q.veli].name} wünscht sich noch „${ACTIONS[wuensche(state, q.veli)[0]].name}“`), 900); else toast(`Quest: ${q.ist} von ${q.soll} Pawli aufgehoben`); return; }
  setTimeout(() => { play('reveal4'); toast(`Quest geschafft: ${LOHN} Pawli für dich!`); }, 700); if (r.bonus) { persist(); setTimeout(() => spaeter.push(() => bonusSheet(r.bonus)), 1600); } else persist();
}
const questText = (q) => (q.art === 'spiel' ? [`Spiel „${GAMES[q.spiel].name}“`, 'Spiel eine Runde bis zum Ende.'] : q.art === 'pflege' ? [`Kümmere dich um ${CAT[q.veli].name}`, q.acts.map((a) => `${q.da.includes(a) ? '✓ ' : ''}${ACTIONS[a].name}`).join(' und ')] : q.art === 'bank' ? ['Pause im Pavillon', 'Setz dich mit deiner Begleitung auf die Bank im Pavillon und warte, bis sie einschläft.'] : ['Pawli sammeln', 'Heb fünf Pawli von der Wiese auf. Was dein Veli auf Fährte findet, zählt nicht mit.']);
const lohnText = (b) => (b === 'pawli' ? `${PAWLI}${BONUS} Pawli` : '<img class="paw" src="assets/welt/glanz.png" alt="">1 Glanz-Ladung');
function questSheet() {
  tagesquests(); state.tag.neu = false; persist(); questSync(); const l = state.tag.list, n = l.filter((q) => q.fertig).length;
  const zeile = (q, i) => { const [a, b] = questText(q); return `<div class="${q.fertig ? 'ok' : ''}">${q.art === 'pflege' ? `<canvas data-draw="${q.veli}" aria-hidden="true"></canvas>` : `<img src="assets/welt/${{ spiel: { fische: 'fisch', lauf: 'wolle1', streicheln: 'hand', takt: 'maus', wahl: 'fahne', schnee: 'schneeball' }[q.spiel], bank: 'kissen', sammeln: 'pawli' }[q.art]}.png" alt="">`}<span><b>${a}</b>${b}<small>${q.fertig ? 'Geschafft' : `${PAWLI}${LOHN}${q.soll > 1 ? ` · ${q.ist} von ${q.soll}` : ''}`}</small></span>${q.fertig ? '<i>✓</i>' : q.art === 'spiel' ? `<button class="link" data-play="${q.spiel}">Spielen</button>` : q.art === 'pflege' ? `<button class="link" data-find="${q.veli}">Zeigen</button>` : ''}</div>`; };
  sheet(`<div class="head2"><h2>Quests</h2></div>${ZEITRAEUME.map((z) => `<div class="meta"><b>${z.name}</b><span>${n} von ${l.length}</span></div><div class="quests">${l.map(zeile).join('')}<div class="bonus"><img src="assets/welt/${heute(state) === 'pawli' ? 'pawli' : 'glanz'}.png" alt=""><span><b>Tagesbelohnung</b>${state.tag.bonus ? 'Heute schon bekommen' : 'Für alle drei Quests'}<small>${lohnText(heute(state))}</small></span>${state.tag.bonus ? '<i>✓</i>' : ''}</div></div>`).join('')}<p class="hint">Morgen gibt es neue Aufgaben.</p><button class="btn" data-close>Alles klar</button>`, (s, close) => {
    fillCards(s); for (const b of s.querySelectorAll('[data-play],[data-find]')) b.onclick = (e) => { e.stopPropagation(); play('tap'); close(); if (b.dataset.play) gameIntro(b.dataset.play); else { if (page !== 'wiese') go('wiese'); world.show = b.dataset.find; } };
  });
}
function bonusSheet(b) {
  play('reveal5'); sheet(`<div class="step"><img src="assets/welt/${b === 'pawli' ? 'pawli' : 'glanz'}.png" alt=""><h2>Alle Quests geschafft!</h2><p>${b === 'pawli' ? `Du bekommst ${BONUS} Pawli als Tagesbelohnung. Beim nächsten Mal wartet eine Glanz-Ladung.` : `Du bekommst eine Glanz-Ladung als Tagesbelohnung und hast jetzt ${state.glanz.charge}. Damit bringst du einem Veli einen Glanz-Trick bei.`}</p></div><button class="btn" data-close>Danke!</button>`);
}

/* ---------- Einmal am Tag ---------- */
const spaeter = []; // Fenster und Gespräche, die nacheinander kommen, sobald auf der Wiese nichts anderes läuft
/** Beim ersten Öffnen des Tages: Begrüßung, Tagesgeschenk, dann das Infobrett, falls dort etwas Ungelesenes hängt */
function morgens() {
  const heut = dayKey(new Date());
  if (state.gruss !== heut) { state.gruss = heut; save(state); spaeter.push(() => { const id = world.lead, c = CAT[id]; gespraech(gruss(c, new Date().getHours()).map(([who, mood, text]) => ({ who: who === 'hero' ? who : id, mood, text: text.replaceAll('{veli}', c.name) })), id, 'hero'); }); }
  spaeter.push(daily);
  if (state.brettTag !== heut) spaeter.push(async () => { await getNews(); if (state.brettTag === heut) return; state.brettTag = heut; save(state); if (board.some(unread)) spaeter.unshift(news); });
}

/* ---------- Tagesgeschenk ---------- */
function daily() {
  if (!state.hero) return; const now = new Date(), n = claimDaily(state, now), f = claimFest(state, now); if (!n && !f) return; persist();
  if (!f) { toast(`Tagesgeschenk: ${n} Pawli`); return; } play('reveal4');
  if (busy() || !$('#sheet').hidden) { toast(`${f.ticket ? 'Ein Pfotenticket und ' : ''}${num(n + f.coins)} Pawli sind für dich da!`); return; }
  sheet(`<div data-bonus></div><div class="row">${f.ticket ? '<button class="btn alt" data-go>Zum Wunschbrunnen</button>' : ''}<button class="btn" data-close>Danke!</button></div>`, (s, close) => { $('[data-bonus]', s).replaceWith(bonusCard(f, n, now, state.hero)); const b = $('[data-go]', s); if (b) b.onclick = (e) => { e.stopPropagation(); close(); play('tap'); go('wuenschen'); }; });
}

/* ---------- Start ---------- */
world.segen = state.segen; setSound(state.sound); setMusic(state.music); applyTheme();
document.addEventListener('visibilitychange', () => { if (document.hidden) save(state); else if (state.hero) { applyTheme(); if (tagesquests()) questSync(); morgens(); tend(true); } });
setInterval(() => { if (!document.hidden) tend(); }, 60000);
document.fonts?.load('800 20px "Baloo 2"');
$('#toast').textContent = 'Die Veli wachen auf …'; $('#toast').classList.add('on');
await Promise.race([Promise.all([H.load([...themeSprites(theme()).slice(0, 4), `katzen/${state.companion}`]), state.hero && H.heroReady(state.hero)]), new Promise((r) => setTimeout(r, 6000))]);
$('#toast').classList.remove('on');
if (state.hero) { avatar(); go('wiese'); persist(); morgens(); tend(true); } else editor();
getNews();
if (inApp) ask('bereit').then((a) => a === 'neu' && window.updateDa());
