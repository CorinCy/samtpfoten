// Hanabi: Figur und Begleitung sitzen mit dem Rücken zu uns auf dem Hügel und schauen dem Feuerwerk zu.
import { CAT, THEMES, TYPES } from './data.js';
import { drawCat, drawHero, heroReady, load, prop, shadow } from './sprites.js';
import { HEART, blob } from './draw/pen.js';
import { say as speech } from './draw/sprechblase.js';
import { skyline } from './norden.js';
import { DAUER, FARBEN, MOTIVE, bloom, glow, rocket } from './feuerwerk.js';

const FLUG = 0.95, pick = (l) => l[Math.floor(Math.random() * l.length)];
/** Zufälliger Ablauf: einzelne Motive, dann ein Paar, zum Schluss mehrere auf einmal. Kein Motiv kommt zweimal hintereinander */
export function programm(rng = Math.random) {
  const names = Object.keys(MOTIVE).filter((n) => !['kugel', 'weide'].includes(n)), bag = []; let last = '';
  const next = () => { if (!bag.length) bag.push(...names.map((n) => [rng(), n]).sort((a, b) => a[0] - b[0]).map((q) => q[1])); let n = bag.pop(); if (n === last && bag.length) { bag.unshift(n); n = bag.pop(); } last = n; return n; };
  const out = [], add = (t, motiv, x, y, r) => out.push({ t, motiv, x, y, r, c: Math.floor(rng() * FARBEN.length) });
  let t = 0.9; for (let i = 0; i < 6; i++) { add(t, next(), i % 2 ? 0.64 + rng() * 0.12 : 0.26 + rng() * 0.12, 0.2 + rng() * 0.14, 0.2 + rng() * 0.03); if (i === 2 || i === 4) add(t + 0.35, 'kugel', i === 2 ? 0.76 : 0.24, 0.36, 0.13); t += 1.75; }
  add(t, 'weide', 0.24, 0.3, 0.2); add(t + 0.25, 'weide', 0.76, 0.27, 0.2); add(t + 0.75, 'kugel', 0.5, 0.42, 0.16); add(t + 1.5, next(), 0.5, 0.21, 0.3); add(t + 1.7, 'kugel', 0.16, 0.4, 0.12); add(t + 1.85, 'kugel', 0.84, 0.4, 0.12);
  return { list: out, len: t + 1.5 + FLUG + DAUER + 0.4 };
}
/** captions: [Sekunde, Text] für die Begleitung, sie spricht dann während des Feuerwerks */
export function hanabi(s, { hero, cat, theme, live, play, duck, calm, captions = [], done }) {
  const th = THEMES[theme], show = programm(), extra = [], c = CAT[cat], sounds = new Set(); let time = 0, over = false, joy = 0, flash = 0, tone = '#ffffff';
  s.hidden = false; s.innerHTML = '<canvas aria-label="Feuerwerk über den Bergen. Tippe in den Himmel, um selbst eine Rakete zu zünden."></canvas><div class="stagehud"><span class="tip">Tipp in den Himmel!</span><button class="btn alt" data-leave>Fertig</button></div>'; duck(true); load(['welt/matte', 'welt/toro', `katzen/${cat}`]); heroReady(hero);
  const end = () => { if (over) return; over = true; duck(false); s.classList.add('aus'); setTimeout(() => { s.classList.remove('aus'); s.hidden = true; s.innerHTML = ''; done(); }, calm ? 0 : 450); }, cv = s.querySelector('canvas');
  s.querySelector('[data-leave]').onclick = () => { play('tap'); end(); };
  cv.onpointerdown = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (y > 0.6 || extra.filter((q) => time - q.t < FLUG).length > 2) return; extra.push({ t: time, motiv: pick(Object.keys(MOTIVE)), x, y: Math.max(0.12, y), r: 0.15 + Math.random() * 0.05, c: Math.floor(Math.random() * FARBEN.length) }); };
  const veil = document.createElement('canvas');
  live(cv, 400, (g, W, H, t, dt) => {
    time += dt; const base = H * 0.74, floor = H * 0.86; joy = Math.max(0, joy - dt); flash = Math.max(0, flash - dt * 1.9);
    // Der Himmel ist breiter als der Bildschirm, gezeigt wird die Mitte mit dem großen Berg
    const h0 = base + 24, w0 = Math.max(W, h0 * 1.6), sky = skyline(theme, th, 1300, 760, true), k = w0 / 1300, hh = 760 * k; g.fillStyle = '#141a4a'; g.fillRect(0, 0, W, H); g.drawImage(sky, W / 2 - w0 * 0.6, h0 - hh + 6, w0, hh); if (h0 - hh > 0) { const m = g.createLinearGradient(0, 0, 0, h0 - hh + 60); m.addColorStop(0, '#141a4a'); m.addColorStop(1, 'rgba(20,26,74,0)'); g.fillStyle = m; g.fillRect(0, 0, W, h0 - hh + 60); }
    for (const q of [...show.list, ...extra]) {
      const u = time - q.t; if (u < 0 || u > FLUG + DAUER) continue; const x = q.x * W, y = q.y * H, key = `${q.t}/${q.x}`; if (!sounds.has(key)) { sounds.add(key); play('rakete'); }
      rocket(g, x, base - 8, y, u / FLUG, FARBEN[q.c][0]); if (u >= FLUG) { if (!sounds.has(`${key}!`)) { sounds.add(`${key}!`); play('knall', q.r); joy = 0.9; flash = Math.min(1, 0.4 + q.r * 2); tone = FARBEN[q.c][0]; } bloom(g, q.motiv, x, y, q.r * W, u - FLUG, FARBEN[q.c], 4.6 + q.r * 7); }
    }
    // Hügel im Vordergrund, dunkel und im Schein des Feuerwerks
    const ground = th.snow ? '#6f7bb4' : '#33435e'; g.fillStyle = ground; g.beginPath(); g.moveTo(0, H); g.lineTo(0, base + 16); g.quadraticCurveTo(W * 0.5, base - 20, W, base + 16); g.lineTo(W, H); g.fill(); const m = g.createLinearGradient(0, base, 0, H); m.addColorStop(0, 'rgba(16,14,52,0)'); m.addColorStop(1, 'rgba(16,14,52,.62)'); g.fillStyle = m; g.fillRect(0, base - 20, W, H);
    const dpr = g.getTransform().a, vw = Math.ceil(W * dpr), vh = Math.ceil((H - base + 190) * dpr), top = base - 190; if (veil.width !== vw || veil.height !== vh) { veil.width = vw; veil.height = vh; }
    const o = veil.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, vw, vh); o.setTransform(dpr, 0, 0, dpr, 0, -top * dpr); const at = (x, y, z, fn) => { o.save(); o.translate(x, y); o.scale(z, z); fn(); o.restore(); };
    at(W * 0.12, base + 42, 1.15, () => prop(o, `${th.snow ? 'schnee/' : ''}toro`)); at(W * 0.88, base + 42, 1.15, () => prop(o, `${th.snow ? 'schnee/' : ''}toro`)); at(W / 2, floor + 14, 1.75, () => prop(o, 'matte'));
    const hop = calm ? 0 : Math.max(0, Math.sin(joy * 9)) * 5 * Math.min(1, joy * 2); shadow(o, W / 2 - 46, floor, 34); shadow(o, W / 2 + 50, floor, TYPES[c.type].w * 0.95);
    at(W / 2 - 46, floor - hop * 0.7, 1.12, () => drawHero(o, hero, { t, face: 4 })); at(W / 2 + 50, floor - hop, 0.92, () => drawCat(o, c, { t, pose: 'back' }));
    // Nacht über den Figuren, dazu das Licht der Blüten
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(22,18,66,.46)'; o.fillRect(0, 0, vw, vh); if (flash > 0) { o.globalAlpha = flash * 0.3; o.fillStyle = tone; o.fillRect(0, 0, vw, vh); o.globalAlpha = 1; } g.drawImage(veil, 0, top, W, vh / dpr);
    g.save(); g.globalCompositeOperation = 'lighter'; for (const x of [0.12, 0.88]) glow(g, W * x, base - 25, 62, '#ffb85c', 0.75 + Math.sin(t * 5 + x * 9) * 0.06); if (flash > 0) glow(g, W / 2, base, W * 0.7, tone, flash * 0.2); g.restore();
    if (time > 5) for (let i = 0; i < 3; i++) { const u = ((time - 5) * 0.4 + i * 0.33) % 1; g.save(); g.globalAlpha = Math.sin(u * Math.PI) * 0.8; g.translate(W / 2 + Math.sin(i * 4 + time) * 9, floor - 132 - u * 46); g.scale(0.62, 0.62); blob(g, HEART, '#f0647f', 2); g.restore(); }
    const line = captions.filter(([q]) => time >= q).at(-1); if (line && time < line[0] + 3.2) speech(g, line[1], W / 2 + 50, floor - 112, { W, a: Math.min(1, (time - line[0]) * 5, (line[0] + 3.2 - time) * 3) });
    if (time > show.len) end();
  });
}
