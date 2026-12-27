// Interaktionen mit den Katzen auf der Wiese. Jede Szene steuert Katze und Figur, bis sie vorbei ist.
// Neue Interaktion: Eintrag in ACTIONS, Szene in SCENES und bei Bedarf eine Jahreszeit in SEASON.

import { GLANZ } from './data.js';
import { GLUT, bloom, glow } from './feuerwerk.js';
import { CAROL } from './sound.js';
import { drawCat, drawCatWalk, prop, shadow } from './sprites.js';
import { blob, bubble, dot, starPath } from './draw/pen.js';

// icon: Bild in assets/welt, love: Freundschaft, buddy: nur mit der Begleiterkatze
export const ACTIONS = {
  streicheln: { name: 'Streicheln', icon: 'hand', love: 1 }, leckerli: { name: 'Leckerli', icon: 'leckerli', love: 2 }, feder: { name: 'Federspiel', icon: 'feder', love: 3 },
  trick: { name: 'Trick', icon: 'ring', love: 2, buddy: true }, huckepack: { name: 'Huckepack', icon: 'huckepack', love: 1, buddy: true }, suchen: { name: 'Suchen', icon: 'lupe', love: 1, buddy: true },
  karton: { name: 'Karton', icon: 'karton', love: 2 }, falter: { name: 'Falter', icon: 'falter', love: 2 }, blasen: { name: 'Blasen', icon: 'blase', love: 2 }, laub: { name: 'Laubhaufen', icon: 'laub', love: 2 },
  schneeball: { name: 'Schneeball', icon: 'schneeball', love: 2 }, schneekatze: { name: 'Bauen', icon: 'schneekatze', love: 2 }, geschenk: { name: 'Geschenk', icon: 'geschenk', love: 2 }, geist: { name: 'Süßes!', icon: 'bonbon', love: 2 },
  naschen: { name: 'Naschen', icon: 'dango', love: 6 }, // nur am Süßigkeitenstand
  extra: { name: 'Fähigkeit', icon: 'stern', love: 4 }, // je Veli verschieden, siehe STAR_ACTS
  ...Object.fromEntries(Object.entries(GLANZ).map(([k, v]) => [k, { name: v.name, icon: v.icon, love: 3, glanz: true }])), // Glanz-Tricks, nur wenn das Veli sie gelernt hat
};
// Eigene Fähigkeit jedes Veli mit 5 Sternen, die Szenen dazu stehen in STAR_SCENES
export const STAR_ACTS = {
  stella: { name: 'Sternenregen', icon: 'stern', text: 'Ruft die Nacht herbei und lässt für euch Sternschnuppen fallen.' },
  frostine: { name: 'Eisblumen', icon: 'eisblume', text: 'Haucht einmal über den Boden, und rundherum wachsen Eisblumen.' },
  santa: { name: 'Bescherung', icon: 'geschenk', text: 'Ein tiefes „Ho-Ho-Ho“, und schon regnet es Geschenke.' },
  sakura: { name: 'Blütenwirbel', icon: 'bluete', text: 'Schwebt in einem Wirbel aus Kirschblüten in die Höhe.' },
  homura: { name: 'Glut im Schnee', icon: 'glut', text: 'Ruft kreisende Flammen herbei, die sich am Himmel zu einem Schaf aus Funken vereinen.' },
  sol: { name: 'Sonnenbad', icon: 'sonne', text: 'Lässt die Sonne aufgehen, damit ihr zusammen dösen könnt.' },
  ahorna: { name: 'Blättertanz', icon: 'blatt', text: 'Tanzt mit dem Herbstwind und schenkt dir das schönste Blatt.' },
  miauzula: { name: 'Nachtflug', icon: 'fledermaus', text: 'Zerfällt in Fledermäuse, dreht eine Runde um dich und verbeugt sich.' },
};
export const actName = (kind, id) => (kind === 'extra' ? STAR_ACTS[id] : ACTIONS[kind]).name;
export const SEASON = { alltag: ['karton'], fruehling: ['falter'], sommer: ['blasen'], herbst: ['laub'], winter: ['schneeball', 'schneekatze'], weihnachten: ['geschenk', 'schneeball', 'schneekatze'], neujahr: ['schneeball', 'schneekatze'], halloween: ['geist', 'laub'] };
/** cat: Veli aus CATS. Wer eine eigene Fähigkeit hat, zeigt sie zuerst, danach kommen gelernte Glanz-Tricks (glanz) */
export const actionsFor = (theme, buddy, cat, glanz = []) => [...(STAR_ACTS[cat?.id] ? ['extra'] : []), ...glanz, ...Object.keys(ACTIONS).filter((k) => ['streicheln', 'leckerli', 'feder'].includes(k) || (buddy && ACTIONS[k].buddy)), ...SEASON[theme]];
// Tricks der Begleiterkatze, freigeschaltet mit Herzen. Der letzte ist die Lieblingsbewegung ihres Typs.
const SPECIAL = { klassik: 'Katzenwäsche', chonk: 'Rolle', longboi: 'Riesenstreck', floof: 'Schweifwedeln', smol: 'Hüpfer', zoomie: 'Powackler', eule: 'Kopfkreisel', spatz: 'Flügelschlag', schaf: 'Wollschüttler' };
export const tricksFor = (cat) => [{ name: 'Pfötchen', need: 0, len: 2 }, { name: 'Tänzchen', need: 1, len: 2.6 }, { name: 'Reifensprung', need: 2, len: 2.2 }, { name: SPECIAL[cat.type], need: 3, len: 3 }];

const ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), arc = (k, h) => Math.sin(clamp(k) * Math.PI) * h;
/** Katze nur oberhalb einer Kante zeigen, damit sie in Karton oder Laub steckt */
const above = (g, y, fn) => { g.save(); g.beginPath(); g.rect(-90, y - 160, 180, 160); g.clip(); fn(); g.restore(); };

/** Länge der Glöckchen-Melodie samt letztem Klang */
const LIED = CAROL.takte * 6 * CAROL.achtel + 1;
const TAU = Math.PI * 2, rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; // feste Zufallswerte je Teilchen
const piece = (g, n, x, y, s, a = 0, rot = 0) => { if (a <= 0 || s <= 0) return; g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, y); g.rotate(rot); prop(g, n, s); g.restore(); };
const beam = (g, x, y, r, c, a) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
/** Glühen und Glitzern hinter einem besonderen Geschenk, gezeichnet um seinen Fußpunkt */
export function shine(g, t, a = 1) {
  beam(g, 0, -24, 62 + Math.sin(t * 2.6) * 6, 'rgba(255,214,110,.85)', a); g.save(); g.translate(0, -24); g.globalCompositeOperation = 'lighter'; g.rotate(t * 0.35); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.globalAlpha = a * (i % 2 ? 0.16 : 0.28); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-9, -58); g.lineTo(9, -58); g.lineTo(3, 0); g.fill(); } g.restore();
}
/** Funkelnde Sterne davor */
export function glitter(g, t) { for (let i = 0; i < 7; i++) { const u = (t * 0.55 + rnd(i)) % 1; g.globalAlpha = Math.sin(u * Math.PI); blob(g, starPath((rnd(i, 2) - 0.5) * 66, -6 - rnd(i, 3) * 52 - u * 10, 2.5 + 3.5 * Math.sin(u * Math.PI), 4, 0.3), '#fff6cf', 0); } g.globalAlpha = 1; }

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
  /* Süßes teilen: Die Figur reicht etwas hinüber, dann essen beide. fest: Laufen bricht die Szene nicht ab */
  naschen: { len: 6.4, fest: true, step(s) {
    const t = s.t; s.arms = t < 1.5 ? 'pet' : t > 4.9 ? 'cheer' : ''; s.look = t < 1.5 ? { pose: 'side', dir: s.side } : t < 4.6 ? { pose: 'eat', dir: s.side } : { mood: 'happy' };
    s.once('da', 0.2, () => s.sound('plopp')); s.once('gib', 1.45, () => { s.sound('place'); s.star(s.side * 12, -26); }); for (const q of [1.8, 2.8, 3.8]) s.once(`happ${q}`, q, () => s.sound('futter')); if (t > 1.7 && t < 4.6) s.every(0.3, () => { s.puff('#f3d9a6', -18, s.side * 16); s.bits.splice(0, s.bits.length - 5); });
    s.once('satt', 4.7, () => { s.sound('froh'); s.label('Lecker!'); s.heart(6); });
  }, over(s, g, t) {
    if (s.t > 4.7) return; const n = s.trick.food, bite = 1 - 0.27 * Math.floor(clamp((s.t - 1.7) / 3) * 3), k = ease(clamp((s.t - 0.6) / 0.85)), pop = ease(clamp(s.t / 0.3)), eat = (x, y, z) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(-30, -34 + 60 * (1 - bite), 60, 90); g.clip(); prop(g, n, z); g.restore(); };
    eat(s.side * (30 - 16 * k), -40 + 22 * k - arc(k, 16), 0.56 * pop); eat(s.side * 40, -54 + (s.t > 1.7 ? Math.sin(t * 9) * 1.6 : 0), 0.56 * pop);
  } },
  /* Glanz-Tricks */
  oiiai: { len: 3.6, step(s) {
    const k = clamp((s.t - 0.7) / 1.5); s.arms = s.t > 2.3 ? 'cheer' : ''; s.once('glanz', 0.1, () => { s.star(-20, -60); s.star(20, -50); });
    if (s.t < 0.5) s.look = { mood: '' }; else if (s.t < 0.7) s.look = { walk: true, dir: 0 }; else if (k < 1) { const n = Math.floor(ease(k) * 16) % 8; s.look = { walk: true, dir: n > 4 ? n - 8 : n, lift: arc(k, 58) }; } else s.look = s.t < 2.4 ? { walk: true, dir: 0 } : { mood: 'happy' };
    s.once('dreh', 0.7, () => { s.sound('oiiai'); s.label('O-I-I-A-I!'); }); s.once('land', 2.2, () => { s.sound('place'); s.puff('#fff3c4', -4); }); s.once('herz', 2.5, () => s.heart(4));
  }, over(s, g) { const k = clamp((s.t - 0.7) / 1.5), a = Math.sin(k * Math.PI) * 0.7; if (a <= 0) return; g.save(); g.translate(0, -30 - arc(k, 58)); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const r = -ease(k) * 12.6 + i * 2.1; g.globalAlpha = a; g.strokeStyle = ['#ffe08a', '#fffaf0', '#f7a8c8'][i]; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, i * 8 - 8, 40 + i * 4, 11, 0, r, r + 1.3); g.stroke(); } g.restore(); } },
  peace: { len: 6.4, step(s) {
    const t = s.t, gone = 1.5 + 1.3, back = gone + 2; s.arms = t > back + 0.3 ? 'cheer' : ''; s.once('glanz', 0.1, () => s.star(20, -56));
    s.look = t < 0.5 ? { mood: '' } : t < gone ? { pose: 'peace', alpha: 1 - clamp((t - 1.5) / 1.3) } : t < back ? { hide: true } : { pose: 'peace2' };
    s.once('zeichen', 0.5, () => { s.sound('tick2'); s.label('Peace!'); }); s.once('weg', 1.5, () => s.sound('aufloesen')); if (t > 1.5 && t < gone) s.every(0.05, () => s.bits.push({ x: Math.random() * 50 - 25, y: -Math.random() * 56, vx: Math.random() * 24 + 6, vy: -46 - Math.random() * 40, t: 0, len: 0.9, c: ['#ffffff', '#e4dcf2', '#ffe9b0'][Math.floor(Math.random() * 3)], r: 1.6 + Math.random() * 2.4 }));
    s.once('da', back, () => { s.sound('plopp'); s.star(-24, -50); s.star(24, -50); }); s.once('herz', back + 0.5, () => s.heart(4));
  } },
  time: { len: 5.6, step(s) {
    const t = s.t, tap = t > 1.5 && t < 4 && (t - 1.5) % 0.5 < 0.22; s.arms = t > 4.7 ? 'cheer' : ''; s.once('glanz', 0.1, () => s.star(-30, -44));
    s.look = t < 0.6 || t > 4.6 ? { mood: t > 4.6 ? 'happy' : '' } : { pose: t < 1.2 || t > 4.2 ? 'uhr' : tap ? 'uhr3' : 'uhr2' };
    s.once('raus', 0.6, () => s.sound('kette')); for (let i = 0; i < 5; i++) s.once(`tick${i}`, 1.5 + i * 0.5, () => s.sound('uhrtick')); s.once('text', 1.6, () => s.label('Es ist Zeit!')); s.once('rein', 4.6, () => s.sound('kette')); s.once('herz', 4.8, () => s.heart(4));
  } },
  // quiet: Die Musik der Wiese schweigt, bis die Szene vorbei ist
  snow: { len: 6.8, quiet: true, tint: 'rgba(16,20,58,.56)', step(s) {
    s.look = s.t < 0.7 ? { pose: 'side', dir: s.side ?? 1 } : s.t < 5.6 ? { mood: s.t % 2.4 < 1.5 ? 'happy' : '' } : { mood: 'happy' }; s.arms = s.t > 1.2 && s.t < 2.6 ? 'cheer' : ''; s.once('schnee', 0.5, () => { s.sound('schneezeit'); s.star(-18, -62); s.star(18, -62); }); s.once('herz', 5.5, () => s.heart(4));
  }, sky(s, g) {
    beam(g, 0, -40, 120, 'rgba(190,215,255,.5)', s.fade * 0.6);
    for (let i = 0; i < 90; i++) { const z = 0.4 + rnd(i, 3) * 0.6, v = 62 + z * 62, y = -520 + (((s.t - 0.3) * v + rnd(i, 2) * 860) % 860), x = (rnd(i) - 0.5) * 520 + Math.sin(s.t * (0.8 + rnd(i, 4)) + i) * 14 * z, a = s.fade * clamp((s.t - 0.3) * 1.2 - rnd(i, 5) * 0.8) * (0.55 + z * 0.45); if (a <= 0) continue; g.globalAlpha = a; if (i % 4) dot(g, x, y, 1.6 + z * 2.6, 1.6 + z * 2.6, '#ffffff'); else { g.save(); g.translate(x, y); g.rotate(s.t * (rnd(i, 6) - 0.5) * 2 + i); blob(g, starPath(0, 0, 4 + z * 4.5, 6, 0.3), '#f2f8ff', 0); g.restore(); } } g.globalAlpha = 1;
  } },
  glocke: { len: LIED + 4.6, quiet: true, step(s, dt, k, w) {
    const t = s.t, play = t > 0.8 && t < 0.8 + LIED, da = 0.8 + LIED + 0.5, auf = da + 1.5, schlag = CAROL.achtel * 6; s.arms = play ? '' : t > auf ? 'cheer' : '';
    s.look = t < 0.5 ? { mood: '' } : t < 0.8 ? { pose: 'swipe2', dir: 1 } : play ? { pose: ((t - 0.8) / schlag) % 1 < 0.34 ? 'swipe' : 'swipe2', dir: 1 } : t < da ? { mood: 'happy' } : t < auf - 0.7 ? { pose: 'side', dir: 1 } : t < auf ? { pose: t % 0.3 < 0.15 ? 'swipe' : 'swipe2', dir: 1 } : { mood: 'happy' };
    s.once('raus', 0.45, () => { s.sound('kette'); s.star(24, -40); }); s.once('lied', 0.8, () => s.sound('carol')); if (play) s.every(schlag / 2, () => s.bits.push({ x: 24, y: -44, vx: 14 + Math.random() * 34, vy: -58 - Math.random() * 26, t: 0, len: 1, star: 1, r: 4.5 }));
    s.once('da', da, () => { s.sound('geschenkda'); s.star(48, -30); s.star(56, -14); }); s.once('auf', auf, () => { s.sound('reveal4'); for (let i = 0; i < 9; i++) s.star(48, -34, true); });
    s.once('pawli', auf + 0.35, () => { s.sound('place'); w?.toss(s.cat.x + 48, s.cat.y + 2); s.heart(4); });
  }, back(s, g, t) { const da = 0.8 + LIED + 0.5, q = (s.t - da) / 0.45; if (q < 0) return; const k = clamp(q), o = clamp((s.def.len - s.t) / 0.4), auf = s.t > da + 1.5, w = !auf && s.t > da + 0.8 ? Math.sin(s.t * 40) * 1.6 : 0; g.save(); g.globalAlpha = o; g.translate(48 + w, 2); g.scale(k + arc(k, 0.3), k + arc(k, 0.3)); shine(g, t, o); shadow(g, 0, 0, 24); prop(g, auf ? 'geschenkauf' : 'geschenk', 0.9); g.restore(); },
  over(s, g) { if (s.t < 0.5 || s.t > 0.8 + LIED + 0.25) return; const u = ((s.t - 0.8) / (CAROL.achtel * 6)) % 1, hoch = s.look.pose === 'swipe'; piece(g, 'glocke', hoch ? 25 : 23, hoch ? -36 : -28, 0.5 * clamp((s.t - 0.5) / 0.2), 1, s.t > 0.8 ? Math.sin(u * TAU * 2) * 0.42 : 0); } },
  /* Die Katze läuft voraus zu einem versteckten Fund. Die Figur bleibt dabei frei. */
  suchen: { len: 40, free: true, roam: true, step(s, dt, k, w) {
    const c = s.cat, h = w.hero; s.goal ??= w.hiddenSpot(c); const dx = s.goal[0] - c.x, dy = s.goal[1] - c.y, d = Math.hypot(dx, dy), far = Math.hypot(h.x - c.x, h.y - c.y);
    if (s.dig === undefined && d < 10) s.dig = 0;
    if (s.dig !== undefined) { if (far > 130) { s.look = { pose: 'side', dir: h.x < c.x ? -1 : 1 }; return; } s.dig += dt; s.look = s.dig < 1.7 ? { pose: s.dig % 0.36 < 0.18 ? 'swipe' : 'swipe2', dir: 1 } : { mood: 'happy' }; if (s.dig < 1.7) s.every(0.22, () => s.puff(w.th.snow ? '#ffffff' : '#a9794f', -6, 26)); s.once('fund', 0, () => {}); if (s.dig > 1.7 && !s.found) { s.found = 10 + Math.floor(Math.random() * 4) * 5; s.sound('coin'); s.label(`+${s.found} Pawli`); s.heart(3); } if (s.dig > 2.8) s.t = s.len; return; }
    if (far > 170) { s.look = { pose: 'side', dir: h.x < c.x ? -1 : 1 }; if (s.t - (s.called ?? -9) > 2.5) { s.called = s.t; s.label(c.id === 'veluo' ? '¡Aquí!' : 'Miau!'); s.sound('meow'); } return; }
    const v = w.walk(c, dx / d, dy / d, 128, dt); s.stuck = v < 40 * dt ? (s.stuck ?? 0) + dt : 0; if (s.stuck > 0.6) { s.stuck = 0; s.goal = w.hiddenSpot(c); } s.look = { walk: true };
  }, over(s, g, t) { if (s.dig !== undefined || !s.goal) return; g.save(); g.translate(0, -78 + Math.sin(t * 5) * 3); prop(g, 'lupe', 0.55); g.restore(); } },
};

/* Fähigkeiten der Veli mit 5 Sternen. Zusätzlich zu SCENES: tint Farbe über der Wiese, sky(s, g, t) über Licht und Dämmerung */
/** Teilchen auf einer Bahn um das Veli. hinten: nur die, die gerade dahinter sind */
const ring = (n, hinten, fn) => { for (let i = 0; i < n; i++) fn(i, (d) => (Math.sin(d) < 0) === hinten); };
const wirbel = (s, g, n, name, hinten, wide, size = 1) => ring(n, hinten, (i, side) => {
  const life = 2.6, t = s.t - 0.5 - i * 0.085, k = t / life; if (t < 0 || s.t > 5.6 || k > 1.35) return; const a = t * (3.4 + rnd(i) * 1.4) + rnd(i, 2) * TAU, r = wide * (0.45 + 0.75 * Math.min(1, k)) * (0.8 + rnd(i, 3) * 0.4);
  if (side(a)) piece(g, name, Math.cos(a) * r, -k * 118 + Math.sin(a) * r * 0.3, (0.34 + rnd(i, 4) * 0.3) * size, clamp(t / 0.3) * clamp((1.35 - k) * 3), a * 1.3 + i);
});
const STAR_SCENES = {
  stella: { len: 7, tint: 'rgba(18,20,66,.62)', step(s) {
    const up = ease(clamp((s.t - 0.6) / 1)) * ease(clamp((6.3 - s.t) / 0.7)); s.look = s.t < 0.6 ? { pose: 'side', dir: s.side } : { mood: 'happy', lift: up * (26 + Math.sin(s.t * 2.4) * 4) }; s.arms = s.t > 1.6 && s.t < 6.2 ? 'cheer' : '';
    s.once('ruf', 0.5, () => s.sound('funkeln')); for (const q of [2.1, 3.4, 4.6]) s.once(`stern${q}`, q, () => s.sound('stern')); s.once('herz', 6.2, () => s.heart(5));
  }, sky(s, g, t) {
    beam(g, 0, -46 - (s.look.lift ?? 0), 84, 'rgba(255,226,130,.75)', s.fade * (0.6 + Math.sin(t * 3) * 0.12));
    for (let i = 0; i < 30; i++) { const x = (rnd(i) - 0.5) * 420, y = -120 - rnd(i, 2) * 260; g.globalAlpha = s.fade * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i))); blob(g, starPath(x, y, 1.6 + rnd(i, 3) * 2.6, 4, 0.3), '#fff3c4', 0); }
    for (let i = 0; i < 17; i++) { // Sternschnuppen: ein leuchtender Kopf mit Schweif, am Boden springt er noch einmal hoch
      const q = (s.t - 1 - i * 0.27) / 0.8; if (q < 0 || q > 1.6) continue; const ex = (rnd(i, 5) - 0.5) * 300, ey = -30 + rnd(i, 6) * 90, k = Math.min(1, q), x = ex + 190 * (1 - k), y = ey - 330 * (1 - k);
      if (q < 1) { const h = g.createLinearGradient(x, y, x + 46, y - 80); h.addColorStop(0, 'rgba(255,240,170,.95)'); h.addColorStop(1, 'rgba(160,190,255,0)'); g.globalAlpha = 1; g.strokeStyle = h; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 46, y - 80); g.stroke(); piece(g, 'stern', x, y + 5, 0.34, 1, s.t * 5 + i); } else { const e = (q - 1) / 0.6; piece(g, 'stern', x, y + 5 - arc(e, 22), 0.4 * (1 - e * 0.6), 1 - e, e * 3); beam(g, x, y, 34, 'rgba(255,226,130,.8)', 1 - e); }
    } g.globalAlpha = 1;
  } },
  frostine: { len: 6.6, tint: 'rgba(96,150,230,.24)', step(s) {
    s.look = s.t < 0.7 ? { pose: 'side', dir: -s.side } : s.t < 1.5 ? { pose: 'eat', dir: -s.side } : s.t < 4.4 ? { pose: 'dance', lift: 3 + Math.sin(s.t * 5) * 3 } : { mood: 'happy' }; s.arms = s.t > 2.6 && s.t < 5.8 ? 'cheer' : '';
    s.once('hauch', 0.8, () => { s.sound('staub'); s.puff('#eaf6ff', -30, -s.side * 24); }); for (const q of [1.3, 1.9, 2.5]) s.once(`eis${q}`, q, () => s.sound('eis')); s.once('herz', 4.6, () => s.heart(5));
  }, flowers(s, g, hinten) { ring(16, hinten, (i, side) => { const a = (i / 16) * TAU + 0.2, r = i % 2 ? 84 : 60, k = clamp((s.t - 1.2 - i * 0.11) / 0.5), o = clamp((6.4 - s.t) / 0.7); if (k > 0 && side(a)) piece(g, 'eisblume', Math.cos(a) * r, Math.sin(a) * r * 0.42 - 8 * k, (i % 2 ? 0.52 : 0.72) * (k < 1 ? k * (1 + arc(k, 0.35)) : 1), o, (1 - k) * 2 + Math.sin(s.t + i) * 0.1); }); },
    back(s, g) { this.flowers(s, g, true); }, draw(s, g) { this.flowers(s, g, false); },
    sky(s, g) { for (let i = 0; i < 34; i++) { const t = s.t - 1 - rnd(i) * 3, k = t / 2.2; if (k < 0 || k > 1) continue; const a = rnd(i, 2) * TAU + t * 1.6, r = 30 + rnd(i, 3) * 90; g.globalAlpha = Math.sin(k * Math.PI); blob(g, starPath(Math.cos(a) * r, 10 - k * 130 + Math.sin(a) * r * 0.3, 2.4 + rnd(i, 4) * 3.4, 6, 0.32), '#f2fbff', 0); } g.globalAlpha = 1; } },
  santa: { len: 7, step(s) {
    s.look = s.t < 1.9 ? { mood: 'happy', lift: Math.abs(Math.sin(s.t * 6)) * 5 } : s.t < 4.8 ? { pose: 'dance' } : { mood: 'happy' }; s.arms = s.t < 1.9 ? 'wave' : 'cheer'; s.once('ho', 0.3, () => { s.sound('hoho'); s.label('Ho-Ho-Ho!'); });
    for (let i = 0; i < 7; i++) s.once(`plumps${i}`, 1.7 + i * 0.28 + 0.5, () => { s.sound('place'); s.puff('#ffffff', this.spot(i)[1], this.spot(i)[0]); }); s.once('auf', 4.8, () => { s.sound('reveal4'); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) s.star(this.spot(i)[0], this.spot(i)[1] - 24, true); }); s.once('herz', 5.1, () => s.heart(5));
  }, spot: (i) => { const a = 0.35 + (i / 7) * TAU; return [Math.cos(a) * 88 + (i % 2 ? 10 : -6), Math.sin(a) * 44 + 4]; },
    gifts(s, g, hinten) { [0, 1, 2, 3, 4, 5, 6].sort((a, b) => this.spot(a)[1] - this.spot(b)[1]).forEach((i) => { const [x, y] = this.spot(i), q = (s.t - 1.7 - i * 0.28) / 0.5; if (q < 0 || y < 0 !== hinten) return; const h = q < 1 ? 260 * (1 - q * q) : arc((q - 1) / 0.6, 14), o = clamp((6.9 - s.t) / 0.5); shadow(g, x, y, 17 * clamp(q), 0.2 * o); piece(g, s.t < 4.8 ? 'geschenk' : 'geschenkauf', x, y - h, 0.62 + (i % 3) * 0.08, o, q < 1 ? Math.sin(i) * 0.4 * (1 - q) : 0); }); },
    back(s, g) { this.gifts(s, g, true); }, draw(s, g) { this.gifts(s, g, false); } },
  sakura: { len: 6.8, tint: 'rgba(255,140,185,.2)', step(s) {
    const up = ease(clamp((s.t - 0.9) / 1.3)) * ease(clamp((5.4 - s.t) / 0.9)); s.look = s.t < 0.5 ? { pose: 'side', dir: s.side } : { mood: 'happy', lift: up * (34 + Math.sin(s.t * 2.2) * 4) }; s.arms = s.t > 1.8 && s.t < 6 ? 'cheer' : '';
    s.once('wind', 0.5, () => s.sound('wirbel')); s.once('hoch', 1.4, () => s.sound('funkeln')); s.once('herz', 5.5, () => s.heart(5));
  }, back(s, g) { wirbel(s, g, 46, 'bluete', true, 58); }, draw(s, g) { wirbel(s, g, 46, 'bluete', false, 58); },
    sky(s, g, t) { for (let i = 0; i < 26; i++) { const q = s.t - 3 - rnd(i) * 1.4, k = q / 2.6; if (k > 0 && k < 1) piece(g, 'bluete', (rnd(i, 2) - 0.5) * 330 + Math.sin(t * 2 + i) * 12, -210 + k * 230, 0.3 + rnd(i, 3) * 0.25, Math.sin(k * Math.PI) * 1.4, t * (1 + rnd(i, 4)) + i); } } },
  homura: { len: 9.4, tint: 'rgba(14,12,48,.62)', step(s) {
    const t = s.t; s.look = t < 0.7 ? { pose: 'side', dir: s.side } : t < 4.6 ? { mood: '', lift: Math.abs(Math.sin((t - 0.7) * (Math.PI / 0.44))) * 5 } : { mood: 'happy' }; s.arms = t > 5.9 ? 'cheer' : '';
    for (let i = 0; i < 8; i++) s.once(`an${i}`, 0.7 + i * 0.22, () => s.sound('flamme', i)); s.once('hoch', 3.9, () => s.sound('rakete')); s.once('schaf', 5.5, () => { s.sound('knall', 0.3); s.sound('knistern'); }); s.once('herz', 7.4, () => s.heart(5));
  }, flames(s, g, hinten) {
    // Acht Flammen kreisen im Takt, steigen auf und werden oben eins
    const t = s.t, up = ease(clamp((t - 3.7) / 1.8)); if (t > 5.55) return; for (let i = 0; i < 8; i++) {
      const on = clamp((t - 0.7 - i * 0.22) / 0.3); if (on <= 0) continue; const beat = Math.abs(Math.sin((t - 0.7) * (Math.PI / 0.44))), a = (i / 8) * TAU + (t - 0.7) * (1.5 + up * 5), r = (56 + beat * 9) * (1 - up) * on; if ((up < 0.4 && Math.sin(a) < 0) !== hinten) continue;
      const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.4 - 16 - beat * 7 - up * 212, f = 0.52 * on * (1 + arc(on, 0.4)) * (1 - up * 0.35); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 32 * on, '#ff7a3c', 0.6); for (let j = 1; j < 5; j++) glow(g, x - Math.cos(a + 1.57) * j * 5 * (1 - up), y + j * 7 * up + j, 9 - j, '#ff9a4c', 0.4); g.restore(); piece(g, 'glut', x, y, f, 1, Math.sin(s.t * 9 + i * 2) * 0.14);
    }
  }, back(s, g) { this.flames(s, g, true); }, sky(s, g) {
    beam(g, 0, -30, 96, 'rgba(255,130,70,.55)', s.fade * (s.t < 5.5 ? 0.7 : 0.4)); this.flames(s, g, false); const u = s.t - 5.5; if (u < 0) return; bloom(g, 'schaf', 0, -228, 104, Math.min(u, u < 1.2 ? 9 : Math.max(1.2, u - 0.9)), GLUT, 7.4);
    for (let i = 0; i < 22; i++) { const q = (u - 0.6 - rnd(i)) / 2.2; if (q > 0 && q < 1) glow(g, (rnd(i, 2) - 0.5) * 240 + Math.sin(s.t * 2 + i) * 8, -190 + q * 190, 5, i % 2 ? '#ffb45c' : '#ff6a4a', Math.sin(q * Math.PI) * 0.9); } g.globalAlpha = 1;
  } },
  sol: { len: 7.4, tint: 'rgba(255,160,50,.26)', step(s) {
    s.look = s.t < 1.2 ? { pose: 'side', dir: s.side } : s.t < 5.6 ? { pose: 'sleep' } : { pose: 'act' }; s.arms = s.t > 1.4 && s.t < 3 ? 'cheer' : s.t > 5.8 ? 'pet' : ''; s.once('auf', 0.3, () => s.sound('funkeln')); s.once('wohlig', 2, () => s.sound('purr')); if (s.t > 2 && s.t < 5.4) s.every(1.1, () => s.heart()); s.once('herz', 5.8, () => s.heart(5));
  }, sky(s, g, t) {
    const k = ease(clamp((s.t - 0.2) / 1.6)) * ease(clamp((7.2 - s.t) / 0.9)), y = -60 - 92 * k; if (k <= 0) return; g.save(); g.translate(0, y); g.globalCompositeOperation = 'lighter'; g.rotate(t * 0.16); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.globalAlpha = k * (i % 2 ? 0.16 : 0.26); const q = g.createLinearGradient(0, 0, 0, 230); q.addColorStop(0, '#ffcf5a'); q.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-30, 230); g.lineTo(30, 230); g.lineTo(6, 0); g.fill(); } g.restore();
    beam(g, 0, y, 120, 'rgba(255,205,90,.9)', k * 0.8); piece(g, 'sonne', 0, y, 1.15 * k * (1 + Math.sin(t * 2.4) * 0.03), k, Math.sin(t * 0.8) * 0.12);
    for (let i = 0; i < 14; i++) { const q = (s.t * 0.4 + rnd(i)) % 1; g.globalAlpha = k * Math.sin(q * Math.PI) * 0.8; dot(g, (rnd(i, 2) - 0.5) * 240, 40 - q * 150, 2.4, 2.4, '#fff1b0'); } g.globalAlpha = 1;
  } },
  ahorna: { len: 7, tint: 'rgba(200,90,20,.16)', step(s) {
    s.look = s.t < 0.6 ? { pose: 'side', dir: s.side } : s.t < 4.4 ? { pose: 'dance', lift: arc((s.t % 0.56) / 0.56, 7) } : { mood: 'happy' }; s.arms = s.t > 1 && s.t < 4.4 ? 'cheer' : s.t > 5.4 ? 'wave' : ''; s.once('wind', 0.5, () => s.sound('wirbel')); s.once('wind2', 2.4, () => s.sound('wirbel')); s.once('blatt', 5.4, () => { s.sound('reveal3'); s.star(s.side * 46, -96); s.heart(5); });
  }, back(s, g) { wirbel(s, g, 58, 'blatt', true, 84, 2); }, draw(s, g) {
    wirbel(s, g, 58, 'blatt', false, 84, 2); const k = clamp((s.t - 4) / 1.4), hx = s.side * 46; if (s.t > 4) piece(g, 'blatt', hx + Math.sin(k * 9) * 30 * (1 - k), -190 + 92 * k, 1, clamp(k * 4) * clamp((6.9 - s.t) / 0.4), Math.sin(k * 9) * 0.6 * (1 - k) - 0.3); } },
  miauzula: { len: 6.8, tint: 'rgba(48,16,78,.55)', step(s) {
    s.look = s.t < 0.9 ? { pose: 'side', dir: s.side } : s.t < 4.5 ? { hide: true } : s.t < 5.5 ? { mood: 'happy' } : { pose: s.t % 0.7 < 0.35 ? 'swipe' : 'side', dir: s.side }; s.arms = s.t > 4.6 ? 'cheer' : ''; const puff = () => { s.sound('puff'); for (let i = 0; i < 3; i++) s.puff(['#7a4fa8', '#4a2f70', '#b98ae0'][i], -18 - i * 14); };
    s.once('weg', 0.9, puff); s.once('flattern', 1.2, () => s.sound('flattern')); s.once('flattern2', 2.7, () => s.sound('flattern')); s.once('da', 4.5, puff); s.once('herz', 5.1, () => s.heart(5));
  }, sky(s, g) {
    beam(g, 0, -40, 90, 'rgba(170,90,230,.6)', s.fade * 0.7); if (s.t < 0.9 || s.t > 4.6) return; const u = s.t - 0.9, out = ease(clamp(u / 0.7)) * ease(clamp((3.6 - u) / 0.7));
    for (let i = 0; i < 11; i++) { const a = u * 2.5 + (i / 11) * TAU, r = (62 + (i % 3) * 20) * out, x = s.side * 46 * out + Math.cos(a) * r, y = -34 - 34 * out + Math.sin(a) * r * 0.42 + Math.sin(u * 6 + i) * 7, w = 0.45 + 0.55 * Math.abs(Math.sin(u * 13 + i * 1.7)); g.save(); g.translate(x, y); g.scale((0.62 + (i % 3) * 0.12) * (Math.sin(a) > 0 ? -1 : 1), (0.62 + (i % 3) * 0.12) * w); prop(g, 'fledermaus'); g.restore(); }
  } },
};

/** Eine laufende Interaktion. go: Figur läuft erst zur Katze, do: Szene läuft */
export class Scene {
  constructor(world, kind, cat, { trick = null, sound = () => {}, seated = false } = {}) {
    Object.assign(this, { world, kind, cat, trick, def: kind === 'extra' ? STAR_SCENES[cat.id] : SCENES[kind], fade: 0, t: 0, go: 0, look: {}, arms: '', bits: [], done: false, sound: (n, x) => sound(n, x ?? cat.id), pops: 0, marks: new Set(), clock: 0 });
    this.len = trick?.len ?? this.def.len; this.tint = this.def.tint; this.phase = this.def.roam || seated ? 'do' : 'go'; if (seated) { this.side = -1; cat.rest = ''; return; }
    if (cat.spot && kind !== 'streicheln') { cat.y += 34; cat.spot = null; } cat.goal = null; cat.rest = ''; cat.moving = false;
    const h = world.hero, D = 46, ok = (s) => world.isFree(cat.x + s * D, cat.y + 6, 10), near = h.x < cat.x ? -1 : 1; this.side = kind === 'schneekatze' || kind === 'geschenk' || kind === 'geist' || kind === 'peace' || kind === 'glocke' ? -1 : kind === 'time' ? 1 : ok(near) ? near : -near;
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
    if (this.def.quiet) this.once('leise', 0, () => w.onQuiet?.(true));
    this.t += dt; this.fade = clamp(this.t / 0.9) * clamp((this.len - this.t) / 0.7); this.def.step(this, dt, clamp(this.t / this.len), w);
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
export function wishBubble(g, kind, t, id) { bubble(g, 0, 0, 44, 40, '#fffaf0'); g.save(); g.translate(0, -20); const s = { karton: 0.42, geschenk: 0.42, schneekatze: 0.32, laub: 0.3 }[kind]; g.rotate(Math.sin(t * 4) * 0.08); if (s || (kind === 'extra' && ['santa', 'stella'].includes(id))) g.translate(0, 12); prop(g, (kind === 'extra' ? STAR_ACTS[id] : ACTIONS[kind]).icon, s ?? (id === 'santa' && kind === 'extra' ? 0.42 : 0.62)); g.restore(); }

export { above };

/** Glanz-Trick als Vorschau in Endlosschleife, ohne Wiese. draw(g, cat, t, dt) zeichnet um den Fußpunkt */
export function glanzDemo(kind) {
  const def = SCENES[kind], fx = Scene.prototype, nichts = () => {}, fresh = () => ({ t: 0, look: {}, arms: '', bits: [], marks: new Set(), clock: 0, sound: nichts, label: nichts, heart: nichts, once: fx.once, every: fx.every, puff: fx.puff, star: fx.star }); let s = fresh();
  return { draw(g, cat, t, dt) {
    s.t += dt; if (s.t > def.len + 0.8) s = fresh(); s.def = def; if (s.t < def.len) def.step(s, dt, s.t / def.len); else s.look = {};
    s.fade = clamp(s.t / 0.9) * clamp((def.len - s.t) / 0.7); if (def.tint) { g.globalAlpha = s.fade; g.fillStyle = def.tint; g.fillRect(-400, -700, 800, 900); g.globalAlpha = 1; } if (s.t < def.len) def.back?.(s, g, t);
    const l = s.look, lift = l.lift ?? 0;
    if (!l.hide && !(l.alpha <= 0)) { g.save(); g.globalAlpha = l.alpha ?? 1; shadow(g, 0, 0, 34 * (1 - lift / 140)); g.translate(0, -lift); if (l.walk) drawCatWalk(g, cat, { phase: 0, dir: l.dir }); else drawCat(g, cat, { t, pose: l.pose ?? '', mood: l.mood ?? '' }); g.restore(); }
    if (s.t < def.len) { def.over?.(s, g, t); def.sky?.(s, g, t); }
    for (const b of s.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 120 * dt; g.globalAlpha = Math.max(0, 1 - (b.t / b.len) ** 2); if (b.star) blob(g, starPath(b.x, b.y, b.r), '#ffe58a', 1.2); else dot(g, b.x, b.y, b.r, b.r * 0.85, b.c); } g.globalAlpha = 1; s.bits = s.bits.filter((b) => b.t < b.len);
  } };
}
