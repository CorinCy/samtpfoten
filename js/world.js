import { CAT, THEMES, TYPES } from './data.js';
import { SNOWY, WALK, catStride, dirOf, drawCat, drawCatWalk, drawHero, load, prop, shadow } from './sprites.js';
import { HEART, blob, bubble, dot, label, line, shade, starPath } from './draw/pen.js';
import { say as speech } from './draw/sprechblase.js';
import * as S from './draw/scene.js';
import { WELT } from './sprite-index.js';
import { Schlitten } from './schlitten.js';
import { BENCHES_N, LAMPS_N, NORTH, PATHS_N, SOLID_N, STATIONS_N, STATUES, bounds, drawSky, furnish, onHill, slope } from './norden.js';
import { taught } from './save.js';
import { ACTIONS, STAR_ACTS, Scene, above, actionsFor, glitter, shine, wishBubble } from './interact.js';

export const MAP = { w: 1300, h: 1720 };
const MAX_COINS = 16, HS = 0.78, CS = 0.52, SPEED = 152;
// img: Bild in assets/welt, at: Stehplatz davor, top: Höhe des Namensschilds, flat: liegt am Boden
const WIESE = [
  { id: 'haus', name: 'Pfotenresort', label: 'Resort betreten', x: 650, y: 420, at: [650, 462], top: 176 },
  { id: 'brunnen', name: 'Wunschbrunnen', label: 'Wünschen', x: 650, y: 900, at: [650, 958], top: 160 },
  { id: 'fische', name: 'Fischregen', label: 'Fischregen', x: 262, y: 742, at: [268, 790], top: 120, img: 'teich', flat: true },
  { id: 'lauf', name: 'Wollknäuel-Lauf', label: 'Wollknäuel-Lauf', x: 1030, y: 760, at: [1030, 800], top: 140, img: 'tor' },
  { id: 'streicheln', name: 'Streichelzeit', label: 'Streichelzeit', x: 262, y: 1258, at: [262, 1300], top: 116, img: 'picknick', flat: true },
  { id: 'takt', name: 'Pfotentakt', label: 'Pfotentakt', x: 1020, y: 1290, at: [1020, 1336], top: 142, img: 'buehne' },
  { id: 'wahl', name: 'Katzenwahl', label: 'Katzenwahl', x: 650, y: 1400, at: [650, 1440], top: 108, img: 'tafel' },
  { id: 'laden', name: 'Kleiderladen', label: 'Laden betreten', x: 400, y: 1440, at: [400, 1488], top: 152, img: 'laden' },
  { id: 'faehrte', name: 'Fährten-Dienst', label: 'Fährten-Dienst', x: 232, y: 1050, at: [232, 1096], top: 116 },
  { id: 'brett', name: 'Infobrett', label: 'Infobrett lesen', x: 748, y: 1016, at: [748, 1056], top: 116, img: 'brett' },
  { id: 'studio', name: 'Foto-Studio', label: 'Foto-Studio', x: 268, y: 470, at: [276, 520], top: 118, img: 'studio' },
];
export const STATIONS = [...WIESE, ...STATIONS_N, ...STATUES];
// Bänke: Standort, Sitzplätze für Figur und Begleitung [x, Sitzhöhe], Sortiertiefe y, Platz davor (Abstand nach unten)
export const BENCHES = [
  ...[[440, 620], [860, 600], [830, 1470], ...BENCHES_N].map(([x, y]) => ({ x, y, seats: [[x - 21, 4], [x + 22, 25]], depth: y + 2, front: y + 36, box: [50, 62] })),
  { id: 'laube', x: 1066, y: 1066, seats: [[1012, 14], [1112, 35]], depth: 1070, front: 1100, box: [80, 100] },
];
// Kreise, durch die man nicht laufen kann: x, y, Radius
const SOLID = [[570, 392, 52], [650, 384, 60], [730, 392, 52], [650, 882, 66], [212, 688, 62], [262, 688, 74], [312, 688, 62], [950, 754, 15], [1110, 754, 15], [950, 1258, 48], [1020, 1250, 52], [1090, 1258, 48], [650, 1392, 34], [1030, 440, 56], [350, 1426, 34], [400, 1426, 36], [450, 1426, 34], [748, 1004, 34], [232, 456, 34], [288, 456, 34], [326, 466, 18]];
const PATHS = ['M650 440C640 560 662 700 650 820', 'M650 960C640 1100 662 1260 650 1450', 'M560 900C470 910 400 850 268 800', 'M740 900C840 900 900 850 1030 806', 'M640 1090C520 1130 420 1250 290 1330', 'M660 1090C780 1130 900 1260 1020 1346', 'M660 600C780 590 900 560 1010 490', 'M640 1470C560 1506 470 1500 400 1494', 'M655 610C520 640 380 590 286 530'];

// Halbe Standbreite für Schatten und Bewuchs
const FOOT = { baum: 22, busch: 30, deko: 30, haus: 84, wahrzeichen: 46, saum: 12, laterne: 9, zaun: 38, bank: 44, stein: 24, beet: 44, tafel: 40, laden: 78, tor: 64, buehne: 98, brunnen: 78, stumpf: 34, wegweiser: 9, laube: 116, katzenhaus: 54, fass: 20, kiste: 28, kissen: 36, teich: 20, picknick: 60, brett: 38, studio: 58, schrein: 132, essen: 78, ema: 60, toro: 16, statue: 26, zaunrot: 40, matte: 62 };
// Stimmung: Farbschleier oben links und unten rechts, Leuchtkraft der Lampen, Glühwürmchen
const LIGHT = {
  alltag: { a: 'rgba(255,206,120,.2)', b: 'rgba(96,58,140,.2)', glow: 0.55, fly: '#fff3a8' }, fruehling: { a: 'rgba(255,220,190,.2)', b: 'rgba(150,80,150,.14)', glow: 0.4, fly: '#fff6d8' }, sommer: { a: 'rgba(255,226,140,.18)', b: 'rgba(230,110,70,.14)', glow: 0.35, fly: null },
  neujahr: { a: 'rgba(255,186,150,.2)', b: 'rgba(92,62,150,.24)', glow: 0.9, fly: '#ffd9a0' },
  herbst: { a: 'rgba(255,176,84,.24)', b: 'rgba(110,48,90,.24)', glow: 0.7, fly: '#ffe08a' }, winter: { a: 'rgba(170,176,255,.16)', b: 'rgba(66,60,150,.26)', glow: 0.8, fly: null }, weihnachten: { a: 'rgba(110,110,220,.2)', b: 'rgba(56,46,140,.3)', glow: 0.95, fly: '#ffe9a0' }, halloween: { a: 'rgba(120,70,160,.24)', b: 'rgba(34,18,78,.42)', glow: 1, fly: '#c8ff8a' },
};
// Lieblingsplätze der Katzen: x, y, Höhe über dem Boden, Haltung
const SPOTS = [[830, 1013, 31, 'side'], [384, 703, 31, 'side'], [905, 1423, 31, ''], [640, 1218, 14, 'sleep'], [760, 702, 12, 'sleep'], [232, 1030, 98, 'sleep'], [1068, 1050, 40, '']];
const fade = (g, c, r) => { const n = parseInt(c.slice(1), 16), v = `${n >> 16},${(n >> 8) & 255},${n & 255}`, m = g.createRadialGradient(0, 0, 0, 0, 0, r); m.addColorStop(0, `rgba(${v},1)`); m.addColorStop(0.6, `rgba(${v},.45)`); m.addColorStop(1, `rgba(${v},0)`); return m; };

export class World {
  constructor(canvas, { state, onStation, onCoin, onPet, onSelect, onScene, onRest, onScout, onPurr, onDoze, onGift, onQuiet, onArea, sound }) {
    Object.assign(this, { canvas, state, onStation, onCoin, onPet, onSelect, onScene, onRest, onScout, onPurr, onDoze, onGift, onQuiet, onArea, sound });
    this.g = canvas.getContext('2d');
    this.hero = { x: 650, y: 1040, dir: 0, turn: 0, phase: 0, moving: false };
    this.keys = new Set(); this.stick = null; this.target = null; this.near = null;
    this.coins = []; this.pops = []; this.cats = []; this.t = 0; this.coinTimer = 0;
    this.scene = null; this.bench = null; this.selected = null; this.riding = false; this.wish = null; this.wishTimer = 14; this.shift = 0; this.left = []; this.sleigh = new Schlitten();
    this.npcs = []; this.talk = new Set(); this.care = new Set(); this.guests = []; this.gifts = []; this.treat = null; this.show = null;
    this.cast = []; this.march = null; this.timers = []; this.film = false; this.segen = 0;
    this.input();
  }

  /**
   * Was Quests und Paraloge auf die Wiese stellen.
   * npcs: Gesprächspartner { quest, id, name, x, y, mark }, talk: Veli, die gerade angesprochen werden können, care: Veli mit einer Tagesquest,
   * cast: Veli in einer Szene { id, x, y, dir, look, follow, quest }, sie stehen zusätzlich da und streifen nicht umher. follow läuft der Figur hinterher
   * guests: Veli, die auf jeden Fall unterwegs sind, gifts: verlorene Geschenke { quest, i, x, y }, treat: Geschenk zum Öffnen { quest, x, y }
   */
  setQuests({ npcs = [], talk = [], care = [], guests = [], gifts = [], treat = null, cast = [] }) {
    this.cast = cast.map((c) => ({ dir: 0, turn: 0, phase: 0, look: '', path: [], ...c, ...(c.follow ? this.placeOf(c.id) : null) }));
    this.npcs = npcs.map((n) => ({ ...n, npc: n.id, id: `npc:${n.quest}${n.rolle ? `:${n.rolle}` : ''}`, label: 'Ansprechen', at: [n.x, n.y + 34], top: 66 })); this.talk = new Set(talk); this.care = new Set(care); this.guests = guests; this.gifts = gifts;
    this.treat = treat && { ...treat, id: `treat:${treat.quest}`, name: 'Ein Geschenk für dich', label: 'Geschenk öffnen', at: [treat.x, treat.y + 30], top: 62 };
    if (this.show && !this.care.has(this.show)) this.show = null; load([...[...npcs, ...cast].map((n) => `katzen/${n.id}`), 'welt/aufgabe', ...(gifts.length || treat ? ['welt/geschenk', 'welt/geschenkauf'] : [])]); this.block();
  }
  /** Wer dazukommt und mitläuft, startet dort, wo es gerade steht, sonst neben der Figur */
  placeOf(id) { const q = [...this.cast, ...this.npcs, ...this.cats].find((c) => (c.npc ?? c.id) === id); return q && Math.hypot(q.x - this.hero.x, q.y - this.hero.y) < 700 ? { x: q.x, y: q.y } : { x: this.hero.x - 60, y: this.hero.y + 16 }; }
  inScene(id) { return this.cast.some((c) => c.id === id) || this.npcs.some((n) => n.npc === id); }
  /** Um Gesprächspartner und Geschenk läuft man herum */
  block() { this.solid = this.solid.filter((c) => !c.quest); for (const q of [...this.npcs, ...this.cast.filter((c) => !c.follow && !this.film), ...(this.treat ? [this.treat] : [])]) this.solid.push(Object.assign([q.x, q.y - 4, 12], { quest: 1 })); }
  get places() { return [...this.npcs, ...(this.treat ? [this.treat] : []), ...STATIONS]; }
  /** Begleitung auf der Wiese. Wartet sie gerade selbst als Hauptperson eines Paralogs, springt dessen Mimi ein */
  get lead() { const id = this.state.companion; return this.inScene(id) ? (this.npcs[0]?.guide ?? 'mimi') : id; }

  setTheme(id) {
    if (this.theme === id) return;
    this.theme = id; this.th = THEMES[id]; this.light = LIGHT[id] ?? LIGHT.alltag;
    this.weather = new S.Weather(this.th.fall);
    load([...S.themeSprites(id), 'welt/stern', 'welt/pawli', 'welt/picknick', 'welt/kissen', ...SNOWY.map((n) => `welt/${this.th.snow ? 'schnee/' : ''}${n}`)]);
    this.standUp(); this.build(); this.block(); this.left = []; this.wish = null; this.endScene(false); this.select(null);
  }

  build() {
    const rng = S.seeded(4711), th = this.th, { w, h } = MAP, k = 1.5;
    const c = document.createElement('canvas'); c.width = w * k; c.height = (h - NORTH.ground) * k;
    const g = c.getContext('2d'); g.scale(k, k); g.translate(0, -NORTH.ground);
    // Der Norden würfelt für sich, damit auf der Wiese alles an seinem Platz bleibt
    const rngN = S.seeded(2027); g.save(); g.beginPath(); g.rect(0, NORTH.ground, w, -NORTH.ground); g.clip(); this.meadow(g, rngN, NORTH.ground, 0); g.restore();
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); this.meadow(g, rng, 0, h); g.restore(); slope(g, th, w);
    this.road = []; this.paths(g, rng, PATHS); const south = [...this.road]; this.paths(g, rngN, PATHS_N, NORTH.stairs); this.ground = c;

    // Gleiche Plätze zu jeder Jahreszeit, anderes Aussehen
    const props = [], blocked = [...SOLID], T = (n) => `${this.theme}/${n}`, N = (n) => (th.snow && SNOWY.includes(n) ? `schnee/${n}` : n);
    const add = (n, x, y, r = 0, s = 1, flip = 1) => { props.push({ n: N(n), x, y, s, flip }); if (r) blocked.push([x, y - 6, r]); };
    for (let i = 0; i < 16; i++) { if (i !== 7 && i !== 8) add(T(`baum${(i % 3) + 1}`), 20 + i * 86, 196 + (i % 2) * 34, 0, 0.95 + (i % 3) * 0.1); add(T(`baum${((i + 1) % 3) + 1}`), 40 + i * 86, h - 8 - (i % 2) * 22, 0, 0.95 + (i % 2) * 0.12); }
    for (let i = 0; i < 12; i++) { add(T(`baum${((i + 2) % 3) + 1}`), 26 + (i % 2) * 14, 330 + i * 112, 0, 1); add(T(`baum${(i % 3) + 1}`), w - 26 - (i % 2) * 14, 300 + i * 112, 0, 1); }
    for (let i = 0; i < 15; i++) if (i < 6 || i > 8) add('zaun', 90 + i * 80, 276); // Zaun hinter dem Haus
    add(T('wahrzeichen'), 1030, 450);
    for (const [x, y, f = 1] of [[560, 500], [740, 500, -1], [520, 960], [790, 830, -1], [560, 1450], [745, 1450, -1], [890, 820], [1140, 1350]]) add('laterne', x, y, 12, 1, f);
    add('bank', 440, 620, 34); add('bank', 860, 600, 34); add('bank', 830, 1470, 34); add('beet', 380, 452, 34); add('beet', 1172, 612, 34); add('beet', 460, 1040, 34);
    add('laube', 1066, 1066, 0); for (const x of [-84, -42, 0, 42, 84]) blocked.push([1066 + x, 1050, 34]);
    add('katzenhaus', 232, 1050, 0); blocked.push([200, 1036, 42], [264, 1036, 42]);
    add('fass', 318, 1056, 20); add('kiste', 942, 1010, 24); add('wegweiser', 572, 1056, 12); add('stumpf', 830, 1010, 26); add('stumpf', 384, 700, 26); add('stumpf', 905, 1420, 26);
    for (const [x, y] of [[130, 1180], [150, 1360], [430, 1190], [1160, 1180], [890, 1190], [742, 384]]) add(T('busch'), x, y, 28);
    const roads = this.road, free = (x, y, d) => WIESE.every((s) => Math.hypot(s.x - x, s.y - 40 - y) > 165 && Math.hypot(s.at[0] - x, s.at[1] - y) > 110) && blocked.every((b) => Math.hypot(b[0] - x, b[1] - y) > b[2] + d) && south.every((p) => Math.hypot(p[0] - x, p[1] - y) > 54 && !(Math.abs(p[0] - x) < 40 && y > p[1] && y - p[1] < 90));
    for (let i = 0, n = 0; i < 900 && n < 24; i++) {
      const x = 120 + rng() * (w - 240), y = 350 + rng() * (h - 480), f = rng() < 0.5 ? -1 : 1; if (!free(x, y, 62)) continue;
      const q = n++ % 5; if (q < 2) add(T(`baum${(n % 3) + 1}`), x, y, 20, 0.9 + rng() * 0.2, f); else if (q === 2) add(T('deko'), x, y, 26, 0.85, f); else if (q === 3) add('stein', x, y, 22, 1, f); else add(T('busch'), x, y, 28, 1, f);
    }
    add(T('haus'), 650, 420); add('brunnen', 650, 900); furnish(add, th, T, w); blocked.push(...SOLID_N);
    for (const s of STATUES) { const near = (x, y) => y > 330 && Math.hypot(x - s.x, y - s.y) < 74; for (let i = props.length - 1; i >= 0; i--) if (near(props[i].x, props[i].y)) props.splice(i, 1); for (let i = blocked.length - 1; i >= 0; i--) if (near(blocked[i][0], blocked[i][1]) && !SOLID.includes(blocked[i])) blocked.splice(i, 1); blocked.push([s.x, s.y - 6, 24]); }
    this.flat = [];
    for (const s of STATIONS) if (s.img) (s.flat ? this.flat : props).push({ n: N(s.img), x: s.x, y: s.y, s: 1, flip: 1 });
    this.flat.push({ n: 'kissen', x: 640, y: 1216, s: 1, flip: 1 }, { n: 'kissen', x: 760, y: 700, s: 0.9, flip: 1 });
    // Schatten fallen nach rechts unten und liegen fest auf dem Boden
    for (const p of [...props, ...this.flat]) this.shade(g, p);
    // Bewuchs an den Füßen der Gegenstände, damit nichts auf der Wiese zu schweben scheint
    const tuft = (x, y, s) => props.push({ n: T(`saum${1 + Math.floor(rng() * 3)}`), x, y, s, flip: rng() < 0.5 ? -1 : 1, low: 1 });
    for (const p of [...props]) { const f = FOOT[p.n.replace(/^.*\//, '').replace(/\d$/, '')]; if (!f || p.x < 60 || p.x > w - 60 || p.y > h - 60) continue; for (const e of [-1, 1]) if (f > 30 || rng() < 0.75) tuft(p.x + e * f * p.s * (0.86 + rng() * 0.2), p.y + 3 + rng() * 5, 0.62 + rng() * 0.32); }
    for (const [x, y, rx, ry] of [[262, 676, 122, 62], [650, 896, 92, 40]]) for (let i = 0; i < 11; i++) { const a = 0.35 + (i / 11) * 6.283; if (Math.sin(a) > 0.8) continue; tuft(x + Math.cos(a) * rx, y + Math.sin(a) * ry + 6, 0.55 + rng() * 0.3); }
    const wild = (x, y) => blocked.every((b) => Math.hypot(b[0] - x, b[1] - y) > b[2] + 16) && roads.every((p) => Math.hypot(p[0] - x, p[1] - y) > 36);
    for (let i = 0; i < 260; i++) { const x = 70 + rng() * (w - 140), y = 300 + rng() * (h - 380); if (wild(x, y)) tuft(x, y, 0.42 + rng() * 0.3); }
    for (let i = 0; i < 90; i++) { const x = 70 + rng() * (w - 140), y = NORTH.rim + 24 + rng() * (NORTH.stairs[0] - NORTH.rim - 40); if (wild(x, y)) tuft(x, y, 0.42 + rng() * 0.3); }
    // Lichtquellen: x, y, Radius
    const lamps = [[650, 312, 60], [602, 376, 78], [698, 376, 78], [1066 - 92, 1066 - 120, 95], [1066 + 88, 1066 - 120, 95], [1087, 1048, 70], [194, 1010, 64], [232, 1040, 50], ...LAMPS_N];
    for (const p of props) if (/laterne$/.test(p.n)) lamps.push([p.x + 12 * p.flip, p.y - 54, 100]); else if (/toro$/.test(p.n)) lamps.push([p.x, p.y - 58, 84]);
    if (th.xmas) for (const [x, y] of [[1030, 400], [1000, 330], [1060, 330], [1030, 250]]) lamps.push([x, y, 90]);
    this.lamps = lamps;
    if (this.light.glow) { g.globalCompositeOperation = 'soft-light'; for (const [x, y, r] of lamps) { g.globalAlpha = Math.min(1, this.light.glow * 1.5); g.save(); g.translate(x, y + 58); g.scale(1, 0.5); const m = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); m.addColorStop(0, '#ffc860'); m.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = m; g.beginPath(); g.arc(0, 0, r * 1.5, 0, 7); g.fill(); g.restore(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // Hinter hohen Gegenständen bleibt die Figur sichtbar: tall, wide: Größe, a: Deckkraft
    for (const p of props) { const [w0, , , top] = WELT[p.n]; if (top * p.s > 84 && !/laterne|zaun|toro|torii/.test(p.n)) Object.assign(p, { tall: top * p.s, wide: w0 * p.s * 0.4 + 14, a: 1 }); }
    this.props = props; this.solid = blocked;
    this.coins = []; while (this.coins.length < MAX_COINS) this.dropCoin();
  }

  /** Boden: weiche Farbflecken, hellere Lichtungen, Pinselstriche statt einer einzelnen Fläche */
  meadow(g, rng, y0, y1) {
    const th = this.th, { w } = MAP, h = y1 - y0, soft = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); g.globalAlpha = a; g.fillStyle = fade(g, c, rx); g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
    g.save(); g.translate(0, y0); g.fillStyle = th.ground; g.fillRect(0, 0, w, h);
    const cool = th.snow ? '#8f9fd8' : th.palm ? '#c98f58' : th.spooky ? '#4c4a62' : '#4d7f5a', warm = th.snow ? '#ffffff' : th.palm ? '#fff0c4' : th.spooky ? '#a89a62' : '#d6d777';
    for (let i = 0; i < 150; i++) soft(rng() * w, rng() * h, 60 + rng() * 130, 26 + rng() * 60, i % 3 ? cool : warm, 0.22 + rng() * 0.16);
    // Am Waldrand dunkler
    if (!y0) for (let i = 0; i < 26; i++) { soft(i * 54, 250, 130, 90, cool, 0.34); soft(i * 54, h - 20, 130, 80, cool, 0.36); } for (let i = 0; i < 24; i++) { soft(20, 250 + i * 64, 105, 90, cool, 0.36); soft(w - 20, 250 + i * 64, 105, 90, cool, 0.36); }
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) { const x = rng() * w, y = rng() * h, l = 3 + rng() * 6; g.globalAlpha = 0.2 + rng() * 0.25; g.strokeStyle = i % 3 ? cool : warm; g.lineWidth = 1 + rng() * 1.3; g.beginPath(); if (th.snow || th.palm) { g.moveTo(x, y); g.quadraticCurveTo(x + l, y - 1.5, x + l * 2, y); } else { g.moveTo(x, y); g.lineTo(x - 1.5 + rng() * 3, y - l); } g.stroke(); }
    g.globalAlpha = 1; S.groundDetail(g, th, this.theme, rng, 0, 0, w, h, y0 ? 380 : 700); g.restore();
  }

  /** Weicher Schatten unter einem Gegenstand, dicht am Fuß dunkler */
  shade(g, p) {
    const f = FOOT[p.n.replace(/^.*\//, '').replace(/\d$/, '')] ?? 20, r = f * p.s, c = this.th.snow ? '64,58,128' : '46,34,70';
    for (const [dx, dy, kx, ky, a] of [[0.5, 0.05, 1.9, 0.5, 0.2], [0.12, 0, 1.28, 0.36, 0.34]]) { g.save(); g.translate(p.x + r * dx, p.y + r * dy - (p.n === 'kissen' ? 8 : 0)); g.scale(kx, ky); const m = g.createRadialGradient(0, 0, r * 0.45, 0, 0, r); m.addColorStop(0, `rgba(${c},${a})`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
  }

  /** Trampelpfade mit weichem Rand, darin einzelne Trittsteine, zwischen denen Gras wächst */
  paths(g, rng, list, gap) {
    const th = this.th, svg = document.createElementNS('http://www.w3.org/2000/svg', 'path'), pts = this.road, slabs = [];
    const earth = th.snow ? '#c2bfe0' : shade(th.path, -0.2), stone = th.snow ? '#a59bb4' : th.spooky ? '#8f8398' : th.palm ? '#cdb48c' : '#b9a78e';
    const slab = (x, y, rx, ry) => { if (gap && y > gap[0] - 6 && y < gap[1] + 10 && Math.abs(x - NORTH.x) < 110) return; if (slabs.every((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.5) > q[2] + rx + 2)) slabs.push([x, y, rx, ry]); };
    g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.13;
    for (let i = 0; i < 7; i++) { for (const d of list) line(g, d, earth, 78 - i * 7); if (!gap) dot(g, 650, 905, 172 - i * 6, 112 - i * 5, earth); }
    g.globalAlpha = 1;
    if (!gap) for (const [n, a, b, r] of [[24, 140, 84, 15], [18, 104, 58, 14]]) for (let i = 0; i < n; i++) { const q = ((i + rng() * 0.3) / n) * Math.PI * 2; slab(650 + Math.cos(q) * a, 905 + Math.sin(q) * b, r + rng() * 4, 9 + rng() * 3); }
    for (const d of list) {
      svg.setAttribute('d', d); const len = svg.getTotalLength(); let side = 1;
      for (let l = 0; l < len; l += 13) { const p = svg.getPointAtLength(l), q = svg.getPointAtLength(l + 1), nx = p.y - q.y, ny = q.x - p.x; if (!(l % 26)) pts.push([p.x, p.y]); side = -side; const o = side * (12 + rng() * 9); slab(p.x + nx * o, p.y + ny * o, 14 + rng() * 9, 9 + rng() * 5); if (rng() < 0.4) slab(p.x - nx * o * 1.3, p.y - ny * o * 1.3, 7 + rng() * 4, 5 + rng() * 2); }
    }
    for (const [x, y, rx, ry] of slabs) {
      const n = 7, a0 = rng() * 6, v = Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, k = 0.88 + rng() * 0.2; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
      const shape = (dy, e) => { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [a, b] = v[i % n], [c, d] = v[(i + 1) % n]; if (!i) p.moveTo(x + ((a + c) / 2) * e, y + dy + ((b + d) / 2) * e); else p.quadraticCurveTo(x + a * e, y + dy + b * e, x + ((a + c) / 2) * e, y + dy + ((b + d) / 2) * e); } return p; };
      const tone = shade(stone, [-0.1, 0, 0.1, 0.18][Math.floor(rng() * 4)]);
      g.fillStyle = th.snow ? 'rgba(74,66,130,.42)' : 'rgba(60,42,60,.36)'; g.fill(shape(2.2, 1.12)); g.fillStyle = shade(stone, -0.36); g.fill(shape(1.4, 1.02)); g.fillStyle = tone; g.fill(shape(-0.6, 0.97));
      g.save(); g.clip(shape(-0.6, 0.97)); g.fillStyle = 'rgba(255,246,226,.26)'; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.45, rx * 0.8, ry * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,48,66,.26)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - rx * 0.5 + rng() * rx, y - ry); g.lineTo(x - rx * 0.2 + rng() * rx * 0.4, y); g.lineTo(x - rx * 0.5 + rng() * rx, y + ry); if (rng() < 0.45) g.stroke(); g.restore();
      // Halme, Schnee oder Sand über der Kante
      for (let i = 0; i < 5; i++) { const a = rng() * 6.283, ex = x + Math.cos(a) * rx, ey = y + Math.sin(a) * ry + 1.5; if (th.snow || th.palm) dot(g, ex, ey, 3 + rng() * 5, 1.6 + rng() * 2, th.snow ? '#e9edfb' : shade(th.ground, 0.12)); else line(g, new Path2D(`M${ex} ${ey}l-2 -4.500M${ex} ${ey}l.5 -6M${ex} ${ey}l2.500 -4`), i % 2 ? shade(th.ground, -0.22) : shade(th.ground, 0.1), 1.4); }
    }
  }

  inView(o) { const c = this.cam; return !!c && o.x > c.x - 70 && o.x < c.x + this.vw + 70 && o.y > c.y - 20 && o.y < c.y + this.vh + 130; }
  /** Zufälliger Platz auf der Wiese oder oben am Schrein */
  somewhere(hill) { return [120 + Math.random() * (MAP.w - 240), hill ? NORTH.rim + 60 + Math.random() * (NORTH.stairs[0] - NORTH.rim - 100) : 330 + Math.random() * (MAP.h - 460)]; }
  /** Platz, an dem Veli herumstreifen dürfen */
  roomy(x, y) { return x > 130 && x < MAP.w - 130 && (onHill(y) ? y > NORTH.rim + 60 && y < NORTH.stairs[0] - 40 : y > 470 && y < MAP.h - 150); }
  isFree(x, y, r) { return this.solid.every(([a, b, q]) => Math.hypot(a - x, (b - y) * 1.3) > q + r); }
  dropCoin() {
    for (let i = 0; i < 40; i++) {
      const [x, y] = this.somewhere(Math.random() < 0.32);
      if (this.isFree(x, y, 26) && this.coins.every((c) => Math.hypot(c.x - x, c.y - y) > 90)) { this.coins.push({ x, y, o: Math.random() * 6 }); return; }
    }
    this.coins.push({ x: 650, y: 1180, o: 0 });
  }

  /* ---------- Interaktionen ---------- */
  /** Katze auswählen (oder null): sie bleibt stehen, die Knöpfe erscheinen */
  select(cat) { if (this.selected === cat) return; this.selected = cat; if (cat) load([...new Set([...[...actionsFor(this.theme, true), ...taught(this.state, cat.id)].map((k) => `welt/${ACTIONS[k].icon}`), ...(STAR_ACTS[cat.id] ? [`welt/${STAR_ACTS[cat.id].icon}`] : []), 'welt/geschenk', 'welt/geschenkauf', 'welt/geist', 'welt/blatt'])]); this.onSelect?.(cat); }
  get buddy() { return this.cats[0]; }
  /** Szene eines Velis aus einem Paralog abspielen, ohne dass die Figur dazugeht */
  perform(kind, actor, after) { this.scene = Object.assign(new Scene(this, kind, actor, { sound: this.sound, seated: true }), { solo: true, after }); this.scene.side = 1; }
  act(kind, cat, trick) {
    if (this.scene) return;
    // Streicheln und Füttern geht auch nebeneinander auf der Bank, für alles andere stehen beide auf
    if (this.bench?.sat && cat === this.buddy && cat.spot && !cat.jump && ['streicheln', 'leckerli'].includes(kind)) { this.scene = new Scene(this, kind, cat, { sound: this.sound, seated: true }); return; }
    this.standUp();
    if (kind === 'huckepack') { this.riding = !this.riding; if (!this.riding) { cat.x = this.hero.x + 40; cat.y = this.hero.y + 8; cat.wait = 3; } this.pops.push({ x: this.hero.x, y: this.hero.y - 110, t: 0, kind: 'heart' }); this.onScene(kind, cat.id, { on: this.riding }); return; }
    if (this.riding && cat === this.buddy) { this.riding = false; const s = this.isFree(this.hero.x + 46, this.hero.y, 12) ? 46 : -46; cat.x = this.hero.x + s; cat.y = this.hero.y + 6; }
    this.stick = null; this.scene = new Scene(this, kind, cat, { trick, sound: this.sound });
  }
  /* ---------- Bänke ---------- */
  /** Zur Bank gehen und hinsetzen, die Begleitung springt daneben */
  sitDown(bench) {
    if (this.scene || this.bench) return; this.select(null); this.stick = null;
    this.bench = { ...bench, t: 0, jump: 0, sat: false }; this.target = [bench.seats[0][0], bench.front];
  }
  standUp() {
    const b = this.bench; if (!b) return; this.bench = null; const h = this.hero, c = this.buddy;
    if (b.jump > 0) { h.x = b.seats[0][0]; h.y = b.front; h.dir = h.goalDir = 0; } h.lift = 0;
    if (c && (c.spot || c.jump)) { c.x = b.seats[1][0]; c.y = b.front; Object.assign(c, { spot: null, jump: null, air: false, moving: false, rest: '', wait: 4 }); }
  }
  /** Ablauf auf der Bank: hinlaufen, hinaufspringen, sitzen */
  benchStep(dt) {
    const b = this.bench, h = this.hero, c = this.buddy, [hx, hl] = b.seats[0]; b.t += dt;
    if (!b.sat) {
      if (!b.jump && Math.hypot(h.x - hx, h.y - b.front) > 14) { if (!this.target || b.t > 8) this.bench = null; return; }
      if (!b.jump) { this.target = null; b.from = [h.x, h.y]; if (this.riding) { this.riding = false; c.x = b.seats[1][0]; c.y = b.front; } }
      b.jump = Math.min(1, b.jump + dt / 0.34); const k = b.jump; h.dir = h.goalDir = 0; h.moving = false;
      h.x = b.from[0] + (hx - b.from[0]) * k; h.y = b.from[1] + (b.depth - b.from[1]) * k; h.lift = hl * k + Math.sin(k * Math.PI) * 16;
      if (k >= 1) { b.sat = true; b.t = 0; this.sound?.('place'); } return;
    }
    if (c?.spot && !c.jump && !this.scene) { b.rest = (b.rest ?? 0) + dt; if (b.rest > 14 && c.rest !== 'sleep') this.onDoze?.(c.id, b.id); c.rest = b.rest > 14 ? 'sleep' : ''; if (b.rest > (b.next ?? 5)) { b.next = b.rest + 12; for (let i = 0; i < 3; i++) this.pops.push({ x: (hx + c.x) / 2 - 10 + i * 10, y: b.depth - 96, t: -i * 0.15, kind: 'heart' }); this.onRest?.(c.id); } }
  }
  /** Begleitung auf dem Weg zu ihrem Platz. true, solange die Bank sie steuert */
  benchCat(c, dt) {
    const b = this.bench; if (!b?.jump) return false; const [x, l] = b.seats[1];
    if (c.jump) { const j = c.jump, k = (j.t = Math.min(1, j.t + dt / 0.42)); c.x = j.from[0] + (x - j.from[0]) * k; c.y = j.from[1] + (b.depth - j.from[1]) * k; c.spot = [x, b.depth, l * k + Math.sin(k * Math.PI) * 26, '']; if (k >= 1) Object.assign(c, { jump: null, air: false, moving: false, dir: 0, goalDir: 0 }); return true; }
    if (c.spot) { c.moving = false; return true; }
    const dx = x - c.x, dy = b.front - c.y, d = Math.hypot(dx, dy); c.way = (c.way ?? 0) + dt;
    if (d < 10 || c.way > 5) { Object.assign(c, { jump: { t: 0, from: d < 60 ? [c.x, c.y] : [x, b.front] }, way: 0, air: true, moving: true, rest: '' }); return true; }
    this.walk(c, dx / d, dy / d, 130, dt); c.moving = true; c.rest = ''; return true;
  }
  endScene(finished) {
    const s = this.scene; if (!s) return; this.scene = null; this.target = null; if (s.def.quiet) this.onQuiet?.(false); Object.assign(s.cat, { goal: null, wait: 3, rest: '', happy: finished ? 1.2 : 0 });
    // Nach einem Sprung kann die Katze in einem Hindernis stehen
    if (!s.cat.spot) for (const [x, y, r] of this.solid) { const ax = s.cat.x - x, ay = (s.cat.y - y) * 1.3, d = Math.hypot(ax, ay), m = r + 8; if (d < m && d > 0) { s.cat.x = x + (ax / d) * m; s.cat.y = y + (ay / d) * m / 1.3; } }
    if (s.solo) { s.after?.(); return; } this.onScene(s.kind, s.cat.id, s, finished);
  }
  /** Katze einen Schritt bewegen, Hindernissen ausweichen. Gibt den zurückgelegten Weg zurück */
  walk(c, ux, uy, v, dt) {
    const ox = c.x, oy = c.y; c.x += ux * v * dt; c.y += uy * v * dt; turnTo(c, dirOf(ux, uy, c.goalDir ?? c.dir), dt, 0.06); c.phase += ((v * dt) / (catStride(CAT[c.id]) * CS * (1 + v / 300))) * Math.PI * 2;
    for (const [x, y, r] of this.solid) { const ax = c.x - x, ay = (c.y - y) * 1.3, q = Math.hypot(ax, ay), m = r + 6; if (q < m && q > 0) { const k = ax * uy - ay * ux > 0 ? 1 : -1; c.x = x + (ax / q) * m + uy * k * v * dt * 0.7; c.y = y + (ay / q) * m / 1.3 - ux * k * v * dt * 0.7; break; } }
    return Math.hypot(c.x - ox, c.y - oy);
  }
  hiddenSpot(c) { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.3, d = 200 + Math.random() * 160, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d; if (this.roomy(x, y) && this.isFree(x, y, 28)) return [x, y]; } return onHill(c.y) ? [650, -330] : [650, 1180]; }
  /** Etwas bleibt auf der Wiese stehen, höchstens drei Stück */
  leave(n, x, y) { this.left.push({ n, x, y }); if (this.left.length > 3) this.left.shift(); }

  /** Ein Pawli hüpft aus dem Geschenk und bleibt liegen, bis ihn jemand aufhebt */
  toss(x, y) { const h = this.hero, ort = [[40, 14], [52, -8], [30, 34], [0, 40], [70, 20]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => this.isFree(a, b, 10) && Math.hypot(a - h.x, b - h.y) > 60) ?? [x + 40, y + 14]; this.coins.push({ x: ort[0], y: ort[1], o: 0, hop: 1, from: [x, y] }); }

  /** Begleiterin folgt, bis zu sechs weitere Katzen streifen umher. */
  syncCats() {
    const lead = this.lead, owned = Object.keys(this.state.cats).filter((id) => id !== lead && !this.inScene(id));
    const keep = this.cats.filter((c) => c.id !== lead && owned.includes(c.id)).map((c) => c.id), must = this.guests.filter((id) => owned.includes(id));
    const newest = owned.reverse().filter((id) => !keep.includes(id));
    const ids = [lead, ...[...new Set([...must, ...newest, ...keep])].slice(0, 6)];
    load(ids.map((id) => `katzen/${id}`));
    if (this.buddy?.id !== lead) { this.riding = false; this.wish = null; }
    this.cats = ids.map((id, i) => {
      const old = this.cats.find((c) => c.id === id); if (old) return old;
      let x = this.hero.x + 60, y = this.hero.y + 10;
      if (i) for (let k = 0; k < 40; k++) { [x, y] = this.somewhere(onHill(this.hero.y)); if (this.roomy(x, y) && this.isFree(x, y, 30)) break; }
      return { id, x, y, dir: 2, turn: 0, phase: Math.random() * 6, wait: Math.random() * 3, moving: false, happy: 0, rest: '' };
    });
  }

  input() {
    const c = this.canvas, pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, map = ([x, y]) => [x / this.zoom + this.cam.x, y / this.zoom + this.cam.y]; let play = null;
    c.addEventListener('pointerdown', (e) => { if (this.stick || !this.cam) return; const [x, y] = pos(e); if (this.scene?.pointer(...map([x, y]), true)) { play = e.pointerId; try { c.setPointerCapture(play); } catch { /* Zeiger schon weg */ } return; } try { c.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } this.stick = { id: e.pointerId, x, y, dx: 0, dy: 0, drag: false }; });
    c.addEventListener('pointermove', (e) => {
      if (play === e.pointerId) { this.scene?.pointer(...map(pos(e)), false); return; }
      const s = this.stick; if (!s || s.id !== e.pointerId) return;
      const [x, y] = pos(e), dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy);
      if (l > 10) { s.drag = true; this.target = null; }
      const k = Math.min(1, l / 46) / (l || 1); s.dx = dx * k; s.dy = dy * k;
    });
    const end = (e) => { if (play === e.pointerId) { play = null; return; } const s = this.stick; if (!s || s.id !== e.pointerId) return; this.stick = null; if (!s.drag && e.type === 'pointerup') this.tap(s.x, s.y); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (!this.running || this.hold || e.target.closest?.('input,button')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { this.keys.add(k); this.target = null; e.preventDefault(); }
      if ((k === 'e' || k === ' ' || k === 'enter') && (this.bench || this.nearBench)) { e.preventDefault(); if (this.bench) this.standUp(); else this.sitDown(this.nearBench); return; }
      if ((k === 'e' || k === ' ' || k === 'enter') && this.near) { e.preventDefault(); this.onStation(this.near.id); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
  }

  tap(sx, sy) {
    const x = sx / this.zoom + this.cam.x, y = sy / this.zoom + this.cam.y;
    const cat = this.cats.find((c, i) => !(this.riding && !i) && Math.abs(c.x - x) < 36 && y < c.y - (c.spot?.[2] ?? 0) + 12 && y > c.y - (c.spot?.[2] ?? 0) - 74);
    const h = this.hero, riding = this.riding && Math.abs(h.x - x) < 36 && y < h.y && y > h.y - 150; if (this.scene) return;
    if (cat || riding) { const c = riding ? this.buddy : cat; if (!riding) this.pet(c); this.select(c); return; }
    this.select(null); const bench = BENCHES.find((b) => Math.abs(b.x - x) < b.box[0] && y < b.y + 6 && y > b.y - b.box[1]);
    if (this.bench) { const same = this.bench.x === bench?.x; this.standUp(); if (same) return; }
    if (bench) { this.sitDown(bench); return; }
    const st = this.places.find((n) => (n.npc || n === this.treat) && Math.abs(n.x - x) < 40 && y < n.y + 16 && y > n.y - 84) ?? STATIONS.find((s) => Math.abs(s.x - x) < 95 && y < s.y + 50 && y > s.y - s.top - 20);
    if (st && this.near === st) { this.onStation(st.id); return; }
    this.target = st ? [...st.at] : [x, y];
  }

  pet(cat) {
    cat.happy = 1.8; cat.wait = cat.spot ? 12 : 2.2; cat.moving = false; cat.goal = null; cat.rest = '';
    for (let i = 0; i < 4; i++) this.pops.push({ x: cat.x - 18 + i * 12, y: cat.y - 60 - (cat.spot?.[2] ?? 0), t: -i * 0.1, kind: 'heart' });
    this.onPet(cat.id);
  }

  /** Katze in einer Szene zeichnen. look: { pose, mood, dir, lift, dx, walk, air, in, hide } */
  actor(g, s, t) {
    const l = s.look, cat = CAT[s.cat.id], dx = l.dx ?? 0, lift = l.lift ?? 0; if (l.hide || l.alpha <= 0) return; g.save(); g.globalAlpha *= l.alpha ?? 1; if (l.in === undefined && !s.cat.spot) shadow(g, dx, 0, TYPES[cat.type].w * CS * (1 - lift / 140));
    const body = () => { g.save(); g.translate(dx, -lift); g.scale(CS, CS); if (l.walk) drawCatWalk(g, cat, { phase: s.cat.phase, dir: l.dir ?? s.cat.dir, air: l.air }); else drawCat(g, cat, { t, pose: l.pose ?? '', mood: l.mood ?? '', dir: l.dir < 0 ? -1 : 1 }); g.restore(); };
    if (l.in === undefined) body(); else { g.save(); g.translate(dx, 0); above(g, l.in, () => { g.translate(-dx, 0); body(); }); g.restore(); }
    g.restore();
  }

  start() { if (this.running) return; this.running = true; this.last = performance.now(); const f = (n) => { if (!this.running) return; const dt = Math.min(0.05, (n - this.last) / 1000); this.last = n; this.update(dt); this.draw(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  stop() { this.running = false; this.onPurr?.(''); this.keys.clear(); this.stick = null; this.target = null; this.endScene(false); this.standUp(); this.select(null); }

  update(dt) {
    this.t += dt;
    if (this.hold) { this.stick = null; this.target = null; this.keys.clear(); }
    const h = this.hero, k = this.keys, has = (...a) => a.some((q) => k.has(q));
    let dx = has('arrowright', 'd') - has('arrowleft', 'a'), dy = has('arrowdown', 's') - has('arrowup', 'w');
    if (this.stick?.drag) { dx = this.stick.dx; dy = this.stick.dy; }
    // Weglaufen beendet eine Szene, außer die Figur darf sich dabei bewegen
    const sc = this.scene; if (sc && (dx || dy)) { if (!sc.def.roam && !sc.def.fest) this.endScene(false); } else if (sc?.phase === 'do' && !sc.def.roam) this.target = null;
    if (this.bench && (dx || dy)) this.standUp(); if (this.bench?.jump) this.target = null;
    if (this.target && !dx && !dy) { dx = this.target[0] - h.x; dy = this.target[1] - h.y; if (Math.hypot(dx, dy) < 6) { this.target = null; dx = dy = 0; } }
    if (sc?.def.fest && sc.phase === 'do') dx = dy = 0;
    const go = this.march; if (go) { const [a, b] = go.path[0]; dx = a - h.x; dy = b - h.y; if (Math.hypot(dx, dy) < go.v * dt + 2) { go.path.shift(); dx = dy = 0; if (!go.path.length) { this.march = null; go.done(); } } } const v = go?.v ?? SPEED;
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    h.moving = l > 0.12;
    if (h.moving) {
      const ox = h.x, oy = h.y;
      h.x += dx * v * dt; h.y += dy * v * dt; turnTo(h, dirOf(dx, dy, h.goalDir ?? h.dir), dt, 0.045);
      if (!go) for (const [x, y, r] of this.solid) { const ax = h.x - x, ay = (h.y - y) * 1.3, d = Math.hypot(ax, ay), m = r + 12; if (d < m && d > 0) { h.x = x + (ax / d) * m; h.y = y + (ay / d) * m / 1.3; } }
      bounds(h, MAP);
      const way = Math.hypot(h.x - ox, h.y - oy); h.phase += (Math.max(way, v * dt * 0.35) / (WALK.hero * HS)) * Math.PI * 2;
      // Tippziel aufgeben, wenn ein Hindernis den Weg versperrt
      this.stuck = this.target && way < 40 * dt ? (this.stuck ?? 0) + dt : 0;
      if (this.stuck > 0.5) { this.target = null; this.stuck = 0; }
    } else h.phase = 0;
    if (this.bench) this.benchStep(dt);
    if (this.scene) { this.scene.update(dt); if (this.scene?.done) this.endScene(true); }
    if (this.selected && !this.scene && this.selected !== this.buddy && Math.hypot(this.selected.x - h.x, this.selected.y - h.y) > 330) this.select(null);
    this.shift += ((this.selected && !this.scene ? (this.panel ?? 184) / 2 / (this.zoom || 1) : this.schwenk ?? 0) - this.shift) * Math.min(1, dt * (this.film ? 2.2 : 6));
    if (!this.scene && (this.wishTimer -= dt) < 0) { if (this.wish) { this.wish = null; this.wishTimer = 35 + Math.random() * 30; } else { const l = actionsFor(this.theme, true, CAT[this.buddy?.id]).filter((k) => !['huckepack', 'suchen'].includes(k)); this.wish = l[Math.floor(Math.random() * l.length)]; load([`welt/${(this.wish === 'extra' ? STAR_ACTS[this.buddy.id] : ACTIONS[this.wish]).icon}`]); this.wishTimer = 45; } }
    this.near = this.bench ? null : this.places.find((s) => Math.hypot(s.at[0] - h.x, s.at[1] - h.y) < 80) ?? null;
    this.nearBench = this.bench || this.near ? null : BENCHES.find((b) => Math.hypot(b.x - h.x, (b.front - h.y) * 1.4) < 62) ?? null;
    this.castStep(dt); if (this.timers.length) { const da = this.timers.filter((q) => (q.t -= dt) <= 0); if (da.length) { this.timers = this.timers.filter((q) => q.t > 0); for (const q of da) q.fn(); } }
    this.cats.forEach((c, i) => {
      if (c.regie) return; c.happy = Math.max(0, c.happy - dt); if (this.scene?.cat === c) { c.moving = false; c.rest = ''; return; }
      // Andere Katzen machen Platz für die Szene
      if (i && this.scene && this.selected !== c && !c.spot && Math.hypot(c.x - this.scene.cat.x, (c.y - this.scene.cat.y) * 1.4) < 105) { const a = Math.atan2(c.y - this.scene.cat.y, c.x - this.scene.cat.x || 1); c.goal = [c.x + Math.cos(a) * 90, c.y + Math.sin(a) * 70]; }
      if (this.riding && !i) { c.x = h.x; c.y = h.y; c.moving = false; c.rest = ''; return; } if (this.selected === c && i) { c.goal = null; c.wait = Math.max(c.wait, 1.5); }
      if (!i && this.benchCat(c, dt)) return;
      const type = TYPES[CAT[c.id].type]; let gx, gy, v = 52 * type.pace;
      if (i === 0) { const d = Math.hypot(h.x - c.x, h.y - c.y); if (c.happy <= 0 && (d > 74 || (c.moving && d > 54))) { gx = h.x; gy = h.y + 4; v = Math.min(205, 40 + d * 1.6); c.wait = 6; } else if ((c.wait -= dt) < -14) c.rest = 'sleep'; else if (c.wait < -9) c.rest = 'act2'; else if (c.wait < 0) c.rest = c.wait > -3 ? 'act' : ''; } else {
        c.wait -= dt;
        // Außerhalb des Bildes sucht sich eine Katze gern einen Lieblingsplatz
        if (c.spot && c.wait < 0 && !this.inView(c)) { c.y += 34; c.spot = null; c.rest = ''; }
        if (!c.spot && c.wait < 0 && !c.goal && Math.random() < 0.4 && !this.inView(c)) { const q = SPOTS[Math.floor(Math.random() * SPOTS.length)]; if (!this.hill && !this.inView({ x: q[0], y: q[1] }) && !this.cats.some((o) => o.spot === q)) { c.spot = q; [c.x, c.y] = q; c.rest = q[3]; c.wait = 25 + Math.random() * 30; } }
        if (c.wait < 0 && !c.goal && !c.spot) { const a = Math.random() * 7, q = 60 + Math.random() * 140, x = c.x + Math.cos(a) * q, y = c.y + Math.sin(a) * q; if (this.roomy(x, y) && onHill(y) === onHill(c.y) && this.isFree(x, y, 24)) c.goal = [x, y]; else c.wait = 0.3; }
        if (c.goal && c.happy <= 0) { [gx, gy] = c.goal; if (Math.hypot(gx - c.x, gy - c.y) < 6) { c.goal = null; gx = undefined; const r = Math.random(); c.rest = r < 0.16 ? 'sleep' : r < 0.34 ? 'side' : r < 0.58 ? 'act' : r < 0.78 ? 'act2' : ''; c.wait = c.rest === 'sleep' ? 8 + Math.random() * 6 : 3 + Math.random() * 4; } }
      }
      c.moving = gx !== undefined;
      if (c.moving) {
        c.rest = ''; const d = Math.hypot(gx - c.x, gy - c.y) || 1, ux = (gx - c.x) / d, uy = (gy - c.y) / d;
        c.x += ux * v * dt; c.y += uy * v * dt; turnTo(c, dirOf(ux, uy, c.goalDir ?? c.dir), dt, 0.06); c.phase += ((v * dt) / (catStride(CAT[c.id]) * CS * (1 + v / 300))) * Math.PI * 2;
        for (const [x, y, r] of this.solid) { const ax = c.x - x, ay = (c.y - y) * 1.3, q = Math.hypot(ax, ay), m = r + 6; if (q < m && q > 0) { c.x = x + (ax / q) * m; c.y = y + (ay / q) * m / 1.3; if (i) { c.goal = null; c.wait = 0.2; } break; } }
      }
    });
    const got = !this.hold && this.gifts.find((q) => Math.hypot(q.x - h.x, q.y - h.y) < 40); if (got) { this.gifts = this.gifts.filter((q) => q !== got); for (let i = 0; i < 6; i++) this.pops.push({ x: got.x - 24 + i * 10, y: got.y - 30 - (i % 2) * 16, t: -i * 0.06, kind: 'star' }); this.onGift?.(got.quest, got.i); }
    this.coins = this.coins.filter((c) => { if (c.hop > 0) { c.hop -= dt * 1.8; return true; } if (c.auto && (c.auto -= dt) <= 0) { this.pops.push({ x: c.x, y: c.y - 40, t: 0, kind: 'scout' }); this.onScout?.(); return false; } if (Math.hypot(c.x - h.x, c.y - h.y) > 36) return true; const n = this.onCoin(); this.pops.push({ x: c.x, y: c.y - 60, t: 0, kind: 'coin', text: `+${n}` }); return false; });
    this.coinTimer += dt; if (this.coinTimer > 7) { this.coinTimer = 0; if (this.state.scout && (this.turn = !this.turn)) { this.dropCoin(); this.coins.at(-1).auto = 2.4; } else if (this.coins.length < MAX_COINS) this.dropCoin(); }
    if (onHill(h.y) !== this.hill) { this.hill = onHill(h.y); this.onArea?.(this.hill); } if ((this.moveIn = (this.moveIn ?? 0) - dt) < 0) { this.moveIn = 0.8; this.gather(); }
    this.sleigh.update(dt, this); const b = this.buddy; this.onPurr?.(this.scene?.kind === 'streicheln' && this.scene.phase === 'do' ? 'schnurren' : this.bench?.sat && b?.rest === 'sleep' ? 'schlaf' : '', this.scene?.cat.id ?? b?.id);
    for (const p of this.props) if (p.tall) { const over = h.y < p.y - 2 && p.y - h.y < p.tall * 0.86 && Math.abs(h.x - p.x) < p.wide; p.a += ((over ? 0.45 : 1) - p.a) * Math.min(1, dt * 9); }
    this.pops = this.pops.filter((p) => (p.t += dt) < 1);
  }

  /** Veli ziehen dorthin um, wo die Figur gerade ist, auf den Hügel oder auf die Wiese. Das passiert nur außerhalb des Bildes */
  gather() { this.cats.forEach((c, i) => { if (!i || c.regie || onHill(c.y) === !!this.hill || this.inView(c) || this.scene?.cat === c || this.selected === c) return; for (let k = 0; k < 20; k++) { const [x, y] = this.somewhere(this.hill); if (this.roomy(x, y) && this.isFree(x, y, 30) && !this.inView({ x, y })) { Object.assign(c, { x, y, spot: null, goal: null, rest: '', wait: Math.random() * 3 }); return; } } }); }

  /** Quest-Symbol über Veli, die heute etwas möchten. show: Dieses Veli wird gesucht, dann zeigt ein Pfeil am Bildrand zu ihm */
  careMarks(g, at, t) {
    const note = (x, y, s) => at(x, y, () => { bubble(g, 0, 0, 40, 42, '#ffe7a0'); g.translate(0, -21); prop(g, 'aufgabe', 0.58); }, s);
    for (const q of this.cats) { if (!this.care.has(q.id) || q === this.selected) continue; const ride = this.riding && q === this.buddy, x = ride ? this.hero.x + 34 : q.x, y = (ride ? this.hero.y - 128 : q.y - 64 - (q.spot?.[2] ?? 0) - (this.talk.has(q.id) ? 30 : 0)) + Math.sin(t * 2.6) * 2, c = this.cam;
      const inside = x > c.x + 10 && x < c.x + this.vw - 10 && y > c.y + 90 && y < c.y + this.vh - 30; if (inside) { note(x, y, 1); if (this.show === q.id) this.show = null; } else if (this.show === q.id) { const mx = c.x + this.vw / 2, my = c.y + this.vh / 2, dx = x - mx, dy = y - my, k = Math.min((this.vw / 2 - 40) / (Math.abs(dx) || 1), (this.vh / 2 - 130) / (Math.abs(dy) || 1)), px = mx + dx * k, py = my + dy * k; at(px, py, () => { g.rotate(Math.atan2(dy, dx)); g.translate(Math.sin(t * 5) * 3, 0); blob(g, new Path2D('M24 -11L38 0L24 11Z'), '#ffd978', 2); }); dot(g, px, py, 22, 22, '#ffe7a0', 2); at(px, py, () => prop(g, 'aufgabe', 0.56)); } }
  }

  /** Lichtstimmung über der fertigen Szene: Farbschleier, leuchtende Lampen, Glühwürmchen */
  mood(g, t, cx, cy, vw, vh) {
    const L = this.light, m = g.createLinearGradient(cx, cy, cx + vw * 0.6, cy + vh); m.addColorStop(0, L.a); m.addColorStop(0.45, 'rgba(255,255,255,0)'); m.addColorStop(1, L.b);
    g.fillStyle = m; g.fillRect(cx, cy, vw, vh); if (L.glow > 0.9) { g.fillStyle = L.b; g.globalAlpha = 0.6; g.fillRect(cx, cy, vw, vh); g.globalAlpha = 1; }
    this.halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [a, v] of [[0, 'rgba(255,214,120,.9)'], [0.12, 'rgba(255,172,70,.5)'], [0.45, 'rgba(240,120,34,.17)'], [1, 'rgba(230,100,30,0)']]) r.addColorStop(a, v); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c; })();
    g.globalCompositeOperation = 'lighter';
    this.lamps.forEach(([x, y, r], i) => { if (x < cx - r || x > cx + vw + r || y < cy - r || y > cy + vh + r) return; g.globalAlpha = L.glow * (0.82 + Math.sin(t * 3.1 + i * 2.3) * 0.05 + Math.sin(t * 7.7 + i) * 0.03); g.drawImage(this.halo, x - r, y - r, r * 2, r * 2); });
    if (L.fly) for (let i = 0; i < 14; i++) { const x = cx + (((i * 137.5 + t * (5 + (i % 4) * 2) + Math.sin(t * 0.7 + i) * 26 - cx * 1) % (vw + 40)) + vw + 40) % (vw + 40) - 20, y = cy + (((i * 211 + Math.sin(t * 0.5 + i * 2) * 40 - cy) % (vh + 40)) + vh + 40) % (vh + 40) - 20; g.globalAlpha = Math.max(0, Math.sin(t * 1.3 + i * 1.9)) * 0.85; g.drawImage(this.halo, x - 9, y - 9, 18, 18); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  /* ---------- Szenen: Veli, die ein Paralog führt (js/regie.js) ---------- */
  get rollen() { return [...this.cast, ...this.cats.filter((c) => c.regie)]; }
  castStep(dt) {
    const h = this.hero; let n = 0;
    for (const c of this.rollen) {
      c.happy = Math.max(0, (c.happy ?? 0) - dt); if (this.scene?.cat === c) { c.moving = false; continue; } let goal = c.path[0], v = c.v ?? 120;
      if (!goal && c.follow) { const [ax, ay] = [[-46, 26], [46, 30], [0, 52]][n++ % 3], gx = h.x + ax, gy = h.y + ay, d = Math.hypot(gx - c.x, gy - c.y); if (d > (c.moving ? 14 : 46)) { goal = [gx, gy]; v = Math.min(215, 50 + d * 1.7); } }
      c.moving = !!goal; if (!goal) continue; const dx = goal[0] - c.x, dy = goal[1] - c.y, d = Math.hypot(dx, dy); if (d < v * dt + 1.5) { if (c.path.length) { c.path.shift(); if (!c.path.length) { c.moving = false; c.done?.(); } } continue; }
      if (c.path.length || this.film) { c.x += (dx / d) * v * dt; c.y += (dy / d) * v * dt; turnTo(c, dirOf(dx / d, dy / d, c.goalDir ?? c.dir), dt, 0.06); c.phase += ((v * dt) / (catStride(CAT[c.id]) * CS * (1 + v / 300))) * Math.PI * 2; } else this.walk(c, dx / d, dy / d, v, dt);
    }
  }
  /** Sofort an einen anderen Ort, die Begleitung kommt mit */
  jumpTo(x, y) { this.endScene(false); this.standUp(); this.select(null); this.target = this.stick = null; Object.assign(this.hero, { x, y, dir: 0, goalDir: 0 }); for (const [i, c] of [this.buddy, ...this.cast.filter((q) => q.follow)].entries()) if (c) Object.assign(c, { x: x + (i % 2 ? -52 : 52) * (i > 1 ? 1.6 : 1), y: y + 8, spot: null, jump: null, goal: null, rest: '', wait: 4 }); this.hill = undefined; }
  /** Verkleinertes Bild des ganzen Hubs für die Karte */
  miniature(k) {
    const h = MAP.h - NORTH.top, c = document.createElement('canvas'); c.width = Math.round(MAP.w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(k, k); g.translate(0, -NORTH.top); this.floor(g, 0, NORTH.top, MAP.w, h);
    const put = (p) => { g.save(); g.translate(p.x, p.y); g.scale(p.s * p.flip, p.s); prop(g, p.n); g.restore(); }; this.flat.forEach(put); [...this.props].filter((p) => !p.low).sort((a, b) => a.y - b.y).forEach(put); return c;
  }

  /** Himmel und Boden im gezeigten Ausschnitt */
  floor(g, cx, cy, vw, vh) { if (cy < NORTH.ground + 100) drawSky(g, this.theme, this.th, cx, cy, vw, MAP.w); const s = this.ground.width / MAP.w, y = Math.max(cy, NORTH.ground + 44), d = cy + vh - y; g.drawImage(this.ground, cx * s, (y - NORTH.ground) * s, vw * s, d * s, cx, y, vw, d); }

  /* Feste Reihenfolge von unten nach oben: Boden und Flaches, Markierungen am Boden, alles Stehende nach Tiefe (y),
     Schatten am Himmel, Licht, Blasen und Schilder, Wetter, Steuerkreuz. Neues Stehendes gehört in list. */
  draw(dt) {
    const c = this.canvas, dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = this.g, z = (this.zoom = Math.max(W / 400, H / 900, 0.8)), t = this.t, h = this.hero, vw = W / z, vh = H / z;
    this.cam = { x: Math.max(0, Math.min(MAP.w - vw, h.x - vw / 2)), y: Math.max(NORTH.top, Math.min(MAP.h - vh, h.y - 50 + this.shift - vh / 2)) };
    this.vw = vw; this.vh = vh; const { x: cx, y: cy } = this.cam;
    g.setTransform(dpr * z, 0, 0, dpr * z, -cx * dpr * z, -cy * dpr * z);
    this.floor(g, cx, cy, vw, vh);
    const at = (x, y, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.scale(sx, sy); f(); g.restore(); };
    const seen = (o, m) => o.x > cx - m && o.x < cx + vw + m && o.y > cy - 40 && o.y < cy + vh + 260;
    for (const p of this.flat) if (seen(p, 150)) at(p.x, p.y, () => prop(g, p.n));
    if (this.near) { const [x, y] = this.near.at; g.globalAlpha = 0.45 + Math.sin(t * 5) * 0.2; dot(g, x, y, 38, 14, '#fff8dc'); g.globalAlpha = 1; }
    if (this.target) { g.globalAlpha = 0.6; dot(g, this.target[0], this.target[1], 12, 5, '#fff'); g.globalAlpha = 1; }
    const list = this.props.filter((p) => seen(p, p.low ? 40 : 150)).map((p) => ({ y: p.y, f: () => at(p.x, p.y, () => { if (p.tall) g.globalAlpha = p.a; prop(g, p.n); if (p.n.endsWith('brunnen')) { g.translate(0, -118 + Math.sin(t * 2) * 5); prop(g, 'stern', 0.9 + Math.sin(t * 3) * 0.05); if (this.segen > Date.now()) { g.translate(0, 118 - Math.sin(t * 2) * 5); funkelwasser(g, t); } } }, p.s * p.flip, p.s) }));

    for (const q of this.coins) if (seen(q, 30)) list.push({ y: q.y, f: () => at(q.hop > 0 ? q.x + (q.from[0] - q.x) * q.hop : q.x, q.hop > 0 ? q.y + (q.from[1] - q.y) * q.hop : q.y, () => { shadow(g, 0, 2, 12); g.translate(0, -20 - (q.hop > 0 ? Math.sin(q.hop * Math.PI) * 38 : 0) + Math.sin(t * 3 + q.o) * 3); g.rotate(Math.sin(t * 1.7 + q.o) * 0.1); prop(g, 'pawli', 0.36); }) });
    for (const q of this.left) if (seen(q, 60)) list.push({ y: q.y, f: () => at(q.x, q.y, () => { shadow(g, 0, 0, 24); prop(g, q.n, 0.78); }) });
    const lost = this.treat ? [...this.gifts, this.treat] : this.gifts; for (const q of lost) if (seen(q, 60)) list.push({ y: q.y, f: () => at(q.x, q.y, () => { shadow(g, 0, 0, 24); prop(g, 'geschenk', 0.9 + Math.sin(t * 3) * 0.02); }) });
    const sc = this.scene;
    if (sc?.phase === 'do') list.push({ top: 1, y: sc.cat.y, f: () => at(sc.cat.x, sc.cat.y - (sc.cat.spot?.[2] ?? 0), () => { sc.back(g, t); this.actor(g, sc, t); }) });
    for (const q of this.cats) if (!q.regie && seen(q, 90) && !(sc?.phase === 'do' && sc.cat === q) && !(this.riding && q === this.buddy)) list.push({ y: q.y, f: () => at(q.x, q.y - (q.spot?.[2] ?? 0), () => { const cat = CAT[q.id]; shadow(g, 0, 0, TYPES[cat.type].w, q.spot ? 0.14 : 0.24); if (q.moving) drawCatWalk(g, cat, q); else drawCat(g, cat, { t: t + q.id.length, mood: q.happy > 0 ? 'happy' : '', pose: q.happy > 0 ? '' : q.rest, idle: !q.rest, dir: q.dir < 0 ? -1 : 1 }); }, CS) });
    for (const np of this.npcs) if (seen(np, 90)) list.push({ y: np.y, f: () => at(np.x, np.y, () => { shadow(g, 0, 0, TYPES[CAT[np.npc].type].w); const near = this.near === np, dx = h.x - np.x; drawCat(g, CAT[np.npc], { t, pose: near && Math.abs(dx) > 24 ? 'side' : '', dir: dx < 0 ? -1 : 1, idle: !near }); }, CS) });
    for (const q of this.rollen) if (seen(q, 90) && !(sc?.phase === 'do' && sc.cat === q)) list.push({ y: q.y, f: () => at(q.x, q.y, () => { const cat = CAT[q.id]; shadow(g, 0, 0, TYPES[cat.type].w); if (q.moving) drawCatWalk(g, cat, q); else drawCat(g, cat, { t: t + q.id.length * 1.7, mood: q.happy > 0 ? 'happy' : '', pose: q.happy > 0 ? '' : q.look, dir: q.side ?? 1, idle: !q.look && !this.film }); }, CS) });
    list.push({ top: 1, y: h.y, f: () => at(h.x, h.y - (h.lift ?? 0), () => { if (!h.lift) shadow(g, 0, 0, 27); const sit = !!this.bench?.sat, acting = sc?.phase === 'do' && !h.moving && !sc.def.roam && !this.film; drawHero(g, this.state.hero, { t, phase: h.phase, moving: h.moving, face: sit ? 0 : acting ? -sc.side : h.dir, arms: acting ? sc.arms : this.bench?.jump && !sit ? 'cheer' : '', sit, mood: (sit || this.joy > t) && (this.joy > t || this.buddy?.happy > 0 || this.buddy?.rest === 'sleep') ? 'happy' : '' });
      if (this.riding) { const c = CAT[this.buddy.id], b = h.moving ? Math.abs(Math.sin(h.phase)) * 3 : Math.sin(t * 2.2) * 0.8; g.translate(0, -112 - b); g.scale(0.62, 0.62); drawCat(g, c, h.moving && Math.abs(h.dir) < 4 ? { t, pose: 'side', dir: h.dir < 0 ? -1 : 1 } : { t, pose: Math.abs(h.dir) > 2 ? 'back' : '', mood: this.buddy.happy > 0 ? 'happy' : '' }); } }, HS) });
    if (sc?.phase === 'do') list.push({ top: 1, y: Math.max(sc.cat.y, h.y) + 1, f: () => at(sc.cat.x, sc.cat.y - (sc.cat.spot?.[2] ?? 0), () => sc.front(g, t)) });
    if (this.selected && !sc && !(this.riding && this.selected === this.buddy)) { const b = this.selected; list.push({ y: b.y - 0.5, f: () => { g.globalAlpha = 0.75; g.strokeStyle = '#fff3c4'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(b.x, b.y - (b.spot?.[2] ?? 0) + 1, 26 + Math.sin(t * 5) * 2, 9, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }); }
    // Färbt eine Fähigkeit die Wiese ein, bleiben Veli und Figur hell und kommen danach
    const dim = sc?.phase === 'do' && sc.tint; list.sort((a, b) => a.y - b.y); for (const o of list) if (!(dim && o.top)) o.f();
    this.sleigh.draw(g);
    if (dim) { g.globalAlpha = sc.fade; g.fillStyle = sc.tint; g.fillRect(cx, cy, vw, vh); g.globalAlpha = 1; for (const o of list) if (o.top) o.f(); }
    this.mood(g, t, cx, cy, vw, vh);
    for (const q of lost) if (seen(q, 90)) at(q.x, q.y, () => { shine(g, t, 0.75); glitter(g, t + q.x); });
    if (sc?.phase === 'do' && sc.def.sky) at(sc.cat.x, sc.cat.y, () => sc.def.sky(sc, g, t));
    if (this.wish && !sc && !this.film && this.buddy && !this.care.has(this.buddy.id)) { const b = this.buddy, k = b.id && ['smol', 'spatz'].includes(CAT[b.id].type) ? 48 : 66; at(this.riding ? h.x + 34 : b.x, (this.riding ? h.y - 128 : b.y - k) + Math.sin(t * 2.6) * 2, () => wishBubble(g, this.wish, t, b.id)); }
    // Zeichen für Gespräche: Ausrufezeichen über der Hauptperson, Pünktchen über Veli, die etwas dazu sagen können
    if (!sc && !this.hold) { const hint = (x, y, text, w) => at(x, y + Math.sin(t * 3) * 2.5, () => { bubble(g, 0, 0, w, 25, '#ffe7a0'); g.font = '800 19px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = '#44303f'; g.fillText(text, 0, -13.5); }); for (const np of this.npcs) if (np.mark && seen(np, 60)) hint(np.x, np.y - 66 - (Math.hypot(np.at[0] - h.x, np.at[1] - h.y) < 300 ? 36 : 0), np.mark, 30); for (const q of this.cats) if (this.talk?.has(q.id) && q !== this.selected && !(this.riding && q === this.buddy) && seen(q, 40)) hint(q.x, q.y - 62 - (q.spot?.[2] ?? 0), '…', 34); this.careMarks(g, at, t); }
    if (!this.film && !sc?.tint) for (const s of this.places) { const d = Math.hypot(s.at[0] - h.x, s.at[1] - h.y); if (d > 300 || !seen(s, 60)) continue; at(s.x, s.y - s.top - 8 + Math.sin(t * 2.2) * 2, () => { g.font = '700 15px "Baloo 2"'; const q = this.state.scout, name = s.id === 'faehrte' && q ? `${CAT[q.id].name} ist auf Fährte` : s.name, w = g.measureText(name).width + 24, y = s.y - s.top - 8, hides = Math.abs(s.x - h.x) < w / 2 + 20 && y > h.y - 104 && y - 34 < h.y - 34; g.globalAlpha = Math.min(1, (300 - d) / 70) * (hides ? 0.25 : 1); bubble(g, 0, 0, w, 26, this.near === s ? '#ffe7a0' : '#fffaf0'); g.textAlign = 'center'; g.fillStyle = '#44303f'; g.fillText(name, 0, -15.5); }); }
    for (const p of this.pops) if (p.t > 0) at(p.x, p.y - p.t * 34, () => { g.globalAlpha = 1 - p.t ** 2; if (p.kind === 'heart') { g.scale(0.7, 0.7); blob(g, HEART, '#f0647f', 2.2); } else if (p.kind === 'star') blob(g, starPath(0, 0, 9), '#ffe58a', 1.6); else label(g, p.text ?? '+5', 0, 0, 20, p.kind === 'scout' ? '#bdf0c8' : '#ffe08a'); });
    for (const q of this.rollen) if (q.say) { const u = t - q.say.t0; if (u > q.say.len) q.say = null; else speech(g, q.say.text, q.x, q.y - (CAT[q.id].type === 'spatz' ? 50 : 66), { x0: cx, W: vw, a: Math.min(1, u * 6, (q.say.len - u) * 4), name: CAT[q.id].name }); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.weather.draw(g, W, H, t, dt);
    if (this.stick?.drag) { const s = this.stick; dot(g, s.x, s.y, 48, 48, 'rgba(255,250,235,.35)'); dot(g, s.x + s.dx * 30, s.y + s.dy * 30, 24, 24, 'rgba(255,250,235,.92)', 1.8); }
  }
}

/** Nach einem Neujahrswunsch schillert das Wasser im Brunnen in allen Farben */
function funkelwasser(g, t) {
  g.save(); for (const [y, rx, ry, a] of [[-9, 60, 21, 0.62], [-58.5, 24, 6.4, 0.7]]) { g.save(); g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, 7); if (y > -20) g.rect(-11, -52, 22, 50); g.clip('evenodd'); g.globalCompositeOperation = 'hard-light'; g.globalAlpha = a; const m = g.createLinearGradient(-rx, 0, rx, 0); for (let i = 0; i <= 6; i++) m.addColorStop(i / 6, `hsl(${(i * 60 + t * 70) % 360} 92% 66%)`); g.fillStyle = m; g.fillRect(-rx, y - ry, rx * 2, ry * 2); g.restore(); }
  for (let i = 0; i < 20; i++) { const u = (t * (0.5 + (i % 4) * 0.12) + i * 0.37) % 1, a = i * 2.4, r = 0.3 + ((i * 0.618) % 1) * 0.68, x = Math.cos(a) * 58 * r, y = -10 + Math.sin(a) * 19 * r - u * (26 + (i % 5) * 9); g.globalAlpha = Math.sin(u * Math.PI); blob(g, starPath(x, y, 2 + 3.6 * Math.sin(u * Math.PI), 4, 0.32), `hsl(${(i * 47 + t * 40) % 360} 100% 82%)`, 0); } g.restore();
}

/** Dreht Schritt für Schritt über die Zwischenansichten statt schlagartig umzuspringen. */
export function turnTo(o, goal, dt, step) {
  o.goalDir = goal; o.turn -= dt; if (o.dir === goal || o.turn > 0) return;
  const d = (((goal - o.dir + 12) % 8) + 8) % 8 - 4; // −4 … 3
  o.dir += d > 0 ? 1 : -1; if (o.dir > 4) o.dir -= 8; if (o.dir < -3) o.dir += 8; o.turn = step;
}
