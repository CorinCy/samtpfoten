// Pfotenresort: ein eigener Garten im Raster. Möbel aufstellen, Katzen einladen, beobachten und auf Möbel setzen.
import { CAT, THEMES, TYPES } from './data.js';
import { SNOWY, WALK, catStride, dirOf, drawCat, drawCatWalk, drawHero, img, load, prop, shadow } from './sprites.js';
import { HEART, INK, blob, bubble, dot, label, line, shade } from './draw/pen.js';
import { Weather, groundDetail, seeded } from './draw/scene.js';
import { dayKey } from './save.js';
import { play } from './sound.js';
import { turnTo } from './world.js';

export const COLS = 6, ROWS = 7, DAILY_TAPS = 30, TAP_PAWLI = 2;
// use: was Katzen dort tun, seat: Versatz der Katze zum Möbelstück
export const ITEMS = {
  korb: { name: 'Körbchen', price: 40, use: 'sleep', seat: [0, -9], text: 'Zum Einrollen' },
  napf: { name: 'Futternapf', price: 30, use: 'eat', seat: [-24, 4], text: 'Mahlzeit!' },
  karton: { name: 'Karton', price: 30, use: 'box', seat: [0, -10], text: 'Passt immer' },
  busch: { name: 'Busch', price: 20, themed: true, text: 'Deko' },
  zaun: { name: 'Zaun', price: 15, text: 'Deko' },
  stein: { name: 'Fels', price: 15, use: 'side', seat: [0, -17], text: 'Ausguck' },
  kratzbaum: { name: 'Kratzbaum', price: 80, use: 'scratch', seat: [-25, 5], text: 'Krallen wetzen' },
  bank: { name: 'Bank', price: 60, use: 'sit', seat: [0, -17], text: 'Zum Zuschauen' },
  beet: { name: 'Blumenbeet', price: 50, use: 'sniff', seat: [-30, 6], text: 'Zum Schnuppern' },
  laterne: { name: 'Laterne', price: 50, text: 'Deko' },
  tisch: { name: 'Teetisch', price: 80, use: 'eat', seat: [-32, 5], text: 'Kaffeeklatsch' },
  baum1: { name: 'Baum', price: 40, themed: true, use: 'side', seat: [-26, 6], text: 'Schattenplatz' },
  deko: { name: 'Saisondeko', price: 90, themed: true, text: 'Wechselt mit der Jahreszeit' },
  spieluhr: { name: 'Spieluhr', price: 120, use: 'dance', seat: [-32, 5], text: 'Alle tanzen' },
  kissen: { name: 'Karokissen', price: 60, use: 'sleep', seat: [0, -11], text: 'Königlich dösen' },
  stumpf: { name: 'Baumstumpf', price: 45, use: 'side', seat: [0, -26], text: 'Aussichtsplatz' },
  fass: { name: 'Fass', price: 25, text: 'Deko' },
  katzenhaus: { name: 'Katzenhaus', price: 180, use: 'sleep', seat: [0, -82], text: 'Dösen auf dem Dach' },
  feuer: { name: 'Lagerfeuer', price: 100, use: 'warm', seat: [-32, 6], text: 'Zum Aufwärmen' },
};
export const variety = (r) => new Set(r.items.map((i) => i[0])).size;
export const guestLimit = (r) => Math.min(8, 2 + Math.floor(variety(r) / 2));
/** Belohnte Emotes pro Tag begrenzen. Liefert die Pawli für dieses Antippen. */
export function tapReward(state, now) { const r = state.resort, d = dayKey(now); if (r.day !== d) { r.day = d; r.taps = 0; } if (r.taps >= DAILY_TAPS) return 0; r.taps++; state.coins += TAP_PAWLI; return TAP_PAWLI; }
/** Eingeladene Katzen; ohne Auswahl die Begleiterin und die neuesten */
export function guests(state) { const own = Object.keys(state.cats), pick = state.resort.guests.filter((id) => own.includes(id)); return [...new Set([...pick, ...(pick.length ? [] : [state.companion, ...own.reverse()])])].slice(0, guestLimit(state.resort)); }

const W = 400, CELL = W / (COLS + 0.4), LEFT = CELL * 0.2, SC = 0.5, HS = 0.72;
const SIZE = { baum1: 0.7, deko: 0.62, katzenhaus: 0.78 }, FLOOR = { katzenhaus: 42, bank: 38, beet: 38, tisch: 32, baum1: 17, laterne: 9, zaun: 34 };
const EMOTES = ['herz', 'fisch', 'wolle', 'note'];

export class Resort {
  constructor(canvas, { state, theme, onTap, onChange }) {
    Object.assign(this, { canvas, state, theme, onTap, onChange }); this.r = state.resort; this.g = canvas.getContext('2d'); this.t = this.shift = this.goalShift = 0; this.pops = []; this.edit = false; this.held = null; this.brush = '';
    load([...Object.keys(ITEMS).map((k) => this.src(k)), `${theme}/haus`, `${theme}/baum2`, `${theme}/baum3`, `${theme}/busch`, `${theme}/saum1`, `${theme}/saum2`, `${theme}/saum3`, 'fisch', 'wolle1'].map((n) => `welt/${n}`));
    this.hero = { x: W / 2, y: 0, dir: 0, turn: 0, phase: 0 }; this.cats = []; this.weather = new Weather(THEMES[theme].fall, 16); this.size(); this.hero.y = this.top + ROWS * this.ch - 14; this.sync(); this.input();
  }
  src(k) { return ITEMS[k].themed ? `${this.theme}/${k}` : THEMES[this.theme].snow && SNOWY.includes(k) ? `schnee/${k}` : k; }
  size() {
    const c = this.canvas, dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); this.k = c.width / W; this.H = c.height / this.k;
    this.top = Math.max(200, this.H * 0.27); this.ch = Math.min(60, (this.H - this.top - 112) / ROWS); this.back = null;
  }
  /** Schiebt den Garten hoch, wenn die Leiste unten (barTop in Bildschirmpixeln) ihn verdeckt */
  fit(barTop) { this.goalShift = Math.max(0, this.top + ROWS * this.ch + 14 - (barTop / this.canvas.clientWidth) * W); }
  cell(x, y) { const c = Math.floor((x - LEFT) / CELL), r = Math.floor((y - this.top) / this.ch); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? [c, r] : null; }
  spot(c, r) { return [LEFT + (c + 0.5) * CELL, this.top + (r + 0.8) * this.ch]; }
  itemAt(c, r) { return this.r.items.find((i) => i[1] === c && i[2] === r); }
  sync() {
    const ids = guests(this.state); load(ids.map((id) => `katzen/${id}`));
    this.cats = ids.map((id) => this.cats.find((c) => c.id === id) ?? this.newCat(id));
  }
  newCat(id) { const [x, y] = this.spot(Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)); return { id, x, y, dir: 2, turn: 0, phase: 0, wait: Math.random() * 3, act: '', emote: '', ask: 3 + Math.random() * 9, happy: 0 }; }

  input() {
    const c = this.canvas, xy = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * this.H + this.shift]; };
    c.onpointerdown = (e) => {
      const [x, y] = xy(e); try { c.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } this.down = [x, y]; const cell = this.cell(x, y);
      if (this.edit) { const it = cell && this.itemAt(...cell); if (it && !this.brush) this.held = { it, x, y, from: [...cell] }; return; }
      const cat = [...this.cats].sort((a, b) => b.y - a.y).find((q) => Math.abs(q.x - x) < 28 && y < q.y + 10 + (q.lift ?? 0) && y > q.y - 74 + (q.lift ?? 0)); if (cat) this.grab = { cat, x, y, moved: false };
    };
    c.onpointermove = (e) => {
      const [x, y] = xy(e); if (this.held) { this.held.x = x; this.held.y = y; } const q = this.grab; if (!q) return;
      if (!q.moved && Math.hypot(x - this.down[0], y - this.down[1]) > 12) { q.moved = true; this.leave(q.cat); q.cat.act = 'held'; play('jump'); } if (q.moved) { q.cat.x = x; q.cat.y = y + 34; q.cat.lift = 0; }
    };
    const up = (e) => {
      if (!this.down) return; const [x, y] = xy(e), cell = this.cell(x, y), tap = Math.hypot(x - this.down[0], y - this.down[1]) < 12; this.down = null;
      if (this.held) { const { it, from } = this.held; this.held = null; if (tap) { this.r.items.splice(this.r.items.indexOf(it), 1); this.r.store[it[0]] = (this.r.store[it[0]] ?? 0) + 1; this.free(it); play('tap'); } else if (cell && !this.itemAt(...cell)) { it[1] = cell[0]; it[2] = cell[1]; this.free(it); play('place'); } else { it[1] = from[0]; it[2] = from[1]; } this.onChange(); return; }
      if (this.edit) { if (tap && cell && this.brush && !this.itemAt(...cell)) this.put(this.brush, cell); return; }
      const q = this.grab; this.grab = null;
      if (q?.moved) { const it = cell && this.itemAt(...cell); q.cat.act = ''; q.cat.y = Math.max(this.top + 20, Math.min(this.top + ROWS * this.ch, q.cat.y)); q.cat.x = Math.max(24, Math.min(W - 24, q.cat.x)); if (it && ITEMS[it[0]].use && !this.cats.some((o) => o.item === it)) { this.settle(q.cat, it); q.cat.happy = 1.4; q.cat.ask = Math.min(q.cat.ask, 1.5); play('meow', q.cat.id); } else { q.cat.wait = 1; play('place'); } return; }
      if (q) { this.touch(q.cat); return; } if (tap && y > this.top - 20 && y < this.top + ROWS * this.ch + 40) this.hero.goal = [Math.max(30, Math.min(W - 30, x)), Math.max(this.top + 16, y)];
    };
    c.onpointerup = up; c.onpointercancel = () => { if (this.grab?.moved) this.grab.cat.act = ''; this.down = this.grab = this.held = null; };
  }
  put(kind, [c, r]) { const d = ITEMS[kind]; if (this.r.store[kind] > 0) this.r.store[kind]--; else if (this.state.coins >= d.price) { this.state.coins -= d.price; play('coin'); } else return; this.r.items.push([kind, c, r]); this.pops.push({ x: this.spot(c, r)[0], y: this.spot(c, r)[1] - 40, t: 0, s: '✓' }); play('place'); if (!this.r.store[kind] && this.state.coins < d.price) this.brush = ''; this.sync(); this.onChange(); }
  free(it) { for (const c of this.cats) if (c.item === it) this.leave(c); this.sync(); }
  leave(c) { c.item = null; c.act = ''; c.goal = null; c.lift = 0; c.wait = 0.6; }
  settle(c, it) { const d = ITEMS[it[0]], [x, y] = this.spot(it[1], it[2]); c.item = it; c.act = d.use; c.x = x + d.seat[0]; c.lift = d.seat[1] < 0 ? d.seat[1] : 0; c.y = y + Math.max(0, d.seat[1]) + (d.seat[1] < 0 ? 1 : 0); c.dir = 2; c.left = 7 + Math.random() * 7; c.goal = null; }
  touch(c) {
    c.happy = 1.6; c.wait = Math.max(c.wait, 1.6); play(c.emote ? 'coin' : 'purr'); const n = c.emote ? this.onTap(c.id) : 0; for (let i = 0; i < 3; i++) this.pops.push({ x: c.x - 14 + i * 14, y: c.y - 58, t: -i * 0.1, s: '' }); if (n) this.pops.push({ x: c.x, y: c.y - 74, t: 0, s: `+${n}` });
    if (c.emote) { c.emote = ''; c.ask = 10 + Math.random() * 12; } this.hero.goal = [Math.max(30, c.x - 40), c.y + 4]; this.hero.pet = 1.4;
  }

  start() { this.alive = true; let last = performance.now(); const f = (n) => { if (!this.alive || !this.canvas.isConnected) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; this.update(dt); this.draw(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); this.onresize = () => { this.size(); }; addEventListener('resize', this.onresize); }
  stop() { this.alive = false; removeEventListener('resize', this.onresize); }

  update(dt) {
    this.t += dt; this.shift += (this.goalShift - this.shift) * Math.min(1, dt * 10); const h = this.hero; this.pops = this.pops.filter((p) => (p.t += dt) < 1);
    h.moving = false; if (h.goal) { const dx = h.goal[0] - h.x, dy = h.goal[1] - h.y, d = Math.hypot(dx, dy); if (d < 4) { h.goal = null; if (h.pet > 0) h.dir = 1; } else { const v = 130 * dt; h.x += (dx / d) * Math.min(v, d); h.y += (dy / d) * Math.min(v, d); turnTo(h, dirOf(dx, dy, h.goalDir ?? h.dir), dt, 0.045); h.phase += (v / (WALK.hero * HS)) * 6.283; h.moving = true; } } else h.pet = Math.max(0, (h.pet ?? 0) - dt);
    if (this.edit) return;
    for (const c of this.cats) {
      c.happy = Math.max(0, c.happy - dt); c.moving = false; if (c.act === 'held') continue; c.ask -= dt; if (c.ask < 0 && !c.emote) c.emote = c.act === 'dance' ? 'note' : c.act === 'eat' ? 'fisch' : EMOTES[Math.floor(Math.random() * 3)];
      if (c.item) { if ((c.left -= dt) < 0) { c.y += c.lift < 0 ? 12 : 0; this.leave(c); c.wait = 0.2; c.target = null; } continue; }
      if (c.act === 'chat') { if ((c.left -= dt) < 0) { c.act = ''; c.wait = 0.5; } continue; }
      if (c.wait > 0) { c.wait -= dt; continue; } if (c.happy > 0) continue;
      if (!c.goal) {
        const open = this.r.items.filter((i) => ITEMS[i[0]].use && !this.cats.some((o) => o.item === i || o.target === i)), pal = this.cats.find((o) => o !== c && !o.item && !o.act && !o.goal);
        if (open.length && Math.random() < 0.55) { const it = open[Math.floor(Math.random() * open.length)], [x, y] = this.spot(it[1], it[2]); c.target = it; c.goal = [x + ITEMS[it[0]].seat[0], y + Math.max(4, ITEMS[it[0]].seat[1])]; } else if (pal && Math.random() < 0.4) { c.pal = pal; pal.wait = 5; c.goal = [pal.x + (pal.x < W / 2 ? 46 : -46), pal.y]; } else { const [x, y] = this.spot(Math.random() * (COLS - 1), Math.random() * (ROWS - 1)); c.goal = [x, y]; }
      }
      const dx = c.goal[0] - c.x, dy = c.goal[1] - c.y, d = Math.hypot(dx, dy), v = 46 * TYPES[CAT[c.id].type].pace * dt;
      if (d < 3) { c.goal = null; const it = c.target; c.target = null; if (it && this.r.items.includes(it) && !this.cats.some((o) => o.item === it)) this.settle(c, it); else if (c.pal) { const p = c.pal; c.pal = null; if (!p.item && !p.act && Math.hypot(p.x - c.x, p.y - c.y) < 60) { for (const [a, b] of [[c, p], [p, c]]) { a.act = 'chat'; a.left = 4; a.goal = null; a.dir = b.x > a.x ? 2 : -2; } this.pops.push({ x: (c.x + p.x) / 2, y: c.y - 56, t: 0, s: '' }); } else c.wait = 1; } else c.wait = 1 + Math.random() * 4; continue; }
      c.x += (dx / d) * v; c.y += (dy / d) * v; c.moving = true; turnTo(c, dirOf(dx, dy, c.goalDir ?? c.dir), dt, 0.06); c.phase += (v / (catStride(CAT[c.id]) * SC)) * 6.283;
    }
  }

  ground() {
    const th = THEMES[this.theme], c = document.createElement('canvas'); c.width = this.canvas.width; c.height = this.canvas.height; const g = c.getContext('2d'), rng = seeded(99); g.scale(this.k, this.k);
    const [fence, light] = ['zaun', 'laterne'].map((n) => (th.snow ? `schnee/${n}` : n)), names = ['haus', 'baum2', 'baum3', 'busch'].map((n) => `${this.theme}/${n}`).concat(fence, light); this.ready = names.every((n) => img(`welt/${n}`).bmp);
    g.fillStyle = shade(th.ground, -0.1); g.fillRect(0, 0, W, this.H); groundDetail(g, th, this.theme, rng, 0, 0, W, this.H, 160);
    const bottom = this.top + ROWS * this.ch, put = (n, x, y, s = 1) => { g.save(); g.translate(x, y); prop(g, n, s); g.restore(); };
    for (let i = 0; i < 5; i++) put(`${this.theme}/baum${2 + (i % 2)}`, i * 100, this.top - 62 + (i % 2) * 10, 0.95);
    const lawn = new Path2D(); lawn.roundRect(4, this.top - 12, W - 8, ROWS * this.ch + 30, 20); blob(g, lawn, shade(th.path, -0.12), 2.2); const inner = new Path2D(); inner.roundRect(10, this.top - 6, W - 20, ROWS * this.ch + 18, 15); blob(g, inner, th.ground, 0); g.save(); g.clip(inner); for (let i = 0; i < 26; i++) { g.globalAlpha = 0.4; dot(g, rng() * W, this.top + rng() * ROWS * this.ch, 30 + rng() * 40, 10 + rng() * 14, i % 2 ? th.ground2 : shade(th.ground, 0.15)); } g.globalAlpha = 1; groundDetail(g, th, this.theme, rng, 14, this.top, W - 28, ROWS * this.ch, 90); g.restore();
    line(g, `M${W / 2} ${Math.round(this.top - 40)}V${Math.round(this.top + 6)}`, shade(th.path, -0.16), 52); line(g, `M${W / 2} ${Math.round(this.top - 40)}V${Math.round(this.top + 6)}`, th.path, 44);
    put(`${this.theme}/haus`, W / 2, this.top - 32, 0.86); for (const x of [38, 108, 292, 362]) put(fence, x, this.top - 12, 0.92); put(light, 140, this.top - 12, 0.9); put(light, 260, this.top - 12, 0.9);
    g.fillStyle = shade(th.ground, -0.1); for (let i = 0; i < 6; i++) put(`${this.theme}/busch`, 20 + i * 74, bottom + 52 + (i % 2) * 8, 1);
    for (let i = 0; i < 9; i++) { put(`${this.theme}/saum${1 + (i % 3)}`, 6, this.top + 20 + i * 58, 0.7); put(`${this.theme}/saum${1 + ((i + 1) % 3)}`, W - 6, this.top + 44 + i * 58, 0.7); if (i < 7) put(`${this.theme}/saum${1 + ((i + 2) % 3)}`, 24 + i * 60, bottom + 14 + (i % 2) * 5, 0.75); } return c;
  }

  draw(dt) {
    if (!this.back || !this.ready) this.back = this.ground(); const g = this.g, t = this.t, at = (x, y, f, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = shade(THEMES[this.theme].ground, -0.1); g.fillRect(0, 0, this.canvas.width, this.canvas.height); g.drawImage(this.back, 0, -this.shift * this.k); g.setTransform(this.k, 0, 0, this.k, 0, -this.shift * this.k);
    if (this.edit) for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const q = new Path2D(), busy = this.itemAt(c, r); q.roundRect(LEFT + c * CELL + 2.5, this.top + r * this.ch + 2.5, CELL - 5, this.ch - 5, 9); g.fillStyle = busy ? 'rgba(255,196,120,.38)' : this.brush ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.2)'; g.fill(q); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.stroke(q); }
    const list = [];
    for (const it of this.r.items) { if (this.held?.it === it) continue; const [x, y] = this.spot(it[1], it[2]), glow = this.grab?.moved && ITEMS[it[0]].use && !this.cats.some((c) => c.item === it); list.push({ y, f: () => { if (glow) { g.globalAlpha = 0.5 + Math.sin(t * 7) * 0.2; dot(g, x, y - 6, 32, 15, '#fff3b8'); g.globalAlpha = 1; } shadow(g, x + 4, y, FLOOR[it[0]] ?? 27, 0.2); at(x, y, () => { if (it[0] === 'feuer') { g.scale(1, 1 + Math.sin(t * 9) * 0.025); } prop(g, this.src(it[0]), SIZE[it[0]] ?? 0.86); }); } }); }
    if (!this.edit) for (const c of this.cats) { const cat = CAT[c.id], dance = !c.item && !c.moving && this.cats.some((o) => o.act === 'dance' && Math.hypot(o.x - c.x, o.y - c.y) < 130), a = dance ? 'dance' : c.act; list.push({ y: c.y + (c.act === 'held' ? 900 : 0), f: () => {
      if (!c.lift) shadow(g, c.x, c.y - (c.act === 'held' ? -8 : 0), TYPES[cat.type].w * 0.5); at(c.x, c.y + (c.lift ?? 0), () => {
        if (c.act === 'held') { g.rotate(Math.sin(t * 8) * 0.08); drawCat(g, cat, { t, pose: 'jump' }); } else if (c.moving) drawCatWalk(g, cat, c); else if (c.happy > 0) drawCat(g, cat, { t, mood: 'happy' }); else if (a === 'scratch') drawCat(g, cat, { t, pose: t % 0.5 < 0.25 ? 'swipe' : 'swipe2' }); else drawCat(g, cat, { t: t + c.id.length, pose: { sleep: 'sleep', warm: 'sleep', eat: 'eat', sniff: 'eat', side: 'side', chat: 'side', dance: 'dance', sit: '', box: '' }[a] ?? '', mood: a === 'chat' ? 'happy' : '', idle: !a, dir: c.dir < 0 ? -1 : 1 });
      }, SC);
      if (c.act === 'box') { const [x, y] = this.spot(c.item[1], c.item[2]); g.save(); g.beginPath(); g.rect(x - 40, y - 20, 80, 40); g.clip(); g.translate(x, y); prop(g, 'karton', 0.86); g.restore(); }
      if (c.act === 'sleep' || c.act === 'warm') { const k = (t * 0.5) % 1; g.globalAlpha = 1 - k; label(g, 'z', c.x + 20 + k * 8, c.y - 40 - k * 20, 15, '#fff'); g.globalAlpha = 1; }
      if (c.emote && c.act !== 'held') at(c.x + 22, c.y - 52 + (c.lift ?? 0) + Math.sin(t * 3 + c.x) * 2, () => { bubble(g, 0, 0, 34, 32); g.translate(0, -24); if (c.emote === 'herz') { g.scale(0.72, 0.72); blob(g, HEART, '#ea5f78', 2); } else if (c.emote === 'fisch') prop(g, 'fisch', 0.5); else if (c.emote === 'wolle') prop(g, 'wolle1', 0.55); else { line(g, 'M-4 6V-7L6 -9V4', INK, 2.2); dot(g, -6.500, 6, 3.4, 2.6, INK); dot(g, 3.5, 4, 3.4, 2.6, INK); } });
    } }); }
    const h = this.hero; if (!this.edit) list.push({ y: h.y, f: () => { shadow(g, h.x, h.y, 19); at(h.x, h.y, () => drawHero(g, this.state.hero, { t, phase: h.phase, moving: h.moving, face: h.dir, arms: !h.moving && h.pet > 0 ? 'pet' : '' }), HS); } });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    if (this.held) { const { it, x, y } = this.held, c = this.cell(x, y); if (c && !this.itemAt(...c)) { const q = new Path2D(); q.roundRect(LEFT + c[0] * CELL + 2, this.top + c[1] * this.ch + 2, CELL - 4, this.ch - 4, 9); g.fillStyle = 'rgba(255,226,130,.8)'; g.fill(q); } at(x, y + 12, () => { prop(g, this.src(it[0]), 0.92); }); }
    for (const p of this.pops) if (p.t > 0) { g.globalAlpha = 1 - p.t ** 2; if (p.s) label(g, p.s, p.x, p.y - p.t * 28, 20, '#ffe08a'); else at(p.x, p.y - p.t * 28, () => blob(g, HEART, '#f0647f', 2.2), 0.62); g.globalAlpha = 1; }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); this.weather.draw(g, W, this.H, t, dt);
  }
}
