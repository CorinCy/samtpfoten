// Kleine Vektorformen für Effekte: Herzen, Sterne, Balken, Sprechblasen.
export const INK = '#44303f';
const cache = new Map();
export const path = (d) => { if (typeof d !== 'string') return d; if (!cache.has(d)) cache.set(d, new Path2D(d)); return cache.get(d); };
export function blob(g, d, fill, w = 2.2, ink = INK) {
  g.lineJoin = g.lineCap = 'round'; const p = path(d);
  if (w) { g.strokeStyle = ink; g.lineWidth = w * 2; g.stroke(p); }
  g.fillStyle = fill; g.fill(p);
}
export function line(g, d, color = INK, w = 3) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = color; g.lineWidth = w; g.stroke(path(d)); }
export function dot(g, x, y, rx, ry, fill, w = 0, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); blob(g, p, fill, w); }
export function starPath(x, y, r, n = 5, k = 0.48) { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * k : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; }
export const HEART = 'M0 11C-19 -3 -11 -17 0 -7C11 -17 19 -3 0 11Z';
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
export function label(g, s, x, y, size = 24, fill = '#fff6d8', ink = INK) { g.font = `800 ${size}px "Baloo 2"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.26; g.strokeStyle = ink; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
export function bubble(g, x, y, w, h, fill = '#fffaf0') { const b = new Path2D(); b.roundRect(x - w / 2, y - h - 8, w, h, h / 2); b.moveTo(x - 6, y - 9); b.lineTo(x, y); b.lineTo(x + 6, y - 9); blob(g, b, fill, 2); }
