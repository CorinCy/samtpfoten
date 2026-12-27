import { BOND_STEPS, CAT, CATS, GLANZ, LADUNG, LOGIN, REFUND, SHOP, STARTER, bonusTage } from './data.js';

const KEY = 'samtpfoten-save-v1';

export const newState = () => ({
  v: 1, hero: null, coins: 1000, cats: { [STARTER]: { n: 1, bond: 0 } }, companion: STARTER,
  pity: {}, pulls: 0, lastDaily: '', best: {}, takt: 0, stars: {}, hard: false, team: [], resort: { items: [['korb', 1, 2], ['napf', 4, 3]], store: {}, guests: [], day: '', taps: 0 }, theme: 'auto', sound: true, music: true, gift: '', wear: [],
  boni: {}, tickets: 0, gotTickets: [], news: [], scout: null, glanz: { own: [], charge: 0, cats: {} }, photo: '', quests: {}, tag: null, bonusArt: '', gruss: '', brettTag: '', schrein: false, segen: 0, wunsch: '',
});

/** Ältere Stände: Kleidung und Farblisten haben sich geändert */
export function migrate(s) {
  if (s.hero?.outfit === 'shirt') s.hero.outfit = 'umhang';
  if (s.sound === false && s.music === undefined) s.music = false; // früher ein gemeinsamer Schalter
  if (s.fest && !s.boni) s.boni = { weihnachten2026: s.fest }; // früher gab es nur diese eine Aktion
  return s;
}
/** Testcode wie „100PAWLI“. Liefert die Anzahl oder 0. */
export function parseCode(text) {
  const m = /^\s*(\d{1,6})\s*PAWLI\s*$/i.exec(text);
  return m ? +m[1] : 0;
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.v === 1) return { ...newState(), ...migrate(s) };
  } catch { /* kein Speicher verfügbar oder Stand unlesbar: neu beginnen */ }
  return newState();
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* nichts zu löschen */ }
}

export const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export function claimDaily(state, now) {
  if (state.lastDaily === dayKey(now)) return 0;
  state.lastDaily = dayKey(now);
  state.coins += LOGIN.taeglich;
  return LOGIN.taeglich;
}

/** Aktionen beim Login: täglich Pawli extra, dazu je Aktion einmal ein Pfotenticket. Liefert, was es heute gab, oder null */
export function claimFest(state, now) {
  const today = dayKey(now), got = Object.fromEntries(Object.entries(state.boni).filter(([, d]) => d === today)), boni = []; let coins = 0, ticket = false;
  for (const b of LOGIN.aktionen) {
    const neu = b.ticket && !state.gotTickets.includes(b.id); if (!bonusTage(b, now) || got[b.id] || !(b.pawli || neu)) continue;
    got[b.id] = today; coins += b.pawli; boni.push(b); if (neu) { state.gotTickets.push(b.id); state.tickets++; ticket = true; }
  }
  if (!boni.length) return null; state.boni = got; state.coins += coins; return { coins, ticket, boni };
}
/** Pfotenticket gegen ein Veli mit 5 Sternen eintauschen. Liefert dasselbe wie eine Ziehung oder null */
export function redeem(state, id) {
  if (state.tickets < 1 || CAT[id]?.r !== 5) return null;
  state.tickets--; const own = state.cats[id], refund = own ? REFUND[5] : 0;
  if (own) { own.n++; own.bond += 10; } else state.cats[id] = { n: 1, bond: 0 };
  state.coins += refund; return { id, isNew: !own, refund };
}

/* Fährten-Dienst: Ein Veli sammelt 24 Stunden lang die Hälfte der Pawli ein. Auf der Wiese übernimmt das js/world.js,
   ohne Spieler zählt die Uhr: Alle 5 Minuten taucht ein Pawli auf, jeder zweite landet beim Veli. */
export const SCOUT = { hours: 24, find: 10 * 60e3, coin: 5, love: 2 * 3600e3 };
export function startScout(state, id, now) { const t = +now; state.scout = { id, from: t, until: t + SCOUT.hours * 3600e3, finds: 0, love: 0, sum: 0 }; }
/** Gutschreiben, was seit dem letzten Mal dazukam. Liefert { coins, heart, done, id, sum } oder null ohne Dienst */
export function tendScout(state, now) {
  const s = state.scout; if (!s) return null;
  const past = Math.max(0, Math.min(+now, s.until) - s.from), finds = Math.floor(past / SCOUT.find), love = Math.floor(past / SCOUT.love), coins = Math.max(0, finds - s.finds) * SCOUT.coin;
  const heart = love > s.love && addBond(state, s.id, love - s.love); s.finds = Math.max(s.finds, finds); s.love = Math.max(s.love, love); s.sum += coins; state.coins += coins;
  const done = +now >= s.until; if (done) state.scout = null; return { coins, heart, done, id: s.id, sum: s.sum };
}

/** Kleidung: Gehört das Stück der Figur? Was nicht im Laden steht, gehört ihr immer. */
export const owns = (state, kind, id) => state.wear.includes(`${kind}/${id}`) || !SHOP.some((q) => q.kind === kind && q.id === id);
/** Stück aus dem Laden kaufen. false, wenn es schon da ist oder die Pawli nicht reichen */
export function buy(state, item) {
  if (owns(state, item.kind, item.id) || state.coins < item.price) return false;
  state.coins -= item.price; state.wear.push(`${item.kind}/${item.id}`); return true;
}

export const hearts = (bond) => BOND_STEPS.filter((s) => bond >= s).length;
export function addBond(state, id, n) {
  const c = state.cats[id], before = hearts(c.bond);
  c.bond += n;
  return hearts(c.bond) > before;
}

/* Glanz-Tricks: own freigeschaltete Tricks, charge Glanz-Ladungen für alle Tricks, cats gelernte Tricks je Veli */
export const taught = (state, id) => state.glanz.cats[id] ?? [];
/** Verdiente, aber noch nicht freigeschaltete Belohnungen */
export const glanzDue = (state) => Object.keys(GLANZ).filter((k) => { const q = GLANZ[k]; return !state.glanz.own.includes(k) && (q.quest ? (state.quests[q.quest]?.step ?? 0) >= q.step : q.level ? state.takt >= q.level : !!q.theme && CATS.every((c) => c.theme !== q.theme || state.cats[c.id])); });
/** Freischalten bringt eine Ladung mit. false, wenn der Trick schon da ist */
export function unlockGlanz(state, key) { if (!GLANZ[key] || state.glanz.own.includes(key)) return false; state.glanz.own.push(key); state.glanz.charge++; return true; }
export function buyGlanz(state, key) { const p = GLANZ[key]?.price; if (!p || state.coins < p || !unlockGlanz(state, key)) return false; state.coins -= p; return true; }
export function buyLadung(state) { if (state.coins < LADUNG) return false; state.coins -= LADUNG; state.glanz.charge++; return true; }
/** Einem Veli einen Trick beibringen, kostet eine Ladung */
export function teach(state, key, id) {
  if (!state.glanz.own.includes(key) || state.glanz.charge < 1 || !state.cats[id] || taught(state, id).includes(key)) return false;
  state.glanz.charge--; state.glanz.cats[id] = [...taught(state, id), key]; return true;
}
