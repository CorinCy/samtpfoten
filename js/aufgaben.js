// Quests mit Zielzeitraum. Bisher gibt es nur die täglichen: drei zufällige aus dem Vorrat, dazu eine Belohnung für alle drei.
// Der Stand liegt in state.tag: { day, list: [{ art, ist, soll, fertig, … }], bonus, neu }. Belohnungen werden sofort gutgeschrieben.
// Neue Art: Eintrag in ARTEN, Zusatzangaben in neu() und ein melde() dort, wo die Aufgabe erledigt wird.
import { dayKey } from './save.js';

export const LOHN = 100, BONUS = 400, ANZAHL = 3;
// max: so oft kann die Art an einem Tag vorkommen, soll: so viele Schritte braucht sie
export const ARTEN = { spiel: { max: 1, soll: 1 }, pflege: { max: 2, soll: 2 }, bank: { max: 1, soll: 1 }, sammeln: { max: 1, soll: 5 } };
/** Abschnitte im Fenster, später kommen weitere dazu */
export const ZEITRAEUME = [{ id: 'tag', name: 'Tägliche Quests' }];

const mische = (l, rng) => { const a = [...l]; for (let i = a.length; i-- > 1;) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * Neue Quests, wenn ein neuer Tag begonnen hat. Liefert true, wenn es welche gab.
 * spiele: Kennungen der Minispiele, veli: Veli, die um etwas bitten können, acts: Interaktionen, die jedes Veli mitmacht
 */
export function neueTagesquests(state, now, { spiele, veli, acts, rng = Math.random }) {
  if (state.tag?.day === dayKey(now)) return false;
  const vorrat = Object.entries(ARTEN).flatMap(([art, a]) => Array(art === 'pflege' ? Math.min(a.max, veli.length) : a.max).fill(art)), wer = mische(veli, rng);
  const list = mische(vorrat, rng).slice(0, ANZAHL).map((art) => ({ art, ist: 0, soll: ARTEN[art].soll, fertig: false, ...(art === 'spiel' ? { spiel: mische(spiele, rng)[0] } : art === 'pflege' ? { veli: wer.pop(), acts: mische(acts, rng).slice(0, 2), da: [] } : {}) }));
  state.tag = { day: dayKey(now), list, bonus: '', neu: true }; return true;
}
export const offen = (state) => (state.tag?.list ?? []).filter((q) => !q.fertig);
/** Was dieses Veli heute noch möchte */
export const wuensche = (state, id) => { const q = offen(state).find((k) => k.art === 'pflege' && k.veli === id); return q ? q.acts.filter((a) => !q.da.includes(a)) : []; };
/** Hat sich die Jahreszeit geändert, wird ein Wunsch getauscht, den es gerade nicht gibt */
export function passeAn(state, acts) { for (const q of offen(state)) if (q.art === 'pflege') q.acts = q.acts.map((a) => (acts.includes(a) || q.da.includes(a) ? a : acts.find((b) => !q.acts.includes(b)) ?? a)); }

/** Fortschritt melden. info: { spiel } oder { veli, act }. Liefert { schritt, fertig, bonus } oder null, wenn nichts dazu passt */
export function melde(state, art, info = {}) {
  const q = offen(state).find((k) => k.art === art && (art !== 'spiel' || k.spiel === info.spiel) && (art !== 'pflege' || (k.veli === info.veli && wuensche(state, k.veli).includes(info.act)))); if (!q) return null;
  if (art === 'pflege') q.da.push(info.act); q.ist++; if (q.ist < q.soll) return { schritt: q, fertig: false, bonus: '' };
  q.fertig = true; state.coins += LOHN; let bonus = '';
  if (!offen(state).length && !state.tag.bonus) { // Pawli und Glanz-Ladung wechseln sich ab
    bonus = state.tag.bonus = state.bonusArt === 'pawli' ? 'ladung' : 'pawli'; state.bonusArt = bonus; if (bonus === 'pawli') state.coins += BONUS; else state.glanz.charge++;
  }
  return { schritt: q, fertig: true, bonus };
}
/** Tagesbelohnung, die heute gilt */
export const heute = (state) => state.tag?.bonus || (state.bonusArt === 'pawli' ? 'ladung' : 'pawli');
