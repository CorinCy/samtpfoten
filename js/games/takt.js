// Pfotentakt: Störenfriede hüpfen im Takt auf vier Bahnen heran. Tippen, wenn sie auf der roten Spalte landen.
import { CAT, THEMES } from '../data.js';
import { drawCat, drawHero, prop, shadow } from '../sprites.js';
import { HEART, blob, dot, label, line, shade, starPath } from '../draw/pen.js';
import { pawAct, play } from '../sound.js';
import { glow } from '../feuerwerk.js';
import { TRACKS } from '../music-index.js';

export const LEVELS = 20, HEARTS = 7;
const W = 400, HIT = 112, CELL = 60, WINDOW = 0.2, PERFECT = 0.09;
const rngOf = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const bossLevel = (level) => level % 5 === 0;
/**
 * Was zu welchem Track gehört. bar: Achtel, auf dem der erste gespielte Takt beginnt; ends: letzter Schlag normaler Level;
 * finale: Schläge des Endgegners, am Ende steht der Schlussakkord; close: Schlusstöne, wenn ein normales Level den ganzen Track spielt.
 * quick: Der Track ist so schnell, dass die Schläge die Melodie tragen. Achtel kommen nur vereinzelt dazu.
 */
const STUECK = {
  pawact: { bar: 12, ends: [50], finale: [94, 95, 96, 97, 98, 99, 99.5, 100, 100.5, 101], notes: (l) => 1.9 + l * 0.2 },
  advance: { bar: 22, ends: [99, 131], finale: [162, 163, 164, 165, 166, 167, 168, 169, 170, 171], notes: (l) => 1.9 + l * 0.12, quick: true },
  showtime: { bar: 12, ends: [104], finale: [97, 98, 99, 100, 101, 101.5, 102.5, 103, 103.5, 104], close: [102.5, 103, 103.5, 104], notes: (l) => 2.4 + l * 0.2 },
};
/** Musik je Level: 1–5 „Paw Act“, 6–15 „Advance!“, 16–20 „Showtime!“ */
export const songOf = (level) => (level < 6 ? 'pawact' : level < 16 ? 'advance' : 'showtime');
export const beatOf = (level) => 60 / TRACKS[songOf(level)].bpm;
/** Letzter Schlag eines Levels. Endgegner spielen immer den ganzen Track. */
export const endOf = (level) => { const s = STUECK[songOf(level)]; return bossLevel(level) ? s.finale.at(-1) : s.ends[level > 10 && s.ends.length > 1 ? 1 : 0]; };

/**
 * Notenblatt eines Levels, abgeleitet aus den Anschlägen im Track: immer gleich, damit man es üben kann.
 * Je höher das Level, desto mehr Achtel der Melodie werden mitgespielt. b = Schlag, lane = Bahn 0–3 nach Tonhöhe
 */
export function chart(level) {
  const name = songOf(level), song = TRACKS[name], part = STUECK[name], { quick, finale } = part;
  const r = rngOf(level * 7919 + 13), out = [], end = endOf(level), boss = bossLevel(level), stop = boss ? finale[0] - (quick ? 4 : 2) : end, run = level < 8 ? 3 : level < 14 ? 4 : 6, beats = new Set();
  const power = (i) => +(song.strength[i] ?? 0), close = end === finale.at(-1) ? part.close : [end - 2, end - 1, end];
  for (let bar = part.bar; bar / 2 <= stop; bar += 8) {
    const n = Math.min(7, Math.floor(part.notes(level) + r()));
    Array.from({ length: 8 }, (_, j) => [bar + j, power(bar + j) + (j % 2 ? (level < 3 ? -99 : quick ? level * 0.2 - 4 : level * 0.1 - 1.6) : 2.2) + (j ? 0 : 1.5) + r() * 0.8]).filter(([i, v]) => i / 2 <= stop && v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([i]) => beats.add(i));
  }
  if (!boss) { for (const i of [...beats]) if (i / 2 >= close[0]) beats.delete(i); for (const b of close) beats.add(b * 2); }
  // Zu lange Achtelketten auflockern. Bei schnellen Tracks höchstens zwei Achtel hintereinander, und das erst ab Level 12
  if (quick) { const most = level < 12 ? 1 : 2; for (let i = 0; i <= stop * 2; i++) if (i % 2 && beats.has(i)) { const before = beats.has(i - 1), after = beats.has(i + 1); if (most === 1) { if (before || after) beats.delete(i); } else if (before && after) beats.delete(r() < 0.5 && i > part.bar + 1 ? i - 1 : i); else if (before && beats.has(i - 2)) { if (beats.has(i - 3)) beats.delete(i); } } } else {
    let chain = 0; for (let i = 0; i <= stop * 2; i++) { chain = beats.has(i) ? chain + 1 : 0; if (chain > run && i % 2 && i < stop * 2 - 3) { beats.delete(i); chain = 0; } }
  }
  let id = 0, lane = 0, same = 0, busy = -1, last = -9;
  for (const i of [...beats].sort((a, b) => a - b)) {
    if (i <= busy) continue; const twin = quick && i - last === 1; last = i; // Schnelle Achtel bleiben auf einer Bahn
    let next = twin ? lane : r() < 0.2 ? Math.floor(r() * 4) : +song.pitch[i]; if (!twin && next === lane && ++same > 1) next = (lane + 1 + Math.floor(r() * 3)) % 4; if (next !== lane) same = 0; lane = next;
    const x = r(), lone = i % 2 === 0 && !beats.has(i + 1) && !beats.has(i + 2) && !beats.has(i + 3) && i / 2 + 1 <= stop && power(i + 2) > 2;
    const kind = twin ? 'maus' : level >= 3 && lone && x < 0.7 ? 'staub' : level >= 2 && x > 0.8 ? 'kraehe' : level >= 4 && x > 0.62 ? 'gurke' : 'maus', b = i / 2;
    const from = kind === 'maus' || kind === 'staub' ? lane : lane + (lane === 0 ? 1 : lane === 3 ? -1 : r() < 0.5 ? 1 : -1);
    out.push({ id: id++, b, lane, from, kind }); if (kind === 'staub') { out.push({ id: id++, b: b + 1, lane, from: lane, kind, second: true }); busy = i + 2; }
  }
  if (boss) finale.forEach((b, i) => out.push({ id: id++, b, lane: i % 4, from: i % 4, kind: 'sauger', boss: true, no: i }));
  return out;
}

export class Takt {
  constructor(o) {
    Object.assign(this, o); this.layout(o.H); this.beat = beatOf(o.level); this.notes = chart(o.level).map((n) => ({ ...n }));
    this.last = this.notes.at(-1).b; this.clock = -0.12; this.hearts = HEARTS; this.combo = this.best = this.perfect = this.good = 0; this.flying = []; this.swipe = [0, 0, 0, 0]; this.sad = [0, 0, 0, 0];
    this.team = o.team.map((id) => CAT[id]); this.fire = [0, 0, 0, 0]; this.vorrat = o.team.includes('homura') ? 1 : 0; this.glut = !!this.vorrat; this.warm = -9; if (o.steuer) o.steuer.feuer = () => this.feuer(); this.song = o.silent ? null : pawAct(songOf(o.level));
  }
  layout(H) { this.H = H; this.y0 = H * 0.27; this.lh = Math.min(112, H * 0.13); this.floor = H * 0.94; }
  get done() { return this.perfect + this.good; }
  laneY(l) { return this.y0 + this.lh * (l + 0.86); }
  pointer(type, x, y) { if (type === 'down') this.hit(this.expert ? Math.max(0, Math.min(3, Math.floor((y - this.y0) / this.lh))) : -1); }
  /** Homuras Flammen, einmal je Runde: Auf jeder Bahn wehren sie die nächsten drei Störenfriede perfekt ab */
  feuer() { if (!this.vorrat || this.waiting) return false; this.vorrat = 0; this.fire.fill(3); for (let i = 0; i < 4; i++) play('flamme', i); this.pop(W / 2, this.y0 + 4, 'Homuras Flammen!', true); return true; }
  key(k, down) { if (!down) return; if (k === 'f') { this.feuer(); return; } const l = ['1', '2', '3', '4'].indexOf(k); if (l >= 0) this.hit(this.expert ? l : -1); else if (!this.expert) this.hit(-1); }
  hit(lane) {
    const now = this.clock / this.beat, near = this.notes.filter((n) => !n.hit && (lane < 0 || n.boss || n.lane === lane) && Math.abs(n.b - now) * this.beat < WINDOW).sort((a, b) => Math.abs(a.b - now) - Math.abs(b.b - now))[0];
    // Kurz nach einer Flamme gilt ein Tippen noch dem Störenfried, den sie gerade erwischt hat
    if (this.clock - this.warm < WINDOW && (!near || Math.abs(near.b - now) * this.beat > this.clock - this.warm)) return;
    if (!near) { if (lane >= 0) this.swipe[lane] = 0.16; return; }
    this.treffer(near, Math.abs(near.b - now) * this.beat < PERFECT);
  }
  /** Störenfried abwehren. Brennt auf seiner Bahn eine Flamme, ist es immer perfekt */
  treffer(near, top) {
    if (this.fire[near.lane] > 0) { this.fire[near.lane]--; this.warm = this.clock; top = true; play('flamme', near.lane); this.funken = [...(this.funken ?? []), { x: HIT, y: this.laneY(near.lane), t: 0 }].slice(-6); } near.hit = true; this[top ? 'perfect' : 'good']++; this.combo++; this.best = Math.max(this.best, this.combo); play('hit');
    if (near.boss) { this.swipe.fill(0.2); this.shake = 0.18; } else this.swipe[near.lane] = 0.24;
    const y = near.boss ? this.laneY(2) - 20 : this.laneY(near.lane);
    this.pop(HIT + 34, y - 48, top ? 'Perfekt!' : 'Gut', true);
    if (near.kind !== 'staub' || near.second) if (!near.boss || near.no === 9) this.flying.push({ kind: near.kind, x: HIT, y, t: 0, boss: near.boss });
    if (this.combo % 25 === 0) { this.pop(W / 2, this.H * 0.86, `${this.combo} am Stück!`, true); play('meow', this.team[this.combo % 4].id); }
  }
  update(dt) {
    const q = this.song ? this.song.time() : null; this.waiting = q === undefined; if (this.waiting) return false;
    this.clock = q === null ? this.clock + dt : Math.abs(q - this.clock) > 0.25 ? q : this.clock + dt + (q - this.clock) * 0.12;
    const now = this.clock / this.beat; this.shake = Math.max(0, (this.shake ?? 0) - dt);
    for (const n of this.notes) if (!n.hit && this.fire[n.lane] > 0 && now >= n.b) this.treffer(n, true);
    for (const f of this.funken ?? []) f.t += dt; for (const n of this.notes) if (!n.hit && !n.miss && (now - n.b) * this.beat > WINDOW) { n.miss = n.hit = true; this.hearts--; this.combo = 0; if (n.boss) this.sad.fill(0.7); else this.sad[n.lane] = 0.8; this.flying.push({ kind: n.boss ? '' : n.kind, x: HIT - 20, y: this.laneY(n.lane), t: 0, away: true }); this.pop(60, this.laneY(n.lane) - 50, 'Verpasst', false); play('bad'); if (!n.boss && n.kind === 'staub' && !n.second) { const s = this.notes.find((m) => m.id === n.id + 1); s.hit = true; } }
    for (let i = 0; i < 4; i++) { this.swipe[i] -= dt; this.sad[i] -= dt; }
    this.flying = this.flying.filter((f) => (f.t += dt) < 0.7);
    if (this.hearts <= 0) this.lost = true;
    const over = this.lost || (now - this.last) * this.beat > 1.6; if (over) this.end(); return over;
  }
  end() { this.song?.stop(); this.song = null; }
  status() { return [`Level ${this.level}`, this.combo > 2 ? `${this.combo} am Stück` : this.expert ? 'Könner' : 'Leicht']; }
  result() { const n = this.perfect + this.good, all = this.notes.length; return { won: !this.lost, stars: this.lost ? 0 : 1 + (this.hearts === HEARTS) + (this.perfect / all >= 0.6), hits: n, all, perfect: this.perfect, best: this.best }; }

  draw(g, t) {
    const th = THEMES[this.theme], now = this.clock / this.beat, beatF = ((now % 1) + 1) % 1, pulse = (1 - beatF) ** 3, { y0, lh, H } = this, high = lh * 4, night = th.spooky || th.xmas;
    const at = (x, y, f, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
    // Bühne mit vier Bahnen
    const rim = new Path2D(); rim.roundRect(-14, y0 - 10, W + 28, high + 24, 8); blob(g, rim, shade(th.path, -0.42), 2.4);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? shade(th.path, night ? -0.08 : 0.12) : shade(th.path, night ? -0.16 : 0.0); g.fillRect(0, y0 + i * lh, W, lh); g.fillStyle = 'rgba(80,45,40,.13)'; for (let x = 0; x < 8; x++) g.fillRect(HIT + CELL / 2 + x * CELL - 1, y0 + i * lh + 6, 2, lh - 12); g.fillRect(0, y0 + (i + 1) * lh - 3, W, 3); }
    g.fillStyle = `rgba(214,62,72,${0.36 + pulse * 0.34})`; g.fillRect(HIT - 30, y0, 60, high); g.fillStyle = `rgba(255,214,120,${0.55 + pulse * 0.45})`; g.fillRect(HIT - 31, y0, 3, high); g.fillRect(HIT + 28, y0, 3, high);
    for (let i = 0; i < 4; i++) dot(g, HIT, this.laneY(i), 22 + pulse * 5, 8 + pulse * 2, `rgba(255,245,215,${0.35 + pulse * 0.4})`);
    // Fortschritt als Perlenkette
    const n = 9, p = Math.max(0, Math.min(1, now / this.last)); line(g, `M40 ${y0 - 34}H360`, '#fff8e6', 7); line(g, `M40 ${y0 - 34}H${Math.round(40 + 320 * p)}`, '#e58f3f', 7);
    for (let i = 0; i <= n; i++) dot(g, 40 + (320 * i) / n, y0 - 34, 6, 6, i / n <= p ? '#f3b04b' : '#fffaf0', 1.8); at(40 + 320 * p, y0 - 46, () => prop(g, 'fahne', 0.55)); if (bossLevel(this.level)) at(362, y0 - 26, () => prop(g, 'sauger', 0.3));
    // Störenfriede
    const pos = (n2) => { const d = n2.b - now, f = Math.floor(d), u = d - f; if (n2.kind === 'kraehe') return [d * 1.6, d]; const e = u > 0.5 ? 1 : u * 2, s = e * e * (3 - 2 * e); return [f + s, d, u < 0.5 ? Math.sin(u * 2 * Math.PI) : 0]; };
    const list = []; let boss = null;
    for (const q of this.notes) {
      if (q.hit) continue; const [x, d, hop = 0] = pos(q); if (q.boss) { if (!boss) boss = q; continue; }
      if (x > 6 || d < -0.6 || (q.second && !this.notes.find((m) => m.id === q.id - 1)?.hit)) continue;
      const k = Math.max(0, Math.min(1, q.kind === 'kraehe' ? (d - 0.2) / 2.6 : d - 1 > 0 ? 1 : 0)), lane = q.lane + (q.from - q.lane) * k, y = this.laneY(lane), X = q.second ? HIT + Math.min(1, Math.max(0, d)) * CELL : HIT + x * CELL;
      list.push({ y, f: () => { shadow(g, X, y, 20); at(X, y - (q.kind === 'kraehe' ? 16 + Math.sin(now * 12) * 4 : (q.second ? Math.sin(Math.max(0, Math.min(1, d)) * Math.PI) : hop) * 24), () => { const sq = 1 - (q.kind === 'kraehe' ? 0 : pulse * 0.1); g.scale(1 / sq, sq); prop(g, q.kind, 1); }); } });
    }
    this.team.forEach((c, i) => list.push({ y: this.laneY(i) + 1, f: () => { const y = this.laneY(i), s = this.swipe[i] > 0; shadow(g, 44, y, 22); at(44 + (s ? 16 : 0), y - pulse * 3, () => drawCat(g, c, { t: 1, pose: s ? (this.swipe[i] > 0.12 ? 'swipe' : 'swipe2') : this.sad[i] > 0 ? '' : 'side', mood: this.sad[i] > 0 ? 'cross' : this.combo > 9 ? 'happy' : '' }), Math.min(0.68, lh / 150)); } }));
    if (boss) { const d = boss.b - now, x = boss.no ? 0.15 + Math.min(0.5, Math.max(0, d)) * 0.8 : Math.max(0, pos(boss)[0]); if (x < 6) list.push({ y: this.laneY(2), f: () => { const X = HIT + 58 + x * CELL + Math.sin(t * 70) * (this.shake > 0 ? 5 : 0), y = this.laneY(2) + 16; shadow(g, X, y, 74); at(X, y - pulse * 4, () => { prop(g, 'sauger', 1.7); }); const w = 110, left = (10 - boss.no) / 10, b = new Path2D(); b.roundRect(X - w / 2, y - 196, w, 13, 7); blob(g, b, '#fff8e6', 2); g.save(); g.clip(b); g.fillStyle = '#d9484f'; g.fillRect(X - w / 2, y - 196, w * left, 13); g.restore(); } }); }
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    for (const f of this.flying) { if (!f.kind) continue; g.globalAlpha = 1 - f.t / 0.7; at(f.x + (f.away ? -f.t * 160 : f.t * 330), f.y - (f.away ? 0 : Math.sin(f.t * 4) * 90), () => { if (!f.away) { g.translate(0, -20); g.rotate(f.t * 13); g.translate(0, 20); } prop(g, f.kind, f.boss ? 1.7 : 1); }); if (!f.away && f.t < 0.25) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 14 + f.t * 170; blob(g, starPath(f.x + Math.cos(a) * r, f.y - 24 + Math.sin(a) * r, 7), '#ffe58a', 1.4); } g.globalAlpha = 1; }
    // Homuras Flammen: so viele, wie auf der Bahn noch abwehren
    this.fire.forEach((k, i) => { for (let j = 0; j < k; j++) { const a = t * 2.4 + (j / 3) * 6.283 + i, x = HIT + Math.cos(a) * 23, y = this.laneY(i) - 12 + Math.sin(a) * 9; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 8, 20, '#ff7a3c', 0.7); g.restore(); at(x, y + Math.sin(t * 9 + j) * 1.5, () => prop(g, 'glut'), 0.36); } });
    for (const f of this.funken ?? []) if (f.t < 0.45) { const k = f.t / 0.45; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, f.x, f.y - 20, 30 + k * 50, '#ff8a48', 1 - k); g.restore(); }
    // Herzen und jubelnde Figur
    for (let i = 0; i < HEARTS; i++) at(22 + i * 24, y0 + high + 34, () => { g.scale(0.72, 0.72); blob(g, HEART, i < this.hearts ? '#e8596f' : 'rgba(255,250,240,.6)', 2.2); });
    const lead = now * this.beat < 3, mx = this.glut ? 192 : 150; if (this.waiting) { label(g, 'Musik lädt …', 150, this.floor - 34, 24); return; } shadow(g, 326, this.floor, 30); at(326, this.floor, () => drawHero(g, this.hero, { t: this.clock * 1.2, arms: 'cheer', mood: 'happy' }), Math.min(1, H / 860));
    if (lead && !this.expert) label(g, 'Tippe im Takt!', mx, this.floor - 34, 26); else if (lead) label(g, 'Tippe die Bahn!', mx, this.floor - 34, 26); else if (this.combo > 4) { label(g, `${this.combo}`, mx, this.floor - 34, 46 + pulse * 6, '#ffe08a'); label(g, 'am Stück', mx, this.floor - 8, 18); }
  }
}
