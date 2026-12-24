// Schneeballschlacht: zwei Katzen hinter Schneewällen. Werfen geht nur außerhalb der Deckung, wer dabei getroffen wird, verliert ein Leben.
import { CAT, CATS } from '../data.js';
import { drawCat, drawHero, load, prop, shadow } from '../sprites.js';
import { HEART, INK, blob, dot, label, starPath } from '../draw/pen.js';
import { play } from '../sound.js';

export const TIME = 75, LIVES = 3, WALL = 5;
// Alle Zeiten in Sekunden. wind: Ausholen, quick: nach einer Finte, after: danach noch ungeschützt, load: neuer Schneeball
export const RULES = { wind: 0.2, quick: 0.1, after: 0.5, load: 0.85, feint: 0.32, fly: 0.42, gift: 1.05, open: 2.3, hurt: 1.2 };
const W = 400, at = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
const side = (cat) => ({ cat, lives: LIVES, wall: WALL, st: 'deckung', t: 0, load: 0, charged: false, up: 0, wind: RULES.wind, gift: cat.id === 'santa' ? 1 : 0, hits: 0 });

export class Schnee {
  constructor(o) {
    Object.assign(this, o); this.rng ??= Math.random; this.layout(o.H); const others = CATS.filter((c) => c.id !== o.cat.id); this.foe ??= others[Math.floor(this.rng() * others.length)].id;
    this.a = side(o.cat); this.b = side(CAT[this.foe]); this.balls = []; this.bits = []; this.clock = TIME; this.count = 1.8; this.think = 1.4; this.want = ''; this.hush = 0;
    if (typeof document !== 'undefined') load([`katzen/${this.foe}`]);
  }
  layout(H) { this.H = H; this.floor = H * 0.55; this.by = Math.min(H - 70, H * 0.86); }
  status() { return [`${Math.max(0, Math.ceil(this.clock))} s`, '']; }
  buttons() { return this.a.cat.id === 'santa' ? [['finte', 70, 104], ['werfen', 200, 132], ['gift', 330, 104]] : [['finte', 112, 150], ['werfen', 288, 170]]; }
  pointer(type, x, y) { if (type !== 'down') return; const b = y > this.by - 48 ? this.buttons().find(([, bx, w]) => Math.abs(x - bx) < w / 2 + 6)?.[0] : 'werfen'; if (b) this.press(b); }
  key(k, down) { if (down) { const b = { ' ': 'werfen', w: 'werfen', arrowup: 'werfen', f: 'finte', arrowleft: 'finte', g: 'gift' }[k]; if (b) this.press(b); } }
  /** Zu früh getippt? Kurz merken und ausführen, sobald es geht */
  press(b) { if (this.count > 0) return; if (!this.act(this.a, b)) { this.want = b; this.wantT = 0.4; } }

  /** Ist die Katze gerade ungeschützt? */
  out(s) { return s.st === 'aus' || s.st === 'nach' || s.st === 'offen' || (s.st === 'finte' && s.t > 0.05); }
  act(s, what, wind) {
    if (s.st !== 'deckung' || s.load > 0) return false;
    if (what === 'finte') { if (s.charged) return false; Object.assign(s, { st: 'finte', t: 0, charged: true }); this.dust(s); play('staub'); this.notice(s, true); return true; }
    if (what === 'gift') { if (!s.gift) return false; s.gift--; Object.assign(s, { st: 'aus', t: 0, wind: 0.35, item: 'gift' }); play('hoho'); return true; }
    s.hasty = s.ready < 0.3 ? (s.hasty ?? 0) + 1 : 0; Object.assign(s, { st: 'aus', t: 0, wind: wind ?? (s.charged ? RULES.quick : RULES.wind), item: 'ball' }); this.notice(s, false); return true;
  }
  /** Die andere Katze reagiert manchmal auf eine Bewegung hinter dem Wall. Auf Finten fällt sie öfter herein */
  notice(s, feint) {
    const b = this.b; if (s !== this.a) return;
    // Holt sie selbst gerade aus, duckt sie sich manchmal noch rechtzeitig weg
    if (b.st === 'aus' && b.t < b.wind * 0.7 && this.rng() < (feint ? 0.5 : 0.34)) { Object.assign(b, { st: 'deckung', t: 0, load: 0.25 }); this.think = 0.3 + this.rng() * 0.6; return; } if (b.st !== 'deckung' || b.load > 0) return; if (feint && this.rng() < 0.65) { this.think = 0.14 + this.rng() * 0.12; this.lured = true; }
  }

  foeTurn(dt) {
    const b = this.b, a = this.a; if (b.st !== 'deckung' || b.load > 0) return;
    // Einem Geschenk entkommt nur, wer rechtzeitig aufspringt
    const gift = this.balls.find((q) => q.gift && q.to === b); if (gift) { if (gift.dodge === undefined) gift.dodge = this.rng() < 0.35; if (gift.dodge && gift.len - gift.t < 0.3) this.act(b, 'werfen', 0.5); return; }
    if (a.st === 'offen' && a.t < 1.2 && this.think > 0.3) this.think = 0.15;
    if ((this.think -= dt) > 0 || (!this.lured && this.balls.some((q) => q.to === b))) return; const pace = [0.8, 0.9, 1][b.lives - 1] ?? 1; this.think = (1 + this.rng() * 1.2) * pace;
    if (b.gift && !this.lured && this.clock < TIME - 9 && a.st === 'deckung' && this.rng() < 0.4) { this.act(b, 'gift'); this.hush = 1.4; return; }
    if (b.charged) this.act(b, 'werfen', 0.2); else if (!this.lured && this.rng() < 0.3) { this.act(b, 'finte'); this.think = 0.04; } else this.act(b, 'werfen', this.dash && a.load > 0.3 ? 0.55 + this.rng() * 0.2 : this.lured || a.st === 'offen' ? 0.5 : (0.85 + this.rng() * 0.35) * pace);
    this.lured = this.dash = false;
  }

  step(s, o, dt) {
    s.t += dt; s.load = Math.max(0, s.load - dt); s.ready = s.st === 'deckung' && !s.load ? (s.ready ?? 1) + dt : 0; const up = this.out(s) || s.st === 'getroffen' ? 1 : 0; s.up += (up - s.up) * Math.min(1, dt * 22);
    if ((s.calm = (s.calm ?? 0) + dt) > 5 && s.wall > 0 && s.wall < WALL) { s.wall++; s.calm = 0; } // Neuer Schnee flickt den Wall
    if (s.st === 'finte' && s.t >= RULES.feint) Object.assign(s, { st: 'deckung', t: 0 });
    if (s.st === 'aus' && s.t >= s.wind) { const gift = s.item === 'gift'; this.balls.push({ from: s, to: o, t: 0, len: gift ? RULES.gift : RULES.fly, gift }); if (!gift) s.charged = false; Object.assign(s, { st: 'nach', t: 0 }); play('wurf'); }
    if (s.st === 'nach' && s.t >= RULES.after) {
      Object.assign(s, { st: 'deckung', t: 0, load: o.st === 'offen' ? 0.2 : RULES.load });
      // Solange der neue Schneeball noch nicht fertig ist, traut sich die andere heraus. Wer nur wirft, läuft genau hinein
      if (s === this.a && this.rng() < (s.hasty ? 0.95 : 0.6)) { this.think = Math.min(this.think, 0.05 + this.rng() * 0.12); this.dash = true; }
    }
    if (s.st === 'offen' && s.t >= RULES.open) Object.assign(s, { st: 'deckung', t: 0, wall: WALL });
    if (s.st === 'getroffen' && s.t >= RULES.hurt) Object.assign(s, { st: 'deckung', t: 0, wall: s.wall || WALL });
  }
  land(q) {
    const s = q.to, x = this.x(s), y = this.floor - (q.gift ? 34 : 52); if (s.st === 'getroffen') { this.splash(x, y); return; }
    if (q.gift ? !this.out(s) || s.st === 'offen' : this.out(s)) {
      s.lives--; q.from.hits++; Object.assign(s, { st: 'getroffen', t: 0 }); this.splash(x, y, 16, q.gift); this.pop(x, this.floor - 200, q.gift ? 'Überraschung!' : 'Treffer!', s === this.b); play(s === this.b ? 'hit' : 'bad'); play('schnee'); return;
    }
    if (q.gift) { this.splash(x, y, 8, true); this.pop(x, this.floor - 200, 'Ausgewichen!', s === this.a); play('schnee'); return; }
    s.wall--; s.calm = 0; this.splash(this.x(s) + (s === this.a ? 34 : -34), this.floor - 30); play('schnee');
    if (s.wall <= 0) { Object.assign(s, { st: 'offen', t: 0 }); play('krach'); this.splash(x, this.floor - 20, 18); this.pop(x, this.floor - 200, 'Wall kaputt!', s === this.b); }
  }
  update(dt) {
    this.bits = this.bits.filter((q) => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g ?? 260) * dt; return (q.t += dt) < q.len; }); if (this.over) return true;
    if (this.count > 0) { this.count -= dt; return false; } this.clock -= dt; this.hush -= dt;
    if (this.want && (this.wantT -= dt) > 0) { if (this.act(this.a, this.want)) this.want = ''; } else this.want = '';
    this.foeTurn(dt); this.step(this.a, this.b, dt); this.step(this.b, this.a, dt);
    for (const q of this.balls) if ((q.t += dt) >= q.len) this.land(q); this.balls = this.balls.filter((q) => q.t < q.len);
    if (this.a.lives <= 0 || this.b.lives <= 0 || this.clock <= 0) { this.over = true; const r = this.result(); play(r.won ? 'reveal4' : 'bad'); }
    return !!this.over;
  }
  result() { const { a, b } = this, won = a.lives > b.lives, draw = a.lives === b.lives; return { won, draw, lives: a.lives, hits: a.hits, foe: this.foe, coins: won ? 70 + a.lives * 20 : draw ? 40 : 10 + a.hits * 10 }; }

  /* ---------- Bild ---------- */
  x(s) { return s === this.a ? 82 : 318; }
  splash(x, y, n = 9, gift = false) { for (let i = 0; i < n; i++) { const a = this.rng() * 6.3, v = 40 + this.rng() * 130; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, len: 0.4 + this.rng() * 0.35, r: 3 + this.rng() * 5, c: gift ? ['#ffe08a', '#e05a62', '#7fb8c4'][i % 3] : '#fff', star: gift }); } }
  dust(s) { const d = s === this.a ? 1 : -1; for (let i = 0; i < 14; i++) this.bits.push({ x: this.x(s) + d * (10 + this.rng() * 26), y: this.floor - 70 - this.rng() * 26, vx: d * (10 + this.rng() * 46), vy: -14 - this.rng() * 26, g: 40, t: 0, len: 0.5 + this.rng() * 0.4, r: 6 + this.rng() * 10, c: 'rgba(245,249,255,.85)' }); }
  draw(g, t) {
    const { a, b, floor: f } = this;
    for (const s of [a, b]) {
      const x = this.x(s), d = s === a ? 1 : -1, hurt = s.st === 'getroffen', wobble = hurt ? Math.sin(s.t * 40) * 4 * (1 - s.t) : 0, k = { chonk: 0.8, smol: 1.05, longboi: 0.86 }[s.cat.type] ?? 0.92, low = 40 * (1 - s.up);
      shadow(g, x, f + 2, 44); g.save(); g.beginPath(); g.rect(x - 110, f - 240, 220, 243); g.clip();
      at(g, x + wobble, f + low - Math.sin(Math.min(1, s.up) * Math.PI) * 6, k, () => { if (hurt && Math.floor(s.t * 12) % 2) g.globalAlpha = 0.6; const wind = s.st === 'aus', thrown = s.st === 'nach' && s.t < 0.25, won = this.over && s.lives > (s === a ? b : a).lives; drawCat(g, s.cat, { t, dir: d, mood: hurt || s.st === 'offen' ? 'cross' : won ? 'happy' : '', pose: hurt || s.st === 'offen' || won ? '' : wind ? 'swipe' : thrown ? 'swipe2' : 'side' }); });
      g.restore();
      // Der Ball in der Pfote verrät einen echten Wurf, bei einer Finte fliegt nur Staub
      if (s.st === 'aus') { const q = Math.min(1, s.t / Math.max(0.12, s.wind)); at(g, x + d * (4 - 16 * q), f - 104 - 10 * q, 0.7 + 0.5 * q, () => { if (s.item === 'gift') prop(g, 'geschenk', 0.45); else prop(g, 'schneeball', 1); }); if (s === b) label(g, '!', x, f - 132, 30, '#ffb3a8'); }
      if (s.wall > 0) at(g, x + d * 22, f + 12, 0.92, () => { if (s.calm < 0.14) g.translate(Math.sin(s.calm * 90) * 2, 0); prop(g, `wall${Math.min(3, s.wall)}`); }); else for (let i = 0; i < 5; i++) dot(g, x + d * 22 - 40 + i * 20, f + 8 - (i % 2) * 5, 11, 6, '#eef4fd', 1.6);
      label(g, s.cat.name, x, f - 172, 18); for (let i = 0; i < LIVES; i++) at(g, x - 26 + i * 26, f - 154, 0.78, () => blob(g, HEART, i < s.lives ? '#e8596f' : 'rgba(255,250,240,.6)', 2.2));
    }
    for (const q of this.balls) {
      const u = q.t / q.len, x0 = this.x(q.from) + (q.from === a ? 20 : -20), x1 = this.x(q.to) + (q.gift ? 0 : q.to === a ? 14 : -14), x = x0 + (x1 - x0) * u, y = f - 84 + 32 * u - Math.sin(u * Math.PI) * (q.gift ? 150 : 34);
      shadow(g, x, f + 4, 12, 0.16); at(g, x, y, 1, () => { g.rotate(q.gift ? Math.sin(q.t * 9) * 0.4 : q.t * 14); if (q.gift) { g.translate(0, 14); prop(g, 'geschenk', 0.62); } else prop(g, 'schneeball', 1.05); });
      if (q.gift && q.to === a) label(g, 'Raus aus der Deckung!', W / 2, f + 62, 24, '#ffe08a');
    }
    for (const q of this.bits) { g.globalAlpha = 1 - q.t / q.len; if (q.star) blob(g, starPath(q.x, q.y, q.r + 2), q.c, 1.2); else dot(g, q.x, q.y, q.r, q.r, q.c); g.globalAlpha = 1; }
    const y = f + Math.min(150, (this.by - f) * 0.62); shadow(g, 58, y, 24); at(g, 58, y, 0.8, () => drawHero(g, this.hero, { t, arms: a.st === 'getroffen' ? '' : 'cheer', mood: 'happy' }));
    for (const [id, x, w] of this.buttons()) {
      const on = a.load <= 0 && a.st === 'deckung' && (id === 'finte' ? !a.charged : id === 'gift' ? a.gift > 0 : true), p = new Path2D(); p.roundRect(x - w / 2, this.by - 40, w, 80, 24); g.save(); g.translate(0, 5); blob(g, p, '#5a4766', 2.4); g.restore();
      blob(g, p, id === 'werfen' ? (a.charged ? '#ffb45c' : '#ffdf8a') : id === 'gift' && !a.gift ? '#cfc4c4' : '#fff6e4', 2.4); if (!on) { g.save(); g.clip(p); g.fillStyle = 'rgba(70,50,80,.28)'; g.fillRect(x - w / 2, this.by - 40, id === 'werfen' && a.load > 0 ? w * (a.load / RULES.load) : w, 80); g.restore(); }
      at(g, x, this.by - 12, 1, () => { if (id === 'gift') { g.translate(0, 16); prop(g, 'geschenk', 0.56); } else if (id === 'werfen') prop(g, 'schneeball', 1.3); else for (const [dx, dy, r] of [[-13, 3, 9], [1, -3, 12], [15, 3, 8]]) dot(g, dx, dy, r, r * 0.86, '#fff', 1.6); });
      g.font = '800 17px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText({ finte: 'Finte', gift: 'Geschenk', werfen: a.charged ? 'Blitzwurf' : 'Werfen' }[id], x, this.by + 28);
    }
    if (this.count > 0) { label(g, `Gegen ${b.cat.name}!`, W / 2, f + 48, 32, '#ffe08a'); label(g, 'Wirf, wenn sie den Ball hebt', W / 2, f + 78, 18); }
    if (this.over) { const r = this.result(); label(g, r.won ? 'Gewonnen!' : r.draw ? 'Unentschieden' : 'Eingeschneit!', W / 2, f + 60, 40, r.won ? '#ffe08a' : '#ffd0cc'); }
  }
}
