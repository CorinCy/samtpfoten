// Färbt Graustufen-Pixel eines Sprites nach einer Farbleiter ein. Farbige Pixel bleiben, wie sie gemalt sind.
const STOPS = [0, 36, 80, 120, 168, 220, 255];
export function ramp(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], mixTo = (d, k) => c.map((v, i) => v + (d[i] - v) * k), mul = (m) => c.map((v, i) => v * m[i]);
  const dark = mul([0.3, 0.26, 0.32]).map((v, i) => v + [20, 7, 19][i]);
  const key = [dark.map((v) => v * 0.7), dark, mul([0.58, 0.44, 0.56]).map((v, i) => v + [6, 2, 10][i]), mul([0.8, 0.68, 0.76]).map((v, i) => v + [2, 0, 8][i]), c, mixTo([255, 248, 232], 0.48), mixTo([255, 253, 246], 0.8)];
  const lut = new Uint8ClampedArray(256 * 3);
  for (let v = 0, s = 0; v < 256; v++) { while (s < STOPS.length - 2 && v > STOPS[s + 1]) s++; const k = (v - STOPS[s]) / (STOPS[s + 1] - STOPS[s]); for (let i = 0; i < 3; i++) lut[v * 3 + i] = key[s][i] + (key[s + 1][i] - key[s][i]) * k; }
  return lut;
}
export function tint(data, lut) {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (Math.abs(r - g) < 7 && Math.abs(g - b) < 7) { data[i] = lut[g * 3]; data[i + 1] = lut[g * 3 + 1]; data[i + 2] = lut[g * 3 + 2]; }
  }
}
