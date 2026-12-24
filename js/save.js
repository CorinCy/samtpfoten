import { BOND_STEPS, SHOP, STARTER } from './data.js';

const KEY = 'samtpfoten-save-v1';
export const DAILY = 300;

export const newState = () => ({
  v: 1, hero: null, coins: 1000, cats: { [STARTER]: { n: 1, bond: 0 } }, companion: STARTER,
  pity: {}, pulls: 0, lastDaily: '', best: {}, takt: 0, stars: {}, hard: false, team: [], resort: { items: [['korb', 1, 2], ['napf', 4, 3]], store: {}, guests: [], day: '', taps: 0 }, theme: 'auto', sound: true, music: true, gift: '', wear: [],
});

/** Ältere Stände: Kleidung und Farblisten haben sich geändert */
export function migrate(s) {
  if (s.hero?.outfit === 'shirt') s.hero.outfit = 'umhang';
  if (s.sound === false && s.music === undefined) s.music = false; // früher ein gemeinsamer Schalter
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
  state.coins += DAILY;
  return DAILY;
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
