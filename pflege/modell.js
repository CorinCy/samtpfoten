// Datenmodell des Pflege-Tools ohne Oberfläche: Prüfen, Vergleichen, Zusammenführen, Dateien schreiben.
import { bonusFehler, istDatum, loginFehler, teilFehler, textFehler } from '../js/inhalte.js';

export const TEILE = ['infobrett', 'aktionen', 'paraloge'];
export const DATEI = { infobrett: 'inhalte/infobrett.json', aktionen: 'inhalte/aktionen.json', paraloge: 'inhalte/paraloge.json' };
export const kopie = (o) => JSON.parse(JSON.stringify(o));
/** Gleicher Inhalt, egal in welcher Reihenfolge die Felder stehen */
const fest = (o) => (Array.isArray(o) ? `[${o.map(fest)}]` : o && typeof o === 'object' ? `{${Object.keys(o).sort().map((k) => `${k}:${fest(o[k])}`)}}` : JSON.stringify(o) ?? '');
export const gleich = (a, b) => fest(a) === fest(b);

/** Stand aus den drei Dateien. Was fehlt, kommt aus dem Spiel (login: LOGIN aus js/data.js) */
export const alsStand = (roh, login) => ({
  infobrett: { nachrichten: roh.infobrett?.nachrichten ?? [], verborgen: roh.infobrett?.verborgen ?? [] },
  aktionen: roh.aktionen ?? kopie(login), paraloge: roh.paraloge ?? {},
});
export const text = (o) => `${JSON.stringify(o, null, 1)}\n`;

export function nachrichtFehler(n) {
  const out = []; if (!n.titel?.trim()) out.push('Der Titel fehlt'); if (!n.kurz?.trim()) out.push('Der Kurztext fehlt'); if (!istDatum(n.ab)) out.push('„Erscheint ab“ braucht ein Datum');
  if (!n.text?.some((t) => (typeof t === 'string' ? t.trim() : t.bild))) out.push('Der Text fehlt');
  for (const [name, t] of [['Titel', n.titel], ['Kurztext', n.kurz], ...(n.text ?? []).filter((q) => typeof q === 'string').map((q) => ['Text', q])]) for (const f of textFehler(t ?? '')) out.push(`${name}: ${f}`);
  return out;
}
/** Leere Absätze weg, Zeilenumbrüche werden eigene Absätze */
export const putzen = (n) => ({ ...n, titel: n.titel.trim(), kurz: n.kurz.trim().replace(/\s*\n\s*/g, ' '), text: n.text.flatMap((t) => (typeof t === 'string' ? t.split('\n').map((z) => z.trim()).filter(Boolean) : t.bild ? [t] : [])) });

const datum = (s) => s?.split('-').reverse().join('.') ?? '';
/** Was sich gegenüber live ändert: [{ teil, id, text, fehler: [] }]. quests: QUESTS aus js/story.js */
export function aenderungen(live, neu, quests, mitgeliefert = []) {
  const out = [], dazu = (teil, id, t, fehler = []) => out.push({ teil, id, text: t, fehler });
  const alt = new Map(live.infobrett.nachrichten.map((n) => [n.id, n])), titel = (id) => alt.get(id)?.titel ?? mitgeliefert.find((n) => n.id === id)?.titel ?? id;
  for (const n of neu.infobrett.nachrichten) { const a = alt.get(n.id); if (!a || !gleich(a, n)) dazu('infobrett', n.id, `Nachricht „${n.titel || 'ohne Titel'}“ ${a || mitgeliefert.some((q) => q.id === n.id) ? 'geändert' : 'neu'}, sichtbar ab ${datum(n.ab)}`, nachrichtFehler(n)); }
  const da = new Set(neu.infobrett.nachrichten.map((n) => n.id)); for (const id of alt.keys()) if (!da.has(id) && !neu.infobrett.verborgen.includes(id)) dazu('infobrett', id, mitgeliefert.some((n) => n.id === id) ? `Nachricht „${titel(id)}“ zurück auf die ursprüngliche Fassung` : `Nachricht „${titel(id)}“ gelöscht`);
  for (const id of neu.infobrett.verborgen) if (!live.infobrett.verborgen.includes(id)) dazu('infobrett', id, `Nachricht „${titel(id)}“ abgehängt`);
  for (const id of live.infobrett.verborgen) if (!neu.infobrett.verborgen.includes(id)) dazu('infobrett', id, `Nachricht „${titel(id)}“ wieder aufgehängt`);
  if (live.aktionen.taeglich !== neu.aktionen.taeglich || loginFehler(neu.aktionen).length) dazu('aktionen', '', `Tagesgeschenk: ${neu.aktionen.taeglich} Pawli statt ${live.aktionen.taeglich}`, loginFehler(neu.aktionen));
  for (const b of neu.aktionen.aktionen) { const a = live.aktionen.aktionen.find((q) => q.id === b.id); if (!a || !gleich(a, b)) dazu('aktionen', b.id, `Login-Bonus „${b.name || 'ohne Namen'}“ ${a ? 'geändert' : 'neu'}, ${datum(b.von)} bis ${datum(b.bis)}`, bonusFehler(b)); }
  for (const a of live.aktionen.aktionen) if (!neu.aktionen.aktionen.some((b) => b.id === a.id)) dazu('aktionen', a.id, `Login-Bonus „${a.name}“ gelöscht`);
  const namen = { title: 'Titel', teaser: 'Ankündigung', locked: 'Hinweis vor Beginn', done: 'Abschlusstext', steps: 'Aufgaben', start: 'Gespräch am Anfang', fragen: 'Befragungen', warten: 'Zwischendurch', treffen: 'Wiedersehen', abholen: 'Gespräch vor dem Aufbruch', treppe: 'Gespräch unterwegs', oben: 'Ankunft', rundgang: 'Rundgang', feuerwerk: 'Worte beim Feuerwerk', fest: 'Ansprache', ende: 'Gespräch am Ende' };
  for (const id of new Set([...Object.keys(live.paraloge), ...Object.keys(neu.paraloge)])) { const q = quests[id]; if (!q) continue;
    for (const k of Object.keys(namen)) { const a = live.paraloge[id]?.[k] ?? q[k], b = neu.paraloge[id]?.[k] ?? q[k]; if (!gleich(a, b)) dazu('paraloge', id, `„${neu.paraloge[id]?.title ?? q.title}“: ${namen[k]} geändert`, [...new Set(teilFehler(q, k, b))]); } }
  return out;
}

/** Entwurf auf einen neueren Live-Stand heben. Nur wo beide denselben Teil geändert haben, bleibt der Entwurf und der Teil steht in konflikt */
export function zusammen(basis, entwurf, live) {
  const stand = {}, konflikt = [];
  for (const t of TEILE) if (!basis || gleich(entwurf[t], basis[t])) stand[t] = kopie(basis ? live[t] : entwurf[t]); else { stand[t] = kopie(entwurf[t]); if (!gleich(live[t], basis[t]) && !gleich(live[t], entwurf[t])) konflikt.push(t); }
  return { stand, konflikt };
}
/** version.json fortschreiben. summen: Pfad → SHA-256 der neuen Dateien */
export function neueVersion(v, summen, now = new Date()) {
  return { ...v, version: Math.max(v.version + 1, Math.floor(now / 60000)), name: now.toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' }).slice(0, 16).replaceAll('-', '.'), files: Object.fromEntries(Object.entries({ ...v.files, ...summen }).sort()) };
}
export const bilderIn = (nachrichten) => new Set(nachrichten.flatMap((n) => [n.bild, ...n.text.map((t) => t?.bild)]).filter(Boolean));
