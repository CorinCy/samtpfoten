// Der Norden des Hubs: Treppen durch die Torii, das Schreingebiet auf dem Hügel und der Himmel dahinter.
// Koordinaten wie in js/world.js. Die Wiese beginnt bei y = 0, alles darüber hat negative y-Werte.
import { dot, line, shade, starPath } from './draw/pen.js';
import { seeded } from './draw/scene.js';

/** top: oberer Bildrand (Himmel), ground: ab hier Boden, rim: Zaun am Abgrund, stairs: Treppe von oben nach unten, half: halbe Treppenbreite */
export const NORTH = { top: -1250, ground: -930, rim: -880, stairs: [-205, 214], half: 66, x: 650 };
/** Ist dieser Punkt schon oben am Schrein? */
export const onHill = (y) => y < -190;

// img: Bild in assets/welt, at: Stehplatz davor, top: Höhe des Namensschilds, flat: liegt am Boden. sprung: Ziel der Katzensprünge
export const STATIONS_N = [
  { id: 'wunsch', name: 'Wunschtafeln', label: 'Wunsch abgeben', x: 300, y: -560, at: [300, -516], top: 128, img: 'ema' },
  { id: 'essen', name: 'Süßigkeitenstand', label: 'Naschen', x: 1000, y: -470, at: [1000, -426], top: 164, img: 'essen' },
  { id: 'hanabi', name: 'Hanabi', label: 'Feuerwerk ansehen', x: 1080, y: -752, at: [1072, -768], top: 104, img: 'matte', flat: true },
];
/** Ziele der Katzensprünge. ohne img steht dort schon eine Katze, wie auf dem Wunschbrunnen. need: Eintrag im Spielstand, der das Ziel freischaltet */
export const SPRUNG = [
  { id: 'schrein', name: 'Schrein', x: 472, y: -616, at: [472, -574], need: 'schrein' },
  { id: 'resort', name: 'Pfotenresort', x: 852, y: 440, at: [852, 482] },
  { id: 'brunnen', name: 'Wunschbrunnen', x: 650, y: 900, at: [650, 962], fest: true },
  { id: 'laden', name: 'Kleiderladen', x: 262, y: 1462, at: [262, 1504] },
];
export const STATUES = SPRUNG.filter((s) => !s.fest).map((s) => ({ id: `sprung:${s.id}`, name: 'Katzensprung', label: 'Katzensprung', x: s.x, y: s.y, at: s.at, top: 92, img: 'statue' }));

export const SOLID_N = [[552, -686, 46], [600, -690, 52], [650, -694, 56], [700, -690, 52], [748, -686, 46], [254, -574, 24], [300, -576, 26], [346, -574, 24], [936, -486, 32], [978, -488, 34], [1022, -488, 34], [1064, -486, 32]];
export const PATHS_N = ['M600 520C500 510 470 440 494 370C510 310 640 330 650 214', 'M650 -205C646 -320 654 -430 650 -590', 'M650 -360C780 -350 880 -390 1000 -420', 'M650 -440C520 -470 420 -500 300 -508', 'M1000 -420C1100 -470 1120 -640 1080 -735', 'M650 -470C590 -500 520 -530 474 -566'];

/** Hält Figur und Begleitung auf Wiese, Treppe und Hügel */
export function bounds(o, map) {
  const [t0, t1] = NORTH.stairs, wide = NORTH.half - 12;
  if (o.y >= 312) { o.x = Math.max(86, Math.min(map.w - 86, o.x)); o.y = Math.min(map.h - 96, o.y); return; }
  if (o.y <= t0 - 8) { o.x = Math.max(92, Math.min(map.w - 92, o.x)); o.y = Math.max(NORTH.rim + 32, o.y); return; }
  // Am Fuß der Treppe ist mehr Platz als auf den Stufen
  const half = o.y > t1 + 8 ? 104 : wide, off = Math.abs(o.x - NORTH.x) - half; if (off <= 0) return;
  const down = 312 - o.y, up = o.y - (t0 - 8);
  if (o.y > t1 + 8 ? down < off : down < 14) o.y = 312; else if (up < 14) o.y = t0 - 8; else if (o.y > t1 && o.y - t1 < off) o.y = Math.max(o.y, t1 + 9); else o.x = NORTH.x + Math.sign(o.x - NORTH.x) * half;
}

/** Hang, Stützmauer und Treppe auf den Boden malen */
export function slope(g, th, w) {
  const rng = seeded(907), [t0, t1] = NORTH.stairs, X = NORTH.x, H = NORTH.half, dark = th.spooky ? '#3c3a58' : th.snow ? '#7f8fc4' : th.palm ? '#a87c50' : '#3f6b4c', stone = th.snow ? '#b3abc4' : th.spooky ? '#80768c' : th.palm ? '#c9b494' : '#b0a398';
  const m = g.createLinearGradient(0, t0, 0, t1 + 60); m.addColorStop(0, dark); m.addColorStop(1, `${dark}00`); g.globalAlpha = 0.6; g.fillStyle = m; g.fillRect(0, t0, w, t1 + 60 - t0); g.globalAlpha = 1;
  // Mauer am Rand des Hügels
  g.fillStyle = shade(stone, -0.42); g.fillRect(0, t0, w, 78);
  for (let row = 0; row < 4; row++) for (let x = -20 - (row % 2) * 22; x < w; ) { const b = 34 + rng() * 26, y = t0 + 3 + row * 18.5; g.fillStyle = shade(stone, [-0.16, -0.06, 0.04][Math.floor(rng() * 3)] - row * 0.05); g.beginPath(); g.roundRect(x + 1.5, y, b - 3, 16, 5); g.fill(); g.fillStyle = 'rgba(255,250,240,.2)'; g.beginPath(); g.roundRect(x + 5, y + 2, b - 12, 4, 2); g.fill(); x += b; }
  g.fillStyle = th.snow ? '#f6f8ff' : shade(th.ground, 0.06); g.beginPath(); g.moveTo(0, t0 - 8); g.lineTo(w, t0 - 8); for (let x = w; x >= 0; x -= 14) g.quadraticCurveTo(x - 4, t0 + 4 + rng() * 9, x - 14, t0 + 3); g.fill();
  // Treppe
  g.fillStyle = shade(stone, -0.5); g.beginPath(); g.roundRect(X - H - 17, t0 - 4, H * 2 + 34, t1 - t0 + 14, 5); g.fill();
  const n = 26, step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) {
    const y = t0 + i * step; g.fillStyle = shade(stone, 0.1 - (i % 2) * 0.04); g.fillRect(X - H, y, H * 2, step - 4.6); g.fillStyle = shade(stone, -0.26); g.fillRect(X - H, y + step - 4.6, H * 2, 4.6);
    for (let k = 0, x = X - H + 18 + (i % 2) * 14; x < X + H - 8; x += 26 + rng() * 14, k++) line(g, new Path2D(`M${x} ${y + 1}v${step - 1}`), 'rgba(70,50,76,.24)', 1); g.fillStyle = 'rgba(255,250,240,.34)'; g.fillRect(X - H, y, H * 2, 1.8);
    if (th.snow) { g.fillStyle = '#f4f7ff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X + s * (H - 4), y + 4, 15 + rng() * 14, 5, 0, 0, 7); g.fill(); } } else if (!th.palm && rng() < 0.7) { const s = rng() < 0.5 ? -1 : 1; for (let k = 0; k < 3; k++) line(g, new Path2D(`M${X + s * (H - 4 - k * 4)} ${y + step - 1}l${-s * 2} -7`), shade(th.leaf[k % 2], -0.05), 1.7); }
  }
  for (const s of [-1, 1]) { const x = s < 0 ? X - H - 15 : X + H; g.fillStyle = shade(stone, -0.12); g.beginPath(); g.roundRect(x, t0 - 8, 15, t1 - t0 + 16, 5); g.fill(); g.fillStyle = th.snow ? '#f4f7ff' : shade(stone, 0.16); g.beginPath(); g.roundRect(x + 2, t0 - 8, 9, t1 - t0 + 10, 4); g.fill(); }
}

/** Gegenstände auf Hang und Hügel. add(Bild, x, y, Radius, Größe, Spiegelung) */
export function furnish(add, th, T, w) {
  const rng = seeded(5113), X = NORTH.x;
  for (let r = 0; r < 5; r++) for (let i = 0; i < 16; i++) { const x = -10 + i * 88 + (r % 2) * 44 + (rng() - 0.5) * 18, y = 140 - r * 57 + (rng() - 0.5) * 12; if (Math.abs(x - X) > 122 && x < w + 30) add(T(`baum${1 + Math.floor(rng() * 3)}`), x, y, 0, 0.86 + rng() * 0.2, rng() < 0.5 ? -1 : 1); }
  for (const [y, s] of [[206, 1], [66, 0.96], [-66, 0.96], [-196, 1.08]]) add('torii', X, y, 0, s);
  for (const y of [-262, -392]) for (const s of [-1, 1]) add('toro', X + s * 92, y, 13, 1, s); for (const s of [-1, 1]) add('toro', X + s * 104, 238, 12, 1, s);
  for (let i = 0; i < 16; i++) { add('zaunrot', 42 + i * 82, NORTH.rim); if (Math.abs(42 + i * 82 - X) > 110) add('zaunrot', 42 + i * 82, NORTH.stairs[0] + 4); }
  for (let i = 0; i < 6; i++) { add(T(`baum${((i + 1) % 3) + 1}`), 28 + (i % 2) * 16, -256 - i * 112, 0, 1); add(T(`baum${(i % 3) + 1}`), w - 28 - (i % 2) * 16, -230 - i * 112, 0, 1); }
  add('schrein', X, -660); add('bank', 800, -300, 34); add('bank', 172, -700, 34);
  for (const [x, y] of [[430, -712], [864, -700]]) add(T('deko'), x, y, 26, 0.9); for (const [x, y] of [[152, -480], [1160, -360], [880, -806], [420, -812], [1170, -590]]) add(T('busch'), x, y, 28);
  for (const [n, x, y, s] of [['baum2', 160, -812, 1], ['baum1', 890, -590, 0.95], ['baum3', 1170, -262, 1], ['baum2', 170, -300, 0.95], ['stein', 540, -806, 1], ['stein', 1130, -500, 0.9]]) add(n === 'stein' ? n : T(n), x, y, 20, s);
}
export const LAMPS_N = [[650 - 78, -660 - 84, 90], [650 + 78, -660 - 84, 90], [650, -726, 110], [918, -562, 80], [1082, -562, 80], [1000, -546, 90]];
export const BENCHES_N = [[800, -300], [172, -700]];

/* ---------- Himmel und Berge ---------- */
const skies = new Map(), SK = 1.5;
/** Wie shade(), gibt aber wieder einen Hexwert zurück und lässt sich deshalb schachteln */
const tone = (c, k) => `#${shade(c, k).match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join('')}`;
/** Bergkette: Gipfel als [x, Höhe] über der Linie y, mit Licht von links und Schnee auf den Kuppen */
function ridge(g, w, y, peaks, base, lit, cap, rng) {
  for (const [x, h, b] of peaks) {
    const edge = (s) => { const p = []; for (let i = 1; i <= 7; i++) { const q = i / 7; p.push([x + s * b * (q ** 1.18) + (rng() - 0.5) * 6, y - h * (1 - q) + (rng() - 0.5) * 5]); } return p; }, L = edge(-1), R = edge(1), at = (p) => p.map(([a, c]) => `L${a} ${c}`).join('');
    g.fillStyle = base; g.fill(new Path2D(`M${x} ${y - h}${at(R)}V${y + 60}H${x - b}${at([...L].reverse())}Z`)); g.fillStyle = lit; g.fill(new Path2D(`M${x} ${y - h}${at(L)}L${x - b * 0.2} ${y}L${x + b * 0.03} ${y - h * 0.34}L${x - b * 0.1} ${y - h * 0.52}L${x + b * 0.05} ${y - h * 0.74}Z`));
    if (cap && h > 60) { const k = 0.34, c = h * k, a = b * k ** (1 / 1.18); g.fillStyle = cap; g.fill(new Path2D(`M${x} ${y - h}L${x + a * 0.55} ${y - h + c * 0.62}L${x + a * 0.98} ${y - h + c * 1.12}L${x + a * 0.5} ${y - h + c * 0.86}L${x + a * 0.24} ${y - h + c * 1.34}L${x} ${y - h + c * 0.9}L${x - a * 0.3} ${y - h + c * 1.4}L${x - a * 0.5} ${y - h + c * 0.9}L${x - a} ${y - h + c * 1.1}L${x - a * 0.52} ${y - h + c * 0.6}Z`)); }
  }
}
/** Weiter Himmel mit Bergen in der Ferne, einmal je Jahreszeit gemalt. night: Nachthimmel für das Feuerwerk */
export function skyline(id, th, w = 1300, h = 400, night = th.spooky || th.xmas) {
  const key = `${id}|${w}|${h}|${night}`; let c = skies.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = Math.round(w * SK); c.height = Math.round(h * SK); const g = c.getContext('2d'), rng = seeded(311); g.scale(SK, SK);
  const [a, b] = night ? (th.spooky ? ['#231a4a', '#a5628c'] : ['#141a4a', '#6d5aa0']) : th.sky, y = h - 34, m = g.createLinearGradient(0, 0, 0, y); m.addColorStop(0, a); m.addColorStop(0.55, tone(a, 0.22)); m.addColorStop(1, b); g.fillStyle = m; g.fillRect(0, 0, w, h);
  const sx = w * 0.27, sy = y - h * 0.5; if (night) { for (let i = 0; i < 120; i++) { g.globalAlpha = 0.35 + rng() * 0.6; g.fillStyle = '#fff6d8'; g.fill(starPath(rng() * w, rng() * y * 0.8, 0.9 + rng() * 2, 4, 0.4)); } g.globalAlpha = 1; } else for (const [r, o] of [[150, 0.1], [104, 0.14], [66, 0.24]]) dot(g, sx, sy, r, r, `rgba(255,246,214,${o})`);
  dot(g, sx, sy, 30, 30, night ? '#fff1c6' : th.schrein ? '#ffb38a' : '#fff4c4');
  for (const [x, q, s] of [[0.1, 0.2, 1], [0.44, 0.34, 0.8], [0.63, 0.13, 1.15], [0.9, 0.3, 0.9]]) { g.globalAlpha = night ? 0.28 : 0.9; for (const [dx, dy, r] of [[-46, 5, 15], [-22, -3, 22], [6, -7, 25], [32, 0, 19], [54, 6, 12]]) dot(g, w * x + dx * s, y * q + dy * s, r * s * 1.3, r * s * 0.62, night ? '#8f88c4' : '#fffaf2'); g.globalAlpha = 1; }
  const far = tone(b, night ? -0.1 : -0.12), mid = tone(a, night ? 0.12 : -0.02), snow = th.palm ? '' : night ? 'rgba(214,220,255,.75)' : '#fbfcff', u = h / 400;
  ridge(g, w, y, [[60, 120, 190], [330, 92, 170], [1010, 108, 190], [1240, 136, 200]].map(([x, p, q]) => [x * w / 1300, p * u, q]), far, tone(far, 0.16), '', rng);
  // Der große Berg in der Mitte
  ridge(g, w, y, [[w * 0.62, 226 * u, 300]], tone(mid, -0.06), tone(mid, 0.12), snow || '#fff4e2', rng);
  ridge(g, w, y, [[150, 84, 170], [430, 66, 150], [1130, 88, 170], [880, 50, 150]].map(([x, p, q]) => [x * w / 1300, p * u, q]), tone(mid, -0.2), tone(mid, -0.08), th.snow ? snow : '', rng);
  const fog = g.createLinearGradient(0, y - 74, 0, y + 6); fog.addColorStop(0, 'rgba(255,255,255,0)'); fog.addColorStop(1, night ? 'rgba(150,136,210,.6)' : 'rgba(255,250,242,.82)'); g.fillStyle = fog; g.fillRect(0, y - 74, w, 84);
  // Bewaldete Hügel davor, ganz vorn Baumspitzen unterhalb des Hangs
  const wood = night ? tone(th.leaf[0], -0.5) : tone(th.leaf[0], th.snow ? 0.24 : -0.02); for (const [dy, k, n, s] of [[-4, 0.22, 70, 11], [16, 0.02, 56, 17]]) { const col = tone(wood, k); g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= n; i++) { const x = (i / n) * w, t = y + dy - Math.sin(i * 0.37 + dy) * 9 - Math.sin(i * 0.11) * 8; if (th.palm) g.lineTo(x, t); else { g.lineTo(x - s * 0.55, t + s); g.lineTo(x, t - s * (0.7 + rng() * 0.7)); g.lineTo(x + s * 0.55, t + s); } } g.lineTo(w, h); g.fill(); if (th.snow && !night) { g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < n * 2; i++) dot(g, rng() * w, y + dy + rng() * 14, 5 + rng() * 6, 2, 'rgba(255,255,255,.6)'); } }
  skies.set(key, c); if (skies.size > 3) skies.delete(skies.keys().next().value); return c;
}
/** Himmel hinter dem Hügel. Er wandert langsamer mit als der Boden, dadurch wirken die Berge weit weg */
export function drawSky(g, id, th, cx, cy, vw, w) {
  const h = NORTH.ground + 60 - NORTH.top; g.drawImage(skyline(id, th, w, h), cx * 0.45, NORTH.top, w, h);
  // Hügelkante vor dem Himmel
  g.fillStyle = th.ground; g.beginPath(); g.moveTo(cx - 4, NORTH.ground + 80); for (let q = Math.floor(cx / 26) * 26 - 26; q < cx + vw + 30; q += 26) g.quadraticCurveTo(q + 6, NORTH.ground + 34 + Math.sin(q * 0.7) * 5, q + 26, NORTH.ground + 42); g.lineTo(cx + vw + 4, NORTH.ground + 80); g.fill();
}
