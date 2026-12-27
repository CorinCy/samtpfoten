// Feuerwerk in Motiven. Ein Motiv ist eine Liste von Funken [x, y, Farbnummer], ungefähr im Bereich −1 bis 1.
// Genutzt vom Hanabi (js/hanabi.js) und von „Glut im Schnee“ (js/interact.js).
const TAU = Math.PI * 2;
/** Punkte in gleichen Abständen auf einem Linienzug */
function along(p, n, c = 0, closed = true) {
  const q = closed ? [...p, p[0]] : p, len = []; let sum = 0; for (let i = 1; i < q.length; i++) len.push((sum += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])));
  return Array.from({ length: n }, (_, k) => { const d = (k / (closed ? n : n - 1)) * sum, i = Math.max(0, len.findIndex((l) => l >= d - 1e-9)), a = i ? len[i - 1] : 0, t = (d - a) / (len[i] - a || 1); return [q[i][0] + (q[i + 1][0] - q[i][0]) * t, q[i][1] + (q[i + 1][1] - q[i][1]) * t, c]; });
}
const oval = (x, y, rx, ry, n, c = 0, a0 = 0, a1 = TAU) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (a1 - a0 >= TAU ? n : n - 1); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry, c]; });
const curve = (fn, n, c = 0) => along(Array.from({ length: 60 }, (_, i) => fn((i / 60) * TAU)), n, c);
export const MOTIVE = {
  katze: () => [...along([[-0.72, -0.18], [-0.78, -0.95], [-0.3, -0.62], [0, -0.68], [0.3, -0.62], [0.78, -0.95], [0.72, -0.18], [0.74, 0.22], [0.5, 0.62], [0, 0.78], [-0.5, 0.62], [-0.74, 0.22]], 58), ...oval(-0.32, 0, 0.1, 0.14, 7, 1), ...oval(0.32, 0, 0.1, 0.14, 7, 1), [0, 0.24, 2], [-0.07, 0.2, 2], [0.07, 0.2, 2], ...oval(-0.13, 0.32, 0.13, 0.12, 6, 2, 0, Math.PI), ...oval(0.13, 0.32, 0.13, 0.12, 6, 2, 0, Math.PI), ...along([[-0.55, 0.2], [-1, 0.12]], 5, 1, false), ...along([[-0.55, 0.34], [-0.98, 0.42]], 5, 1, false), ...along([[0.55, 0.2], [1, 0.12]], 5, 1, false), ...along([[0.55, 0.34], [0.98, 0.42]], 5, 1, false)],
  schaf: () => [...curve((a) => { const r = 1 + Math.abs(Math.sin(a * 4.5)) * 0.2 - 0.1; return [0.24 + Math.cos(a) * 0.66 * r, -0.02 + Math.sin(a) * 0.5 * r]; }, 50), ...oval(-0.56, -0.1, 0.27, 0.33, 20, 1), ...along([[-0.62, -0.42], [-0.9, -0.62], [-1.02, -0.36], [-0.86, -0.18], [-0.78, -0.34]], 13, 2, false), ...along([[-0.42, -0.4], [-0.3, -0.72], [-0.08, -0.62], [-0.14, -0.4]], 10, 2, false), [-0.66, -0.13, 2], [-0.46, -0.13, 2], [-0.56, 0.06, 2], ...[-0.14, 0.12, 0.44, 0.68].flatMap((x) => along([[x, 0.5], [x, 0.92]], 6, 1, false))],
  pfote: () => [...along([[-0.5, 0.42], [-0.38, 0.06], [0, -0.1], [0.38, 0.06], [0.5, 0.42], [0.3, 0.7], [0, 0.6], [-0.3, 0.7]], 34), ...oval(0, 0.36, 0.2, 0.16, 8), ...[[-0.72, -0.14], [-0.27, -0.56], [0.27, -0.56], [0.72, -0.14]].flatMap(([x, y]) => [...oval(x, y, 0.17, 0.23, 13, 1), [x, y, 1]])],
  herz: () => [...curve((a) => [(16 * Math.sin(a) ** 3) / 18, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 18], 58), ...curve((a) => [(16 * Math.sin(a) ** 3) / 34, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 34], 24, 1)],
  stern: () => [...along(Array.from({ length: 10 }, (_, i) => { const a = (i * TAU) / 10 - TAU / 4, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), 60), ...oval(0, 0, 0.22, 0.22, 12, 1)],
  blume: () => [...curve((a) => { const r = 0.55 + 0.42 * Math.abs(Math.cos(a * 2.5)); return [Math.cos(a - TAU / 4) * r, Math.sin(a - TAU / 4) * r]; }, 66), ...oval(0, 0, 0.2, 0.2, 12, 1), ...Array.from({ length: 10 }, (_, i) => { const a = (i * TAU) / 10 - TAU / 4; return [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 2]; })],
  fisch: () => [...along([[-0.92, 0], [-0.55, -0.38], [0, -0.48], [0.44, -0.18], [0.94, -0.52], [0.82, 0], [0.94, 0.52], [0.44, 0.18], [0, 0.48], [-0.55, 0.38]], 56), ...oval(-0.56, -0.08, 0.07, 0.08, 6, 1), ...oval(-0.2, 0, 0.12, 0.34, 9, 2, -TAU / 4, TAU / 4), ...oval(0.08, 0, 0.12, 0.28, 8, 2, -TAU / 4, TAU / 4)],
  kugel: () => [1, 0.72, 0.42].flatMap((r, k) => oval(0, 0, r, r, [44, 30, 16][k], k, k * 0.1, k * 0.1 + TAU)),
  weide: () => Array.from({ length: 78 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 78); return [Math.cos(a) * r, Math.sin(a) * r * 0.86, i % 5 ? 0 : 1]; }),
};
/** Farbreihen: Hauptfarbe, zweite und dritte Farbe */
export const FARBEN = [['#ff6f7f', '#ffe08a', '#fff4e0'], ['#7fd4ff', '#ffffff', '#ffd1e6'], ['#ffd25e', '#ff8a5c', '#fff7d0'], ['#b592ff', '#ffb3dc', '#fff0a8'], ['#8df0a0', '#fff6c0', '#ffa6b8'], ['#ff9fd0', '#fff2f8', '#9fe0ff']];
export const GLUT = ['#ff8a4a', '#ffd76a', '#ff5a48'];
const lights = new Map();
/** Weicher Lichtpunkt je Farbe, einmal gemalt */
function light(c) {
  let e = lights.get(c); if (e) return e; e = document.createElement('canvas'); e.width = e.height = 48; const g = e.getContext('2d'), n = parseInt(c.slice(1), 16), v = `${n >> 16},${(n >> 8) & 255},${n & 255}`, m = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  for (const [a, q] of [[0, 'rgba(255,255,255,1)'], [0.14, `rgba(${v},1)`], [0.34, `rgba(${v},.42)`], [1, `rgba(${v},0)`]]) m.addColorStop(a, q); g.fillStyle = m; g.fillRect(0, 0, 48, 48); lights.set(c, e); return e;
}
export const glow = (g, x, y, r, c, a = 1) => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(light(c), x - r, y - r, r * 2, r * 2); };
const store = new Map(), points = (n) => { let p = store.get(n); if (!p) store.set(n, (p = MOTIVE[n]())); return p; };
export const DAUER = 2.9;
/** Eine Blüte am Himmel. t: Sekunden seit dem Zünden, r: Halbmesser, colors: drei Farben */
export function bloom(g, motiv, x, y, r, t, colors, dot = 5) {
  if (t < 0 || t > DAUER) return; const k = 1 - (1 - Math.min(1, t / 0.75)) ** 3, fall = Math.max(0, t - 0.7), drop = motiv === 'weide' ? 34 : 9, a = Math.min(1, (DAUER - t) / 1.1);
  g.save(); g.globalCompositeOperation = 'lighter'; if (t < 0.35) glow(g, x, y, r * (0.7 + t * 2.4), colors[0], 0.75 * (1 - t / 0.35));
  points(motiv).forEach(([px, py, c], i) => {
    const tw = t > 1.3 ? 0.55 + 0.45 * Math.sin(t * 17 + i * 2.1) : 1, sx = x + px * r * (k + fall * 0.03), sy = y + py * r * (k + fall * 0.03) + fall * fall * drop, col = colors[c] ?? colors[0];
    if (t < 0.7 || motiv === 'weide') for (let j = 1; j < 4; j++) { const q = motiv === 'weide' ? 1 : k - j * 0.07; glow(g, x + px * r * q, motiv === 'weide' ? sy - j * 7 * Math.min(1, fall) : y + py * r * q, dot * (1 - j * 0.2), col, a * 0.3); }
    glow(g, sx, sy, dot * (1.15 + (i % 3) * 0.14), col, a * tw);
  }); g.restore();
}
/** Aufsteigende Rakete, k von 0 bis 1 */
export function rocket(g, x, y0, y1, k, c) { if (k < 0 || k >= 1) return; const q = 1 - (1 - k) ** 1.7; g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 9; j++) { const p = Math.max(0, q - j * 0.022); glow(g, x + Math.sin(p * 22) * 2, y0 + (y1 - y0) * p, 5.5 - j * 0.45, j ? c : '#fff6d8', (1 - j / 9) * 0.9); } g.restore(); }
