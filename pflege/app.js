// Pflege-Tool: Infobrett, Login-Boni und Gespräche bearbeiten, ansehen und veröffentlichen.
// Bearbeitet wird immer der Entwurf. Erst „Veröffentlichen“ schreibt nach GitHub (github.js), die App holt es sich wie jedes Update.
import { CAT, LOGIN } from '../js/data.js';
import { MAX_ZEILE, MEHRERE, TEXTE, gespraecheVon, werSpricht, bonusFehler, teilFehler, zeileFehler } from '../js/inhalte.js';
import { claimFest, newState } from '../js/save.js';
import { QUESTS } from '../js/story.js';
import { STANDARD } from './bilder.js';
import { OWNER, PRIVAT, SPIEL, github } from './github.js';
import { DATEI, TEILE, aenderungen, alsStand, bilderIn, gleich, kopie, nachrichtFehler, putzen, text, zusammen } from './modell.js';
import { lade, merke } from './speicher.js';

const $ = (s, r = document) => r.querySelector(s);
/** Element bauen. Texte landen immer als Text im Dokument, nie als HTML */
function h(tag, props, ...kids) {
  const e = document.createElement(tag); for (const [k, v] of Object.entries(props ?? {})) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else if (v !== undefined && v !== false) e.setAttribute(k, v);
  e.append(...kids.flat().filter((q) => q !== null && q !== undefined && q !== false)); return e;
}
const knopf = (t, fn, cls = '', more) => h('button', { type: 'button', className: cls, onclick: fn, ...more }, t);
const griff = (zeichen, name, fn, aus) => knopf(zeichen, fn, 'nur klein zart', { ariaLabel: name, title: name, disabled: !!aus });
const heute = () => new Date().toLocaleDateString('sv-SE'), schoen = (d) => (d ? new Date(`${d}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const wann = (z) => new Date(z).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), num = (n) => Number(n).toLocaleString('de-DE');
const neueId = (art) => `${art}-${Date.now().toString(36)}`;
let meldeZeit; const melde = (t) => { $('#meldung').textContent = t; clearTimeout(meldeZeit); meldeZeit = setTimeout(() => { $('#meldung').textContent = ''; }, 6000); };

let live, entwurf, bilder = {}, geliefert = [], dateien = [], gh = null, reiter = 'infobrett', offen = null, paralog = Object.keys(QUESTS)[0], hinweis = null, laeuft = false, gesichert = null, bereit = false, bonusTag = null;
const hero = { name: 'Alex', figur: 'w' };

/* ---------- Vorschau ---------- */
let letzte = { art: 'leer' };
const zeig = (m = letzte) => { letzte = m; if (bereit) $('#vorschau').contentWindow.postMessage({ ...kopie(m), hero, bilder }, location.origin); };
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== $('#vorschau').contentWindow) return;
  if (e.data?.vorschau === 'bereit') { bereit = true; zeig(); } else if (e.data?.vorschau === 'liste') zeigBrett(); else if (e.data?.vorschau === 'nachricht') { const n = alle().find((q) => q.id === e.data.id); if (n) zeig({ art: 'nachricht', n: putzen(n) }); } else if (e.data?.vorschau === 'ende' && letzte.art === 'gespraech') melde('Ende des Gesprächs. Mit „Ansehen“ läuft es noch einmal.');
});
const zeigBrett = () => zeig({ art: 'brett', liste: alle().filter((n) => !verborgen(n.id) && n.ab <= heute()).map(putzen) });

/* ---------- Entwurf ---------- */
const verborgen = (id) => entwurf.infobrett.verborgen.includes(id), eigen = (id) => entwurf.infobrett.nachrichten.find((n) => n.id === id);
/** Alle Nachrichten: die gepflegten und die aus dem Spiel, neueste zuerst */
const alle = () => { const da = new Set(entwurf.infobrett.nachrichten.map((n) => n.id)); return [...entwurf.infobrett.nachrichten, ...geliefert.filter((n) => !da.has(n.id))].sort((a, b) => (b.ab ?? '').localeCompare(a.ab ?? '')); };
const paket = () => ({ basis: live, stand: entwurf, bilder: Object.fromEntries(Object.entries(bilder).filter(([p]) => bilderIn(entwurf.infobrett.nachrichten).has(p))), zeit: Date.now() });
const offeneAenderungen = () => aenderungen(live, entwurf, QUESTS, geliefert);
let merkZeit; const merken = () => { clearTimeout(merkZeit); merkZeit = setTimeout(() => merke('entwurf', paket()).catch(() => melde('Der Entwurf lässt sich in diesem Browser nicht speichern.')), 400); };
/** Nach jeder Änderung aufrufen */
function geaendert() { merken(); lage(); }
function lage() {
  const n = offeneAenderungen().length, sicher = gesichert && gleich(gesichert, entwurf);
  $('#lage').textContent = laeuft ? 'Wird übertragen …' : !n ? 'Alles ist veröffentlicht' : `${n} ${n === 1 ? 'Änderung' : 'Änderungen'} im Entwurf${sicher ? ', gesichert' : ''}`;
  $('#los').disabled = laeuft || !n; $('#sichern').disabled = laeuft || !n || !!sicher;
}
async function mit(fn) { if (laeuft) return; laeuft = true; lage(); try { await fn(); } catch (e) { melde(e.message); if (e.art === 'key') { reiter = 'zugang'; zeichne(); } } finally { laeuft = false; lage(); } }

/* ---------- Dialogfenster ---------- */
function fenster(...inhalt) { const d = $('#dialog'); d.replaceChildren(...inhalt); if (!d.open) d.showModal(); d.scrollTop = 0; return () => d.close(); }
$('#dialog').addEventListener('click', (e) => { if (e.target === $('#dialog')) $('#dialog').close(); });
const frage = (titel, t, ja, fn) => { const zu = fenster(h('h2', {}, titel), h('p', {}, t), h('div', { className: 'zeile' }, knopf(ja, () => { zu(); fn(); }, 'haupt'), knopf('Abbrechen', () => zu()))); };

/* ---------- Infobrett ---------- */
const ARTEN = ['Neu', 'Geschenk', 'Veranstaltung', 'Geschichte', 'Hinweis'];
const quelle = (p) => (bilder[p] ? `data:image/jpeg;base64,${bilder[p]}` : p);
const bild = (p) => (p ? h('img', { src: quelle(p), alt: '', loading: 'lazy' }) : h('span', { className: 'ohne' }, 'Kein Bild'));
function infobrett() {
  if (offen) return nachricht(offen); zeigBrett();
  const liste = alle().map((n) => {
    const alt = live.infobrett.nachrichten.find((q) => q.id === n.id), eig = eigen(n.id), weg = verborgen(n.id), marken = [weg ? ['Abgehängt', ''] : n.ab > heute() ? [`Ab ${schoen(n.ab)}`, 'bald'] : ['Am Brett', 'an']];
    if ((eig && (!alt || !gleich(alt, eig))) || weg !== live.infobrett.verborgen.includes(n.id)) marken.unshift(['Entwurf', 'neu']);
    return knopf([bild(n.bild), h('span', {}, h('b', {}, n.titel || 'Ohne Titel'), h('span', { className: 'leise' }, `${n.art || 'Ohne Art'}, ${schoen(n.ab)}`)), h('span', { className: 'marken' }, marken.map(([t, c]) => h('span', { className: `marke ${c}` }, t)))], () => { offen = n.id; zeichne(); }, `eintrag${weg ? ' weg' : ''}`);
  });
  return [h('div', { className: 'zeile rand' }, h('h2', {}, 'Infobrett'), knopf('Neue Nachricht', neu, 'haupt')), h('div', { className: 'liste' }, liste)];
}
function neu() { const n = { id: neueId('pflege'), ab: heute(), art: 'Neu', titel: '', kurz: '', bild: 'news/bilder/std-update.png', text: [''] }; entwurf.infobrett.nachrichten.unshift(n); offen = n.id; geaendert(); zeichne(); }
function nachricht(id) {
  const vorlage = geliefert.find((n) => n.id === id); let n = eigen(id) ?? kopie(vorlage ?? null); if (!n) { offen = null; return infobrett(); } n.text = [n.text ?? ''].flat();
  const fehler = h('div', { className: 'fehler' }), blocks = h('div', { className: 'liste' }), kopfbild = h('div', { className: 'titelbild' });
  // Erst eine echte Änderung legt eine eigene Fassung an
  const neuStand = () => { if (!eigen(id)) entwurf.infobrett.nachrichten.push(n); fehler.textContent = nachrichtFehler(n).join('. '); zeig({ art: 'nachricht', n: putzen(n) }); geaendert(); };
  const feld = (k, name, hilfe, tag = 'input', more) => h('label', {}, name, h(tag, { value: n[k] ?? '', oninput: (e) => { n[k] = e.target.value; neuStand(); }, ...more }), hilfe && h('small', {}, hilfe));
  const mal = () => {
    kopfbild.replaceChildren(bild(n.bild), h('div', { className: 'liste' }, h('h3', {}, 'Titelbild'), h('div', { className: 'zeile' }, knopf('Bild auswählen', () => bildWahl(n.bild, (p) => { n.bild = p; mal(); neuStand(); })), n.bild && knopf('Entfernen', () => { n.bild = ''; mal(); neuStand(); }, 'zart'))));
    blocks.replaceChildren(...n.text.map((t, i) => {
      const tausch = (j) => { [n.text[i], n.text[j]] = [n.text[j], n.text[i]]; mal(); neuStand(); };
      const was = typeof t === 'string' ? h('textarea', { value: t, rows: 3, ariaLabel: `Absatz ${i + 1}`, oninput: (e) => { n.text[i] = e.target.value; neuStand(); } }) : bild(t.bild);
      return h('div', { className: 'block' }, was, h('div', { className: 'griffe' }, griff('↑', 'Nach oben', () => tausch(i - 1), !i), griff('↓', 'Nach unten', () => tausch(i + 1), i === n.text.length - 1), griff('×', 'Entfernen', () => { n.text.splice(i, 1); mal(); neuStand(); })));
    }));
  };
  mal(); fehler.textContent = eigen(id) ? nachrichtFehler(n).join('. ') : ''; zeig({ art: 'nachricht', n: putzen(n) });
  const zurueck = () => { offen = null; zeichne(); }, weg = verborgen(id), war = live.infobrett.nachrichten.some((q) => q.id === id);
  return [
    h('div', { className: 'zeile' }, knopf('Alle Nachrichten', zurueck, 'zart')),
    h('div', { className: 'karte' }, kopfbild, feld('titel', 'Titel', '', 'input', { maxLength: 80 }), feld('kurz', 'Kurztext', 'Ein bis zwei Sätze für die Übersicht.', 'textarea', { rows: 2 }),
      h('div', { className: 'paar' }, h('label', {}, 'Art', h('select', { onchange: (e) => { n.art = e.target.value; neuStand(); } }, [...new Set([...ARTEN, n.art].filter(Boolean))].map((a) => h('option', { value: a, selected: a === n.art }, a)))), feld('ab', 'Erscheint ab', 'Vorher ist sie im Spiel nicht zu sehen.', 'input', { type: 'date' })),
      h('h3', {}, 'Text'), blocks, h('div', { className: 'zeile' }, knopf('Absatz hinzufügen', () => { n.text.push(''); mal(); neuStand(); blocks.lastChild.querySelector('textarea').focus(); }), knopf('Bild einfügen', () => bildWahl('', (p) => { n.text.push({ bild: p }); mal(); neuStand(); }))),
      h('p', { className: 'leise' }, '{name} wird zum Namen der Figur, [er/sie] richtet sich nach ihr. Links steht die männliche Form.'), fehler),
    h('div', { className: 'zeile' },
      weg ? knopf('Wieder aufhängen', () => { entwurf.infobrett.verborgen = entwurf.infobrett.verborgen.filter((q) => q !== id); geaendert(); zeichne(); }) : vorlage || war ? knopf('Vom Brett nehmen', () => { entwurf.infobrett.verborgen.push(id); geaendert(); zurueck(); }) : null,
      eigen(id) && vorlage && knopf('Ursprüngliche Fassung', () => frage('Ursprüngliche Fassung?', 'Deine Änderungen an dieser Nachricht gehen verloren.', 'Zurücksetzen', () => { loesche(id); zeichne(); }), 'zart'),
      eigen(id) && !vorlage && knopf('Löschen', () => frage('Nachricht löschen?', war ? 'Sie verschwindet mit der nächsten Veröffentlichung aus dem Spiel.' : 'Sie war noch nicht veröffentlicht.', 'Löschen', () => { loesche(id); zurueck(); }), 'zart rot')),
  ];
}
function loesche(id) { entwurf.infobrett.nachrichten = entwurf.infobrett.nachrichten.filter((n) => n.id !== id); entwurf.infobrett.verborgen = entwurf.infobrett.verborgen.filter((q) => q !== id); geaendert(); }

/** Bild aus Standard-Bildern, bisherigen Bildern oder vom Gerät wählen */
function bildWahl(jetzt, fertig) {
  const nimm = (p) => { zu(); fertig(p); }, kachel = (p, name) => h('button', { type: 'button', ariaPressed: String(p === jetzt), onclick: () => nimm(p) }, bild(p), name && h('span', {}, name));
  const frueher = [...new Set([...Object.keys(bilder), ...dateien.filter((p) => /^(news\/bilder\/(?!std-)|news\/brett\/|inhalte\/bilder\/)/.test(p))])];
  const datei = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = datei.files[0]; if (!f) return; try { nimm(await eigenesBild(f)); } catch { melde('Dieses Bild lässt sich nicht öffnen. Nimm am besten JPG oder PNG.'); } } });
  const zu = fenster(h('div', { className: 'zeile rand' }, h('h2', {}, 'Bild auswählen'), knopf('Abbrechen', () => zu(), 'zart')), h('h3', {}, 'Standard-Bilder'), h('div', { className: 'bilder' }, Object.entries(STANDARD).map(([k, n]) => kachel(`news/bilder/std-${k}.png`, n))),
    h('h3', {}, 'Eigenes Bild'), h('div', { className: 'zeile' }, knopf('Vom Gerät hochladen', () => datei.click()), datei, h('span', { className: 'leise' }, 'Am besten doppelt so breit wie hoch.')), frueher.length ? h('h3', {}, 'Schon einmal benutzt') : null, h('div', { className: 'bilder' }, frueher.map((p) => kachel(p))));
}
/** Verkleinert als JPEG in den Entwurf legen. Beim Umrechnen verschwinden auch Aufnahmeort und andere Angaben aus Handyfotos */
async function eigenesBild(f) {
  const b = await createImageBitmap(f), k = Math.min(1, 960 / b.width, 1200 / b.height), c = h('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }), g = c.getContext('2d');
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', 0.86).split(',')[1];
  const s = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(d)))].slice(0, 8).map((q) => q.toString(16).padStart(2, '0')).join(''), p = `inhalte/bilder/${s}.jpg`; bilder[p] = d; return p;
}

/* ---------- Login-Boni ---------- */
function boni() {
  const a = entwurf.aktionen, zeigTag = (tag) => { bonusTag = tag; const s = newState(), gut = { taeglich: a.taeglich, aktionen: a.aktionen.filter((b) => !bonusFehler(b).length) }, alt = { ...LOGIN }; Object.assign(LOGIN, gut);
    // Wer vor dem gewählten Tag schon da war, hat sein Ticket bereits
    s.gotTickets = gut.aktionen.filter((b) => b.von < tag).map((b) => b.id); const f = claimFest(s, new Date(`${tag}T12:00`)); Object.assign(LOGIN, alt); zeig({ art: 'bonus', f, n: a.taeglich, datum: tag }); };
  const tagwahl = h('input', { type: 'date', value: bonusTag ?? heute(), onchange: (e) => e.target.value && zeigTag(e.target.value) }); zeigTag(bonusTag ?? heute());
  const zahl = (o, k, name, hilfe) => h('label', {}, name, h('input', { type: 'number', min: 0, max: 100000, step: 1, value: o[k], oninput: (e) => { o[k] = e.target.value === '' ? null : Number(e.target.value); neuStand(); } }), hilfe && h('small', {}, hilfe));
  const pruefer = [], neuStand = () => { pruefer.forEach((p) => p()); zeigTag(tagwahl.value || heute()); geaendert(); };
  const karten = [...a.aktionen].sort((x, y) => y.von.localeCompare(x.von)).map((b) => {
    const fehler = h('div', { className: 'fehler' }), summe = h('p', { className: 'leise' }), marke = h('span'), feld = (k, name, hilfe, tag = 'input', more) => h('label', {}, name, h(tag, { value: b[k] ?? '', oninput: (e) => { b[k] = e.target.value; neuStand(); }, ...more }), hilfe && h('small', {}, hilfe));
    pruefer.push(() => { const f = bonusFehler(b), t = heute(), tage = f.length ? 0 : Math.round((new Date(`${b.bis}T12:00Z`) - new Date(`${b.von}T12:00Z`)) / 864e5) + 1; fehler.textContent = f.join('. '); summe.textContent = f.length ? '' : `${tage} ${tage === 1 ? 'Tag' : 'Tage'}, zusammen bis zu ${num(tage * b.pawli)} Pawli${b.ticket ? ' und ein Pfotenticket' : ''} pro Person.`; const [m, c] = t > b.bis ? ['Vorbei', ''] : t < b.von ? ['Geplant', 'bald'] : ['Läuft', 'an']; marke.textContent = m; marke.className = `marke ${c}`; }); pruefer.at(-1)();
    return h('div', { className: 'karte' }, h('div', { className: 'zeile rand' }, marke, h('div', { className: 'zeile' }, knopf('Ansehen', () => { tagwahl.value = b.von; zeigTag(b.von); schau(true); }, 'klein'), knopf('Kopieren', () => { a.aktionen.push({ ...b, id: neueId('bonus'), name: `${b.name} (Kopie)` }); geaendert(); zeichne(); }, 'klein zart'), knopf('Löschen', () => frage('Login-Bonus löschen?', `„${b.name}“ endet mit der nächsten Veröffentlichung. Schon abgeholte Geschenke bleiben den Leuten erhalten.`, 'Löschen', () => { a.aktionen.splice(a.aktionen.indexOf(b), 1); geaendert(); zeichne(); }), 'klein zart rot'))),
      feld('name', 'Name', 'Überschrift im Fenster beim Login.', 'input', { maxLength: 50 }), h('div', { className: 'paar' }, feld('von', 'Erster Tag', '', 'input', { type: 'date' }), feld('bis', 'Letzter Tag', '', 'input', { type: 'date' }), zahl(b, 'pawli', 'Pawli pro Tag')),
      h('label', { className: 'haken' }, h('input', { type: 'checkbox', checked: b.ticket, onchange: (e) => { b.ticket = e.target.checked; neuStand(); } }), h('span', {}, 'Einmalig ein Pfotenticket dazu')),
      feld('text', 'Text im Fenster', 'Darf leer bleiben. Dauer und Pawli nennt das Spiel von selbst.', 'textarea', { rows: 2, maxLength: 240 }), feld('ende', 'Text am letzten Tag', 'Darf leer bleiben.', 'textarea', { rows: 2, maxLength: 240 }), summe, fehler);
  });
  return [h('div', { className: 'zeile rand' }, h('h2', {}, 'Login-Boni'), knopf('Neuer Login-Bonus', () => { a.aktionen.push({ id: neueId('bonus'), name: 'Dein Login-Bonus', von: heute(), bis: heute(), pawli: 500, ticket: false, text: '', ende: '' }); geaendert(); zeichne(); }, 'haupt')),
    h('div', { className: 'karte' }, h('div', { className: 'paar' }, zahl(a, 'taeglich', 'Tagesgeschenk', 'Pawli, die es jeden Tag gibt, auch ohne Aktion.'), h('label', {}, 'Vorschau für den Tag', tagwahl, h('small', {}, 'Ein Pfotenticket erscheint am ersten Tag.')))), ...karten];
}

/* ---------- Gespräche ---------- */
const TEILNAMEN = { start: 'Am Anfang', fragen: 'Befragung', warten: 'Zwischendurch', treffen: 'Wiedersehen', abholen: 'Vor dem Aufbruch', treppe: 'Unterwegs', oben: 'Oben angekommen', rundgang: 'Station', feuerwerk: 'Beim Feuerwerk', fest: 'Ansprache', ende: 'Am Ende' };
let teil = 'start-0';
function gespraeche() {
  const orig = QUESTS[paralog], eig = () => (entwurf.paraloge[paralog] ??= {}), q = () => ({ ...orig, ...entwurf.paraloge[paralog] });
  /** Änderung ablegen. Entspricht der Teil wieder dem Original, fällt er aus dem Entwurf */
  const setze = (k, v) => { if (gleich(v, orig[k])) delete eig()[k]; else eig()[k] = v; if (!Object.keys(eig()).length) delete entwurf.paraloge[paralog]; geaendert(); };
  const kopf = [h('h2', {}, 'Gespräche'), Object.keys(QUESTS).length > 1 && h('div', { className: 'wahl' }, Object.keys(QUESTS).map((id) => knopf(entwurf.paraloge[id]?.title ?? QUESTS[id].title, () => { paralog = id; teil = 'start-0'; zeichne(); }, '', { ariaPressed: String(id === paralog) })))];
  const einzel = (k, name, hilfe) => { const f = h('span', { className: 'fehler' }); return h('label', {}, name, h(k === 'title' ? 'input' : 'textarea', { value: q()[k], rows: 2, maxLength: TEXTE[k], oninput: (e) => { setze(k, e.target.value); f.textContent = teilFehler(orig, k, e.target.value).join('. '); } }), hilfe && h('small', {}, hilfe), f); };
  const angaben = h('details', { className: 'karte' }, h('summary', {}, h('b', {}, `Angaben zu „${q().title}“`)), einzel('title', 'Titel'), einzel('teaser', 'Ankündigung'), einzel('locked', 'Hinweis vor Beginn'), ...q().steps.map((t, i) => h('label', {}, `Aufgabe ${i + 1}`, h('textarea', { value: t, rows: 2, maxLength: TEXTE.teaser, oninput: (e) => { const s = [...q().steps]; s[i] = e.target.value; setze('steps', s); } }))), einzel('done', 'Text nach dem Abschluss'));
  const teile = gespraecheVon(orig).flatMap((a) => (MEHRERE.includes(a) ? q()[a].map((_, i) => [a, i]) : [[a, 0]])), [k, nr] = teil.split('-'), i = +nr, liste = MEHRERE.includes(k);
  let zeilen = kopie(liste ? q()[k][i] : q()[k]);
  const ablegen = () => { if (liste) { const l = kopie(q()[k]); l[i] = zeilen; setze(k, l); } else setze(k, zeilen); };
  const wer = werSpricht(orig, k).map((w) => [w, { veli: 'Befragtes Veli', '?': `${CAT[orig.npc.id].name} als „???“`, v1: 'Erstes Veli dabei', v2: 'Zweites Veli dabei' }[w] ?? CAT[w].name]);
  const asked = Object.keys(CAT).filter((c) => c !== orig.guide && !CAT[c].ko).slice(0, orig.talks), platz = { start: '{name}', fragen: '{name}, {veli} für das befragte Veli', warten: `{name}, {rest} für die Zahl der fehlenden ${orig.fragen ? 'Veli' : 'Geschenke'}`, ende: orig.fragen ? '{name}, {v1} bis {v3} für die befragten Veli' : '{name}', treffen: '{name}, {v1} und {v2} für die beiden Veli' }[k] ?? '{name}';
  const ansehen = (ab = 0) => { if (zeilen.slice(ab).some((z) => zeileFehler(orig, k, z).length)) { melde('Bitte zuerst die rot markierten Zeilen verbessern.'); return; } zeig({ art: 'gespraech', q: orig, zeilen: zeilen.slice(ab), veli: k === 'fragen' ? asked[i] : undefined, asked: k === 'treffen' ? ['stella', 'flocke'] : k === 'ende' ? asked : k === 'warten' ? asked.slice(0, 1) : k === 'fragen' ? asked.slice(0, i) : [] }); schau(true); };
  const feld = h('div', { className: 'liste' }), mal = (fokus) => {
    feld.replaceChildren(...zeilen.map((z, n) => {
      const zahl = h('div', { className: 'zahl' }), f = h('div', { className: 'fehler' }), zeile = h('div', { className: 'sprech' }), pruefe = () => { const l = zeileFehler(orig, k, z); f.textContent = l.join('. '); zeile.classList.toggle('falsch', !!l.length); zahl.textContent = `${z[2].length} von ${MAX_ZEILE}`; }, neuStand = () => { pruefe(); ablegen(); };
      const wahl = (s, name, opt) => h('select', { ariaLabel: name, onchange: (e) => { z[s] = e.target.value; neuStand(); } }, opt.map(([v, t]) => h('option', { value: v, selected: v === z[s] }, t)));
      zeile.append(h('div', {}, wahl(0, 'Wer spricht', wer), wahl(1, 'Stimmung', [['', 'Ruhig'], ['happy', 'Fröhlich'], ['cross', 'Verärgert'], ['sleep', 'Müde']])), h('div', {}, h('textarea', { value: z[2], rows: 2, ariaLabel: `Zeile ${n + 1}`, oninput: (e) => { z[2] = e.target.value.replace(/\n/g, ' '); neuStand(); } }), zahl),
        h('div', { className: 'griffe' }, griff('▶', 'Ab hier ansehen', () => ansehen(n)), griff('↑', 'Nach oben', () => { [zeilen[n], zeilen[n - 1]] = [zeilen[n - 1], zeilen[n]]; ablegen(); mal(); }, !n), griff('+', 'Zeile darunter einfügen', () => { zeilen.splice(n + 1, 0, [z[0] === wer[0][0] ? (wer[1] ?? wer[0])[0] : wer[0][0], '', '']); ablegen(); mal(n + 1); }), griff('×', 'Zeile löschen', () => { zeilen.splice(n, 1); ablegen(); mal(); }, zeilen.length < 2)), f);
      pruefe(); return zeile;
    })); if (fokus !== undefined) feld.children[fokus].querySelector('textarea').focus();
  };
  mal(); if (letzte.art !== 'gespraech') zeig({ art: 'leer' });
  return [...kopf, angaben, h('div', { className: 'wahl' }, teile.map(([a, n]) => knopf(a === 'fragen' ? `${n + 1}. Befragung` : a === 'rundgang' ? `${n + 1}. Station` : a === 'warten' && q().warten.length > 1 ? `${TEILNAMEN[a]} ${n + 1}` : TEILNAMEN[a], () => { teil = `${a}-${n}`; zeichne(); }, 'klein', { ariaPressed: String(teil === `${a}-${n}`) }))),
    h('div', { className: 'zeile rand' }, h('p', { className: 'leise' }, `Platzhalter: ${platz}. Dazu [er/sie], links die männliche Form.`), h('div', { className: 'zeile' }, knopf('Ansehen', () => ansehen(), 'haupt'), entwurf.paraloge[paralog]?.[k] && knopf('Ursprüngliche Fassung', () => frage('Ursprüngliche Fassung?', `Deine Änderungen im Teil „${TEILNAMEN[k]}“ gehen verloren${k === 'fragen' ? ', in allen Befragungen' : ''}.`, 'Zurücksetzen', () => { setze(k, kopie(orig[k])); zeichne(); }), 'zart'))), feld];
}

/* ---------- Verlauf ---------- */
function verlauf() {
  const liste = h('div', { className: 'liste' }, h('p', { className: 'leise' }, gh ? 'Wird geladen …' : 'Dafür braucht das Tool deinen Schlüssel, siehe „Zugang“.'));
  if (gh) gh.verlauf().then((l) => liste.replaceChildren(...(l.length ? l.map((c, i) => h('div', { className: 'karte' }, h('div', { className: 'zeile rand' }, h('span', {}, h('b', {}, c.text), h('br'), h('span', { className: 'leise' }, wann(c.zeit))), i ? knopf('Diesen Stand holen', () => holen(c)) : h('span', { className: 'marke an' }, 'Jetzt im Spiel')))) : [h('p', {}, 'Mit dem Tool wurde noch nichts veröffentlicht.')])), (e) => liste.replaceChildren(h('p', { className: 'fehler' }, e.message)));
  return [h('h2', {}, 'Verlauf'), h('p', {}, 'Hier holst du einen früheren Stand zurück. Er kommt zuerst in den Entwurf, im Spiel ändert sich erst beim Veröffentlichen etwas.'), liste];
}
const holen = (c) => frage('Diesen Stand holen?', `Dein Entwurf wird durch den Stand vom ${wann(c.zeit)} ersetzt.`, 'Holen', () => mit(async () => { entwurf = alsStand(await gh.standVon(c.sha), LOGIN); offen = null; geaendert(); melde('Der frühere Stand liegt jetzt im Entwurf. Schau ihn an und veröffentliche ihn.'); reiter = 'infobrett'; zeichne(); }));

/* ---------- Zugang ---------- */
function zugang() {
  const feld = h('input', { type: 'password', autocomplete: 'off', spellcheck: false, placeholder: 'github_pat_…', ariaLabel: 'GitHub-Schlüssel' }), fehler = h('p', { className: 'fehler' });
  const adresse = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'Samtpfoten-Pflege', description: 'Inhalte im Spiel pflegen', target_name: OWNER, expires_in: '366', contents: 'write' })}`;
  const verbinde = () => mit(async () => {
    const k = feld.value.trim(); if (!k) { fehler.textContent = 'Füg zuerst den Schlüssel ein.'; return; } fehler.textContent = 'Wird geprüft …';
    try { const g = github(k); await g.pruefen(SPIEL); let privat = true; try { await g.pruefen(PRIVAT); } catch { privat = false; } await merke('key', k); gh = g; await start(); reiter = 'infobrett'; zeichne(); melde(privat ? 'Verbunden. Du kannst jetzt veröffentlichen.' : `Verbunden. Entwürfe lassen sich aber nicht auf GitHub sichern, dafür fehlt das Repo „${PRIVAT}“ im Schlüssel.`); } catch (e) { fehler.textContent = e.message; }
  });
  return [h('h2', {}, 'Zugang zu GitHub'), gh ? h('div', { className: 'karte' }, h('p', {}, 'Dieser Browser ist verbunden. Der Schlüssel liegt nur hier und geht nur an GitHub.'), h('div', {}, knopf('Schlüssel aus diesem Browser löschen', () => frage('Schlüssel löschen?', 'Danach kannst du von hier nichts mehr veröffentlichen, bis du wieder einen einträgst. Der Entwurf bleibt.', 'Löschen', async () => { await merke('key'); gh = null; zeichne(); }), 'zart rot')))
    : h('div', { className: 'karte' }, h('p', {}, 'Ansehen und entwerfen geht auch ohne. Zum Veröffentlichen brauchst du einmal einen Schlüssel von GitHub:'),
      h('ol', { className: 'schritte' }, h('li', {}, 'Öffne ', h('a', { href: adresse, target: '_blank', rel: 'noopener' }, 'die Seite für neue Schlüssel'), '. Name, Laufzeit und Rechte sollten schon ausgefüllt sein.'), h('li', {}, 'Wähl bei „Repository access“ den Punkt „Only select repositories“ und dort ', h('b', {}, SPIEL), ' und ', h('b', {}, PRIVAT), '.'), h('li', {}, 'Bei „Permissions“ muss „Contents“ auf „Read and write“ stehen. Mehr braucht es nicht.'), h('li', {}, 'Klick auf „Generate token“, kopier den Schlüssel und füg ihn hier ein.')),
      feld, fehler, h('div', {}, knopf('Verbinden', verbinde, 'haupt')), h('p', { className: 'leise' }, 'Trag ihn nur auf deinen eigenen Geräten ein. Wer ihn hat, kann das Spiel ändern. Auf GitHub kannst du ihn jederzeit löschen.'))];
}

/* ---------- Sichern und Veröffentlichen ---------- */
$('#sichern').onclick = () => { if (!gh) { reiter = 'zugang'; zeichne(); melde('Dein Entwurf ist in diesem Browser gespeichert. Für andere Geräte braucht das Tool den Schlüssel.'); return; } mit(async () => { const p = paket(), s = kopie(entwurf); await gh.entwurfSichern(p); gesichert = s; melde('Entwurf gesichert. Du findest ihn auch auf deinen anderen Geräten.'); }); };
$('#los').onclick = () => {
  const l = offeneAenderungen(), falsch = l.filter((a) => a.fehler.length);
  if (falsch.length) { const zu = fenster(h('h2', {}, 'Das fehlt noch'), h('ul', { className: 'aend' }, falsch.map((a) => h('li', {}, `${a.text}: `, h('span', { className: 'fehler' }, a.fehler.join('. '))))), h('div', {}, knopf('Zum Entwurf', () => { zu(); const a = falsch[0]; reiter = { infobrett: 'infobrett', aktionen: 'boni', paraloge: 'gespraeche' }[a.teil]; if (a.teil === 'infobrett') offen = a.id; if (a.teil === 'paraloge') paralog = a.id; zeichne(); }, 'haupt'))); return; }
  if (!gh) { reiter = 'zugang'; zeichne(); melde('Zum Veröffentlichen braucht das Tool einmal deinen Schlüssel.'); return; }
  const zu = fenster(h('h2', {}, 'Jetzt veröffentlichen?'), h('ul', { className: 'aend' }, l.map((a) => h('li', {}, a.text))), h('p', { className: 'leise' }, 'Alles davon ist danach öffentlich lesbar, auch Nachrichten und Boni mit späterem Datum.'), h('div', { className: 'zeile' }, knopf('Veröffentlichen', () => { zu(); mit(() => raus(l)); }, 'haupt'), knopf('Abbrechen', () => zu())));
};
async function raus(l) {
  const neu = kopie(entwurf); neu.infobrett.nachrichten = neu.infobrett.nachrichten.map(putzen);
  const teile = TEILE.filter((t) => !gleich(neu[t], live[t])), da = new Set(dateien), dazu = Object.fromEntries([...bilderIn(neu.infobrett.nachrichten)].filter((p) => bilder[p] && !da.has(p)).map((p) => [p, bilder[p]]));
  const pruefe = (roh) => { const jetzt = alsStand(roh, LOGIN); if (teile.some((t) => !gleich(jetzt[t], live[t]))) throw Object.assign(new Error('Inzwischen wurde von einem anderen Gerät etwas veröffentlicht. Der Stand wird neu geladen, dein Entwurf bleibt erhalten.'), { art: 'neu' }); };
  let version; try { version = await gh.veroeffentlichen(Object.fromEntries(teile.map((t) => [DATEI[t], text(neu[t])])), dazu, l.length === 1 ? l[0].text : `${l.length} Inhalte: ${l.map((a) => a.text).join('; ')}`.slice(0, 200), pruefe); } catch (e) { if (e.art === 'neu') { await merke('entwurf', paket()); await start(); zeichne(); } throw e; }
  // Was währenddessen weitergeschrieben wurde, bleibt Entwurf
  const vorher = kopie(entwurf); vorher.infobrett.nachrichten = vorher.infobrett.nachrichten.map(putzen); live = neu; if (gleich(vorher, neu)) entwurf = kopie(neu); dateien = [...new Set([...dateien, ...Object.keys(dazu)])]; await merke('entwurf', paket()); hinweis = null; zeichne(); melde('Veröffentlicht. In ein paar Minuten ist es online.'); warte(version);
}
/** Sagt Bescheid, sobald die neue Version abrufbar ist */
async function warte(version) {
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 15000)); const v = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null); if (v?.version >= version) { melde('Jetzt online. Die App holt es beim nächsten Suchlauf und zeigt es nach dem Neustart.'); return; } }
  melde('Es dauert länger als sonst, bis die neue Version online ist. Schau in ein paar Minuten noch einmal ins Spiel.');
}

/* ---------- Aufbau ---------- */
const REITER = { infobrett: ['Infobrett', infobrett], boni: ['Login-Boni', boni], gespraeche: ['Gespräche', gespraeche], verlauf: ['Verlauf', verlauf], zugang: ['Zugang', zugang] };
const schau = (an) => { document.body.classList.toggle('schau', an); $('#auge').textContent = an ? 'Zurück zum Bearbeiten' : 'Vorschau'; };
$('#auge').onclick = () => schau(!document.body.classList.contains('schau'));
function zeichne() {
  $('#reiter').replaceChildren(...Object.entries(REITER).map(([k, [n]]) => knopf(n, () => { reiter = k; offen = null; schau(false); if (k === 'gespraeche') letzte = { art: 'leer' }; zeichne(); scrollTo(0, 0); }, '', k === reiter ? { 'aria-current': 'page' } : {})));
  $('#flaeche').classList.toggle('breit', reiter === 'verlauf' || reiter === 'zugang');
  $('#haupt').replaceChildren(...[hinweis, ...REITER[reiter][1]()].flat().filter(Boolean)); lage();
}
$('#figur').append(h('label', { className: 'haken' }, 'Figur', h('input', { value: hero.name, maxLength: 14, oninput: (e) => { hero.name = e.target.value; if (letzte.art !== 'gespraech') zeig(); } })), h('select', { ariaLabel: 'Ansprache', onchange: (e) => { hero.figur = e.target.value; zeig(); } }, h('option', { value: 'w' }, 'sie'), h('option', { value: 'm' }, 'er')));

/** Live-Stand holen und den Entwurf darauf heben */
async function start() {
  const get = (p) => fetch(p, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined), [news, brett, v] = await Promise.all([get('news/news.json'), get('news/brett.json'), get('version.json')]);
  geliefert = [...(brett ?? []), ...(news ?? [])]; dateien = Object.keys(v?.files ?? {}); hinweis = null;
  let roh, fern = null; if (gh) try { roh = await gh.stand(); fern = await gh.entwurf().catch(() => null); } catch (e) { melde(e.message); }
  roh ??= Object.fromEntries(await Promise.all(TEILE.map(async (t) => [t, await get(DATEI[t])]))); live = alsStand(roh, LOGIN);
  const hier = await lade('entwurf'), nimm = (p) => { const { stand, konflikt } = zusammen(p.basis, p.stand, live); entwurf = stand; bilder = { ...bilder, ...p.bilder }; if (konflikt.length) hinweis = h('div', { className: 'hinweis' }, h('p', {}, `Seit diesem Entwurf wurde etwas anderes veröffentlicht: ${konflikt.map((t) => ({ infobrett: 'Infobrett', aktionen: 'Login-Boni', paraloge: 'Gespräche' })[t]).join(', ')}. Wenn du jetzt veröffentlichst, gilt dort dein Entwurf.`), h('div', {}, knopf('Entwurf verwerfen und Live-Stand nehmen', () => { for (const t of konflikt) entwurf[t] = kopie(live[t]); hinweis = null; offen = null; geaendert(); zeichne(); }, 'klein'))); };
  if (hier) nimm(hier); else entwurf = kopie(live); gesichert = fern?.stand ?? null;
  if (fern && !gleich(zusammen(fern.basis, fern.stand, live).stand, entwurf) && fern.zeit > (hier?.zeit ?? 0)) hinweis = h('div', { className: 'hinweis' }, h('p', {}, `Auf GitHub liegt ein neuerer Entwurf vom ${wann(fern.zeit)}.`), h('div', { className: 'zeile' }, knopf('Diesen Entwurf laden', () => { hinweis = null; nimm(fern); offen = null; geaendert(); zeichne(); }, 'klein'), knopf('Hier weitermachen', () => { hinweis = null; zeichne(); }, 'klein zart')));
  await merke('entwurf', paket()).catch(() => {});
}
const key = await lade('key'); if (key) gh = github(key);
await start(); zeichne(); zeig();
