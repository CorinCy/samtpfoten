// Gespräche: zwei Veli im Bild, darunter der Text. Tippen schreibt die Zeile fertig, noch einmal tippen geht weiter.
import { CAT } from './data.js';
import { drawCat, drawHero, load, shadow } from './sprites.js';

const $ = (s, r = document) => r.querySelector(s), SPEED = 42; // Zeichen je Sekunde
const ZAHL = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], shades = new Map();
/** Veli abgedunkelt zeichnen: Wer gerade zuhört, tritt etwas zurück */
function dimmed(g, key, x, y, k, fn) {
  const s = g.getTransform().a, w = Math.ceil(240 * s), h = Math.ceil(280 * s); let c = shades.get(key); if (!c) { c = document.createElement('canvas'); shades.set(key, c); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.setTransform(s * k, 0, 0, s * k, 120 * s, 250 * s); fn(q);
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(48,32,62,.42)'; q.fillRect(0, 0, w, h); g.drawImage(c, x - 120, y - 250, 240, 280);
}

/** Zeilen aus js/story.js für talk() vorbereiten. veli: angesprochenes Veli, asked: befragte Veli */
export function prepare(q, lines, { veli = q.npc.id, asked = [] } = {}) {
  const fill = { veli: CAT[veli].name, v1: CAT[asked[0]]?.name, v2: CAT[asked[1]]?.name, v3: CAT[asked[2]]?.name, rest: q.talks > 1 && !asked.length ? `alle ${ZAHL[q.talks]}` : ZAHL[q.talks - asked.length] }, wer = { '?': q.npc.id, veli, v1: asked[0], v2: asked[1] };
  return lines.map(([who, mood, text]) => ({ who: wer[who] ?? who, mood, text: text.replace(/\{(veli|v[123]|rest)\}/g, (_, k) => fill[k] ?? ''), name: who === '?' ? '???' : undefined }));
}

/**
 * Spielt ein Gespräch ab. lines: [{ who, mood, text, name }, …], who ist eine Kennung aus CAT.
 * left: Kennung links im Bild, right: zuerst rechts. name in einer Zeile ersetzt den Namen, solange er noch geheim ist
 * hero: { name, … } Aussehen der Spielfigur, wenn sie als 'hero' mitredet
 */
export function talk(s, lines, { left, right, hero, live, play, say, calm, done }) {
  let i = -1, shown = 0, full = '', joy = 0, blip = 0; const mood = { [left]: '', [right]: '' }; let other = right;
  s.hidden = false; s.innerHTML = '<canvas aria-hidden="true"></canvas><button class="btn alt" data-skip>Überspringen</button><div class="speech" role="button" tabindex="0" aria-label="Weiter"><b></b><p aria-live="polite"></p><i aria-hidden="true"></i></div>';
  load([...new Set([left, right])].filter((id) => CAT[id]).flatMap((id) => [`katzen/${id}`, `katzen/gross/${id}`, `katzen/foto/${id}`]));
  const box = $('.speech', s), p = $('p', s), name = $('b', s);
  const end = () => { if (s.hidden) return; s.hidden = true; s.innerHTML = ''; done(); };
  const next = () => {
    if (++i >= lines.length) { end(); return; }
    const l = lines[i]; if (l.who !== left) other = l.who; mood[l.who] = l.mood; joy = 0; full = say(l.text); shown = calm ? full.length : 0;
    name.textContent = l.name ?? (l.who === 'hero' ? hero : CAT[l.who]).name; box.dataset.side = l.who === left ? 'left' : 'right'; box.classList.toggle('loud', l.mood === 'cross'); box.classList.remove('ready');
    // Der ganze Text steht sofort da, unsichtbar: So springt beim Schreiben keine Zeile um
    p.replaceChildren(document.createElement('span'), document.createElement('u')); write(); if (l.mood === 'cross') play('empoert', l.who); else if (l.mood === 'happy' && CAT[l.who]) play('froh', l.who);
  };
  const write = () => { const n = Math.floor(shown); p.firstChild.textContent = full.slice(0, n); p.lastChild.textContent = full.slice(n); if (n >= full.length) box.classList.add('ready'); };
  const go = () => { if (shown < full.length) { shown = full.length; write(); } else { play('tap'); next(); } };
  s.onclick = (e) => { if (e.target.closest('[data-skip]')) { play('tap'); end(); } else go(); };
  s.onkeydown = (e) => { if (['Enter', ' ', 'e'].includes(e.key) && !e.target.closest('[data-skip]')) { e.preventDefault(); go(); } else if (e.key === 'Escape') end(); };
  next(); box.focus({ preventScroll: true });
  live($('canvas', s), 400, (g, W, H, t, dt) => {
    const l = lines[i]; if (!l) return; joy += dt;
    if (shown < full.length) { shown = Math.min(full.length, shown + dt * SPEED); if ((blip -= dt) < 0 && /\p{L}/u.test(full[Math.floor(shown)] ?? '')) { play('silbe', l.who); blip = 0.085; } write(); }
    const floor = H - 26, speaking = shown < full.length;
    for (const [id, x, dir] of [[left, 106, 1], [other, 294, -1]]) {
      const on = l.who === id, c = CAT[id], m = mood[id], k = (c ? 1.72 * ({ chonk: 0.82, longboi: 0.88, schaf: 0.86 }[c.type] ?? 1) : 1.62) * (on ? 1 : 0.92);
      const hop = calm || !on ? 0 : m === 'happy' && joy < 0.5 ? Math.sin((joy / 0.5) * Math.PI) * 16 : speaking ? Math.abs(Math.sin(t * 11)) * 2.4 : 0, shake = !calm && on && m === 'cross' && joy < 0.6 ? Math.sin(joy * 70) * 5 * (1 - joy / 0.6) : 0;
      const pose = m === 'sleep' ? { pose: 'sleep' } : { mood: m }, draw = (q) => (!c ? drawHero(q, hero, { t, mood: m, face: dir > 0 ? 1 : -1, arms: on && joy < 0.9 ? 'wave' : '' }) : drawCat(q, c, { t: t + (dir > 0 ? 0 : 1.7), hd: true, dir, ...pose }));
      shadow(g, x, floor, 62 * k * 0.6, 0.3); if (on) { g.save(); g.translate(x + shake, floor - hop); g.scale(k, k); draw(g); g.restore(); } else dimmed(g, dir, x, floor, k, draw);
    }
  });
}
