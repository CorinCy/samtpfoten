// Der Wunsch am Brunnen: Ein Pawli fällt ins Wasser, Lichter steigen auf, färben sich nach Seltenheit und werden zu Veli.
// Abschnitte: warten → wurf → brunnen → auftritt je Veli. Ein Tipp überspringt immer nur den laufenden Abschnitt.
import { CAT, TYPES } from './data.js';
import { drawCat, img, load, prop, shadow } from './sprites.js';
import { blob, dot, starPath } from './draw/pen.js';
import { duck, play } from './sound.js';

const TAU = Math.PI * 2, GLOW = { 3: '#79bdf2', 4: '#bd8cff', 5: '#ffcb52' }, AIR = { 3: '#3f7fd6', 4: '#7d4fe0', 5: '#e2851f' }, WHITE = '#dff3ff'; // GLOW: Lichter, AIR: Himmel beim Auftritt
const TOSS = 0.95, RISE = 1.25, CHARGE = { 3: 0.42, 4: 0.72, 5: 1.6 }; // Sekunden
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3;
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const halos = new Map();
/** Weicher Lichtfleck, einmal gemalt und dann nur noch kopiert */
function halo(g, x, y, r, color, a = 1) {
  if (a <= 0 || r <= 0) return; let c = halos.get(color);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), f = q.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, '#fff'); f.addColorStop(0.14, color); f.addColorStop(0.42, `${color}66`); f.addColorStop(1, `${color}00`); q.fillStyle = f; q.fillRect(0, 0, 128, 128); halos.set(color, c); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.restore();
}

/** Reihenfolge, in der die Lichter Farbe bekennen: das Seltenste zuletzt. Liefert je Wunsch den Zeitpunkt in Sekunden */
export function colorTimes(rarities, start = 0) {
  const t = []; let at = start;
  for (const r of [3, 4, 5]) { const l = rarities.flatMap((q, i) => (q === r ? [i] : [])); if (!l.length) continue; if (at > start) at += r === 5 ? 0.6 : 0.25; for (const i of l) { t[i] = at; at += r === 5 ? 0.45 : 0.08; } }
  return { t, end: at };
}
/** Platz eines Lichts am Himmel: einzeln in der Mitte, sonst in zwei Bögen */
export function orbSpot(i, n, W, H) {
  if (n === 1) return [W / 2, H * 0.36]; const top = Math.ceil(n / 2), up = i < top, m = up ? top : n - top, k = m === 1 ? 0 : ((up ? i : i - top) / (m - 1)) * 2 - 1;
  return [W / 2 + k * W * (up ? 0.38 : 0.36), H * (up ? 0.25 : 0.39) + k * k * H * 0.05];
}

/** s: Bühne, result: gezogene Veli, live: Zeichenschleife, calm: weniger Bewegung, done: danach */
export function wishShow(s, result, { live, calm, done }) {
  const n = result.length, rar = result.map((r) => CAT[r.id].r), best = Math.max(...rar), colors = colorTimes(rar, RISE + n * 0.1);
  s.innerHTML = '<canvas aria-hidden="true"></canvas><div class="stagehud"><i></i><button class="btn alt">Überspringen</button></div><div class="caption" aria-live="polite">Tippe, um dir etwas zu wünschen</div>';
  const cv = s.querySelector('canvas'), cap = s.querySelector('.caption'); load([...result.map((r) => `katzen/gross/${r.id}`), 'welt/pawli']); duck(true);
  let phase = 'warten', pt = 0, i = -1, shown = 0, view = 0, ended = false; const marks = new Set(), bits = [], shade = document.createElement('canvas');
  const enter = (p) => { phase = p; pt = 0; }, once = (key, fn) => { if (!marks.has(key)) { marks.add(key); fn(); } };
  const finish = () => { if (ended) return; ended = true; duck(false); done(); };
  const spark = (x, y, v, o = {}) => { if (!calm && bits.length < 260) bits.push({ x, y, vx: 0, vy: 0, t: 0, len: 0.8, r: 3, g: 0, c: WHITE, ...o, ...(v ? { vx: Math.cos(o.a ?? 0) * v, vy: Math.sin(o.a ?? 0) * v } : {}) }); };
  const next = () => { if (i + 1 < n) { i++; shown = 0; cap.textContent = ''; enter('auftritt'); if (rar[i] === 5 && !calm) play('spannung'); } else finish(); };
  const present = () => {
    shown = 0.001; const { isNew, refund } = result[i], c = CAT[result[i].id], late = (k) => `class="late" style="--d:${k}s"`; play(`wunsch${c.r}`);
    cap.innerHTML = `<span class="stars" aria-label="${c.r} Sterne">${Array.from({ length: c.r }, (_, k) => `<i style="--i:${k}">★</i>`).join('')}</span><h1 ${late(0.12)}>${c.name}</h1><div ${late(0.3)}>${TYPES[c.type].name} · ${isNew ? 'Neu bei dir!' : `Schon bei dir. +${refund} Pawli`}</div>`;
    for (let k = 0; k < c.r * 11; k++) { const a = Math.random() * TAU; spark(200, 0, 90 + Math.random() * (c.r === 5 ? 330 : 210), { a, center: true, len: 0.9 + Math.random() * (c.r === 5 ? 1 : 0.4), r: 3 + Math.random() * 7, g: 90, c: k % 3 ? GLOW[c.r] : '#fffbe0', star: true }); }
  };
  const tap = () => {
    if (phase === 'warten') { cap.textContent = ''; if (calm) { next(); return; } enter('wurf'); play('muenze'); } else if (phase === 'wurf' || phase === 'brunnen') { if (pt > 0.2) next(); } else if (!shown) { if (pt > 0.15) present(); } else if (shown > 0.3) next();
  };
  cv.onclick = tap; s.querySelector('button').onclick = finish;

  live(cv, 400, (g, W, H, t, dt) => {
    if (ended) return; pt += dt; if (shown) shown += dt;
    const cx = W / 2, act = phase === 'auftritt', r = act ? rar[i] : 3, cy = H * 0.44, floor = cy + 112;
    view += ((act ? 1 : 0) - view) * Math.min(1, dt * (calm ? 60 : 4.2)); // Beim Auftritt hebt sich der Blick vom Brunnen zum Himmel
    const by = H * 0.74 + view * H * 0.3, lit = phase === 'warten' ? 0.25 + Math.sin(t * 1.8) * 0.08 : phase === 'wurf' ? 0.3 : phase === 'brunnen' ? clamp(pt / 0.9, 0.2) : 1;
    sky(g, W, H, t, view, act ? AIR[r] : null, act ? clamp(pt / 0.5) : 0);
    well(g, W, H, by, t, lit, phase === 'brunnen' && pt > colors.end - 0.4 && best > 3 ? GLOW[best] : act ? GLOW[r] : '#7fd6ee');

    if (phase === 'warten') {
      const y = H * 0.44 + Math.sin(t * 1.7) * 9; halo(g, cx, y, 150, '#ffd67a', 0.55 + Math.sin(t * 2.3) * 0.12); g.save(); g.translate(cx, y); g.rotate(Math.sin(t * 1.2) * 0.07); prop(g, 'pawli', 1.75); g.restore();
      for (let k = 0; k < 7; k++) { const a = t * 0.7 + (k / 7) * TAU; g.globalAlpha = 0.5 + Math.sin(t * 3 + k * 2) * 0.4; blob(g, starPath(cx + Math.cos(a) * 112, y + Math.sin(a) * 44, 4.5, 4, 0.3), '#fff3c4', 0); } g.globalAlpha = 1;
    }
    if (phase === 'wurf') {
      const k = pt / TOSS, y0 = H * 0.44, y = k < 0.42 ? y0 - out(k / 0.42) * H * 0.2 : y0 - H * 0.2 + (by - y0 + H * 0.2) * ((k - 0.42) / 0.58) ** 2, z = 1.75 - k * 1.05;
      halo(g, cx, y, 110 * z * 0.6, '#ffd67a', 0.8); if (k > 0.05) for (let q = 0; q < 2; q++) spark(cx + (Math.random() - 0.5) * 40 * z, y, 0, { len: 0.7, r: 2 + Math.random() * 4, g: 40, c: '#ffe59a', star: q > 0 });
      g.save(); g.translate(cx, y); g.scale(Math.cos(k * TAU * 2.5) * 0.92 + Math.sign(Math.cos(k * TAU * 2.5)) * 0.08, 1); prop(g, 'pawli', z); g.restore();
      if (k >= 1) { enter('brunnen'); play('platsch'); for (let q = 0; q < 34; q++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5; spark(cx + (Math.random() - 0.5) * 26, by, 150 + Math.random() * 230, { a, len: 0.9, r: 2 + Math.random() * 4, g: 620, c: '#cdf3ff' }); } }
    }
    if (phase === 'brunnen') {
      for (let q = 0; q < 4; q++) { const k = (pt - q * 0.17) / 1.3; if (k > 0 && k < 1) { g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = '#e9fbff'; g.lineWidth = 3 * (1 - k) + 0.6; g.beginPath(); g.ellipse(cx, by, 12 + 132 * out(k), (12 + 132 * out(k)) * 0.28, 0, 0, 7); g.stroke(); } } g.globalAlpha = 1;
      once('quelle', () => play('quelle')); halo(g, cx, by, 210 * clamp(pt / 0.9), '#7fd6ee', 0.18 * clamp(pt / 0.9));
      if (pt > 0.4) { const a = clamp((pt - 0.4) / 0.5) * 0.3, b = g.createLinearGradient(0, by, 0, H * 0.1); b.addColorStop(0, `rgba(170,232,255,${a})`); b.addColorStop(1, 'rgba(170,232,255,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(cx - 105, by); g.lineTo(cx - 170, 0); g.lineTo(cx + 170, 0); g.lineTo(cx + 105, by); g.ellipse(cx, by, 105, 30, 0, 0, Math.PI); g.fill(); if (Math.random() < dt * 26) spark(cx + (Math.random() - 0.5) * 190, by, 0, { vy: -60 - Math.random() * 90, len: 1.6, r: 1.5 + Math.random() * 2.5, c: '#d6f5ff' }); }
      for (let q = 0; q < n; q++) {
        const at = 0.45 + q * 0.1, k = clamp((pt - at) / RISE); if (pt < at) continue; once(`licht${q}`, () => play('licht', q)); const [x, y] = orbSpot(q, n, W, H), a = q * 2.4 + pt * 2, w = (1 - ease(k)) * 46;
        orb(g, cx + (x - cx) * ease(k) + Math.cos(a) * w, by + (y - by) * out(k) + (k >= 1 ? Math.sin(t * 1.9 + q) * 4 : 0), n === 1 ? 1.5 : 1, t + q, rar[q], (pt - colors.t[q]) / 0.45);
        if (pt > colors.t[q]) once(`farbe${q}`, () => { play('farbe', rar[q]); for (let m = 0; m < rar[q] * rar[q] - 5; m++) spark(x, y, 40 + Math.random() * 40 * rar[q], { a: Math.random() * TAU, len: 0.8, r: 2 + Math.random() * 4, c: GLOW[rar[q]], star: true }); });
      }
      if (pt > colors.end + (best === 5 ? 1.1 : 0.75)) next();
    }
    if (act) {
      const id = result[i].id, c = CAT[id], len = calm ? 0.01 : CHARGE[r], k = clamp(pt / len), ready = img(`katzen/gross/${id}`).bmp || pt > len + 2;
      // Noch offene Wünsche warten klein am oberen Rand
      for (let q = i + 1; q < n; q++) orb(g, cx + (q - i - 1 - (n - i - 2) / 2) * 27, 96, 0.36, t + q, rar[q], 1);
      if (!shown) {
        const [sx, sy] = orbSpot(i, n, W, H), m = ease(clamp(pt / Math.min(0.4, len))), x = sx + (cx - sx) * m, y = sy + (cy - sy) * m;
        if (r === 5) { for (let q = 0; q < 26; q++) { const u = (pt * 1.5 + rnd(q)) % 1, a = rnd(q, 2) * TAU, d = 210 * (1 - u); g.globalAlpha = u * k; g.strokeStyle = '#ffe9a6'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.lineTo(cx + Math.cos(a) * (d + 26), cy + Math.sin(a) * (d + 26)); g.stroke(); } g.globalAlpha = 1; }
        halo(g, x, y, (70 + 190 * k * k) * (1 + (r === 5 ? Math.sin(pt * 26) * 0.05 * k : 0)), GLOW[r], 1); if (k < 0.55 || r < 4) orb(g, x, y, 1.1 + k * 1.3, t, r, 1);
        if (r > 3 && k > 0.4) outline(g, c, cx, floor, 2.2, clamp((k - 0.4) / 0.35), r, t);
        if (k >= 1 && ready) present();
      }
      if (shown) {
        const p = calm ? 1 : clamp(shown / 0.38), size = 2.3 * (1 - (1 - p) ** 3 * 0.35) * (1 + Math.sin(p * Math.PI) * 0.1), rays = r === 5 ? 16 : r === 4 ? 12 : 0;
        halo(g, cx, cy + 10, 250 + Math.sin(t * 2) * 10, GLOW[r], r === 5 ? 0.95 : 0.7);
        if (rays) { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(cx, cy); g.rotate(t * (calm ? 0 : 0.16)); for (let q = 0; q < rays; q++) { g.rotate(TAU / rays); const b = g.createLinearGradient(0, 0, 0, -330); b.addColorStop(0, `${GLOW[r]}${q % 2 ? '55' : '88'}`); b.addColorStop(1, `${GLOW[r]}00`); g.fillStyle = b; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-30, -330); g.lineTo(30, -330); g.lineTo(5, 0); g.fill(); } g.restore(); }
        dot(g, cx, floor, 118, 25, `${GLOW[r]}66`); dot(g, cx, floor, 92, 18, 'rgba(255,255,255,.35)');
        if (!calm) for (const [d, w] of [[0, 9], [0.12, 5]]) { const q = (shown - d) / 0.75; if (q > 0 && q < 1) { g.globalAlpha = 1 - q; g.strokeStyle = r === 5 ? '#fff3c4' : '#fff'; g.lineWidth = w * (1 - q) + 0.5; g.beginPath(); g.arc(cx, cy, 40 + 290 * out(q), 0, 7); g.stroke(); g.globalAlpha = 1; } }
        shadow(g, cx, floor, 86 * p); g.save(); g.translate(cx, floor); g.scale(size, size); drawCat(g, c, { t, mood: shown < 1.3 ? 'happy' : '' }); g.restore();
        for (let q = 0; q < c.r; q++) if (!calm && shown > 0.2 + q * 0.13) once(`tick${i}/${q}`, () => play('tick', q));
        if (r === 5 && !calm && Math.random() < dt * 16) spark(Math.random() * W, -10, 0, { vy: 70 + Math.random() * 60, vx: (Math.random() - 0.5) * 30, len: 3.4, r: 2 + Math.random() * 4, c: '#ffe9a6', star: true });
      }
    }
    for (const b of bits) { b.t += dt; if (b.center) { b.center = false; b.y = cy; } b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; if (b.star) { b.vx *= 1 - dt * 1.6; if (b.g) b.vy *= 1 - dt * 1.6; } g.globalAlpha = clamp((1 - b.t / b.len) * 1.6); b.star ? blob(g, starPath(b.x, b.y, b.r, 4, 0.34), b.c, 0) : dot(g, b.x, b.y, b.r, b.r, b.c); } g.globalAlpha = 1;
    for (let q = bits.length; q--;) if (bits[q].t >= bits[q].len) bits.splice(q, 1);
    if (shown && shown < 0.28 && !calm) { g.globalAlpha = (1 - shown / 0.28) * (r === 5 ? 0.95 : 0.7); g.fillStyle = r === 5 ? '#fffae6' : '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  });

  /** Umriss des Veli aus reinem Licht, kurz bevor es erscheint */
  function outline(g, c, x, y, size, a, r, t) {
    const k = g.getTransform().a, D = Math.round(400 * k); if (shade.width !== D) shade.width = shade.height = D; const q = shade.getContext('2d'); q.setTransform(k, 0, 0, k, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 400, 400);
    q.save(); q.translate(200, 370); q.scale(size, size); drawCat(q, c, { t: 1 }); q.restore(); q.globalCompositeOperation = 'source-in'; q.fillStyle = r === 5 ? '#fff6d6' : '#f3eaff'; q.fillRect(0, 0, 400, 400); g.globalAlpha = a; g.drawImage(shade, x - 200, y - 370, 400, 400); g.globalAlpha = 1;
  }
}

/** Ein Wunschlicht. k: 0 noch weiß, 1 ganz in der Farbe seiner Seltenheit */
function orb(g, x, y, s, t, r, k) {
  const c = clamp(k), pop = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.7 : 0, z = s * (1 + pop + (c && r === 5 ? 0.25 : 0)); if (c < 1) halo(g, x, y, 46 * z, WHITE, (1 - c) * 0.9); halo(g, x, y, (r === 5 ? 62 : 50) * z, GLOW[r], c);
  dot(g, x, y, 11 * z, 11 * z, c ? GLOW[r] : WHITE); dot(g, x, y, 7.5 * z, 7.5 * z, 'rgba(255,255,255,.85)');
  if (c && r > 3) { g.save(); g.translate(x, y); g.rotate(t * 0.8); g.globalAlpha = c; blob(g, starPath(0, 0, (r === 5 ? 27 : 20) * z, 4, 0.16), '#fff', 0); g.restore(); }
}
/** Nachthimmel. up: 0 am Brunnen, 1 beim Auftritt, tint und a färben ihn nach Seltenheit */
function sky(g, W, H, t, up, tint, a) {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#141338'); b.addColorStop(0.5, '#2c2f6e'); b.addColorStop(0.8, '#3f6a96'); b.addColorStop(1, '#2d5478'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  if (tint) { const q = g.createRadialGradient(W / 2, H * 0.44, 10, W / 2, H * 0.44, H * 0.62); q.addColorStop(0, `${tint}f2`); q.addColorStop(0.55, `${tint}b0`); q.addColorStop(1, `${tint}5a`); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.beginPath(); const y = H * (0.2 + i * 0.09) + up * 30; g.moveTo(0, y); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x * 0.012 + t * 0.35 + i * 2) * 26); g.lineTo(W, y + 120); g.lineTo(0, y + 120); const q = g.createLinearGradient(0, y - 26, 0, y + 120); q.addColorStop(0, 'rgba(90,200,190,0)'); q.addColorStop(0.3, ['rgba(80,170,200,.16)', 'rgba(120,120,220,.14)', 'rgba(70,190,170,.1)'][i]); q.addColorStop(1, 'rgba(90,120,220,0)'); g.fillStyle = q; g.fill(); } g.restore();
  for (let i = 0; i < 60; i++) { const x = rnd(i) * W, y = (rnd(i, 2) * H * 0.75 + up * 46 * (0.4 + rnd(i, 3))) % H, r = 0.8 + rnd(i, 4) * 1.9; g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * (0.6 + rnd(i, 5)) + i)); if (i % 9) { g.fillStyle = '#f4f1ff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } else blob(g, starPath(x, y, r * 3, 4, 0.25), '#fff7dc', 0); } g.globalAlpha = 1;
}
/** Brunnenbecken aus Stein mit leuchtendem Wasser. y: Mitte des Wasserspiegels */
function well(g, W, H, y, t, lit, color) {
  if (y > H + 90) return; const cx = W / 2, R = 172, F = 0.3; halo(g, cx, y, 260, color, lit * 0.55);
  g.fillStyle = '#1d2a4d'; g.beginPath(); g.ellipse(cx, y + 128, 330, 62, 0, 0, 7); g.fill(); g.fillRect(0, y + 128, W, H);
  // Außenwand, Fugen, Kranz
  const wall = g.createLinearGradient(cx - R, 0, cx + R, 0); wall.addColorStop(0, '#5a6390'); wall.addColorStop(0.35, '#8c95bd'); wall.addColorStop(1, '#4a5280'); g.fillStyle = wall; g.strokeStyle = '#2a2748'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - R, y); g.lineTo(cx - R + 14, y + 92); g.ellipse(cx, y + 92, R - 14, (R - 14) * F, 0, Math.PI, 0, true); g.lineTo(cx + R, y); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 2.6; g.strokeStyle = 'rgba(42,39,72,.55)'; for (const [d, n, o] of [[34, 8, 0], [66, 8, 0.5]]) { g.beginPath(); g.ellipse(cx, y + d, R - 5 - d * 0.1, R * F, 0, 0, Math.PI); g.stroke(); for (let i = 0; i < n; i++) { const a = ((i + 0.5 + o * 0.9) / n) * Math.PI; if (Math.sin(a) < 0.3) continue; const x = cx + Math.cos(a) * (R - 6); g.beginPath(); g.moveTo(x, y + d - 30 + Math.sin(a) * R * F); g.lineTo(x, y + d + Math.sin(a) * R * F); g.stroke(); } }
  g.fillStyle = '#a8b0d2'; g.strokeStyle = '#2a2748'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, y, R + 10, (R + 10) * F, 0, 0, 7); g.fill(); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(42,39,72,.5)'; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 18), y + Math.sin(a) * (R - 18) * F); g.lineTo(cx + Math.cos(a) * (R + 9), y + Math.sin(a) * (R + 9) * F); g.stroke(); }
  // Wasser: dunkel in der Tiefe, hell vom Wunsch
  g.save(); g.beginPath(); g.ellipse(cx, y + 3, R - 20, (R - 20) * F, 0, 0, 7); g.fillStyle = '#16305c'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2a2748'; g.stroke(); g.clip(); halo(g, cx, y + 6, 190, color, lit * 0.75); halo(g, cx, y + 6, 120, color, lit * 0.35);
  g.strokeStyle = '#e9fbff'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = (rnd(i) - 0.5) * 230 + Math.sin(t * 0.8 + i) * 10, b = (rnd(i, 2) - 0.5) * 66, w = 9 + rnd(i, 3) * 20; g.globalAlpha = (0.2 + 0.35 * Math.abs(Math.sin(t * 1.3 + i * 2))) * (0.5 + lit * 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(cx + a - w, y + b); g.quadraticCurveTo(cx + a, y + b + 3, cx + a + w, y + b); g.stroke(); } g.restore();
}
