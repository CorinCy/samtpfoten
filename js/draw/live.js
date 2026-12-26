// Leinwände in den Menüs: zeichnet mit logischer Breite, scharf auf jedem Bildschirm.

/** Leinwand mit logischer Größe w × h (h leer = Seitenverhältnis des Elements). */
export function paint(c, w, fn, t = 0, dt = 0) {
  const dpr = Math.min(2, devicePixelRatio || 1), cw = c.clientWidth, ch = c.clientHeight;
  if (!cw || !ch) return;
  const W = Math.round(cw * dpr), Hh = Math.round(ch * dpr);
  if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
  const g = c.getContext('2d'), k = W / w;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, Hh / k); fn(g, w, Hh / k, t, dt);
}
/** Zeichnet laufend, bis die Leinwand aus der Seite verschwindet. */
export function live(c, w, fn) {
  let last = performance.now(); const t0 = last;
  const f = (now) => { if (!c.isConnected) return; paint(c, w, fn, (now - t0) / 1000, Math.min(0.05, (now - last) / 1000)); last = now; requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
