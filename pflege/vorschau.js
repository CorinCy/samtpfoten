// Zeigt Nachrichten, Boni und Gespräche mit den echten Bausteinen des Spiels. Läuft im Rahmen neben dem Formular und bekommt alles per postMessage.
import { currentTheme } from '../js/data.js';
import { bonusCard, newsArticle, newsItem, pic } from '../js/brett.js';
import { prepare, talk } from '../js/dialog.js';
import { live, paint } from '../js/draw/live.js';
import { drawBackdrop, themeSprites } from '../js/draw/scene.js';
import { play } from '../js/sound.js';
import { load } from '../js/sprites.js';
import { say } from '../js/text.js';

const $ = (s) => document.querySelector(s), sheet = $('#sheet'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };
const theme = currentTheme(new Date()), kulisse = () => paint($('#kulisse'), 400, (g, W, H) => drawBackdrop(g, W, H, theme, H * 0.55));
load(themeSprites(theme)).then(kulisse); addEventListener('resize', kulisse); kulisse();

/** Fenster wie im Spiel. Die Knöpfe sind nur Zierde */
function fenster(inhalt, ...knoepfe) { $('#talk').hidden = true; $('#talk').replaceChildren(); const d = el('div', '', inhalt, el('div', 'row', ...knoepfe.map(([t, c, fn]) => { const b = el('button', c, t); b.onclick = fn ?? null; return b; }))), y = sheet.firstChild?.scrollTop ?? 0; sheet.replaceChildren(d); sheet.hidden = false; d.scrollTop = y; }
const ANSICHT = {
  nachricht: ({ n, hero }) => fenster(newsArticle(n, hero), ['Alle Nachrichten', 'btn alt', () => melden('liste')], ['Schließen', 'btn']),
  brett: ({ liste, hero }) => { const p = el('div', 'posts', ...liste.map((n) => { const b = newsItem(n, hero, false); b.onclick = () => melden('nachricht', n.id); return b; })), h = el('h2', '', 'Infobrett'); fenster(el('div', '', h, ...(liste.length ? [p] : [el('p', '', 'Gerade hängt hier nichts.')])), ['Schließen', 'btn']); },
  bonus: ({ f, n, datum, hero }) => { if (!f) { fenster(el('p', '', `An diesem Tag gibt es nur das Tagesgeschenk: ${n} Pawli. Dafür erscheint kein eigenes Fenster, sondern ein kurzer Hinweis.`)); return; } const k = [['Danke!', 'btn']]; if (f.ticket) k.unshift(['Zum Wunschbrunnen', 'btn alt']); fenster(bonusCard(f, n, new Date(`${datum}T12:00`), hero), ...k); },
  gespraech: ({ q, zeilen, veli, asked, hero }) => { sheet.hidden = true; sheet.replaceChildren(); $('#talk').replaceChildren(); talk($('#talk'), prepare(q, zeilen, { veli: veli ?? q.npc.id, asked }), { left: q.guide, right: veli ?? q.npc.id, live, play, calm, say: (t) => say(t, hero), done: () => melden('ende') }); },
  leer: () => { sheet.hidden = true; $('#talk').hidden = true; },
};
const melden = (art, id) => parent.postMessage({ vorschau: art, id }, location.origin);
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent || !Object.hasOwn(ANSICHT, e.data?.art)) return;
  ANSICHT[e.data.art](e.data);
  // Eigene Bilder liegen vor dem Veröffentlichen nur im Entwurf
  const eigene = e.data.bilder ?? {}; for (const i of sheet.querySelectorAll('img')) { const p = pic({ bild: i.getAttribute('src') }); if (Object.hasOwn(eigene, p)) i.src = `data:image/jpeg;base64,${eigene[p]}`; }
});
melden('bereit');
