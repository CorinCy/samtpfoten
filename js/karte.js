// Katzensprung: kleine Karte des Hubs zum Aussuchen des Ziels und der Übergang dorthin.
import { MAP } from './world.js';
import { NORTH, SPRUNG } from './norden.js';
import { CAT } from './data.js';
import { drawCatWalk, drawHero } from './sprites.js';
import { starPath } from './draw/pen.js';

const HOCH = MAP.h - NORTH.top, KOPF = 'M-60 -28L-68 -92L-26 -64Q0 -70 26 -64L68 -92L60 -28Q74 10 48 40Q26 62 0 62Q-26 62 -48 40Q-74 10 -60 -28Z';
export const erreichbar = (state, ziel) => !ziel.need || !!state[ziel.need];

/**
 * Karte in ein Fenster zeichnen. s: Element, los(ziel): Sprung auslösen.
 * Erst antippen zeigt das Ziel, der Knopf darunter löst den Sprung aus
 */
export function karte(s, { world, state, play, los }) {
  const h = world.hero, pos = (x, y) => `left:${(x / MAP.w) * 100}%;top:${((y - NORTH.top) / HOCH) * 100}%`; let ziel = null;
  const nah = SPRUNG.reduce((a, b) => (Math.hypot(b.at[0] - h.x, b.at[1] - h.y) < Math.hypot(a.at[0] - h.x, a.at[1] - h.y) ? b : a)), hier = Math.hypot(nah.at[0] - h.x, nah.at[1] - h.y) < 110 ? nah.id : '';
  s.innerHTML = `<div class="karte"><canvas aria-hidden="true"></canvas><svg viewBox="0 0 ${MAP.w} ${HOCH}" preserveAspectRatio="none" aria-hidden="true"><path/></svg><i class="ich" style="${pos(h.x, h.y - 20)}" title="Du bist hier"></i>${SPRUNG.map((z) => { const auf = erreichbar(state, z); return `<button data-z="${z.id}" class="${z.id === 'schrein' ? 'unten' : ''}${auf ? '' : ' zu'}" style="${pos(z.x, z.y - 26)}" aria-pressed="false" aria-label="${auf ? z.name : 'Noch unbekanntes Ziel'}">${auf ? '<img src="assets/welt/sprung.png" alt="">' : '<b>?</b>'}<span>${auf ? z.name : '???'}</span></button>`; }).join('')}</div>`;
  const c = s.querySelector('canvas'), bild = world.miniature(0.34); c.width = bild.width; c.height = bild.height; c.getContext('2d').drawImage(bild, 0, 0);
  const text = s.parentNode.querySelector('[data-ziel]'), ok = s.parentNode.querySelector('[data-ok]'), linie = s.querySelector('path');
  s.onclick = (e) => {
    const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation(); play('tap'); const z = SPRUNG.find((q) => q.id === b.dataset.z);
    if (!erreichbar(state, z)) { text.textContent = 'Dorthin führt noch kein Katzensprung. Lauf erst einmal selbst die große Treppe hinauf.'; ziel = null; } else if (z.id === hier) { text.textContent = `Du stehst schon hier: ${z.name}.`; ziel = null; } else { ziel = z; text.innerHTML = `Ziel: <b>${z.name}</b>`; }
    for (const q of s.querySelectorAll('[data-z]')) q.setAttribute('aria-pressed', q === b && !!ziel); ok.disabled = !ziel;
    const x0 = h.x, y0 = h.y - 20 - NORTH.top, x1 = z.x, y1 = z.y - 26 - NORTH.top; linie.setAttribute('d', ziel ? `M${x0} ${y0}Q${(x0 + x1) / 2 + (x1 >= x0 ? 210 : -210)} ${(y0 + y1) / 2 - 120} ${x1} ${y1}` : '');
  };
  ok.onclick = (e) => { if (!ziel) return; e.stopPropagation(); los(ziel); };
}

const ease = (k) => k * k * (3 - 2 * k);
/** Übergang: Das Bild schließt sich zu einem Katzenkopf, beide springen durch die Sterne, dann öffnet es sich am Ziel wieder. mitte(): Ort wechseln */
export function sprungbild(s, { hero, cat, farbe, live, play, calm, mitte, figuren = true }) {
  return new Promise((fertig) => {
    s.hidden = false; s.innerHTML = '<canvas aria-hidden="true"></canvas>'; const ZU = calm ? 0.25 : 0.5, FLUG = figuren ? (calm ? 0.5 : 1.15) : 0.3, AUF = calm ? 0.25 : 0.55; let time = 0, da = false, aus = false; if (figuren) play('sprung');
    live(s.querySelector('canvas'), 400, (g, W, H, t, dt) => {
      time += dt; if (aus) return; if (!da && time >= ZU + FLUG * 0.5) { da = true; mitte(); if (figuren) setTimeout(() => play('landung'), FLUG * 500); } if (time >= ZU + FLUG + AUF) { aus = true; s.hidden = true; s.innerHTML = ''; fertig(); return; }
      const auf = time > ZU + FLUG, k = auf ? ease((time - ZU - FLUG) / AUF) : 1 - ease(Math.min(1, time / ZU)), r = k * Math.hypot(W, H) * 0.013, p = new Path2D(), loch = new Path2D(KOPF); p.rect(0, 0, W, H); if (r > 0.02) p.addPath(loch, new DOMMatrix([r, 0, 0, r, W / 2, H * 0.52]));
      g.fillStyle = farbe; g.fill(p, 'evenodd'); if (r > 0.02) { g.strokeStyle = '#ffdf8a'; g.lineWidth = 5; const q = new Path2D(); q.addPath(loch, new DOMMatrix([r, 0, 0, r, W / 2, H * 0.52])); g.stroke(q); }
      const u = (time - ZU * 0.7) / (FLUG + ZU * 0.5); if (!figuren || u < 0 || u > 1) return; const a = Math.min(1, u * 6, (1 - u) * 6);
      for (let i = 0; i < 46; i++) { const x = (((i * 97.3 - u * (260 + (i % 5) * 120)) % (W + 40)) + W + 40) % (W + 40) - 20, y = (i * 61.7) % H; g.globalAlpha = a * (0.3 + (i % 4) * 0.2); g.fillStyle = i % 3 ? '#fff3c8' : '#ffc6d6'; g.fill(starPath(x, y, 2 + (i % 4) * 1.6, 4, 0.34)); }
      const bogen = (v) => [W * (-0.12 + v * 1.24), H * 0.62 - Math.sin(v * Math.PI) * H * 0.24]; g.globalAlpha = a; g.lineCap = 'round'; g.setLineDash([2, 15]); g.lineWidth = 6; g.strokeStyle = 'rgba(255,223,138,.8)'; g.beginPath(); for (let v = 0; v <= u; v += 0.02) g.lineTo(...bogen(v)); g.stroke(); g.setLineDash([]);
      for (const [d, z, fn] of [[0, 1, () => drawCatWalk(g, CAT[cat], { phase: 0, dir: 2, air: true })], [-0.2, 1.25, () => drawHero(g, hero, { t, moving: true, phase: 1.1, face: 'right' })]]) { const [x, y] = bogen(u + d + 0.07), [x2, y2] = bogen(u + d + 0.1); g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x) * 0.35); g.scale(z, z); fn(); g.restore(); } g.globalAlpha = 1;
    });
  });
}
