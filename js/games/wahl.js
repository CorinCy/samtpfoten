// Katzenwahl: acht Katzen, drei Runden. Erfülle Wünsche deiner Kandidatin, sammle Stimmen, wirf Fähnchen im richtigen Moment.
import { CAT, CATS, THEMES } from '../data.js';
import { drawCat, drawHero, load, prop, shadow } from '../sprites.js';
import { HEART, INK, blob, bubble, dot, label, line, shade } from '../draw/pen.js';
import { play } from '../sound.js';

export const ROUND = 20, PRIZES = [60, 100, 150, 250]; // Runde 1 verloren … Wahl gewonnen
const W = 400, WISHES = ['fisch', 'wolle1', 'herz', 'napf'], ROUND_NAMES = ['Viertelfinale', 'Halbfinale', 'Finale'];
const at = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
const pad = (n) => Math.round(n).toLocaleString('de-DE');

/** Acht Teilnehmer: die eigene Katze zuerst, der Rest zufällig */
export function draw8(own, rng = Math.random) { const rest = CATS.map((c) => c.id).filter((id) => id !== own); for (let i = rest.length; i-- > 1;) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } return [own, ...rest.slice(0, 7)]; }

export class Wahl {
  constructor(o) { Object.assign(this, o); this.layout(o.H); this.rounds = [draw8(o.cat.id)]; load(this.rounds[0].map((id) => `katzen/${id}`)); this.pick = o.cat.id; this.stage = 'baum'; this.wait = 0.5; this.won = 0; this.lostAt = -1; this.items = []; }
  layout(H) { this.H = H; this.floor = H * 0.56; this.by = Math.min(H - 74, H * 0.87); }
  status() { return this.stage === 'baum' ? ['Katzenwahl', ''] : [ROUND_NAMES[this.rounds.length - 1], `${Math.max(0, Math.ceil(this.time))} s`]; }
  buttons() { return WISHES.map((_, i) => 56 + i * 96); }
  key(k, down) { if (!down) return; const i = ['1', '2', '3', '4'].indexOf(k); if (i >= 0 && this.stage === 'duell') this.give(i); else if (k === ' ') this.stage === 'duell' ? this.flag() : this.next(); }
  pointer(type, x, y) {
    if (type !== 'down') return; if (this.stage !== 'duell') { this.next(); return; }
    if (y > this.by - 46) { const i = this.buttons().findIndex((b) => Math.abs(b - x) < 47); if (i >= 0) this.give(i); } else if (Math.abs(x - W / 2) < 70 && Math.abs(y - (this.by - 86)) < 32) this.flag();
  }
  next() {
    if (this.wait > 0) return; if (this.stage === 'baum') { if (this.over) { this.finished = true; return; } this.begin(); } else if (this.stage === 'ende') { this.stage = 'baum'; this.wait = 0.6; if (this.rounds.length > 3) this.over = true; }
  }
  begin() {
    const list = this.rounds.at(-1), i = list.indexOf(this.pick); this.foe = list[i ^ 1]; this.stage = 'duell'; this.time = ROUND; this.count = 1.6; this.a = this.b = 0; this.streak = 0; this.flags = 1; this.boost = 0; this.lock = 0; this.wish = this.newWish(); this.hop = [0, 0]; this.burst = 2; this.items = []; play('meow', this.pick);
  }
  newWish() { let n; do n = Math.floor(Math.random() * 4); while (n === this.wish); this.wishAge = 0; return n; }
  get behind() { return this.b - this.a > 1500; }
  get mult() { return (this.behind ? 2 : 1) * (this.boost > 0 ? 2 : 1); }
  give(i) {
    if (this.count > 0 || this.lock > 0) return; const x = this.buttons()[i];
    if (i !== this.wish) { this.streak = 0; this.lock = 0.7; this.sad = 0.7; this.pop(110, this.floor - 150, 'Falsch!', false); play('bad'); return; }
    this.streak++; const v = (300 + Math.min(10, this.streak) * 20) * this.mult; this.a += v; this.hop[0] = 0.3; play('coin'); this.pop(100, this.floor - 150, `+${pad(v)}`, true);
    this.items.push({ k: WISHES[i], x, y: this.by, t: 0 }); if (this.streak % 7 === 0 && this.flags < 3) { this.flags++; this.pop(W / 2, this.by - 124, 'Fähnchen!', true); } this.wish = this.newWish();
  }
  flag() { if (this.flags < 1 || this.boost > 0 || this.count > 0) return; this.flags--; this.boost = 5; play('reveal3'); }
  update(dt) {
    this.wait -= dt; if (this.finished) return true; if (this.stage !== 'duell') return false;
    if (this.count > 0) { this.count -= dt; return false; }
    this.time -= dt; this.boost -= dt; this.lock -= dt; this.sad = (this.sad ?? 0) - dt; this.hop = this.hop.map((h) => h - dt); this.wishAge += dt; this.burst -= dt;
    this.items = this.items.filter((q) => (q.t += dt * 2.6) < 1);
    // Gegnerische Stimmen kommen in Schüben; wer hinten liegt, holt auf
    const lvl = [0.86, 1, 1.12][this.rounds.length - 1]; if (this.burst < 0) { this.burst = 0.55 + Math.random() * 0.5; const v = (330 + Math.random() * 260) * lvl * (this.a - this.b > 1500 ? 1.7 : 1); this.b += v; this.hop[1] = 0.3; }
    if (this.time <= 0) this.decide(); return false;
  }
  decide() {
    const list = this.rounds.at(-1), win = this.a >= this.b, winner = win ? this.pick : this.foe, r = this.rounds.length - 1;
    const next = []; for (let i = 0; i < list.length; i += 2) next.push(list[i] === this.pick || list[i + 1] === this.pick ? winner : list[i + (Math.random() < 0.5 ? 1 : 0)]);
    this.rounds.push(next); this.lastWin = win; if (win) { if (this.lostAt < 0) this.won = r + 1; } else { if (this.lostAt < 0) this.lostAt = r; this.switched = winner; }
    this.old = this.pick; this.pick = winner; this.stage = 'ende'; this.wait = 0.9; play(win ? 'reveal4' : 'bad');
  }
  result() { return { won: this.won === 3, rounds: this.won, champion: this.rounds.at(-1)[0], own: this.cat.id, coins: PRIZES[this.won] }; }

  draw(g, t) { if (this.stage === 'baum') this.tree(g, t); else this.duel(g, t); }
  duel(g, t) {
    const { floor: f, H } = this, th = THEMES[this.theme], ende = this.stage === 'ende', me = CAT[this.stage === 'ende' ? this.old : this.pick], foe = CAT[this.foe];
    // Bühne in zwei Farben
    at(g, W / 2, f + 14, 1, () => { const p = new Path2D('M-196 -34H196L210 14V34H-210V14Z'); blob(g, p, '#a26a45', 2.4); g.save(); g.clip(p); g.fillStyle = '#c4545c'; g.fillRect(-210, -34, 210, 48); g.fillStyle = '#4b74b8'; g.fillRect(0, -34, 210, 48); g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(-210, -34, 420, 5); g.fillStyle = 'rgba(60,30,35,.25)'; g.fillRect(-210, 14, 420, 5); g.restore(); });
    for (const [x, c] of [[-1, '#c4545c'], [1, '#4b74b8']]) for (let i = 0; i < 4; i++) { const X = W / 2 + x * (24 + i * 50); line(g, `M${X} ${f - 214}l0 1`, c, 1); const p = new Path2D(`M${X - 22} ${f - 226}H${X + 22}L${X} ${f - 192}Z`); blob(g, p, i % 2 ? '#fff6e2' : c, 1.8); } line(g, `M0 ${Math.round(f - 226)}H${W}`, INK, 2.6);
    const side = (c, x, hop, dir, mood) => { const y = f - Math.max(0, Math.sin(Math.max(0, hop) / 0.3 * Math.PI)) * 22; shadow(g, x, f, 42); at(g, x, y, 1.12, () => { g.scale(dir, 1); drawCat(g, c, { t, mood, pose: mood === 'cross' || ende ? '' : 'side' }); }); };
    side(me, 104, this.hop[0], 1, ende ? (this.lastWin ? 'happy' : 'cross') : this.sad > 0 ? 'cross' : this.hop[0] > 0 ? 'happy' : ''); side(foe, 296, this.hop[1], -1, ende ? (this.lastWin ? 'cross' : 'happy') : this.hop[1] > 0 ? 'happy' : '');
    // Stimmenbalken
    const y = 74, sum = this.a + this.b || 1, k = this.a + this.b ? this.a / sum : 0.5, bar = new Path2D(); bar.roundRect(14, y, W - 28, 26, 13); blob(g, bar, '#4b74b8', 2.4); g.save(); g.clip(bar); g.fillStyle = '#d15861'; g.fillRect(14, y, (W - 28) * (0.12 + 0.76 * k), 26); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(14, y, W, 8); g.restore();
    g.font = '800 17px "Baloo 2"'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(pad(this.a), 26, y + 19); g.textAlign = 'right'; g.fillText(pad(this.b), W - 26, y + 19);
    label(g, me.name, 84, y + 52, 19); label(g, foe.name, 316, y + 52, 19);
    if (ende) { label(g, this.lastWin ? 'Gewonnen!' : 'Knapp verloren', W / 2, f + 96, 38, this.lastWin ? '#ffe08a' : '#ffd0cc'); label(g, this.lastWin ? `${me.name} zieht weiter` : `Du feuerst jetzt ${foe.name} an`, W / 2, f + 128, 19); if (this.wait <= 0) label(g, 'Tippen zum Weitermachen', W / 2, this.by, 18); return; }
    // Wunschblase
    if (this.count <= 0) { bubble(g, 128, f - 112, 66, 58, this.lock > 0 ? '#f3c4bd' : '#fffaf0'); at(g, 128, f - 149, 1 + Math.max(0, 0.15 - this.wishAge) * 2, () => icon(g, WISHES[this.wish])); }
    if (this.behind) { const p = new Path2D(); p.roundRect(12, y + 62, 142, 28, 14); blob(g, p, '#ffe08a', 2); g.font = '800 15px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('Aufholbonus ×2', 83, y + 81); }
    shadow(g, 62, f + 122, 24); at(g, 62, f + 122, 0.8, () => drawHero(g, this.hero, { t, arms: 'cheer', mood: 'happy' }));
    // Fähnchen
    const by = this.by - 86, fp = new Path2D(); fp.roundRect(W / 2 - 74, by - 25, 148, 50, 25); const act = this.boost > 0; blob(g, fp, act ? '#f0a03c' : this.flags ? '#fff6dc' : '#d8cdc2', 2.4); if (act) { g.save(); g.clip(fp); g.fillStyle = '#ffd766'; g.fillRect(W / 2 - 74, by - 25, 148 * (this.boost / 5), 50); g.restore(); }
    if (!act) for (let i = 0; i < 3; i++) at(g, W / 2 - 54 + i * 19, by + 17, 0.5, () => { g.globalAlpha = i < this.flags ? 1 : 0.22; prop(g, 'fahne'); }); g.font = '800 16px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText(act ? 'Stimmen ×2' : 'Winken', W / 2 + (act ? 0 : 34), by + 6);
    // Geschenke
    this.buttons().forEach((x, i) => { const p = new Path2D(); p.roundRect(x - 43, this.by - 42, 86, 84, 22); g.save(); g.translate(0, 5); blob(g, p, '#8a5a40', 2.4); g.restore(); blob(g, p, this.lock > 0 ? '#ddd0c4' : '#fff6e4', 2.4); at(g, x, this.by, 1.25, () => icon(g, WISHES[i])); });
    for (const q of this.items) { const e = q.t; at(g, q.x + (104 - q.x) * e, q.y + (f - 60 - q.y) * e - Math.sin(e * Math.PI) * 60, 1, () => icon(g, q.k)); }
    if (this.count > 0) { label(g, ROUND_NAMES[this.rounds.length - 1], W / 2, f - 104, 40, '#ffe08a'); label(g, 'Gib deiner Katze, was sie sich wünscht!', W / 2, f - 72, 19); }
  }
  tree(g, t) {
    const H = this.H, top = 92, slot = Math.min(80, (H - 210) / 8), xs = [52, 156, 256, 346], ys = [0, 1, 2, 3].map((r) => Array.from({ length: 8 >> r }, (_, i) => top + 34 + slot * ((i + 0.5) * 2 ** r - 0.0)));
    const p = new Path2D(); p.roundRect(8, top - 16, W - 16, slot * 8 + 74, 22); blob(g, p, 'rgba(255,248,230,.95)', 2.4);
    for (let r = 0; r < 3; r++) for (let i = 0; i < ys[r].length; i++) { const w = this.rounds[r + 1]?.[i >> 1] && this.rounds[r + 1][i >> 1] === this.rounds[r]?.[i], xm = (xs[r] + xs[r + 1]) / 2, d = `M${xs[r] + 20} ${ys[r][i]}H${xm}V${ys[r + 1][i >> 1]}H${xs[r + 1]}`; line(g, new Path2D(d), w ? '#e2924a' : '#d6c2a8', w ? 5 : 3.4); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < ys[r].length; i++) {
      const id = this.rounds[r]?.[i], x = xs[r], y = ys[r][i], R = Math.min(r === 3 ? 42 : 32, slot * (r === 3 ? 0.6 : 0.45)), out = id && this.rounds[r + 1] && !this.rounds[r + 1].includes(id), mine = id === this.pick;
      const col = !id ? '#efe2cc' : mine ? '#ffdf8a' : ['#f3b7b2', '#b6cdea'][i % 2]; dot(g, x, y, R, R, col, mine ? 3.2 : 2); if (!id) { g.font = `800 ${R}px "Baloo 2"`; g.textAlign = 'center'; g.fillStyle = '#c9b496'; g.fillText('?', x, y + R * 0.36); continue; }
      g.save(); const c = new Path2D(); c.ellipse(x, y, R - 1, R - 1, 0, 0, 7); g.clip(c); g.globalAlpha = out ? 0.42 : 1; g.translate(x, y + R * 1.18); g.scale(R / 46, R / 46); drawCat(g, CAT[id], { t: 1, mood: r === 3 ? 'happy' : '' }); g.restore();
      if (mine && r === this.rounds.length - 1) at(g, x - R * 0.7, y - R * 0.55, 0.5, () => prop(g, 'fahne'));
    }
    const y = top + slot * 8 + 40, champ = this.rounds[3]?.[0]; g.textAlign = 'center'; g.fillStyle = INK; g.font = '800 19px "Baloo 2"'; g.fillText(champ ? `${CAT[champ].name} gewinnt die Wahl!` : `Du feuerst ${CAT[this.pick].name} an`, W / 2, y);
    if (this.wait <= 0) label(g, this.over ? 'Tippen für deine Belohnung' : `Tippen: ${ROUND_NAMES[this.rounds.length - 1]} starten`, W / 2, Math.min(H - 24, y + 62), 21, '#ffe9b0'); if (champ) this.over = true;
  }
}
function icon(g, k) { if (k === 'herz') { g.save(); g.scale(1.25, 1.25); blob(g, HEART, '#ea5f78', 2); g.restore(); } else if (k === 'napf') { g.save(); g.translate(0, 13); prop(g, 'napf', 0.78); g.restore(); } else prop(g, k, k === 'fisch' ? 0.95 : 1.05); }
export { icon as wishIcon };
