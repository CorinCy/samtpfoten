// Inhalte, die im Pflege-Tool (pflege/) geändert werden. Sie liegen nur im Repo mit GitHub Pages unter inhalte/:
//   aktionen.json    ersetzt LOGIN aus js/data.js: { taeglich, aktionen: [{ id, name, von, bis, pawli, ticket, text, ende }] }
//   paraloge.json    ersetzt einzelne Texte aus js/story.js: { <Paralog>: { title, …, start, fragen, warten, ende, dazu je nach Paralog treffen bis fest } }
//   infobrett.json   { nachrichten: […], verborgen: [ids] }, siehe loadNews in js/info.js
// Fehlt eine Datei oder ist ein Teil davon fehlerhaft, gilt dort die Fassung aus dem Spiel. Das Tool prüft mit denselben Regeln.
import { LOGIN } from './data.js';
import { QUESTS } from './story.js';

export const MAX_PAWLI = 100000, MAX_ZEILE = 125;
export const STIMMUNGEN = ['', 'happy', 'cross', 'sleep'];
export const TEXTE = { title: 40, teaser: 160, locked: 160, done: 160 }; // höchste Länge
export const GESPRAECHE = ['start', 'fragen', 'warten', 'treffen', 'abholen', 'treppe', 'oben', 'rundgang', 'feuerwerk', 'fest', 'ende'];
/** Teile, die aus mehreren Gesprächen bestehen */
export const MEHRERE = ['fragen', 'warten', 'rundgang'];
// Platzhalter je Gespräch, {name} geht immer
const PLATZ = { start: [], fragen: ['veli'], warten: ['rest'], ende: ['v1', 'v2', 'v3'], treffen: ['v1', 'v2'] };

export const istDatum = (s) => /^\d{4}-\d\d-\d\d$/.test(s ?? '') && !Number.isNaN(+new Date(`${s}T12:00`)) && new Date(`${s}T00:00Z`).toISOString().startsWith(s);
const menge = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_PAWLI;
/** Fehler in Platzhaltern und Klammern eines Textes */
export function textFehler(text, erlaubt = []) {
  const out = []; if (typeof text !== 'string') return ['ist kein Text'];
  for (const [, k] of text.matchAll(/\{([^{}]*)\}/g)) if (k !== 'name' && !erlaubt.includes(k)) out.push(`Platzhalter {${k}} gibt es hier nicht`);
  if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) out.push('eine geschweifte Klammer ist nicht geschlossen');
  if (/[[\]]/.test(text.replace(/\[[^[\]/]*\/[^[\]/]*\]/g, ''))) out.push('eckige Klammern bitte wie [er/sie] schreiben');
  return out;
}
export function bonusFehler(b) {
  const out = []; if (!b || typeof b !== 'object') return ['Aktion ist leer'];
  if (!/^[\w-]+$/.test(b.id ?? '')) out.push('Kennung fehlt'); if (!b.name?.trim?.()) out.push('Der Name fehlt');
  if (!istDatum(b.von) || !istDatum(b.bis)) out.push('Beginn und Ende brauchen ein Datum'); else if (b.bis < b.von) out.push('Das Ende liegt vor dem Beginn');
  if (!menge(b.pawli)) out.push(`Pawli: eine ganze Zahl von 0 bis ${MAX_PAWLI.toLocaleString('de-DE')}`); else if (!b.pawli && !b.ticket) out.push('Die Aktion verschenkt nichts');
  for (const [k, n] of [['name', 'Name'], ['text', 'Text'], ['ende', 'Text am letzten Tag']]) for (const f of textFehler(b[k] ?? '')) out.push(`${n}: ${f}`);
  return out;
}
export function loginFehler(l) {
  const out = []; if (!menge(l?.taeglich)) out.push(`Tagesgeschenk: eine ganze Zahl von 0 bis ${MAX_PAWLI.toLocaleString('de-DE')}`);
  if (!Array.isArray(l?.aktionen)) return [...out, 'Liste der Aktionen fehlt'];
  if (new Set(l.aktionen.map((b) => b?.id)).size !== l.aktionen.length) out.push('Eine Aktion kommt doppelt vor'); return out;
}
/** Fehler einer Zeile [wer, Stimmung, Text]. art: start, fragen, warten oder ende */
export const gespraecheVon = (q) => GESPRAECHE.filter((k) => q[k]); // ein Paralog ohne Befragungen hat kein fragen
/** Wer in diesem Teil sprechen kann */
export function werSpricht(q, art) {
  if (art === 'fragen') return [q.guide, 'veli']; if (!q.suche || ['start', 'warten'].includes(art)) return [q.guide, q.npc.id, ...(art === 'start' ? ['?'] : [])];
  if (art === 'treffen') return [q.guide, q.suche.id, 'v1', 'v2']; if (art === 'feuerwerk') return [q.npc.id]; return [q.guide, q.npc.id, q.suche.id, q.dazu.id, ...(art === 'fest' ? ['homura'] : [])];
}
export function zeileFehler(q, art, z) {
  if (!Array.isArray(z) || z.length !== 3) return ['Zeile ist unvollständig'];
  const out = [];
  if (!werSpricht(q, art).includes(z[0])) out.push('Diese Figur ist in dem Gespräch nicht dabei'); if (!STIMMUNGEN.includes(z[1])) out.push('Stimmung ist unbekannt');
  if (!z[2]?.trim?.()) out.push('Der Text fehlt'); else { if (z[2].length > MAX_ZEILE) out.push(`Der Text ist länger als ${MAX_ZEILE} Zeichen`); out.push(...textFehler(z[2], art === 'ende' && !q.fragen ? [] : PLATZ[art] ?? [])); }
  return out;
}
/** Fehler eines Teils eines Paralogs: Text, steps oder Gespräch. Leer heißt, das Spiel übernimmt ihn */
export function teilFehler(q, art, wert) {
  if (art in TEXTE) return !wert?.trim?.() ? ['Der Text fehlt'] : [...(wert.length > TEXTE[art] ? [`Der Text ist länger als ${TEXTE[art]} Zeichen`] : []), ...(/[{}[\]]/.test(wert) ? ['Platzhalter gehen hier nicht'] : [])];
  if (!Array.isArray(wert)) return ['Liste fehlt'];
  if (art === 'steps') return wert.length === q.steps.length ? wert.flatMap((t) => teilFehler(q, 'teaser', t)) : ['Anzahl der Schritte passt nicht'];
  if (!gespraecheVon(q).includes(art)) return ['gibt es nicht'];
  const teile = MEHRERE.includes(art) ? wert : [wert];
  if (art === 'fragen' && wert.length !== q.talks) return [`Es braucht genau ${q.talks} Befragungen`]; if (art === 'rundgang' && wert.length !== q.rundgang.length) return [`Es braucht genau ${q.rundgang.length} Stationen`];
  if (!teile.length || teile.some((t) => !Array.isArray(t) || !t.length)) return ['Ein Gespräch hat keine Zeilen'];
  return teile.flatMap((t) => t.flatMap((z) => zeileFehler(q, art, z)));
}

/** Gepflegte Inhalte über die Fassung aus dem Spiel legen */
export function anwenden({ aktionen, paraloge } = {}) {
  if (aktionen && !loginFehler(aktionen).length) Object.assign(LOGIN, { taeglich: aktionen.taeglich, aktionen: aktionen.aktionen.filter((b) => !bonusFehler(b).length) });
  for (const [id, p] of Object.entries(paraloge ?? {})) if (Object.hasOwn(QUESTS, id) && p) for (const [k, v] of Object.entries(p)) if (!teilFehler(QUESTS[id], k, v).length) QUESTS[id][k] = v;
}
export async function ladeInhalte() {
  const get = (f) => fetch(`inhalte/${f}.json`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined);
  const spaet = new Promise((r) => setTimeout(r, 5000, [])), [aktionen, paraloge] = await Promise.race([Promise.all([get('aktionen'), get('paraloge')]), spaet]);
  try { anwenden({ aktionen, paraloge }); } catch { /* unbrauchbare Datei: Fassung aus dem Spiel */ }
}
