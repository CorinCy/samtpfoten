// Foto-Studio: Veli, Pose und Hintergrund wählen, Foto machen, als Profilbild nehmen oder speichern.
import { CAT, THEMES } from './data.js';
import { drawBackdrop, themeSprites } from './draw/scene.js';
import { drawCat, drawHero, heroReady, load, shadow } from './sprites.js';

const $ = (s, r = document) => r.querySelector(s);
const SIZE = 1080, FLOOR = 0.86; // Kantenlänge des Fotos und Standlinie
export const POSES = { sitzen: ['Sitzen', {}], freuen: ['Freuen', { mood: 'happy' }], peace: ['Peace', { pose: 'peace' }], jubel: ['Peace strahlend', { pose: 'peace2' }], uhr: ['Taschenuhr', { pose: 'uhr2' }], laecheln: ['Lächeln', { pose: 'side', mood: 'happy' }], tanzen: ['Tanzen', { pose: 'dance' }], pfote: ['Kichern', { pose: 'swipe2' }], spiel: ['Beim Spielen', { pose: 'spiel' }], schlafen: ['Schlafen', { pose: 'sleep' }] };
export const HERO = { ohne: ['Nicht dabei', null], ruhig: ['Ruhig', {}], winken: ['Winken', { arms: 'wave' }], jubeln: ['Jubeln', { arms: 'cheer' }], freuen: ['Lächeln', { mood: 'happy' }] };
// Fester Zeitpunkt der Animation: keine geschlossenen Augen, kein Wechselbild
const T = 0.2;

/** Zeichnet das Bild in ein Quadrat der Kantenlänge 360. Rückgabe: Mitte des Veli */
function compose(g, bg, look) {
  const W = 360, f = W * FLOOR, c = CAT[look.cat], pose = POSES[look.pose][1], hero = HERO[look.hero][1], s = 1.62 * ({ chonk: 0.84, longboi: 0.92 }[c.type] ?? 1) * (hero ? 0.86 : 1), x = hero ? 232 : 180, dir = look.flip ? -1 : 1;
  const at = (px, k, fn) => { g.save(); g.translate(px, f); g.scale(k, k); fn(); g.restore(); };
  bg(g, W, W); if (hero) { shadow(g, 112, f, 42); at(112, 1.42, () => drawHero(g, look.figure, { t: T, ...hero })); }
  shadow(g, x, f, 56 * s * 0.7); at(x, s, () => drawCat(g, c, { t: T, hd: true, ...pose, dir }));
  return [x, f - 46 * s, s];
}

/** Bis Android 9 fragt das System nach dem Ort, die App meldet sich danach hier */
const saved = (ok, play, toast) => { play(ok ? 'ladung' : 'bad'); toast(ok ? 'Gespeichert, du findest es in deiner Galerie.' : 'Das Speichern hat nicht geklappt.'); };

export function studio(s, { state, theme, inApp, live, cached, sheet, toast, play, pickCats, onProfile, onClose }) {
  const look = { cat: state.companion, pose: 'sitzen', theme, hero: 'ohne', flip: false, figure: state.hero };
  let bg = cached(look.theme, 0.66), flash = 0;
  const words = (k, o) => `<div class="opts" data-k="${k}">${Object.entries(o).map(([v, [n]]) => `<button data-v="${v}">${n}</button>`).join('')}</div>`;
  s.innerHTML = `<div class="preview foto"><canvas aria-label="Vorschau des Fotos"></canvas></div>
    <div class="form"><div><span class="lab">Veli</span><div class="opts"><button data-cat></button><button data-flip>Spiegeln</button></div></div>
    <div><span class="lab">Pose</span>${words('pose', POSES)}</div>
    <div><span class="lab">Hintergrund</span>${words('theme', Object.fromEntries(Object.entries(THEMES).map(([k, v]) => [k, [v.name]])))}</div>
    <div><span class="lab">Deine Figur</span>${words('hero', HERO)}</div></div>
    <div class="foot"><button class="btn alt" data-back>Zurück</button><button class="btn" data-shot>Foto machen</button></div>`;
  const ready = () => Promise.all([load([`katzen/${look.cat}`, `katzen/gross/${look.cat}`, `katzen/foto/${look.cat}`, ...themeSprites(look.theme)]), heroReady(state.hero)]);
  const mark = () => { for (const o of s.querySelectorAll('[data-k]')) for (const b of o.children) b.setAttribute('aria-pressed', look[o.dataset.k] === b.dataset.v); $('[data-cat]', s).textContent = `${CAT[look.cat].name} (ändern)`; $('[data-flip]', s).setAttribute('aria-pressed', look.flip); ready(); };
  mark();
  live($('canvas', s), 360, (g, W, H, t, dt) => { compose(g, bg, look); flash -= dt * 3; if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); } });

  async function shoot() {
    await ready(); play('klick'); flash = 1;
    const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), k = SIZE / 360; g.imageSmoothingQuality = 'high'; g.scale(k, k);
    const back = (q, W) => { q.save(); drawBackdrop(q, W, W, look.theme, W * 0.66); q.restore(); };
    compose(g, back, look); await new Promise((r) => setTimeout(r, 60)); g.clearRect(0, 0, 360, 360); const mid = compose(g, back, look); // zweimal: beim ersten Mal wird die große Figur vorbereitet
    const url = c.toDataURL('image/jpeg', 0.92), name = `samtpfoten-${look.cat}-${Date.now().toString(36)}.jpg`;
    sheet(`<h2>Schönes Foto!</h2><img class="shot" alt="Dein Foto von ${CAT[look.cat].name}"><div class="row"><button class="btn alt" data-face>Als Profilbild</button><button class="btn" data-save>Speichern</button></div><button class="btn alt" data-close>Noch ein Foto</button>`, (q) => {
      $('.shot', q).src = url;
      $('[data-face]', q).onclick = (e) => {
        e.stopPropagation(); const o = document.createElement('canvas'), size = Math.min(360, 104 * mid[2]) * k, x = Math.max(0, Math.min(SIZE - size, mid[0] * k - size / 2)), y = Math.max(0, Math.min(SIZE - size, mid[1] * k - size / 2)); o.width = o.height = 160; const p = o.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, x, y, size, size, 0, 0, 160, 160);
        onProfile(o.toDataURL('image/jpeg', 0.86)); play('ladung'); toast('Das ist jetzt dein Profilbild.');
      };
      $('[data-save]', q).onclick = (e) => { e.stopPropagation(); keep(url, name); };
    });
  }
  /** Speichern: in der App über die Hülle (MainActivity.java), im Browser als Download */
  function keep(url, name) {
    if (window.SamtApp?.speichern) { const a = window.SamtApp.speichern(url.slice(url.indexOf(',') + 1), name); window.fotoDa = (ok) => saved(ok, play, (q) => toast(ok ? 'Foto gespeichert.' : q)); if (a !== 'frage') saved(a === 'ok', play, toast); return; }
    if (inApp) { play('bad'); toast('Zum Speichern brauchst du einmal die neue App-Datei. Dein Spielstand bleibt erhalten.'); return; }
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); play('ladung'); toast('Das Foto wird gespeichert. Klappt es nicht, halte das Bild gedrückt.');
  }
  s.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('shot' in b.dataset) { shoot(); return; } play('tap');
    if ('back' in b.dataset) onClose(); else if ('flip' in b.dataset) { look.flip = !look.flip; mark(); } else if ('cat' in b.dataset) pickCats({ title: 'Wer kommt aufs Foto?', text: 'Such dir ein Veli aus.', max: 1, current: [look.cat], done: ([id]) => { look.cat = id; mark(); } }); else if (b.dataset.v) { const k = b.parentNode.dataset.k; look[k] = b.dataset.v; if (k === 'theme') bg = cached(look.theme, 0.66); mark(); }
  };
}
