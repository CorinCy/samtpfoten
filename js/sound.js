// Kleine, im Browser erzeugte Töne und der Soundtrack aus assets/musik/.
import { LOOPS, PAWACT } from './music-index.js';

let ac, on = true;
export const setSound = (v) => { on = v; };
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
const SOUNDS = {
  coin: () => { tone(880, 900, 0, 0.09, 'triangle'); tone(1320, 1330, 0.07, 0.16, 'triangle'); },
  tap: () => tone(520, 640, 0, 0.07, 'triangle', 0.07),
  jump: () => tone(320, 720, 0, 0.18, 'triangle', 0.09),
  bad: () => tone(240, 110, 0, 0.28, 'sawtooth', 0.06),
  meow: () => { tone(620, 940, 0, 0.13, 'triangle', 0.09); tone(940, 520, 0.12, 0.26, 'triangle', 0.09); },
  hit: () => { tone(1040, 1560, 0, 0.09, 'triangle', 0.1); tone(1560, 1580, 0.05, 0.1, 'sine', 0.06); },
  purr: () => [0, 0.09, 0.18].forEach((d) => tone(150, 130, d, 0.08, 'sawtooth', 0.03)),
  place: () => tone(260, 180, 0, 0.1, 'triangle', 0.12),
  reveal3: () => [523, 659].forEach((f, i) => tone(f, f, i * 0.09, 0.25, 'triangle')),
  reveal4: () => [523, 659, 784].forEach((f, i) => tone(f, f, i * 0.09, 0.32, 'triangle')),
  reveal5: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, i * 0.09, 0.5, 'triangle', 0.13)),
};
export function play(name) {
  if (!on) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    SOUNDS[name]();
  } catch { /* Ton ist Beiwerk */ }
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
function voice(buffer, volume, fade) {
  const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; src.buffer = buffer; src.connect(g).connect(ac.destination);
  g.gain.setValueAtTime(fade ? 0.0001 : volume, t); if (fade) g.gain.linearRampToValueAtTime(volume, t + fade);
  return { src, stop(len = 0.8) { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, len / 4); try { src.stop(n + len + 0.2); } catch { /* lief noch nicht */ } } };
}
async function follow() {
  const name = musicOn && touched ? wanted : ''; if ((bg?.name ?? '') === name) return;
  bg?.voice?.stop(1.2); bg = name ? { name } : null; const me = bg; if (!me) return;
  try {
    const b = await track(name); if (bg !== me) return;
    me.voice = voice(b, VOLUME.bg, 0.8); Object.assign(me.voice.src, { loop: true, loopStart: LOOPS[name].a, loopEnd: LOOPS[name].b }); me.voice.src.start();
  } catch { if (bg === me) bg = null; }
}
/** Hintergrundmusik wechseln: wiese, winter, sommer oder leer für Stille */
export function background(name) { wanted = name; follow(); }
export function setMusic(v) { musicOn = v; follow(); }
// Browser erlauben Ton erst nach der ersten Berührung. Im Hintergrund schweigt das Spiel.
const wake = () => { try { ac ??= new AudioContext(); if (ac.state !== 'running' && !document.hidden) ac.resume(); touched = true; follow(); } catch { /* Ton ist Beiwerk */ } };
if (typeof document !== 'undefined') { for (const e of ['pointerup', 'keydown']) addEventListener(e, wake, true); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); }); }

/** „Paw Act“ für den Pfotentakt. time(): undefined lädt noch, null ohne Musik (dann zählt das Spiel selbst), sonst Sekunden seit dem ersten Schlag */
export function pawAct() {
  let state = musicOn ? undefined : null, t0 = 0, v = null, gone = false;
  if (musicOn) (async () => {
    ac ??= new AudioContext(); ac.resume(); const b = await track('pawact'); if (gone) return;
    // Manche Browser lassen beim Entpacken etwas Stille am Anfang stehen. Der Track beginnt sofort, also zählt der erste hörbare Wert.
    const d = b.getChannelData(0); let i = 0; while (i < 9600 && Math.abs(d[i]) < 0.03) i++;
    v = voice(b, VOLUME.takt, 0); t0 = ac.currentTime + 0.15 + (i < 9600 ? i / b.sampleRate : 0) + PAWACT.start; v.src.start(ac.currentTime + 0.15); state = 1;
  })().catch(() => { state = null; });
  return {
    time: () => (state !== 1 ? state : ac.state === 'running' ? ac.currentTime - t0 - (ac.outputLatency || 0) : null),
    stop(len = 0.9) { gone = true; v?.stop(len); v = null; state = null; },
  };
}
