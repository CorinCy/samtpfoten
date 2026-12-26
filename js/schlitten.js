// Weihnachten: Alle paar Minuten zieht der Schatten eines Schlittens mit Rentieren über die Wiese.
export const PAUSE = [180, 360], SPEED = 62; // Sekunden zwischen zwei Flügen, Tempo in Spieleinheiten je Sekunde
const W = 330, H = 120, K = 0.6; // Kleine Leinwand: Vergrößert werden die Kanten weich wie bei einem Schatten

function reindeer(g, x, y, phase) {
  const s = Math.sin(phase), c = Math.cos(phase);
  g.save(); g.translate(x, y); g.beginPath(); g.ellipse(0, 0, 17, 7.5, -0.06, 0, 7); g.fill(); g.beginPath(); g.ellipse(24, -15, 7.5, 4.6, 0.3, 0, 7); g.fill();
  g.lineWidth = 7; g.beginPath(); g.moveTo(12, -2); g.lineTo(21, -14); g.stroke();
  g.lineWidth = 3; for (const [a, k] of [[-13, s], [-9, -s], [10, c], [14, -c]]) { g.beginPath(); g.moveTo(a, 4); g.lineTo(a + k * 7, 13); g.lineTo(a + k * 13 - 3, 20); g.stroke(); }
  g.lineWidth = 2.4; for (const k of [0, 5]) { g.beginPath(); g.moveTo(20 + k * 0.6, -19); g.quadraticCurveTo(11 + k, -27, 14 + k * 1.6, -37); g.moveTo(13.5 + k, -27); g.lineTo(7 + k, -32); g.moveTo(14 + k, -31); g.lineTo(20 + k * 1.4, -35); g.stroke(); }
  g.beginPath(); g.ellipse(-18, -4, 4, 2.6, -0.6, 0, 7); g.fill(); g.restore();
}
function shape(g, t) {
  g.fillStyle = g.strokeStyle = '#1b1c48'; g.lineCap = g.lineJoin = 'round'; const bob = (i) => Math.sin(t * 2.2 - i * 0.7) * 3;
  // Schlitten, Sack und Fahrer
  g.save(); g.translate(56, 74 + bob(0)); g.beginPath(); g.moveTo(-38, -26); g.quadraticCurveTo(-34, -6, -22, 2); g.lineTo(24, 2); g.quadraticCurveTo(36, -2, 36, -18); g.quadraticCurveTo(24, -8, 6, -10); g.quadraticCurveTo(-18, -10, -26, -28); g.closePath(); g.fill();
  g.lineWidth = 3.4; g.beginPath(); g.moveTo(-34, 13); g.lineTo(32, 13); g.quadraticCurveTo(46, 12, 43, 0); g.moveTo(-18, 2); g.lineTo(-20, 13); g.moveTo(16, 2); g.lineTo(18, 13); g.stroke();
  g.beginPath(); g.ellipse(-15, -23, 15, 17, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(9, -20, 11, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(11, -37, 7.5, 0, 7); g.fill();
  g.beginPath(); g.moveTo(4, -40); g.quadraticCurveTo(6, -56, -8, -50); g.lineTo(-10, -46); g.quadraticCurveTo(0, -48, 18, -40); g.closePath(); g.fill(); g.beginPath(); g.arc(-10, -47, 3.4, 0, 7); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(14, -24); g.lineTo(28, -26); g.stroke(); g.restore();
  g.lineWidth = 1.6; g.beginPath(); g.moveTo(84, 50 + bob(0)); g.quadraticCurveTo(180, 62, 292, 40 + bob(4)); g.moveTo(90, 72 + bob(0)); g.lineTo(290, 52 + bob(4)); g.stroke();
  for (let i = 0; i < 4; i++) reindeer(g, 130 + i * 52, 66 - i * 5 + bob(i + 1), t * 6 - i * 1.3);
}

export class Schlitten {
  constructor() { this.wait = 25 + Math.random() * 45; this.on = false; }
  /** Beim nächsten Bild losfliegen */
  now() { if (!this.on) this.wait = 0; }
  update(dt, w) {
    if (!w.th?.xmas) { this.on = false; return; }
    if (!this.on) { if (!w.cam || (this.wait -= dt) > 0) return; this.on = true; this.t = 0; this.said = false; this.x = w.cam.x - W * 0.6; this.y = w.cam.y + w.vh * (0.42 + Math.random() * 0.24); w.sound?.('schellen'); return; }
    this.t += dt; this.x += SPEED * dt; this.y -= SPEED * 0.2 * dt; if (!this.said && this.t > 4.2) { this.said = true; w.sound?.('hoho'); }
    if (this.x > w.cam.x + w.vw + W * 0.6 || this.t > 30) { this.on = false; this.wait = PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]); }
  }
  draw(g) {
    if (!this.on) return; if (!this.c) { this.c = document.createElement('canvas'); this.c.width = W * K; this.c.height = H * K; }
    const q = this.c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.scale(K, K); shape(q, this.t);
    g.save(); g.translate(this.x, this.y); g.rotate(-0.16); for (const [o, a] of [[-1.6, 0.13], [1.6, 0.13], [0, 0.16]]) { g.globalAlpha = a; g.drawImage(this.c, -W / 2 + o, -H / 2 + o * 0.7, W, H); } g.restore();
  }
}
