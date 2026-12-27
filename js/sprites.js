// Lädt die PNG-Sprites aus assets/ und zeichnet sie. Hier liegt keine Grafik, nur die Belegung der Zellen.
import { SCALE, WELT } from './sprite-index.js';
import { ramp, tint } from './tint.js';
import { TYPES } from './data.js';

export const SKIN = ['#ffe3cd', '#f9cba6', '#e3a77c', '#c08158', '#935d41', '#694132'];
export const HAIR_COLORS = ['#4a3b4c', '#7a4a34', '#a9604f', '#c98a4a', '#f0ca72', '#d9623a', '#ea94b2', '#8d7bd0', '#5aa8bd', '#e8e4ee'];
export const EYES = ['#8a5a34', '#5f9a4a', '#4486c4', '#8f63c6', '#d08a3c', '#64707f'];
export const CLOTHES = ['#cc5562', '#e08a3c', '#e8bd52', '#5f9d5c', '#46988c', '#5279c0', '#7f65b4', '#dd84a4', '#605769', '#a8713f'];
export const HAIR = { wellen: 'Wellen', bob: 'Bob', lang: 'Lang', kurz: 'Kurz', zoepfe: 'Zöpfe', dutt: 'Dutt', locken: 'Locken', pferdeschwanz: 'Pferdeschwanz', doppeldutt: 'Doppeldutt', flechtzopf: 'Flechtzopf', hime: 'Glatt mit Pony', strubbel: 'Strubbelig', braids: 'Braids', undercut: 'Undercut', igel: 'Stachelig', scheitel: 'Seitenscheitel', vorhang: 'Mittelscheitel' };
export const OUTFITS = { mantel: 'Jacke', hoodie: 'Hoodie', kleid: 'Kleid', latzhose: 'Latzhose', umhang: 'Umhang', strick: 'Norwegerpulli', daunen: 'Daunenjacke', matrose: 'Matrosenkleid', yukata: 'Yukata', regen: 'Regenmantel', sommer: 'T-Shirt & Shorts', cafe: 'Café-Kleid', pyjama: 'Pfoten-Pyjama', blazer: 'Schuluniform', katze: 'Katzenkostüm', fell: 'Wintermantel', sternen: 'Sternenkleid', vahti: 'Vahti-Uniform', hemd: 'Karohemd', college: 'Collegejacke', weste: 'Weste mit Fliege' };
// So heißen die Stücke, wenn die männliche Figur sie trägt. Der Schnitt dazu steht in OUTFITS_M (tools/art/hero.js).
const OUTFITS_M = { kleid: 'Hemd & Hosenträger', matrose: 'Matrosenanzug', cafe: 'Barista-Schürze', sternen: 'Sternenmantel' };
export const outfitName = (id, figur) => (figur === 'm' && OUTFITS_M[id]) || OUTFITS[id];
export const EXTRAS = { nichts: 'Nichts', muetze: 'Mütze', katzenohren: 'Katzenohren', brille: 'Brille', schleife: 'Schleife', blume: 'Blume', strohhut: 'Strohhut', kopfhoerer: 'Kopfhörer', hexenhut: 'Hexenhut', krone: 'Krone', weihnachtsmuetze: 'Weihnachts\u00admütze' };
/** Ansprache und Gesicht der Figur. Texte richten sich über say() in js/text.js danach. */
export const FIGUR = { w: 'Weiblich (sie)', m: 'Männlich (er)' };
// Womit eine neue Figur anfängt. Beim Wechsel der Figur im ersten Editor kommt der andere Vorschlag.
export const LOOK = { w: { hair: 'wellen', outfit: 'mantel', extra: 'muetze' }, m: { hair: 'scheitel', outfit: 'vahti', extra: 'nichts' } };
// Schnitte, die der Zufall für männliche Figuren nimmt. Von Hand ist jede Mischung erlaubt.
const CUT_M = { hair: ['undercut', 'igel', 'scheitel', 'vorhang', 'kurz', 'strubbel', 'locken', 'braids'], extra: ['nichts', 'muetze', 'katzenohren', 'brille', 'strohhut', 'kopfhoerer', 'hexenhut', 'krone', 'weihnachtsmuetze'] };
export const DEFAULT_HERO = { name: '', figur: 'w', skin: 0, hair: 'wellen', hairColor: 2, eyes: 1, outfit: 'mantel', outfitColor: 4, extra: 'muetze' };
/** has(Art, Name): Gehört das Stück der Figur? Stücke aus dem Laden kommen erst nach dem Kauf vor. */
export function randomHero(has = () => true, figur = 'w') {
  const n = (a) => Math.floor(Math.random() * a.length), k = (kind, o) => { const l = Object.keys(o).filter((q) => has(kind, q) && (figur !== 'm' || !CUT_M[kind] || CUT_M[kind].includes(q))); return l[n(l)]; };
  return { figur, skin: n(SKIN), hair: k('hair', HAIR), hairColor: n(HAIR_COLORS), eyes: n(EYES), outfit: k('outfit', OUTFITS), outfitColor: n(CLOTHES), extra: k('extra', EXTRAS) };
}

/* ---------- Laden ---------- */
const store = new Map();
/** Bild anfordern. Gibt { bmp, done } zurück; bmp ist null, bis es geladen ist. */
export function img(name) {
  let e = store.get(name);
  if (!e) {
    e = { bmp: null };
    e.done = (async () => {
      for (let i = 0; i < 3 && !e.bmp; i++) try { const r = await fetch(`assets/${name}.png`); if (!r.ok) throw new Error(r.status); e.bmp = await createImageBitmap(await r.blob()); } catch { await new Promise((q) => setTimeout(q, 300 * (i + 1))); }
      if (!e.bmp) store.delete(name);
      return e.bmp;
    })();
    store.set(name, e);
  }
  return e;
}
/** Katzenbilder freigeben, die gerade niemand braucht. Jede Katze belegt entpackt rund 11 MB. */
export function trimCats(keep) { for (const [n, e] of store) if (/^katzen\/(?!gross)/.test(n) && e.bmp && !keep.includes(n.slice(7))) { e.bmp.close(); store.delete(n); } }
export const load = (names) => Promise.all(names.map((n) => img(n).done));

/* ---------- Umgebung ---------- */
// Diese Stücke haben ein verschneites Gegenstück unter assets/welt/schnee/
export const SNOWY = ['torii', 'schrein', 'essen', 'ema', 'toro', 'statue', 'zaunrot', 'brunnen', 'teich', 'tor', 'tafel', 'buehne', 'laterne', 'zaun', 'bank', 'stein', 'beet', 'stumpf', 'wegweiser', 'laube', 'katzenhaus', 'fass', 'kiste', 'laden', 'brett', 'studio'];
/** Umgebungsbild am Standpunkt (0, 0) zeichnen */
export function prop(g, name, s = 1) {
  const b = img(`welt/${name}`).bmp, [w, h, ox, oy] = WELT[name];
  if (b) g.drawImage(b, -ox * s, -oy * s, (b.width / SCALE) * s, (b.height / SCALE) * s);
}
export const shadow = (g, x, y, rx, a = 0.22) => { g.fillStyle = `rgba(52,34,62,${a})`; g.beginPath(); g.ellipse(x, y, rx, rx * 0.3, 0, 0, 7); g.fill(); };

/* ---------- Richtungen ---------- */
// Gemalt sind fünf Ansichten von vorn (0) über rechts (2) bis hinten (4), links wird gespiegelt.
const NAMES = { down: 0, right: 2, up: 4, left: -2 };
const view = (d) => { const n = typeof d === 'string' ? NAMES[d] : d; return [Math.abs(n), n < 0 ? -1 : 1]; };
/** Bewegung → Richtung −3 … 4. old hält die Richtung an den Grenzen stabil. */
export function dirOf(dx, dy, old = 0) {
  const a = Math.atan2(dx, dy) / (Math.PI / 4), diff = ((a - old + 12) % 8) - 4;
  if (Math.abs(diff) < 0.62) return old;
  const r = Math.round(a); return r === -4 ? 4 : r;
}

/* ---------- Katzen ---------- */
const CC = { w: 208, h: 208, k: 2.85, ox: 104, oy: 190 }, CU = 2.5; // CU: Spieleinheiten je Zeicheneinheit
export const CAT_POSE = { sit: 40, blink: 41, happy: 42, cross: 43, side: 44, sideBlink: 45, sideHappy: 46, back: 47, sleep: 48, sleep2: 49, jump: 50, swipe: 51, swipe2: 52, dance: 53, dance2: 54, eat: 55, peace: 64, peace2: 65, uhr: 66, uhr2: 67, uhr3: 68, spiel: 58 };
// Ruheanimationen je Typ: Zellen 56–59 (act) und 60–63 (act2), Bildfolge und Dauer eines Bildes
const LOOP = [[0, 1, 2, 3], 0.2], SLOW = [[0, 1, 2, 3], 0.7], REACH = [[0, 1, 2, 2, 2, 2, 3, 0], 0.24];
const PLAY = { klassik: [LOOP, SLOW], chonk: [[[0, 1, 2, 3], 0.17], SLOW], longboi: [REACH, [[0, 1, 2, 3], 0.45]], floof: [[[0, 1, 2, 3], 0.26], SLOW], smol: [[[0, 1, 2, 1], 0.17], [[0, 1, 2, 3], 0.15]], zoomie: [[[0, 1, 0, 1, 0, 1, 2, 3, 3], 0.13], REACH], eule: [[[0, 1, 2, 3, 3, 3, 2, 1, 0, 0], 0.17], [[0, 1, 2, 2, 1, 3], 0.36]], spatz: [[[0, 1, 2, 1, 0, 0], 0.16], [[0, 1, 2, 2, 1, 3], 0.3]], schaf: [[[0, 1, 2, 3, 1, 2, 3, 0], 0.4], [[1, 2, 1, 2, 3, 0], 0.14]] };
const actCell = (cat, i, t) => { const [seq, d] = (PLAY[cat.type] ?? PLAY.klassik)[i]; return 56 + i * 4 + seq[Math.floor(t / d) % seq.length]; };
/** Weg je Schrittfolge: große Katzen machen große Schritte */
export const catStride = (cat) => WALK.cat * (TYPES[cat.type].amp / 5.6);
function catCell(g, id, n, dir) {
  const b = img(`katzen/${id}`).bmp; if (!b) return;
  const s = CU / CC.k; g.save(); if (dir < 0) g.scale(-1, 1);
  g.drawImage(b, (n % 8) * CC.w, Math.floor(n / 8) * CC.h, CC.w, CC.h, -CC.ox * s, -CC.oy * s, CC.w * s, CC.h * s); g.restore();
}
// Große Haltungen unter assets/katzen/foto: Zelle im Spritesheet → Platz im großen Bild
const FOTO = { 64: 0, 65: 1, 67: 2, 46: 3, 48: 4, 53: 5, 52: 6, 58: 7 };
/** Sitzende Katze, Höhe etwa 105. hd: Haltungen des Foto-Studios in groß. pose: Name aus CAT_POSE oder leer für vorn mit Stimmung */
export function drawCat(g, cat, { t = 0, mood = '', pose = '', dir = 1, idle = false, hd = false } = {}) {
  let n = CAT_POSE[pose] ?? CAT_POSE.sit;
  if (!pose) n = mood === 'happy' ? 42 : mood === 'cross' ? 43 : t % 4.3 < 0.13 ? 41 : 40;
  if (pose === 'side') n = mood === 'happy' ? 46 : t % 4.1 < 0.13 ? 45 : 44;
  if (pose === 'sleep') n = t % 2.8 < 1.4 ? 48 : 49;
  if (pose === 'dance') n = t % 0.56 < 0.28 ? 53 : 54;
  if (pose === 'eat') n = t % 0.7 < 0.4 ? 55 : 46;
  if (pose === 'act' || pose === 'act2') n = actCell(cat, pose === 'act' ? 0 : 1, t);
  // Zwischendurch zeigt jede Katze von allein, was ihr Typ gern macht
  if (idle && !pose && !mood) { const q = t % 15; if (q > 5 && q < 7.6) n = actCell(cat, 0, q - 5); else if (q > 11) n = actCell(cat, 1, q - 11); }
  const m = g.getTransform(), size = Math.hypot(m.a, m.b) * CU, still = n >= 40 && n <= 43, breath = 1 + Math.sin(t * 2.4) * 0.008;
  g.save(); g.scale(1, breath);
  // Große Darstellung nimmt das große Bild, sobald es geladen ist
  const big = still && size > CC.k * 1.25 ? img(`katzen/gross/${cat.id}`).bmp : null;
  const foto = hd && FOTO[n] !== undefined ? img(`katzen/foto/${cat.id}`).bmp : null;
  if (big) { const w = big.width / 4, s = (CU / CC.k) * (CC.w / w); g.drawImage(big, (n - 40) * w, 0, w, big.height, -CC.ox * (CU / CC.k), -CC.oy * (CU / CC.k), w * s, big.height * s); } else if (foto) { const w = foto.width / 4, i = FOTO[n], s = CU / CC.k; g.scale(dir < 0 ? -1 : 1, 1); g.drawImage(foto, (i % 4) * w, i > 3 ? w : 0, w, w, -CC.ox * s, -CC.oy * s, CC.w * s, CC.h * s); } else catCell(g, cat.id, n, dir);
  g.restore();
}
/** Laufende Katze. phase: 2π je Schrittfolge. dir: Richtung wie bei dirOf */
export function drawCatWalk(g, cat, { phase = 0, dir = 2, air = false } = {}) {
  const [row, flip] = view(dir), f = ((Math.floor((phase / (Math.PI * 2)) * 8) % 8) + 8) % 8;
  catCell(g, cat.id, air ? CAT_POSE.jump : row * 8 + f, flip);
}
const thumbs = new Map();
/** Kleines Einzelbild für Karten, damit die Sammlung wenig Speicher braucht */
export async function catThumb(id, shape = '') {
  const key = id + shape; if (thumbs.has(key)) return thumbs.get(key);
  const r = await fetch(`assets/katzen/gross/${id}.png`), b = await createImageBitmap(await r.blob()), c = document.createElement('canvas'), w = b.width / 4;
  c.width = c.height = 256; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; // Ausschnitt an die Katze anpassen, kleine Typen bleiben trotzdem sichtbar kleiner
  g.drawImage(b, 0, 0, w, w, 0, 0, 64, 64); const a = g.getImageData(0, 0, 64, 64).data; let x0 = 64, x1 = 0, y0 = 64, y1 = 0; for (let i = 0; i < 4096; i++) if (a[i * 4 + 3] > 60) { const x = i % 64, y = i >> 6; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const q = Math.max(x1 - x0, y1 - y0, 40) * 1.08, u = w / 64; g.clearRect(0, 0, 256, 256); g.drawImage(b, ((x0 + x1 - q) / 2) * u, (y1 - q * 0.97) * u, q * u, q * u, 0, 0, 256, 256); b.close();
  if (shape) { g.globalCompositeOperation = 'source-in'; g.fillStyle = shape; g.fillRect(0, 0, 256, 256); }
  thumbs.set(key, c); return c;
}

/* ---------- Figur ---------- */
const HC = { w: 224, h: 256, k: 2.32, ox: 112, oy: 242 }, HU = 1.2;
export const HERO_POSE = { idle: 40, blink: 45, blink45: 46, happy: 47, wave: 48, wave2: 49, up: 50, happy45: 51, pet: 52, cheer: 53, cheer2: 54, blink90: 55, sit: 56, sit2: 57, sitBlink: 58, sitHappy: 59, sitHappy2: 60, sitPet: 61 };
// Haut der männlichen Figur: überall gleich, außer wo Arme oder Beine frei sind
const HAUT_M = { sommer: 'sommer_m', yukata: 'yukata_m', cafe: 'cafe_m' };
const wear = (id, figur) => (figur === 'm' ? `${id}_m` : id);
const layersOf = (h, d) => [[`${d}haare_${h.hair}_hinten`, HAIR_COLORS[h.hairColor]], [`${d}haut_${h.figur === 'm' ? HAUT_M[h.outfit] ?? 'm' : h.outfit}`, SKIN[h.skin]], [`${d}augen${h.figur === 'm' ? '_m' : ''}`, EYES[h.eyes]], [`${d}kleidung_${wear(h.outfit, h.figur)}`, CLOTHES[h.outfitColor]], [`${d}haare_${h.hair}_vorn`, HAIR_COLORS[h.hairColor]], ...(h.extra === 'nichts' ? [] : [[`${d}extra_${h.extra}`, HAIR_COLORS[h.hairColor]]])];
const keyOf = (h) => [h.figur === 'm', h.skin, h.hair, h.hairColor, h.eyes, h.outfit, h.outfitColor, h.extra].join();
const colored = new Map(), looks = new Map();
/** Eingefärbter Ausschnitt einer Ebene. Zuletzt benutzte bleiben im Zwischenspeicher. */
function layer(name, color, cell) {
  const key = `${name}|${color}|${cell}`; let c = colored.get(key);
  if (c) { colored.delete(key); colored.set(key, c); return c; }
  const b = img(name).bmp; if (!b) return null;
  const w = cell < 0 ? b.width : b.width / 3; c = document.createElement('canvas'); c.width = w; c.height = b.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, cell < 0 ? 0 : -cell * w, 0);
  const d = g.getImageData(0, 0, w, b.height); tint(d.data, ramp(color)); g.putImageData(d, 0, 0);
  if (cell >= 0) { colored.set(key, c); if (colored.size > 24) colored.delete(colored.keys().next().value); }
  return c;
}
/** Fertiges Spritesheet der eigenen Figur; wird einmal je Aussehen zusammengesetzt */
export function heroSheet(h) {
  const key = keyOf(h); let e = looks.get(key);
  if (!e) {
    e = { sheet: null }; looks.set(key, e); if (looks.size > 2) looks.delete(looks.keys().next().value);
    const L = layersOf(h, 'figur/');
    e.done = load(L.map((l) => l[0])).then(async (all) => {
      if (all.some((b) => !b)) { looks.delete(key); return; }
      const c = document.createElement('canvas'); c.width = all[0].width; c.height = all[0].height; const g = c.getContext('2d');
      for (const [n, col] of L) { g.drawImage(layer(n, col, -1), 0, 0); await new Promise((r) => setTimeout(r)); }
      e.sheet = c;
    });
  }
  return e;
}
const HD = {};
/** Figur, Höhe etwa 125. face: Name oder Richtungszahl; phase: 2π je Schrittfolge */
export function drawHero(g, h, { t = 0, phase = 0, moving = false, face = 'down', arms = '', mood = '', sit = false } = {}) {
  const [row, flip] = view(face), m = g.getTransform(), size = Math.hypot(m.a, m.b) * HU, wave = t % 0.7 < 0.35;
  let n = 40 + row;
  if (sit) { const s = Math.sin(t * 2.6) > 0; n = arms === 'pet' ? 61 : mood === 'happy' ? (s ? 59 : 60) : t % 3.9 < 0.12 ? 58 : s ? 56 : 57; } else if (moving && !arms) n = row * 8 + (((Math.floor((phase / (Math.PI * 2)) * 8) % 8) + 8) % 8);
  else if (arms === 'up') n = 50; else if (arms === 'wave') n = wave ? 48 : 49; else if (arms === 'pet') n = 52; else if (arms === 'cheer') n = wave ? 53 : 54;
  else if (mood === 'happy' && row < 2) n = row ? 51 : 47; else if (t % 3.9 < 0.12 && row < 3) n = [45, 46, 55][row];
  g.save(); if (flip < 0) g.scale(-1, 1); if (!moving) g.scale(1, 1 + Math.sin(t * 2.2) * 0.006);
  const hd = { 40: 0, 45: 1, 47: 2, 48: 2, 49: 2 }[n], s = HU / HC.k;
  if (hd !== undefined && size > HC.k * 1.3) {
    const key = `${keyOf(h)}|${hd}`; let c = HD[key];
    if (!c) { const parts = layersOf(h, 'figur/gross/').map(([p, col]) => layer(p, col, hd)); if (parts.every(Boolean)) { c = document.createElement('canvas'); c.width = parts[0].width; c.height = parts[0].height; const q = c.getContext('2d'); for (const p of parts) q.drawImage(p, 0, 0); for (const k of Object.keys(HD).slice(0, -5)) delete HD[k]; HD[key] = c; } }
    c ??= HD.last; if (c) { HD.last = c; g.drawImage(c, -HC.ox * s, -HC.oy * s, HC.w * s, HC.h * s); g.restore(); return; }
  }
  const b = heroSheet(h).sheet;
  if (b) g.drawImage(b, (n % 8) * HC.w, Math.floor(n / 8) * HC.h, HC.w, HC.h, -HC.ox * s, -HC.oy * s, HC.w * s, HC.h * s);
  g.restore();
}
export const heroReady = (h) => heroSheet(h).done;
export const WALK = { hero: 63 * HU, cat: 30 * CU }; // zurückgelegter Weg je Schrittfolge, damit die Füße nicht rutschen

/** Kleines Bild eines Kleidungsstücks für den Laden, eingefärbt */
export async function wearThumb(kind, id, color, figur = 'w') {
  const n = `figur/gross/${kind === 'outfit' ? `kleidung_${wear(id, figur)}` : `extra_${id}`}`; await load([n]); const b = layer(n, color, 0), c = document.createElement('canvas'); c.width = c.height = 160; if (!b) return c;
  const a = b.getContext('2d').getImageData(0, 0, b.width, b.height).data; let x0 = b.width, x1 = 0, y0 = b.height, y1 = 0;
  for (let y = 0; y < b.height; y += 3) for (let x = 0; x < b.width; x += 3) if (a[(y * b.width + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const q = Math.max(x1 - x0, y1 - y0) * 1.1; c.getContext('2d').drawImage(b, (x0 + x1 - q) / 2, (y0 + y1 - q) / 2, q, q, 0, 0, 160, 160); return c;
}
