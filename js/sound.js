// Kleine, im Browser erzeugte Töne, Tierlaute aus assets/laute/ und der Soundtrack aus assets/musik/.
import { CAT, tierVon } from './data.js';
import { HUM, LOOPS, TRACKS } from './music-index.js';

let ac, on = true;
export const setSound = (v) => { on = v; if (!v) purr(''); };
const tone = (f, f2, at, len, type = 'sine', vol = 0.12) => {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + len + 0.02);
};
/** Kleine Musikstücke laufen über einen eigenen Regler, damit hush(false) sie mittendrin ausblenden kann */
let ziel = null, stueck = null;
const solo = (fn) => { ziel = stueck = ac.createGain(); stueck.connect(room()); try { fn(); } finally { ziel = null; } };
/** Kurzes Rauschen: Schnee, Luft, Atem. f: Mitte des Frequenzbands */
let noise;
function hiss(at, len, f, vol, q = 0.8) {
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; src.buffer = noise; src.loop = true;
  b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(b).connect(g).connect(ziel ?? ac.destination); src.start(t, Math.random() * 0.5); src.stop(t + len + 0.02);
}
/** Tiefe, warme Silbe: Stimmton durch die Klangfarbe eines „o“, davor ein Hauch */
function ho(at, f, len) {
  hiss(at, 0.12, 650, 0.05); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at + 0.05; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.1, t); o.frequency.exponentialRampToValueAtTime(f * 0.86, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26, t + 0.06); g.gain.setValueAtTime(0.26, t + len * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [c, q, v] of [[430, 6, 1], [780, 8, 0.55], [2500, 9, 0.06]]) { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.frequency.value = c; b.Q.value = q; k.gain.value = v; o.connect(b).connect(k).connect(g); }
  g.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
/** Gesungene Silbe: Sägezahn durch zwei Formanten [f1, f2] */
function vokal(at, f, len, [a, b]) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.03); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.setValueAtTime(0.16, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [c, q, v] of [[a, 5, 1], [b, 8, 0.6]]) { const n = ac.createBiquadFilter(), k = ac.createGain(); n.type = 'bandpass'; n.frequency.value = c; n.Q.value = q; k.gain.value = v; o.connect(n).connect(k).connect(g); }
  g.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
/* Wunschbrunnen und Fähigkeiten: Glocken und Flächen mit Nachhall, damit sie groß und weit klingen */
let hall;
/** Eingang des Halls: ein Teil direkt, ein Teil über einen erzeugten Raum, am Ende ein Begrenzer gegen Übersteuern */
function room() {
  if (hall) return hall; hall = ac.createGain(); hall.gain.value = 2.2; const n = Math.floor(ac.sampleRate * 2.4), b = ac.createBuffer(2, n, ac.sampleRate), c = ac.createConvolver(), wet = ac.createGain(), end = ac.createDynamicsCompressor();
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * (0.75 - 0.6 * (i / n)); d[i] = low * (1 - i / n) ** 3.2; } } // hohe Töne verklingen zuerst
  c.buffer = b; wet.gain.value = 0.55; end.threshold.value = -10; end.ratio.value = 8; hall.connect(end); hall.connect(c).connect(wet).connect(end); end.connect(ac.destination); return hall;
}
/** Glocke: Grundton und zwei leise Obertöne, die schneller verklingen */
function bell(f, at, len = 1.4, vol = 0.08) { for (const [k, v, l] of [[1, 1, 1], [2.01, 0.32, 0.55], [4.07, 0.1, 0.25]]) voiceOf('sine', f * k, f * k, at, len * l, vol * v, 0.006); }
/** Fläche: schwillt an und wieder ab */
const pad = (f, at, len, vol = 0.03) => { for (const d of [0.997, 1.003]) voiceOf('triangle', f * d, f * d, at, len, vol, len * 0.4); };
function voiceOf(type, f, f2, at, len, vol, attack) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ziel ?? room()); o.start(t); o.stop(t + len + 0.02);
}
/** Luftzug, der sich von f nach f2 bewegt */
function wind(at, len, f, f2, vol) {
  hiss(9, 0.01, 100, 0.0002); const src = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; src.buffer = noise; src.loop = true; b.type = 'bandpass'; b.Q.value = 1.4;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + len); src.connect(b).connect(g).connect(room()); src.start(t); src.stop(t + len + 0.02);
}
const PENTA = [523.25, 587.33, 659.26, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760]; // C-Dur-Pentatonik, passt in jeder Reihenfolge zusammen
/** Tempo und Länge der Weihnachtsmelodie, die Szene in js/interact.js richtet sich danach */
export const CAROL = { achtel: 0.17, takte: 6 };
const SOUNDS = {
  // Der Wunsch: Münze, Flug, Wasser, aufsteigende Lichter, Farben, Spannung, Auftritt
  muenze: () => { bell(1975, 0, 0.9, 0.06); bell(2637, 0.05, 1.1, 0.05); wind(0.05, 0.8, 500, 2600, 0.05); },
  platsch: () => { voiceOf('sine', 460, 120, 0, 0.22, 0.2, 0.008); hiss(0.01, 0.4, 900, 0.4); hiss(0.03, 0.5, 2600, 0.14); [0.16, 0.27, 0.41].forEach((d, i) => voiceOf('sine', 900 + i * 260, 1500 + i * 300, d, 0.07, 0.05, 0.006)); },
  quelle: () => { [130.8, 196, 293.7, 392].forEach((f, i) => pad(f, i * 0.12, 3.6, 0.022)); wind(0, 2, 300, 1500, 0.03); },
  licht: (i = 0) => bell(PENTA[i % 10], 0, 1.3, 0.06),
  farbe: (r) => { if (r === 5) { [523.25, 659.26, 987.77, 1318.51].forEach((f, i) => bell(f, i * 0.05, 2.2, 0.065)); pad(130.8, 0, 2, 0.05); } else if (r === 4) { bell(587.33, 0, 1.4, 0.05); bell(880, 0.05, 1.4, 0.05); } else bell(659.26, 0, 0.9, 0.03); },
  spannung: () => { voiceOf('triangle', 98, 392, 0, 1.25, 0.06, 1); voiceOf('triangle', 147, 588, 0, 1.25, 0.04, 1); wind(0, 1.25, 260, 4200, 0.08); for (let i = 0; i < 9; i++) bell(PENTA[i], 0.08 + i * 0.12 - i * i * 0.002, 0.5, 0.018 + i * 0.003); },
  wunsch3: () => { [523.25, 659.26, 783.99].forEach((f, i) => bell(f, i * 0.07, 1.2, 0.07)); },
  wunsch4: () => { [440, 587.33, 739.99, 880].forEach((f, i) => bell(f, i * 0.07, 1.7, 0.075)); pad(293.66, 0, 1.6, 0.04); pad(440, 0, 1.6, 0.03); },
  wunsch5: () => { [523.25, 659.26, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => bell(f, i * 0.075, 2.8, 0.08)); [130.8, 261.6, 329.6, 392].forEach((f) => pad(f, 0, 3.4, 0.04)); [2093, 2637, 3136, 2349, 3520, 2793].forEach((f, i) => bell(f, 0.6 + i * 0.13, 1, 0.018)); wind(0, 1.6, 5200, 900, 0.05); },
  tick: (i = 0) => bell(PENTA[4 + i], 0, 0.7, 0.05),
  // Fähigkeiten der Veli mit 5 Sternen
  funkeln: () => [1046.5, 1318.51, 1567.98, 2093, 2637].forEach((f, i) => bell(f, i * 0.09, 1.2, 0.035)), stern: () => { wind(0, 0.6, 3800, 900, 0.04); bell(1567.98, 0.45, 1.4, 0.05); },
  eis: () => [2349, 2793, 3520].forEach((f, i) => bell(f * (0.97 + Math.random() * 0.06), i * 0.07, 0.8, 0.03)), wirbel: () => wind(0, 1.9, 420, 1700, 0.3),
  puff: () => { wind(0, 0.45, 1300, 260, 0.2); voiceOf('sine', 220, 70, 0, 0.35, 0.1, 0.01); }, flattern: () => { for (let i = 0; i < 9; i++) hiss(i * 0.085, 0.06, 620 + (i % 2) * 260, 0.16); },
  // Glanz-Tricks und Foto-Studio
  oiiai: () => { [[430, 780], [300, 2300], [300, 2300], [800, 1250], [300, 2300], [430, 780], [300, 2300], [300, 2300], [800, 1250], [300, 2300]].forEach((q, i) => vokal(i * 0.145, [560, 700, 660, 760, 640][i % 5], 0.135, q)); wind(0, 1.5, 500, 2200, 0.12); },
  aufloesen: () => { wind(0, 1.5, 2600, 500, 0.12); [1760, 1567.98, 1318.51, 1046.5, 880].forEach((f, i) => bell(f, i * 0.2, 1, 0.026)); }, plopp: () => { voiceOf('sine', 260, 900, 0, 0.12, 0.2, 0.006); bell(1046.5, 0.08, 0.9, 0.05); },
  tick2: () => { bell(783.99, 0, 0.7, 0.05); bell(1174.66, 0.09, 0.9, 0.05); }, kette: () => { for (let i = 0; i < 6; i++) bell(2600 + (i % 3) * 420, i * 0.045, 0.16, 0.022); }, uhrtick: () => { hiss(0, 0.03, 3600, 0.4, 3); hiss(0.25, 0.03, 2500, 0.3, 3); },
  klick: () => { hiss(0, 0.04, 3000, 0.45, 2); hiss(0.09, 0.05, 1500, 0.4, 1.5); }, ladung: () => [1046.5, 1318.51, 1760, 2093].forEach((f, i) => bell(f, i * 0.06, 1.1, 0.045)),
  // „Let it snow“: Schellen im Takt, darüber ein paar freie Glöckchen, etwa fünf Sekunden
  schneezeit: () => solo(() => {
    for (let i = 0; i < 22; i++) { const v = (i % 4 === 0 ? 0.034 : i % 2 ? 0.016 : 0.024) * Math.min(1, (24 - i) / 6); for (const f of [3150, 4210, 5480]) voiceOf('sine', f * (1 + (i % 3) * 0.01), f, 0.2 + i * 0.22, 0.17, v * 0.5, 0.005); hiss(0.2 + i * 0.22, 0.07, 6800, v * 0.8, 1.2); }
    [[0, 1046.5], [0.44, 1318.51], [0.88, 1567.98], [1.54, 1318.51], [1.76, 1760], [2.64, 1567.98], [3.08, 1174.66], [3.52, 1318.51], [4.4, 1046.5]].forEach(([at, f]) => bell(f, 0.2 + at, 1.6, 0.06)); [261.63, 220, 293.66, 261.63].forEach((f, i) => { pad(f, 0.1 + i * 1.25, 1.7, 0.018); pad(f * 1.5, 0.1 + i * 1.25, 1.7, 0.012); });
  }),
  // „Glöckchen“: kurze Fassung des ukrainischen Neujahrslieds „Schtschedryk“ (Mykola Leontowytsch, 1916, gemeinfrei), bekannt als „Carol of the Bells“
  carol: () => solo(() => {
    const e = CAROL.achtel, [g, a, b, c, d] = [783.99, 880, 932.33, 1046.5, 1174.66], figur = (at, [x, y, z], v) => [[0, x], [2, y], [3, x], [4, z]].forEach(([n, f]) => bell(f, at + n * e, n === 0 || n === 4 ? 0.9 : 0.6, v));
    for (let i = 0; i < CAROL.takte; i++) { const at = i * 6 * e; figur(at, [b, a, g], 0.075); if (i >= 2) { const f = [196, 174.61, 155.56, 146.83][i - 2]; bell(f, at, 1.5, 0.07); bell(f * 2, at, 1.2, 0.03); } if (i >= 4) figur(at, [d, c, b], 0.045); }
    [196, 392, 466.16, 587.33, 783.99].forEach((f, i) => bell(f, CAROL.takte * 6 * e + i * 0.05, 2, 0.06));
  }),
  geschenkda: () => { wind(0, 0.5, 900, 3600, 0.05); [783.99, 1174.66, 1567.98].forEach((f, i) => bell(f, 0.1 + i * 0.07, 1, 0.05)); }, fund: () => [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => bell(f, i * 0.08, 1.3, 0.06)),
  // Hanabi und Flammen: Pfeifen beim Aufsteigen, dumpfer Knall mit Knistern
  rakete: () => { voiceOf('sine', 520 + Math.random() * 160, 1500 + Math.random() * 300, 0, 0.85, 0.018, 0.3); wind(0, 0.9, 900, 3400, 0.05); }, knall: (r) => { const v = 0.12 + Math.min(0.3, +r || 0.2) * 0.4; voiceOf('sine', 120, 38, 0, 0.7, v, 0.004); hiss(0, 0.5, 420, v * 1.3, 0.7); for (let i = 0; i < 8; i++) hiss(0.35 + Math.random() * 0.9, 0.03, 3800 + Math.random() * 2400, 0.06, 2); },
  knistern: () => { for (let i = 0; i < 22; i++) hiss(0.3 + Math.random() * 1.8, 0.03, 3400 + Math.random() * 3000, 0.07, 2); [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => bell(f, 0.1 + i * 0.08, 2.2, 0.04)); }, flamme: (i = 0) => { hiss(0, 0.22, 700 + (+i || 0) * 90, 0.16, 0.9); bell(PENTA[(+i || 0) % 10] / 2, 0, 1, 0.05); },
  // Katzensprung: Anlauf, Absprung, Landung. Neujahrswunsch: Schreinglocke und aufsteigende Töne
  sprung: () => { voiceOf('triangle', 260, 920, 0, 0.32, 0.12, 0.01); wind(0.05, 0.9, 500, 3000, 0.12); [659.26, 880, 1174.66, 1567.98].forEach((f, i) => bell(f, 0.3 + i * 0.09, 1, 0.04)); }, landung: () => { voiceOf('sine', 420, 180, 0, 0.16, 0.16, 0.006); bell(1046.5, 0.05, 0.9, 0.05); hiss(0, 0.12, 900, 0.12); },
  schrein: () => { for (const [d, v] of [[0, 1], [0.42, 0.6]]) { for (const [f, k] of [[392, 1], [588, 0.6], [1058, 0.4], [1568, 0.2]]) bell(f, d, 2.6, 0.06 * v * k); hiss(d, 0.12, 2400, 0.05 * v, 2); } [523.25, 659.26, 783.99, 1046.5, 1318.51].forEach((f, i) => bell(f, 0.95 + i * 0.1, 1.6, 0.045)); },
  // Laute einzelner Tierarten, für die es keine Aufnahme gibt (siehe STIMMEN)
  picken: () => { for (let i = 0; i < 6; i++) { const at = i * 0.13 + (i % 3) * 0.02; hiss(at, 0.03, 2600 + (i % 2) * 700, 0.3, 3); voiceOf('sine', 1500, 900, at, 0.03, 0.03, 0.004); } },
  mampfen: () => { for (let i = 0; i < 5; i++) { hiss(i * 0.21, 0.12, 900 + (i % 2) * 260, 0.22, 1.4); hiss(i * 0.21 + 0.07, 0.07, 2100, 0.07, 1); } },
  schnabel: () => { for (let i = 0; i < 3; i++) { voiceOf('triangle', 620 - i * 40, 430, i * 0.1, 0.09, 0.06, 0.008); hiss(i * 0.1, 0.07, 1500, 0.06); } },
  silbe: (id) => { const f = STIMMEN[tierVon(id)].silbe * (CAT[id] ? pitchOf(id) : 1) * (0.92 + Math.random() * 0.2); tone(f, f * 1.12, 0, 0.055, 'triangle', 0.04); },
  coin: () => { tone(880, 900, 0, 0.09, 'triangle'); tone(1320, 1330, 0.07, 0.16, 'triangle'); },
  tap: () => tone(520, 640, 0, 0.07, 'triangle', 0.07),
  jump: () => tone(320, 720, 0, 0.18, 'triangle', 0.09),
  bad: () => tone(240, 110, 0, 0.28, 'sawtooth', 0.06),
  hit: () => { tone(1040, 1560, 0, 0.09, 'triangle', 0.1); tone(1560, 1580, 0.05, 0.1, 'sine', 0.06); },
  schnee: () => hiss(0, 0.16, 1500, 0.22), wurf: () => { hiss(0, 0.14, 700, 0.1); tone(300, 520, 0, 0.12, 'triangle', 0.05); }, staub: () => hiss(0, 0.3, 3200, 0.07), krach: () => { hiss(0, 0.45, 600, 0.35); tone(160, 60, 0, 0.3, 'triangle', 0.14); },
  // Glöckchen eines vorbeifliegenden Schlittens und ein leises „Ho-Ho-Ho“
  schellen: () => { for (let i = 0; i < 26; i++) { const at = i * 0.27 + (i % 2) * 0.03, v = Math.sin(((i + 1) / 27) * Math.PI) * 0.03 * (i % 4 ? 0.7 : 1); for (const f of [3150, 4210, 5480, 6890]) tone(f * (1 + (i % 3) * 0.012), f * 0.995, at, 0.16, 'sine', v); } },
  hoho: () => [0, 0.5, 1].forEach((d, i) => ho(d, [128, 120, 108][i], i === 2 ? 0.5 : 0.32)),
  place: () => tone(260, 180, 0, 0.1, 'triangle', 0.12),
  reveal3: () => [523, 659].forEach((f, i) => tone(f, f, i * 0.09, 0.25, 'triangle')),
  reveal4: () => [523, 659, 784].forEach((f, i) => tone(f, f, i * 0.09, 0.32, 'triangle')),
  reveal5: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, i * 0.09, 0.5, 'triangle', 0.13)),
};
/** cat: Kennung des Veli, damit jedes mit seiner eigenen Stimme antwortet. Bei Tönen der Wünsche die Nummer oder Seltenheit */
export function play(name, cat) {
  if (!on) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    if (ANLASS.includes(name)) { const s = STIMMEN[tierVon(cat)][name]; if (Array.isArray(s)) call(s, cat); else if (s) SOUNDS[s](); return; }
    SOUNDS[name]?.(cat);
  } catch { /* Ton ist Beiwerk */ }
}

/* ---------- Tierlaute ---------- */
/** Anlässe, zu denen ein Veli einen Laut von sich gibt: gerufen oder gestreichelt, zufrieden, beim Fressen, empört */
export const ANLASS = ['meow', 'froh', 'futter', 'empoert'];
// Jede Tierart hat ihre eigenen Laute, es gibt keinen Ersatz von einer anderen. Neue Tierart: hier eintragen und in TIERE (js/data.js).
// Liste: Aufnahmen aus assets/laute/, eine davon wird zufällig gewählt. Text: erzeugter Ton aus SOUNDS. Leer: bleibt still.
// schnurren, schlaf: Schleifen beim Streicheln und Dösen; silbe: Tonhöhe der Stimme in Gesprächen
export const STIMMEN = {
  katze: { meow: ['miau', 'miau2', 'miau3', 'miau4', 'miau5', 'miau6', 'miau7', 'gurren1'], froh: ['gurren1', 'gurren2'], futter: ['futter'], empoert: '', schnurren: 'schnurren', schlaf: 'schlaf', silbe: 460 },
  eule: { meow: ['eule1', 'eule2', 'eule3'], froh: ['eule1', 'eule3'], futter: 'picken', empoert: 'schnabel', schnurren: '', schlaf: '', silbe: 310 },
  spatz: { meow: ['spatz1', 'spatz2', 'spatz3', 'spatz4', 'spatz6'], froh: ['spatz2', 'spatz5'], futter: 'picken', empoert: ['spatz6'], schnurren: '', schlaf: '', silbe: 760 },
  schaf: { meow: ['schaf1', 'schaf2', 'schaf3'], froh: ['schaf2', 'schaf3'], futter: 'mampfen', empoert: ['schaf3'], schnurren: '', schlaf: '', silbe: 235 },
};
const PITCH = { klassik: 1, chonk: 0.84, longboi: 0.94, floof: 0.92, smol: 1.24, zoomie: 1.1 }, laute = new Map(); let hum = null, called = 0;
/** Große Katzen klingen tiefer, kleine höher, dazu hat jedes Veli eine kleine eigene Verschiebung */
export const pitchOf = (id) => { const c = CAT[id]; return c ? (PITCH[c.type] ?? 1) * (0.95 + ([...id].reduce((a, q) => a * 31 + q.charCodeAt(0), 7) % 11) / 100) : 1; };
function laut(name) { let e = laute.get(name); if (!e) { e = { b: null }; laute.set(name, e); fetch(`assets/laute/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((d) => ac.decodeAudioData(d)).then((b) => { e.b = b; }).catch(() => laute.delete(name)); } return e.b; }
function call(l, cat) {
  const b = laut(l[Math.floor(Math.random() * l.length)]); if (!b || ac.currentTime - called < 0.25) return; called = ac.currentTime;
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.playbackRate.value = pitchOf(cat) * (0.97 + Math.random() * 0.06); g.gain.value = 0.7; src.connect(g).connect(ac.destination); src.start();
}
/** Schnurren, solange es gebraucht wird: 'schnurren' beim Streicheln, 'schlaf' beim Dösen, leer für Stille. Nur Tierarten, die das können */
export function purr(name, cat) {
  const want = (on && name && STIMMEN[tierVon(cat)][name]) || ''; if ((hum?.name ?? '') === want && (!want || hum.cat === cat)) return;
  if (hum) { hum.voice.stop(0.5); hum = null; } if (!want) return;
  try { ac ??= new AudioContext(); const b = laut(want); if (!b) return; const v = voice(b, want === 'schlaf' ? 0.45 : 0.6, 0.35); Object.assign(v.src, { loop: true, loopStart: HUM[want].a, loopEnd: HUM[want].b }); v.src.playbackRate.value = 0.5 + pitchOf(cat) / 2; v.src.start(0, HUM[want].a); hum = { name: want, cat, voice: v }; } catch { /* Ton ist Beiwerk */ }
}

/* ---------- Soundtrack ---------- */
const VOLUME = { bg: 0.42, takt: 0.8 }, files = new Map();
let musicOn = true, wanted = '', bg = null, touched = false;
/** Entpackte Musik braucht rund 20 MB je Track, deshalb bleiben höchstens zwei im Speicher. */
function track(name) {
  let p = files.get(name); if (p) files.delete(name);
  p ??= fetch(`assets/musik/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((d) => ac.decodeAudioData(d));
  files.set(name, p); p.catch(() => files.delete(name));
  while (files.size > 2) files.delete(files.keys().next().value);
  return p;
}
function voice(buffer, volume, fade, out = ac.destination) {
  const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; src.buffer = buffer; src.connect(g).connect(out);
  g.gain.setValueAtTime(fade ? 0.0001 : volume, t); if (fade) g.gain.linearRampToValueAtTime(volume, t + fade);
  return { src, stop(len = 0.8) { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, len / 4); try { src.stop(n + len + 0.2); } catch { /* lief noch nicht */ } } };
}
// Zwischendurch läuft einmal eine Fassung der „Pfotensonate“, danach wieder das Thema der Saison. HUB: Sekunden, die das Thema am Stück spielt
export const HUB = [150, 225], ZWISCHEN = { tag: 72.4, nacht: 78 }, PASSEND = 0.8;
/** Von 6 bis 18 Uhr meist „Tag“, sonst meist „Nacht“, aber nie immer */
export const sonate = (hour, rng = Math.random) => ((hour >= 6 && hour < 18) === rng() < PASSEND ? 'tag' : 'nacht');
async function follow() {
  const name = musicOn && touched ? wanted : ''; if ((bg?.hub ?? '') === name) return;
  bg?.voice?.stop(1.2); bg = null; if (name) start(name, name);
}
/** hub: gewünschtes Thema, name: was gerade spielt (das Thema oder eine Sonate) */
async function start(hub, name) {
  const me = (bg = { hub, name }), loop = LOOPS[name];
  try {
    const b = await track(name); if (bg !== me) return;
    me.voice = voice(b, VOLUME.bg, 0.8, hubOut()); if (loop) Object.assign(me.voice.src, { loop: true, loopStart: loop.a, loopEnd: loop.b }); me.voice.src.start(); if (name !== 'buehne') me.end = ac.currentTime + (loop ? HUB[0] + Math.random() * (HUB[1] - HUB[0]) : b.duration - 3);
  } catch { if (bg !== me) return; if (loop) bg = null; else start(hub, hub); }
}
// Die Uhr des Tons steht im Hintergrund still, deshalb zählt sie und nicht die Uhrzeit
if (typeof document !== 'undefined') setInterval(() => { if (!bg?.end || ac.currentTime < bg.end) return; const { hub, name, voice: v } = bg; v.stop(3.2); start(hub, name === hub ? sonate(new Date().getHours()) : hub); }, 500);
/** Regler für die Hintergrundmusik, damit sie beim Wünschen Platz macht */
let hubGain, quiet = false, still = false;
const hubLevel = () => (still ? 0.0001 : quiet ? 0.22 : 1);
function hubOut() { if (!hubGain) { hubGain = ac.createGain(); hubGain.gain.value = hubLevel(); hubGain.connect(ac.destination); } return hubGain; }
export function duck(v) { quiet = v; if (hubGain) hubGain.gain.setTargetAtTime(hubLevel(), ac.currentTime, v ? 0.25 : 0.9); }
/** Musik der Wiese ganz ausblenden, solange ein Glanz-Trick seine eigene spielt. false blendet beides zurück */
export function hush(v) { still = v && on; if (hubGain) hubGain.gain.setTargetAtTime(hubLevel(), ac.currentTime, v ? 0.18 : 0.7); if (!v && stueck) { stueck.gain.setTargetAtTime(0, ac.currentTime, 0.12); stueck = null; } }
/** Hintergrundmusik wechseln: Name aus LOOPS oder leer für Stille */
export function background(name) { wanted = name; follow(); }
export function setMusic(v) { musicOn = v; follow(); }
// Browser erlauben Ton erst nach der ersten Berührung. Im Hintergrund schweigt das Spiel.
const wake = () => { try { ac ??= new AudioContext(); if (ac.state !== 'running' && !document.hidden) ac.resume(); if (!touched) for (const n of new Set(Object.values(STIMMEN).flatMap((s) => [...ANLASS.flatMap((a) => (Array.isArray(s[a]) ? s[a] : [])), s.schnurren, s.schlaf]).filter(Boolean))) laut(n); touched = true; follow(); } catch { /* Ton ist Beiwerk */ } };
if (typeof document !== 'undefined') { for (const e of ['pointerup', 'keydown']) addEventListener(e, wake, true); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); }); }

/** Track des Pfotentakts (Name aus TRACKS). time(): undefined lädt noch, null ohne Musik (dann zählt das Spiel selbst), sonst Sekunden seit dem ersten Schlag */
export function pawAct(name) {
  const { start: first, lead, first: heard } = TRACKS[name];
  let state = musicOn ? undefined : null, t0 = 0, v = null, gone = false;
  if (musicOn) (async () => {
    ac ??= new AudioContext(); ac.resume(); const b = await track(name); if (gone) return;
    // Manche Browser lassen beim Entpacken etwas Stille am Anfang stehen. Wo der erste Ton liegen muss, ist bekannt, der Rest ist die Verschiebung.
    const d = b.getChannelData(0), max = (heard + 0.2) * b.sampleRate; let i = 0; while (i < max && Math.abs(d[i]) < 0.03) i++; const late = i < max ? Math.max(0, i / b.sampleRate - heard) : 0;
    v = voice(b, VOLUME.takt, 0); t0 = ac.currentTime + 0.15 + late + first; v.src.start(ac.currentTime + 0.15); state = 1;
  })().catch(() => { state = null; });
  const now = () => { const t = ac.currentTime - t0 - (ac.outputLatency || 0); return t + lead[0] * Math.max(0, 1 - Math.max(0, t) / lead[1]); };
  return {
    time: () => (state !== 1 ? state : ac.state === 'running' ? now() : null),
    stop(len = 0.9) { gone = true; v?.stop(len); v = null; state = null; },
  };
}
