import { CAT, THEMES, TIERE, tierVon } from '../data.js';
import { drawCat, drawCatWalk, drawHero, load, prop, shadow } from '../sprites.js';
import { HEART, INK, blob, bubble, dot, label, line, shade } from '../draw/pen.js';
import { Weather, drawBackdrop } from '../draw/scene.js';
import { play, purr } from '../sound.js';
import { LEVELS, Takt } from './takt.js';
import { PRIZES, Wahl } from './wahl.js';
import { Schnee } from './schnee.js';

export const GAMES = {
  fische: { name: 'Fischregen', time: 30, how: 'Zieh deine Figur nach links und rechts. Dein Veli fängt die Fische im Korb. Goldfische zählen dreifach, alte Stiefel kosten zwei Punkte.', unit: 'Punkte', coins: (s) => Math.min(150, s * 3) },
  lauf: { name: 'Wollknäuel-Lauf', time: 40, how: 'Tippe zum Springen, tippe in der Luft noch einmal für den Doppelsprung. Sammle Wollknäuel und bleib mit deinen drei Herzen auf den Pfoten.', unit: 'Wollknäuel', coins: (s) => Math.min(150, s * 5) },
  streicheln: { name: 'Streichelzeit', time: 30, how: 'Streichle dein Veli mit dem Finger, solange es das genießt. Macht es „Hm …“, sofort loslassen, sonst verliert es die Laune.', unit: 'Herzen', coins: (s) => Math.min(150, s * 15) },
  takt: { name: 'Pfotentakt', how: 'Störenfriede hüpfen im Takt der Musik auf dein Team zu. Tippe genau dann, wenn einer auf der roten Spalte landet.', note: `${LEVELS} Level, alle fünf wartet ein Endgegner.` },
  wahl: { name: 'Katzenwahl', how: 'Acht Veli, drei Runden. Gib deiner Kandidatin schnell, was sie sich wünscht, und sammle so Stimmen. Fähnchen verdoppeln fünf Sekunden lang alles. Liegst du zurück, hilft der Aufholbonus.', note: `Bis zu ${PRIZES.at(-1)} Pawli für den Wahlsieg.` },
  schnee: { name: 'Schneeballschlacht', how: 'Hinter dem Wall bist du sicher. Zum Werfen muss dein Veli kurz aufstehen, triff das andere, solange es draußen ist. Eine Finte aus Schneestaub lockt es heraus und macht deinen nächsten Wurf schneller, erst danach geht die nächste Finte.', note: 'Drei Leben für jede Seite. Fünf Treffer auf den Wall reißen ihn ein.' },
};
const W = 400; // logische Breite, die Höhe folgt dem Bildschirm
const at = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };

class Fische {
  constructor(o) { Object.assign(this, o); this.x = this.goal = W / 2; this.items = []; this.spawn = 0.4; this.score = 0; this.phase = 0; this.dir = 0; this.happy = 0; this.floor = this.H * 0.86; this.wide = this.cat?.type === 'chonk' ? 1.32 : 1; this.gold = this.cat?.type === 'spatz' ? 0.2 : 0.1; }
  pointer(type, x) { if (type !== 'up') this.goal = x; }
  key(k, down) { const d = k === 'arrowleft' || k === 'a' ? -1 : k === 'arrowright' || k === 'd' ? 1 : 0; if (d) this.push = down ? d : this.push === d ? 0 : this.push; }
  update(dt, left) {
    if (this.push) this.goal = this.x + this.push * 40;
    this.goal = Math.max(40, Math.min(W - 40, this.goal));
    const d = this.goal - this.x, v = Math.sign(d) * Math.min(Math.abs(d) * 12, 520);
    this.moving = Math.abs(d) > 4; this.dir = this.moving ? Math.sign(d) : 0; this.x += v * dt; this.phase += dt * 13;
    this.happy -= dt; this.spawn -= dt;
    const pace = 1 + (1 - left) * 0.7;
    if (this.spawn < 0) { this.spawn = (0.62 + Math.random() * 0.25) / pace; const r = Math.random(); this.items.push({ x: 30 + Math.random() * (W - 60), y: this.H * 0.1, v: (170 + Math.random() * 60) * pace, k: r < this.gold ? 'gold' : r < this.gold + 0.2 ? 'boot' : 'fisch', a: Math.random() * 6 }); }
    const top = this.floor - 116;
    this.items = this.items.filter((i) => {
      const before = i.y; i.y += i.v * dt; i.a += dt * 2;
      if (before < top + 22 && i.y >= top - 6 && Math.abs(i.x - this.x) < 44 * this.wide) {
        const p = { fisch: 1, gold: 3, boot: -2 }[i.k]; this.score = Math.max(0, this.score + p);
        this.pop(i.x, top - 50, p > 0 ? `+${p}` : `${p}`, p > 0); play(p > 0 ? 'coin' : 'bad'); if (p > 0) this.happy = 0.6; return false;
      }
      return i.y < this.floor + 6;
    });
  }
  draw(g, t) {
    shadow(g, this.x, this.floor, 34);
    at(g, this.x, this.floor, 0.95, () => {
      drawHero(g, this.hero, { t, phase: this.phase, moving: this.moving, face: this.dir < 0 ? 'left' : this.dir > 0 ? 'right' : 'down', arms: 'up', mood: this.happy > 0 ? 'happy' : '' });
      g.translate(0, -101 - (this.moving ? Math.abs(Math.cos(this.phase)) * 3 : 0));
      at(g, 0, ['smol', 'spatz'].includes(this.cat.type) ? -18 : -8, 0.56, () => drawCat(g, this.cat, { t, mood: this.happy > 0 ? 'happy' : '' }));
      g.scale(this.wide, 1); blob(g, 'M-46 -20H46L36 8Q0 15 -36 8Z', '#c98d55'); blob(g, 'M-43 -14H43L40 -5Q0 2 -40 -5Z', '#dba86c', 0); line(g, 'M-40 -5Q0 2 40 -5M-22 -18L-18 9M0 -17V11M22 -18L18 9', '#94623a', 2); line(g, 'M-46 -20H46', '#f0cf98', 5);
    });
    for (const i of this.items) at(g, i.x, i.y, 1.15, () => { g.rotate(i.k === 'boot' ? i.a : -1.2 + Math.sin(i.a) * 0.4); prop(g, { boot: 'stiefel', gold: 'goldfisch', fisch: 'fisch' }[i.k]); });
  }
}

class Lauf {
  constructor(o) { Object.assign(this, o); this.floor = this.H * 0.74; this.y = 0; this.vy = 0; this.jumps = 0; this.score = 0; this.lives = 3; this.safe = 0; this.dist = 0; this.next = 380; this.obs = []; this.yarn = []; this.phase = 0; this.trail = []; this.reach = this.cat?.type === 'longboi' ? 56 : 40; this.maxJumps = this.cat?.type === 'zoomie' ? 3 : 2; }
  pointer(type) { if (type === 'down') this.jump(); }
  key(k, down) { if (down && [' ', 'arrowup', 'w'].includes(k)) this.jump(); }
  jump() { if (this.jumps < this.maxJumps) { this.vy = this.jumps ? 440 : 520; this.jumps++; play('jump'); } }
  update(dt, left) {
    const v = 215 + (1 - left) * 125, dx = v * dt;
    this.dist += dx; this.phase += dt * 15; this.safe -= dt;
    this.vy -= 1350 * dt; if (this.cat?.type === 'eule') this.vy = Math.max(this.vy, -190); this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.jumps = 0; }
    this.trail.push(this.y); if (this.trail.length > 400) this.trail.splice(0, 200);
    this.next -= dx;
    if (this.next < 0) {
      this.next = 250 + Math.random() * 190 + (1 - left) * 60;
      const big = Math.random() < 0.3; this.obs.push({ x: W + 60, w: big ? 27 : 20, h: big ? 50 : 32, big });
      const n = 3; for (let i = 0; i < n; i++) this.yarn.push({ x: W + 60 + (i - 1) * 46, y: (i === 1 ? 118 : 90) + (big ? 22 : 0), c: 1 + ((Math.random() * 3) | 0) });
      if (Math.random() < 0.6) this.yarn.push({ x: W + 60 + this.next / 2 + 30, y: 24, c: 1 });
    }
    const cx = 170;
    for (const o of this.obs) { o.x -= dx; if (this.safe <= 0 && Math.abs(o.x - cx) < o.w + 15 && this.y < o.h - 7) { this.lives--; this.safe = 1.4; this.pop(cx, this.floor - 110, 'Autsch!', false); play('bad'); } }
    this.obs = this.obs.filter((o) => o.x > -60);
    this.yarn = this.yarn.filter((q) => { q.x -= dx; if (Math.hypot(q.x - cx, q.y - this.y - 34) < this.reach) { this.score++; this.pop(q.x, this.floor - q.y - 20, '+1', true); play('coin'); return false; } return q.x > -30; });
    return this.lives <= 0;
  }
  draw(g, t) {
    const th = THEMES[this.theme], f = this.floor, id = this.theme;
    g.fillStyle = shade(th.path, -0.14); g.fillRect(0, f - 14, W, 42); g.fillStyle = shade(th.ground, -0.14); g.fillRect(0, f + 28, W, 5);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const x = ((i * 42 + r * 21 - this.dist) % 504 + 504) % 504 - 50, p = new Path2D(); p.roundRect(x, f - 11 + r * 19, 38, 16, 7); g.save(); g.translate(0, 1.8); blob(g, p, shade(th.path, -0.3), 0); g.restore(); blob(g, p, shade(th.path, ((i + r) % 3) * 0.1), 0); }
    for (let i = 0; i < 5; i++) { const x = ((i * 120 - this.dist * 1.15) % 600 + 600) % 600 - 90; at(g, x, f + 78 + (i % 2) * 44, 1.05, () => prop(g, i % 2 ? 'stein' : `${id}/busch`)); }
    for (let i = 0; i < 3; i++) { const x = ((i * 230 - this.dist * 0.5) % 690 + 690) % 690 - 120; at(g, x, f - 22, 0.86, () => prop(g, `${id}/baum${i + 1}`)); }
    for (const q of this.yarn) at(g, q.x, f - q.y, 0.82, () => { g.rotate(-this.dist / 40); prop(g, `wolle${q.c}`); });
    for (const o of this.obs) { shadow(g, o.x, f + 2, o.w + 6); at(g, o.x, f + 5, 1, () => { if (o.big) prop(g, 'karton', 1.12); else prop(g, th.spooky || th.snow || id === 'herbst' ? 'stein' : 'gurke', th.spooky || th.snow || id === 'herbst' ? 1.0 : 0.72); }); }
    const hy = Math.max(0, this.trail[Math.max(0, this.trail.length - 22)] ?? 0) * 0.55;
    shadow(g, 68, f, 26); at(g, 68, f - hy, 0.8, () => drawHero(g, this.hero, { t, phase: this.phase, moving: true, face: 'right' }));
    shadow(g, 170, f, 28 - Math.min(14, this.y / 12));
    if (this.safe <= 0 || Math.floor(t * 12) % 2) at(g, 170, f - this.y, 0.68, () => drawCatWalk(g, this.cat, { phase: this.phase, air: this.y > 4 }));
    for (let i = 0; i < 3; i++) at(g, 28 + i * 30, this.H * 0.17, 1, () => blob(g, HEART, i < this.lives ? '#e8596f' : 'rgba(255,250,240,.6)', 2.2));
  }
}

class Streicheln {
  constructor(o) { Object.assign(this, o); this.score = 0; this.joy = 0; this.mood = 'gut'; this.timer = 3; this.hand = null; this.petting = 0; this.floor = this.H * 0.8; this.scale = Math.min(2.4, this.H / 330); this.hearts = []; this.hurt = 0; this.purr = this.cat?.type === 'floof' ? 0.06 : 0.045; this.warn = this.cat?.type === 'smol' ? 1.6 : 1; this.tier = TIERE[tierVon(this.cat?.id)]; }
  pointer(type, x, y) {
    if (type === 'up') { this.hand = null; return; }
    if (this.hand && type === 'move') this.stroke(Math.hypot(x - this.hand[0], y - this.hand[1]), x, y);
    this.hand = [x, y];
  }
  end() { purr(''); }
  key(k, down) { if (k === ' ') { this.auto = down; if (!down) this.hand = null; } }
  stroke(d, x, y) {
    const s = this.scale; if (Math.abs(x - W / 2) > 52 * s || y > this.floor || y < this.floor - 116 * s || this.hurt > 0) return;
    this.petting = 0.18;
    if (this.mood === 'mies') { this.joy = Math.max(0, this.joy - 45); this.hurt = 1.1; this.pop(W / 2, this.floor - 118 * s - 72, this.tier.nein, false); play('bad'); return; }
    this.joy += Math.min(d, 40) * this.purr;
    if (Math.random() < d / 160) this.hearts.push({ x: x + (Math.random() - 0.5) * 40, y: y - 20, t: 0 });
    if (this.joy >= 100) { this.joy -= 100; this.score++; this.pop(W / 2, this.floor - 118 * s - 72, this.tier.froh, true); play('coin'); if (tierVon(this.cat.id) !== 'katze') play('froh', this.cat.id); }
  }
  update(dt, left) {
    this.timer -= dt; this.petting -= dt; this.hurt -= dt; purr(this.petting > 0 && this.mood !== 'mies' && this.hurt <= 0 ? 'schnurren' : '', this.cat.id);
    if (this.auto) { const a = performance.now() / 90, x = W / 2 + Math.cos(a) * 40, y = this.floor - 75 * this.scale; this.stroke(420 * dt, x, y); this.hand = [x, y]; }
    if (this.timer < 0) {
      if (this.mood === 'gut') { this.mood = 'warnung'; this.timer = (0.55 + left * 0.25) * this.warn; } else if (this.mood === 'warnung') { this.mood = 'mies'; this.timer = 1 + Math.random() * 0.8; } else { this.mood = 'gut'; this.timer = 1.8 + Math.random() * 2.2; }
    }
    this.hearts = this.hearts.filter((h) => (h.t += dt) < 1);
  }
  draw(g, t) {
    const s = this.scale, f = this.floor, bad = this.mood === 'mies' || this.hurt > 0;
    dot(g, W / 2, f + 3, 78 * s, 19 * s, '#8a5fa3', 2.4); dot(g, W / 2, f - 1, 68 * s, 15 * s, '#a57fc0'); dot(g, W / 2, f - 2, 56 * s, 11 * s, '#b996d0');
    at(g, 58, f + 34, 1.0, () => drawHero(g, this.hero, { t, arms: this.petting > 0 && !bad ? 'pet' : bad ? '' : 'wave', mood: this.petting > 0 && !bad ? 'happy' : '' }));
    at(g, W / 2 + (bad ? Math.sin(t * 50) * 1.5 : 0), f, s, () => drawCat(g, this.cat, { t, mood: bad ? 'cross' : this.petting > 0 ? 'happy' : '' }));
    const top = f - 118 * s, say = bad ? 'Finger weg!' : this.mood === 'warnung' ? 'Hm …' : this.tier.wohl;
    g.font = '800 24px "Baloo 2"'; bubble(g, W / 2, top, g.measureText(say).width + 40, 42, bad ? '#d9525c' : this.mood === 'warnung' ? '#ffe08a' : '#fffaf0'); g.textAlign = 'center'; g.fillStyle = bad ? '#fff' : INK; g.fillText(say, W / 2, top - 21);
    const y = f + 66, bar = new Path2D(); bar.roundRect(100, y, 230, 20, 10); blob(g, bar, '#fffaf0', 2.2); g.save(); g.clip(bar); g.fillStyle = '#e8596f'; g.fillRect(100, y, 2.3 * this.joy, 20); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(100, y, 2.3 * this.joy, 6); g.restore(); at(g, 100, y + 9, 1.2, () => blob(g, HEART, '#e8596f', 2.2));
    for (const h of this.hearts) at(g, h.x, h.y - h.t * 60, 0.9, () => { g.globalAlpha = 1 - h.t; blob(g, HEART, '#f08a9c', 2); });
    if (this.hand) at(g, this.hand[0], this.hand[1], 0.95, () => { line(g, 'M6 26L14 52', INK, 21); line(g, 'M6 26L14 52', '#fbd3b2', 16.500); blob(g, 'M-20 2Q-24 -10 -14 -10Q-12 -20 -3 -17Q4 -24 11 -16Q22 -18 21 -5V10Q20 28 4 28Q-10 28 -20 2Z', '#fbd3b2'); blob(g, 'M-12 12Q-6 26 6 26Q18 25 19 8Q14 19 4 19Q-6 19 -12 12Z', '#e9b08c', 0); line(g, 'M-7 -8Q-6 -2 -4 1M5 -9Q5 -3 6 0', '#c98a6a', 1.8); });
  }
}
export const CLASSES = { fische: Fische, lauf: Lauf, streicheln: Streicheln, takt: Takt, wahl: Wahl, schnee: Schnee };

/** Startet ein Minispiel auf der Leinwand. options geht ans Spiel. Liefert eine Funktion zum Abbrechen. */
export function runGame(canvas, id, { hero, catId, theme, onTick, onEnd, ...options }) {
  const dpr = Math.min(2, devicePixelRatio || 1), g = canvas.getContext('2d'), def = GAMES[id];
  let k, H, back, ready = false, alive = true, t = 0, last = performance.now(), end = 0;
  const pops = [], HORIZON = { lauf: 0.7, takt: 0.24, wahl: 0.5, schnee: 0.42 };
  load(['fisch', 'goldfisch', 'stiefel', 'wolle1', 'wolle2', 'wolle3', 'karton', 'stein', 'gurke', 'maus', 'kraehe', 'staub', 'sauger', 'fahne', 'napf', 'schneeball', 'geschenk', 'wall1', 'wall2', 'wall3', 'glut'].map((n) => `welt/${n}`));
  const paint = () => { const b = back.getContext('2d'); b.setTransform(k, 0, 0, k, 0, 0); ready = drawBackdrop(b, W, H, theme, H * (HORIZON[id] ?? 0.72)); };
  const size = () => {
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    k = canvas.width / W; H = canvas.height / k; back = document.createElement('canvas'); back.width = canvas.width; back.height = canvas.height; paint();
  };
  size();
  const game = new CLASSES[id]({ H, hero, cat: CAT[catId], theme, ...options, pop: (x, y, s, good) => pops.push({ x, y, s, good, t: 0 }) }), weather = new Weather(THEMES[theme].fall, 18);
  const xy = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const down = (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } game.pointer('down', ...xy(e)); };
  const move = (e) => game.pointer('move', ...xy(e)), up = (e) => game.pointer('up', ...xy(e));
  const kd = (e) => { const q = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowleft', 'arrowright'].includes(q)) e.preventDefault(); if (!e.repeat) game.key(q, true); };
  const ku = (e) => game.key(e.key.toLowerCase(), false);
  const resize = () => { const old = H; size(); if (game.layout) game.layout(H); else { game.H = H; game.floor *= H / old; } };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('resize', resize);
  const stop = () => {
    if (!alive) return; alive = false; game.end?.();
    canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', resize);
  };
  const frame = (now) => {
    if (!alive) return;
    const dt = Math.min(0.04, (now - last) / 1000); last = now; if (!ready) paint();
    if (!end) { t += dt; const over = game.update(dt, def.time ? Math.max(0, 1 - t / def.time) : 0); onTick(...(game.status?.() ?? [`${Math.max(0, Math.ceil(def.time - t))} s`, `${game.score} ${def.unit}`])); if (over || (def.time && t >= def.time)) end = now; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    game.draw(g, t);
    weather.draw(g, W, H, t, dt);
    for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt * 1.3; if (p.t > 1) { pops.splice(i, 1); continue; } g.globalAlpha = 1 - p.t ** 2; label(g, p.s, Math.max(60, p.x), p.y - p.t * 34, 25, p.good ? '#ffe08a' : '#ffb3a8'); g.globalAlpha = 1; }
    if (end && now - end > (id === 'wahl' ? 0 : id === 'schnee' ? 1500 : 700)) { stop(); onEnd(game); return; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return stop;
}
