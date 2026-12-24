// Interaktionen mit den Katzen auf der Wiese. Jede Szene steuert Katze und Figur, bis sie vorbei ist.
// Neue Interaktion: Eintrag in ACTIONS, Szene in SCENES und bei Bedarf eine Jahreszeit in SEASON.

import { prop, shadow } from './sprites.js';
import { blob, bubble, dot, starPath } from './draw/pen.js';

// icon: Bild in assets/welt, love: Freundschaft, buddy: nur mit der Begleiterkatze
export const ACTIONS = {
  streicheln: { name: 'Streicheln', icon: 'hand', love: 1 }, leckerli: { name: 'Leckerli', icon: 'leckerli', love: 2 }, feder: { name: 'Federspiel', icon: 'feder', love: 3 },
  trick: { name: 'Trick', icon: 'ring', love: 2, buddy: true }, huckepack: { name: 'Huckepack', icon: 'huckepack', love: 1, buddy: true }, suchen: { name: 'Suchen', icon: 'lupe', love: 1, buddy: true },
  karton: { name: 'Karton', icon: 'karton', love: 2 }, falter: { name: 'Falter', icon: 'falter', love: 2 }, blasen: { name: 'Blasen', icon: 'blase', love: 2 }, laub: { name: 'Laubhaufen', icon: 'laub', love: 2 },
  schneeball: { name: 'Schneeball', icon: 'schneeball', love: 2 }, schneekatze: { name: 'Bauen', icon: 'schneekatze', love: 2 }, geschenk: { name: 'Geschenk', icon: 'geschenk', love: 2 }, geist: { name: 'Süßes!', icon: 'bonbon', love: 2 },
};
export const SEASON = { alltag: ['karton'], fruehling: ['falter'], sommer: ['blasen'], herbst: ['laub'], winter: ['schneeball', 'schneekatze'], weihnachten: ['geschenk', 'schneeball', 'schneekatze'], halloween: ['geist', 'laub'] };
export const actionsFor = (theme, buddy) => [...Object.keys(ACTIONS).filter((k) => ['streicheln', 'leckerli', 'feder'].includes(k) || (buddy && ACTIONS[k].buddy)), ...SEASON[theme]];
// Tricks der Begleiterkatze, freigeschaltet mit Herzen. Der letzte ist die Lieblingsbewegung ihres Typs.
const SPECIAL = { klassik: 'Katzenwäsche', chonk: 'Rolle', longboi: 'Riesenstreck', floof: 'Schweifwedeln', smol: 'Hüpfer', zoomie: 'Powackler' };
export const tricksFor = (cat) => [{ name: 'Pfötchen', need: 0, len: 2 }, { name: 'Tänzchen', need: 1, len: 2.6 }, { name: 'Reifensprung', need: 2, len: 2.2 }, { name: SPECIAL[cat.type], need: 3, len: 3 }];

const ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), arc = (k, h) => Math.sin(clamp(k) * Math.PI) * h;
/** Katze nur oberhalb einer Kante zeigen, damit sie in Karton oder Laub steckt */
const above = (g, y, fn) => { g.save(); g.beginPath(); g.rect(-90, y - 160, 180, 160); g.clip(); fn(); g.restore(); };

/* Szenen: len Dauer, step(s, dt, k) je Bild, draw(s, g, t) vor der Katze, back(s, g, t) dahinter.
   s.look: Haltung der Katze, s.arms: Haltung der Figur, s.at: Ort der Szene, s.side: Figur steht links (-1) oder rechts (1) */
const SCENES = {
  streicheln: { len: 2.2, step(s) { s.arms = 'pet'; s.look = { mood: 'happy' }; s.every(0.32, () => s.heart()); } },
  leckerli: { len: 3.2, step(s) {
    s.arms = s.t < 0.5 ? 'wave' : ''; s.look = s.t < 0.75 ? { pose: 'side', dir: s.side } : s.t < 2.5 ? { pose: 'eat', dir: s.side } : { mood: 'happy' }; if (s.t > 2.5) s.every(0.25, () => s.heart()); s.once('mampf', 0.8, () => s.sound('futter')); s.once('satt', 2.5, () => s.sound('froh'));
  }, draw(s, g) { const k = clamp((s.t - 0.2) / 0.55), n = clamp(1 - (s.t - 0.9) / 1.4); if (s.t < 0.2 || n <= 0) return; const x = s.side * (42 - 26 * k), y = -34 * (1 - k) - arc(k, 34) - 5; g.save(); g.translate(x, y); g.rotate(k * 6.3); prop(g, 'leckerli', 0.72 * Math.max(0.45, n)); g.restore(); } },
  feder: { len: 14, free: true, step(s, dt, k, w) {
    const h = w.hero, c = s.cat, l = (s.lure ??= { x: c.x + 40, y: c.y + 20, gx: c.x + 40, gy: c.y + 20, idle: 0 }); s.count ??= 0; s.arms = 'pet'; s.side = l.x < h.x ? 1 : -1;
    // Ohne Finger wandert die Feder von allein
    if ((l.idle += dt) > 1.6) { l.idle = 0.7; const a = Math.random() * 6.3; l.gx = h.x + Math.cos(a) * 95; l.gy = h.y + 20 + Math.sin(a) * 60; }
    const gx = l.gx - h.x, gy = (l.gy - h.y) * 1.2, d = Math.hypot(gx, gy), m = Math.min(1, 150 / (d || 1)); l.x += (h.x + gx * m - l.x) * Math.min(1, dt * 7); l.y += (h.y + (gy * m) / 1.2 - l.y) * Math.min(1, dt * 7);
    if (s.leap !== undefined) { s.leap += dt / 0.42; const q = clamp(s.leap); c.x = s.from[0] + (s.to[0] - s.from[0]) * q; c.y = s.from[1] + (s.to[1] - s.from[1]) * q; s.look = { walk: true, air: true, dir: s.to[0] < s.from[0] ? -2 : 2, lift: arc(q, 34) }; if (q >= 1) { if (Math.hypot(l.x - c.x, l.y - c.y) < 36) { s.count++; s.sound('hit'); s.heart(3); l.gx = h.x + (l.x < h.x ? 105 : -105); l.gy = h.y + 10 + Math.random() * 50; l.idle = 0; } s.leap = undefined; s.rest = 0.35; } return; }
    if ((s.rest = (s.rest ?? 0.4) - dt) > 0) { s.look = { pose: 'side', dir: l.x < c.x ? -1 : 1 }; return; }
    const dx = l.x - c.x, dy = l.y - c.y, r = Math.hypot(dx, dy); if (r < 58) { s.leap = 0; s.from = [c.x, c.y]; s.to = [l.x, l.y]; return; } w.walk(c, dx / r, dy / r, 165, dt); s.look = { walk: true };
  }, over(s, g, t, w) { if (!s.lure) return; const h = w.hero, l = s.lure, x = l.x - s.cat.x, y = l.y - s.cat.y - 26 + Math.sin(t * 9) * 5, hx = h.x - s.cat.x - s.side * 21, hy = h.y - s.cat.y - 36, tx = hx - s.side * 34, ty = hy - 40; shadow(g, x, l.y - s.cat.y, 9, 0.2); g.lineCap = 'round'; g.strokeStyle = '#5a3a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = '#c98a4a'; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = 'rgba(70,48,60,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + x) / 2, Math.max(ty, y) + 6, x, y - 14); g.stroke(); g.save(); g.translate(x, y); g.rotate(Math.sin(t * 7) * 0.4); prop(g, 'feder', 0.8); g.restore(); } },
  trick: { len: 2.6, step(s) {
    const q = s.t, n = s.trick.name; s.arms = q < 0.5 ? 'wave' : q > s.len - 0.7 ? 'cheer' : ''; if (q < 0.4) { s.look = { pose: 'side', dir: s.side }; return; }
    s.once('name', 0.4, () => s.label(`${n}!`)); if (q > s.len - 0.7) { s.look = { mood: 'happy' }; s.once('ende', 0, () => { s.heart(4); s.sound('reveal3'); }); return; }
    s.look = n === 'Pfötchen' ? { pose: q % 0.7 < 0.35 ? 'swipe' : 'swipe2', dir: s.side } : n === 'Tänzchen' ? { pose: 'dance' } : n === 'Reifensprung' ? { walk: true, air: true, dir: s.side * 2, lift: arc((q - 0.4) / 1.1, 46), dx: s.side * (ease(clamp((q - 0.4) / 1.1)) * 60 - 30) } : { pose: 'act' };
  }, over(s, g) { if (s.trick.name !== 'Reifensprung' || s.t > 1.75) return; g.save(); g.translate(0, -62); g.scale(0.45, 1.25); prop(g, 'ring', 1); g.restore(); } },
  karton: { len: 5.4, step(s) { const q = (s.t - 0.6) / 0.55; s.look = s.t < 0.6 ? { pose: 'side', dir: 1 } : q < 1 ? { walk: true, air: true, lift: arc(q, 46) + 8 * q, dx: 0 } : { in: -27, lift: 8 + Math.sin(s.t * 2.4) * 3 - (s.t % 2.2 > 1.6 ? 22 : 0), mood: s.t > 3.6 ? 'happy' : '' }; s.once('plumps', 1.15, () => { s.sound('place'); s.puff('#d2a068'); }); s.once('herz', 3.7, () => s.heart(4)); },
    back(s, g) { const k = clamp(s.t / 0.35); g.save(); g.translate(0, -90 * (1 - k) ** 2); prop(g, 'karton', 1.12); g.restore(); } },
  falter: { len: 6, step(s) { const q = s.t % 1.5; s.look = s.t > 4.4 ? { mood: 'happy' } : q < 0.5 ? { walk: true, air: true, dir: Math.floor(s.t / 1.5) % 2 ? -2 : 2, lift: arc(q / 0.5, 44) } : { pose: 'side', dir: Math.floor(s.t / 1.5) % 2 ? 1 : -1 }; s.once('herz', 4.6, () => s.heart(4)); },
    over(s, g, t) { for (const [i, o] of [[0, 0], [1, 2.4], [2, 4.4]]) { const sit = i === 0 ? ease(clamp((s.t - 3.9) / 0.6)) : 0, a = s.t * (1.9 + i * 0.35) + o, up = clamp((s.t - 5.2) / 0.8) * 60, x = Math.cos(a) * (46 + i * 12) * (1 - sit), y = (-84 + Math.sin(a * 1.7) * 22) * (1 - sit) - 74 * sit - up; g.save(); g.translate(x, y); g.scale(Math.max(0.2, Math.abs(Math.sin(t * (sit ? 3 : 13) + i))) * 0.6, 0.6); prop(g, 'falter', 1); g.restore(); } } },
  blasen: { len: 7, step(s, dt) { s.arms = s.t < 3.6 ? 'pet' : ''; s.items ??= []; if (s.t < 3.8) s.every(0.2, () => s.items.push({ x: s.side * 30, y: -48, vx: -s.side * (16 + Math.random() * 46), vy: -8 - Math.random() * 20, r: 0.45 + Math.random() * 0.8, o: Math.random() * 6 }));
    for (const b of s.items) { b.x += b.vx * dt; b.y += (b.vy + Math.sin(s.t * 3 + b.o) * 9) * dt; b.vx *= 1 - dt * 0.35; b.age = (b.age ?? 0) + dt; if (b.age > 4) b.gone = true; }
    const near = s.items.find((b) => !b.gone && b.age > 0.4 && Math.abs(b.x) < 26 && b.y > -96), q = s.t - (s.hop ?? -9); if (near && q > 0.8) { s.hop = s.t; near.gone = true; s.pops++; s.sound('tap'); s.star(near.x, near.y); } s.look = q < 0.45 ? { pose: 'jump', walk: true, air: true, dir: -2 * s.side, lift: arc(q / 0.45, 34) } : { pose: 'side', dir: s.side, mood: s.t > 5.4 ? 'happy' : '' }; s.items = s.items.filter((b) => !b.gone); s.once('herz', 5.5, () => s.heart(4)); },
    over(s, g) { for (const b of s.items ?? []) { g.save(); g.translate(b.x, b.y); prop(g, 'blase', b.r); g.restore(); } },
    tap(s, x, y) { const b = s.items?.find((q) => Math.hypot(q.x - x, q.y - y) < 12 * q.r + 14); if (!b) return false; b.gone = true; s.items = s.items.filter((q) => q !== b); s.star(b.x, b.y); s.sound('hit'); return true; } },
  laub: { len: 5.6, step(s) { const q = (s.t - 0.9) / 0.55; s.look = s.t < 0.9 ? { pose: 'act' } : q < 1 ? { walk: true, air: true, lift: arc(q, 60) } : s.t < 1.9 ? { hide: true } : { in: -20, lift: -18 * (1 - ease(clamp((s.t - 1.9) / 0.5))) - 4, mood: s.t > 3 ? 'happy' : '' }; s.once('wusch', 1.45, () => { s.sound('jump'); s.burst(26); }); s.once('herz', 3.1, () => s.heart(4)); },
    back(s, g) { const k = ease(clamp(s.t / 0.4)); g.save(); g.scale(k, k); prop(g, 'laub', s.t > 1.45 && s.t < 1.65 ? 1.12 : 1); g.restore(); }, draw(s, g) { if (s.t > 2.2) { g.save(); g.translate(-9, -62 + Math.sin(s.t * 3) * 1.5); g.rotate(-0.3); prop(g, 'blatt', 0.8); g.restore(); } } },
  schneeball: { len: 5, step(s) { const n = Math.floor(s.t / 1.35), q = s.t - n * 1.35; s.arms = q < 0.45 && n < 3 ? 'wave' : ''; if (n > 2) { s.arms = 'cheer'; s.look = { mood: 'happy' }; s.once('herz', 0, () => s.heart(4)); return; } s.look = q > 0.45 && q < 0.95 && n < 2 ? { walk: true, air: true, dir: s.side * 2, lift: arc((q - 0.45) / 0.5, 42) } : q > 0.8 && n === 2 ? { mood: 'cross', white: true } : { pose: 'side', dir: s.side }; if (q > 0.7) s.once(`treffer${n}`, 0, () => { s.sound('place'); s.puff('#ffffff', n < 2 ? -78 : -58); }); },
    over(s, g) { const n = Math.floor(s.t / 1.35), q = (s.t - n * 1.35 - 0.15) / 0.55; if (n < 3 && q > 0 && q < 1) { g.save(); g.translate(s.side * 46 * (1 - q), -46 - arc(q, 30) - (n < 2 ? 26 : 8) * q); prop(g, 'schneeball', 0.8); g.restore(); } } },
  schneekatze: { len: 4.4, step(s, dt, k, w) { s.arms = s.t < 3 ? 'pet' : 'cheer'; s.look = s.t < 3 ? { pose: s.t % 0.7 < 0.35 ? 'swipe' : 'swipe2', dir: 1 } : { mood: 'happy' }; if (s.t < 3) s.every(0.35, () => { s.puff('#ffffff', -10, 52); s.sound('place'); }); s.once('fertig', 3, () => { w.leave('schneekatze', s.cat.x + 52, s.cat.y + 2); s.sound('reveal3'); s.heart(4); }); },
    back(s, g) { if (s.t < 3) { const k = 0.25 + 0.75 * clamp(s.t / 2.9); g.save(); g.translate(52, 2); shadow(g, 0, 0, 24 * k); g.scale(k, k * (0.96 + Math.sin(s.t * 9) * 0.04)); prop(g, 'schneekatze', 0.78); g.restore(); } } },
  geschenk: { len: 5.4, step(s) { s.look = s.t < 0.9 ? { pose: 'side', dir: 1 } : s.t < 2 ? { pose: s.t % 0.3 < 0.15 ? 'swipe' : 'swipe2', dir: 1 } : s.t < 2.6 ? { walk: true, air: true, lift: arc((s.t - 2) / 0.6, 52), dx: 44 * clamp((s.t - 2) / 0.6) } : { in: -30, dx: 44, lift: 12, mood: 'happy' }; s.arms = s.t > 2.6 ? 'cheer' : ''; s.once('auf', 2, () => { s.sound('reveal4'); s.gift = true; for (let i = 0; i < 9; i++) s.star(44, -34, true); }); s.once('herz', 3, () => s.heart(4)); },
    back(s, g) { const k = clamp(s.t / 0.4), w = s.t > 0.9 && s.t < 2 ? Math.sin(s.t * 40) * 1.6 : 0; g.save(); g.translate(44 + w, -110 * (1 - k) ** 2); shadow(g, 0, 0, 24); prop(g, s.t < 2 ? 'geschenk' : 'geschenkauf', 1); g.restore(); } },
  geist: { len: 6, step(s) { s.look = s.t < 1 ? { pose: 'side', dir: 1 } : s.t < 1.5 ? { walk: true, air: true, dir: 2, lift: arc((s.t - 1) / 0.5, 40) } : s.t < 2.8 ? { mood: 'cross' } : s.t < 4.4 ? { pose: 'eat', dir: 1 } : { mood: 'happy' }; s.arms = s.t > 4.4 ? 'cheer' : ''; s.once('buh', 1, () => { s.sound('bad'); s.label('Buh!'); }); s.once('herz', 4.5, () => s.heart(4)); },
    over(s, g, t) { const a = clamp(s.t / 0.8) * clamp((5.8 - s.t) / 0.8); g.save(); g.globalAlpha = a * 0.92; g.translate(62 + Math.sin(t * 1.6) * 6, -22 + Math.sin(t * 2.6) * 6); prop(g, 'geist', s.t > 1 && s.t < 1.5 ? 1.2 : 1); g.restore(); const k = clamp((s.t - 2) / 0.7); if (s.t > 2 && s.t < 4.2) { g.save(); g.translate(56 - 38 * k, -44 + 38 * k - arc(k, 20)); g.rotate(k * 6.3); prop(g, 'bonbon', 0.55 * (s.t > 3 ? clamp((4.2 - s.t) / 1.2) : 1)); g.restore(); } } },
  /* Die Katze läuft voraus zu einem versteckten Fund. Die Figur bleibt dabei frei. */
  suchen: { len: 40, free: true, roam: true, step(s, dt, k, w) {
    const c = s.cat, h = w.hero; s.goal ??= w.hiddenSpot(c); const dx = s.goal[0] - c.x, dy = s.goal[1] - c.y, d = Math.hypot(dx, dy), far = Math.hypot(h.x - c.x, h.y - c.y);
    if (s.dig === undefined && d < 10) s.dig = 0;
    if (s.dig !== undefined) { if (far > 130) { s.look = { pose: 'side', dir: h.x < c.x ? -1 : 1 }; return; } s.dig += dt; s.look = s.dig < 1.7 ? { pose: s.dig % 0.36 < 0.18 ? 'swipe' : 'swipe2', dir: 1 } : { mood: 'happy' }; if (s.dig < 1.7) s.every(0.22, () => s.puff(w.th.snow ? '#ffffff' : '#a9794f', -6, 26)); s.once('fund', 0, () => {}); if (s.dig > 1.7 && !s.found) { s.found = 10 + Math.floor(Math.random() * 4) * 5; s.sound('coin'); s.label(`+${s.found} Pawli`); s.heart(3); } if (s.dig > 2.8) s.t = s.len; return; }
    if (far > 170) { s.look = { pose: 'side', dir: h.x < c.x ? -1 : 1 }; if (s.t - (s.called ?? -9) > 2.5) { s.called = s.t; s.label('Miau!'); s.sound('meow'); } return; }
    const v = w.walk(c, dx / d, dy / d, 128, dt); s.stuck = v < 40 * dt ? (s.stuck ?? 0) + dt : 0; if (s.stuck > 0.6) { s.stuck = 0; s.goal = w.hiddenSpot(c); } s.look = { walk: true };
  }, over(s, g, t) { if (s.dig !== undefined || !s.goal) return; g.save(); g.translate(0, -78 + Math.sin(t * 5) * 3); prop(g, 'lupe', 0.55); g.restore(); } },
};

/** Eine laufende Interaktion. go: Figur läuft erst zur Katze, do: Szene läuft */
export class Scene {
  constructor(world, kind, cat, { trick = null, sound = () => {}, seated = false } = {}) {
    Object.assign(this, { world, kind, cat, trick, def: SCENES[kind], t: 0, go: 0, look: {}, arms: '', bits: [], done: false, sound: (n) => sound(n, cat.id), pops: 0, marks: new Set(), clock: 0 });
    this.len = trick?.len ?? this.def.len; this.phase = this.def.roam || seated ? 'do' : 'go'; if (seated) { this.side = -1; cat.rest = ''; return; }
    if (cat.spot && kind !== 'streicheln') { cat.y += 34; cat.spot = null; } cat.goal = null; cat.rest = ''; cat.moving = false;
    const h = world.hero, D = 46, ok = (s) => world.isFree(cat.x + s * D, cat.y + 6, 10), near = h.x < cat.x ? -1 : 1; this.side = kind === 'schneekatze' || kind === 'geschenk' || kind === 'geist' ? -1 : ok(near) ? near : -near;
    this.stand = [cat.x + this.side * D, cat.y + 6];
  }
  heart(n = 1) { for (let i = 0; i < n; i++) this.world.pops.push({ x: this.cat.x + (this.look.dx ?? 0) - 18 + Math.random() * 36, y: this.cat.y - 58 - (this.cat.spot?.[2] ?? 0), t: -i * 0.12, kind: 'heart' }); }
  label(text) { this.world.pops.push({ x: this.cat.x, y: this.cat.y - 70, t: 0, kind: 'text', text }); }
  every(d, fn) { if (this.t >= this.clock) { this.clock = this.t + d; fn(); } }
  once(key, at, fn) { if (this.t < at || this.marks.has(key)) return; this.marks.add(key); fn(); }
  puff(c, y = -8, x = 0) { for (let i = 0; i < 7; i++) { const a = Math.random() * 6.3; this.bits.push({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 24 - 18, t: 0, len: 0.5, c, r: 3 + Math.random() * 3 }); } }
  star(x, y, wide) { for (let i = 0; i < (wide ? 2 : 4); i++) { const a = Math.random() * 6.3, v = wide ? 90 : 46; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (wide ? 40 : 0), t: 0, len: 0.7, star: 1, r: 5 }); } }
  burst(n) { for (let i = 0; i < n; i++) { const a = -Math.random() * 3.14, v = 60 + Math.random() * 110; this.bits.push({ x: Math.cos(a) * 20, y: -18, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, len: 1.4, leaf: 1, o: Math.random() * 6 }); } }
  update(dt) {
    const w = this.world, h = w.hero;
    if (this.phase === 'go') {
      this.look = { pose: 'side', dir: h.x < this.cat.x ? -1 : 1 }; w.target = [...this.stand]; this.go += dt;
      if (Math.hypot(h.x - this.stand[0], h.y - this.stand[1]) < 8 || this.go > 2.6) { this.phase = 'do'; w.target = null; }
      return;
    }
    this.t += dt; this.def.step(this, dt, clamp(this.t / this.len), w);
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.leaf ? 90 : 120) * dt; if (b.leaf) b.vx *= 1 - dt * 1.4; } this.bits = this.bits.filter((b) => b.t < b.len);
    if (this.t >= this.len) this.done = true;
  }
  /** Tippen oder Ziehen auf der Wiese während der Szene. true, wenn die Szene es verbraucht */
  pointer(x, y, down) { if (this.phase !== 'do') return false; if (this.lure) { Object.assign(this.lure, { gx: x, gy: y + 26, idle: 0 }); return true; } return down && !!this.def.tap?.(this, x - this.cat.x, y - this.cat.y); }
  back(g, t) { if (this.phase === 'do') this.def.back?.(this, g, t); }
  front(g, t) {
    if (this.phase !== 'do') return; this.def.draw?.(this, g, t); this.def.over?.(this, g, t, this.world);
    for (const b of this.bits) { g.globalAlpha = 1 - (b.t / b.len) ** 2; if (b.leaf) { g.save(); g.translate(b.x, b.y); g.rotate(b.o + b.t * 5); prop(g, 'blatt', 0.7); g.restore(); } else if (b.star) blob(g, starPath(b.x, b.y, b.r), '#ffe58a', 1.2); else dot(g, b.x, b.y, b.r, b.r * 0.85, b.c); } g.globalAlpha = 1;
  }
}
/** Wunschblase über der Begleiterkatze */
export function wishBubble(g, kind, t) { bubble(g, 0, 0, 44, 40, '#fffaf0'); g.save(); g.translate(0, -20); const s = { karton: 0.42, geschenk: 0.42, schneekatze: 0.32, laub: 0.3 }[kind]; g.rotate(Math.sin(t * 4) * 0.08); if (s) g.translate(0, 12); prop(g, ACTIONS[kind].icon, s ?? 0.62); g.restore(); }

export { above };
