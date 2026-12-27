import { THEMES } from '../data.js';
import { img, prop } from '../sprites.js';
import { blob, dot, line, shade, starPath } from './pen.js';

export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const themeSprites = (id) => ['baum1', 'baum2', 'baum3', 'busch', 'deko', 'haus', 'wahrzeichen', 'saum1', 'saum2', 'saum3'].map((n) => `welt/${id}/${n}`);

/** Grasbüschel, Blumen, Muscheln oder Schneeglitzer für den Boden */
export function groundDetail(g, th, id, rng, x0, y0, w, h, n) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rng() * w, y = y0 + rng() * h, k = i % 9;
    if (th.snow) { g.fillStyle = k ? 'rgba(255,255,255,.75)' : 'rgba(150,185,225,.4)'; g.beginPath(); g.ellipse(x, y, k ? 2.2 : 9, k ? 1.4 : 3, 0, 0, 7); g.fill(); } else if (th.palm) { g.fillStyle = k ? 'rgba(190,135,70,.28)' : 'rgba(255,250,235,.85)'; g.beginPath(); g.ellipse(x, y, k ? 1.6 : 4, k ? 1.1 : 3, 0, 0, 7); g.fill(); } else {
      line(g, new Path2D(`M${x} ${y}l-2.500 -5M${x} ${y}l.3 -6.500M${x} ${y}l2.800 -4.600`), k % 2 ? shade(th.ground, -0.2) : shade(th.ground, 0.28), 1.3);
      if (!k && !th.spooky) { const c = id === 'herbst' ? ['#dc7a34', '#e8b04a', '#b8543a'][i % 3] : ['#fff6ec', '#ffdf7a', '#f7a9c0'][i % 3]; for (const [a, b] of [[-2.4, 0], [2.4, 0], [0, -2.4], [0, 2.4]]) dot(g, x + a + 7, y + b, 2.1, 2.1, c); dot(g, x + 7, y, 1.4, 1.4, '#e9a23b'); }
    }
  }
}

/** Fallende Teilchen: Schnee, Blüten, Blätter, Fledermäuse */
export class Weather {
  constructor(kind, n = 34) { this.kind = kind; this.p = kind ? Array.from({ length: kind === 'bat' ? 5 : n }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8, o: Math.random() * 6 })) : []; }
  draw(g, W, H, t, dt) {
    for (const p of this.p) {
      if (this.kind === 'bat') { p.x = (p.x + dt * 0.05 * p.s) % 1.1; const x = p.x * W * 1.1 - 20, y = p.y * H * 0.5 + Math.sin(t * 2 + p.o) * 14, f = Math.sin(t * 14 + p.o) * 5; blob(g, new Path2D(`M${x} ${y}q-7 ${-8 - f} -16 ${-4 - f}q4 6 2 9q8 -2 14 3q6 -5 14 -3q-2 -3 2 -9q-9 ${-4 + f} -16 ${4 + f}Z`), '#3b2a4c', 0); continue; }
      p.y += dt * 0.07 * p.s; if (p.y > 1.03) { p.y = -0.03; p.x = Math.random(); }
      const x = p.x * W + Math.sin(t * 1.1 + p.o) * 18, y = p.y * H;
      if (this.kind === 'neujahr' && p.o > 5) dot(g, x, y, 4.6 * p.s, 3 * p.s, p.o > 5.6 ? '#f2a8b2' : '#d8485a', 0, t * 1.3 + p.o);
      else if (this.kind === 'snow' || this.kind === 'neujahr') dot(g, x, y, 2.8 * p.s, 2.8 * p.s, 'rgba(255,255,255,.92)');
      else dot(g, x, y, 5 * p.s, 2.8 * p.s, this.kind === 'petal' ? '#f7a6c0' : ['#d9702c', '#e8b04a', '#b04a34'][Math.floor(p.o) % 3], 0, t * 1.4 + p.o);
    }
  }
}

/** Kulisse für Banner, Editor und Minispiele. Liefert true, wenn alle Bilder schon da waren. */
export function drawBackdrop(g, W, H, id, horizon = H * 0.72, trees = true) {
  const th = THEMES[id], sky = g.createLinearGradient(0, 0, 0, horizon), rng = seeded(id.length * 77 + 5), night = th.spooky || th.xmas;
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(1, th.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (night) { for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,250,220,.8)'; g.fill(starPath(rng() * W, rng() * horizon * 0.7, 1.4 + rng() * 2.6, 4, 0.4)); } dot(g, W * 0.8, horizon * 0.24, W * 0.13, W * 0.13, 'rgba(255,243,200,.16)'); dot(g, W * 0.8, horizon * 0.24, W * 0.09, W * 0.09, '#fff1c6'); dot(g, W * 0.775, horizon * 0.22, W * 0.02, W * 0.02, '#eed9a2'); dot(g, W * 0.825, horizon * 0.28, W * 0.026, W * 0.026, '#eed9a2'); } else {
    if (id !== 'winter') { dot(g, W * 0.82, horizon * 0.22, W * 0.14, W * 0.14, 'rgba(255,255,255,.28)'); dot(g, W * 0.82, horizon * 0.22, W * 0.085, W * 0.085, '#fff0b0'); }
    for (const [x, y, s] of [[0.2, 0.2, 1], [0.55, 0.36, 0.7]]) for (const c of ['rgba(190,195,225,.55)', '#fffdf8']) { const o = c[0] === '#' ? 0 : 4; for (const [dx, dy, r] of [[-28, 4, 14], [-8, -5, 19], [14, -2, 17], [32, 5, 12]]) dot(g, W * x + dx * s, horizon * y + (dy + o) * s, r * s, r * s * 0.78, c); }
  }
  if (id === 'sommer') { g.fillStyle = '#3a9fba'; g.fillRect(0, horizon - 54, W, 60); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, horizon - 54, W, 7); line(g, `M0 ${horizon - 34}q12 -4 24 0t24 0M${W * 0.5} ${horizon - 24}q12 -4 24 0t24 0t24 0M${W * 0.2} ${horizon - 14}q12 -4 24 0t24 0`, 'rgba(255,255,255,.65)', 2.2); } else {
    // Bergkette und Hügel in zwei Tönen
    const m1 = shade(th.sky[0], night ? 0.1 : -0.1), m2 = shade(th.sky[0], night ? 0.2 : 0.06), y = horizon;
    for (const [x, w, h] of [[0.16, 0.36, 120], [0.62, 0.42, 150], [1, 0.3, 110]]) { g.fillStyle = m1; g.beginPath(); g.moveTo(W * (x - w), y); g.lineTo(W * x, y - h); g.lineTo(W * (x + w), y); g.fill(); g.fillStyle = m2; g.beginPath(); g.moveTo(W * (x - w), y); g.lineTo(W * x, y - h); g.lineTo(W * (x + 0.03), y - h * 0.55); g.lineTo(W * (x - 0.05), y - h * 0.3); g.lineTo(W * (x + 0.02), y); g.fill(); if (th.snow) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(W * (x - w * 0.24), y - h * 0.76); g.lineTo(W * x, y - h); g.lineTo(W * (x + w * 0.24), y - h * 0.76); g.lineTo(W * (x + w * 0.08), y - h * 0.8); g.lineTo(W * x, y - h * 0.68); g.lineTo(W * (x - w * 0.1), y - h * 0.8); g.fill(); } }
    dot(g, W * 0.2, y + 10, W * 0.5, 48, shade(th.ground2, night ? -0.3 : -0.1)); dot(g, W * 0.86, y + 12, W * 0.46, 62, shade(th.ground2, night ? -0.2 : 0.1));
  }
  g.fillStyle = th.ground; g.fillRect(0, horizon - 2, W, H); dot(g, W / 2, horizon, W * 0.7, 14, th.ground);
  for (let i = 0; i < 9; i++) { g.globalAlpha = 0.5; dot(g, rng() * W, horizon + 24 + rng() * (H - horizon), 26 + rng() * 40, 7 + rng() * 6, th.ground2); g.globalAlpha = 1; }
  groundDetail(g, th, id, rng, 0, horizon + 14, W, Math.max(0, H - horizon), 40);
  const names = trees ? [[0.08, 0.95, 'baum1'], [0.25, 0.62, 'baum2'], [0.77, 0.68, 'baum3'], [0.95, 1.05, 'baum1'], [0.16, 0.75, 'busch'], [0.86, 0.75, 'busch'], [0.02, 0.9, 'saum1', 22], [0.32, 0.6, 'saum2', 10], [0.69, 0.6, 'saum3', 12], [0.98, 0.9, 'saum2', 24], [0.1, 1, 'saum3', 0.7], [0.9, 1, 'saum1', 0.62], [0.5, 0.8, 'saum2', 0.88]] : [];
  for (const [x, s, n, d] of names) { g.save(); g.translate(W * x, horizon + (d ? (d < 1 ? (H - horizon) * d : d) : n === 'busch' ? 16 : 7)); prop(g, `${id}/${n}`, s); g.restore(); }
  return names.every(([, , n]) => img(`welt/${id}/${n}`).bmp);
}
