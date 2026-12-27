// Sprechblase mit Zeilenumbruch für Gespräche, die von allein laufen.
import { blob } from './pen.js';

const cache = new Map();
/** Text in Zeilen von höchstens max Breite */
export function wrap(g, text, max) {
  const key = `${text}|${max}`; let e = cache.get(key); if (e) return e; const lines = ['']; for (const w of text.split(' ')) { const next = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(next).width > max && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = next; }
  e = { lines, w: Math.max(...lines.map((l) => g.measureText(l).width)) }; if (document.fonts?.check('700 15px "Baloo 2"') ?? true) { cache.set(key, e); if (cache.size > 80) cache.clear(); } return e;
}
/** Spitze der Blase bei x, y. x0 und W: sichtbarer Bereich, in dem die Blase bleibt. name: wer spricht */
export function say(g, text, x, y, { x0 = 0, W = 400, a = 1, name = '', max = 206 } = {}) {
  g.save(); g.globalAlpha = Math.max(0, a); g.font = '700 15px "Baloo 2"'; const { lines, w } = wrap(g, text, max), head = name ? 15 : 0, bw = Math.max(w, name ? g.measureText(name).width : 0) + 26, bh = lines.length * 18 + 14 + head, cx = Math.max(x0 + bw / 2 + 8, Math.min(x0 + W - bw / 2 - 8, x)), b = new Path2D();
  b.roundRect(cx - bw / 2, y - bh - 9, bw, bh, 15); const tip = Math.max(cx - bw / 2 + 20, Math.min(cx + bw / 2 - 20, x)); b.moveTo(tip - 7, y - 10); b.lineTo(tip, y); b.lineTo(tip + 7, y - 10); blob(g, b, '#fffaf0', 2);
  g.textAlign = 'left'; const left = cx - bw / 2 + 13; if (name) { g.font = '800 12.5px "Baloo 2"'; g.fillStyle = '#b8503f'; g.fillText(name, left, y - bh + 7); g.font = '700 15px "Baloo 2"'; } g.fillStyle = '#44303f'; lines.forEach((l, i) => g.fillText(l, left, y - bh + 11 + head + i * 18)); g.restore();
}
