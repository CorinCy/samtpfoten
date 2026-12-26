// Ansichten, die das Spiel und das Pflege-Tool (pflege/) gemeinsam nutzen: Infobrett und Bonus-Fenster.
// Titel und Texte kommen aus Dateien: nur als Text einsetzen, nie als HTML.
import { say } from './text.js';
import { bonusTage } from './data.js';

const num = (n) => n.toLocaleString('de-DE');
export const day = (d) => new Date(`${d}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const BILD = /^(news\/(bilder|brett)|inhalte\/bilder)\/[\w-]+\.(png|svg|jpg)$/;
/** Bildpfad einer Nachricht oder eines Absatzes, leer bei allem, was nicht zum Spiel gehört */
export const pic = (n) => (BILD.test(n?.bild ?? '') ? n.bild : '');
const el = (tag, text, more) => Object.assign(document.createElement(tag), text === undefined ? {} : { textContent: text }, more);
const image = (src) => el('img', undefined, { src, alt: '' });
const meta = (n, hero) => { const s = el('small'); s.append(el('i', say(n.art, hero)), el('span', day(n.ab))); return s; };

/** Nachricht in der Übersicht. fresh: noch nicht gelesen */
export function newsItem(n, hero, fresh) {
  const b = el('button', undefined, { className: fresh ? 'new' : '' }), p = el('span', undefined, { className: 'post' });
  if (pic(n)) b.append(image(pic(n))); p.append(meta(n, hero), el('b', say(n.titel, hero)), el('span', say(n.kurz, hero))); b.append(p); return b;
}
/** Ganze Nachricht */
export function newsArticle(n, hero) {
  const a = el('article'); if (pic(n)) a.append(image(pic(n))); a.append(meta(n, hero), el('h2', say(n.titel, hero)));
  for (const q of [n.text ?? []].flat()) if (!q?.bild) a.append(el('p', say(q, hero))); else if (pic(q)) a.append(image(pic(q)));
  return a;
}
/** Fenster beim Login. f: Ergebnis von claimFest, n: normales Tagesgeschenk */
export function bonusCard(f, n, now, hero) {
  const s = el('div', undefined, { className: 'step' });
  if (f.ticket) s.append(el('img', undefined, { className: 'wide', src: 'assets/welt/ticket.png', alt: '' }), el('h2', 'Ein Pfotenticket für dich!'), el('p', 'Damit suchst du dir am Wunschbrunnen ein Veli mit 5 Sternen aus. Es verfällt nicht.'));
  else s.append(image('assets/welt/geschenk.png'), el('h2', say(f.boni[0].name, hero)));
  const big = el('div', undefined, { className: 'big' }); big.append(el('img', undefined, { className: 'paw', src: 'assets/welt/pawli.png', alt: '' }), `+${num(n + f.coins)}`); s.append(big);
  for (const b of f.boni) {
    const left = bonusTage(b, now); if (b.text && left > 1) s.append(el('p', say(b.text, hero)));
    if (left === 1) { const t = b.ende || (b.von === b.bis ? b.text : 'Das war das letzte Geschenk dieser Aktion.'); if (t) s.append(el('p', say(t, hero))); }
    else if (b.pawli) s.append(el('p', `Bis einschließlich ${day(b.bis)}${left > 300 ? ` ${b.bis.slice(0, 4)}` : ''} gibt es jeden Tag ${num(b.pawli)} Pawli extra.`));
  }
  return s;
}
