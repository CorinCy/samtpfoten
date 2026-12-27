// Regie für getaktete Szenen auf der Wiese: Veli und Figur laufen von allein, sprechen in Sprechblasen und warten aufeinander.
// Eine Szene ist eine async-Funktion, die nacheinander Anweisungen gibt. Die Zeit zählt js/world.js, im Hintergrund steht sie still.
import { load } from './sprites.js';
import { prepare } from './dialog.js';
import { gaeste } from './story.js';

const STOP = Symbol('abgebrochen');
/** Wie lange eine Zeile zum Mitlesen stehen bleibt */
export const lesezeit = (text) => Math.max(2.3, 1.1 + text.length * 0.052);

/**
 * world: Wiese, rede(lines, right): Gespräch zum Tippen als Promise, hanabi(captions): Feuerwerk als Promise, blende(fn): Überblendung,
 * play: Töne, say(text): Platzhalter auflösen
 */
export class Regie {
  constructor(world, { rede, hanabi, blende, play, say }) { Object.assign(this, { world, rede, hanabi, blende, play, say, aus: false }); }
  /** Szene spielen. Liefert false, wenn sie übersprungen wurde */
  async spiele(szene) {
    const w = this.world; w.film = w.hold = true; w.select(null); w.endScene(false); w.standUp(); w.riding = false; w.wish = null; w.block();
    try { await szene(this); return !this.aus; } catch (e) { if (e !== STOP) throw e; return false; } finally { w.film = w.hold = false; w.march = null; w.schwenk = 0; w.timers = []; for (const c of w.rollen) { c.say = null; c.path = []; c.regie = false; c.wait = 3; } w.endScene(false); }
  }
  /** Überspringen: Alles, was gerade wartet, hört auf */
  stopp() { this.aus = true; for (const f of this.wartet ?? []) f(STOP); }
  #warte(start) { if (this.aus) return Promise.reject(STOP); const p = new Promise((ok, nein) => { (this.wartet ??= new Set()).add(nein); start(() => { this.wartet.delete(nein); this.aus ? nein(STOP) : ok(); }); }); p.catch(() => {}); return p; }
  pause(s) { return this.#warte((ok) => this.world.timers.push({ t: s, fn: ok })); }
  veli(id) { const w = this.world; return w.cast.find((c) => c.id === id) ?? w.cats.find((c) => c.id === id); }
  /** Veli dazuholen oder umstellen */
  stelle(id, x, y, look = '', side = 1) { const w = this.world, alt = this.veli(id), c = Object.assign(alt ?? { id, turn: 0, phase: 0, happy: 0 }, { x, y, dir: 0, look, side, path: [], follow: false, moving: false, spot: null, goal: null, rest: '', regie: true }); if (!alt) w.cast.push(c); return c; }
  /** Veli einen Weg entlanggehen lassen: [[x, y], …] */
  geh(id, path, v = 110, look = '', side = 1) { return this.#warte((ok) => Object.assign(this.veli(id), { path: path.map((p) => [...p]), v, look, side, done: ok })); }
  /** Figur gehen lassen */
  lauf(path, v = 110) { return this.#warte((ok) => { this.world.march = { path: path.map((p) => [...p]), v, done: ok }; }); }
  /** Blickrichtung der Figur: 0 nach vorn, 4 nach hinten, ±2 zur Seite */
  blick(dir) { Object.assign(this.world.hero, { dir, goalDir: dir }); }
  /** Sprechblase über einem Veli, läuft nach der Lesezeit weiter */
  async sag([who, mood, text]) { const c = this.veli(who), t = this.say(text), len = lesezeit(t); if (c) { c.say = { text: t, t0: this.world.t, len: len + 0.25 }; if (mood === 'happy') c.happy = 1.2; for (let i = 0; i < Math.min(5, t.length / 14); i++) this.world.timers.push({ t: i * 0.11, fn: () => this.play('silbe', who) }); } await this.pause(len); }
  gespraech(lines, right) { return this.#warte((ok) => this.rede(lines, right).then(ok)); }
  feuerwerk(captions) { return this.#warte((ok) => this.hanabi(captions).then(ok)); }
  schnitt(fn) { return this.#warte((ok) => this.blende(fn).then(ok)); }
  zeig(kind, id) { return this.#warte((ok) => this.world.perform(kind, this.veli(id), ok)); }
}

/** Paralog „Der erste Wunsch“ ab dem Wiedersehen an der Treppe */
export const neujahr = (q, state, asked) => async (r) => {
  const w = r.world, teil = (l) => prepare(q, l, { asked }), M = 'mimi', [A, B] = asked, crowd = [A, B, ...gaeste(state, 'neujahr', 2, asked)];
  load(['homura', ...crowd].map((id) => `katzen/${id}`));
  // Alle an ihren Platz am Fuß der Treppe
  const start = () => { const h = w.hero; Object.assign(h, { x: 650, y: 322 }); r.blick(4); r.stelle('musubi', 690, 250, 'side', -1); r.stelle('suzu', 604, 250, 'side', 1); r.stelle('mizore', 590, 304, 'back'); r.stelle(M, 708, 306, 'back'); if (w.buddy.id !== M) Object.assign(w.buddy, { x: 650, y: 372, spot: null, goal: null }); };
  await r.schnitt(start); await r.pause(0.3); await r.gespraech(teil(q.abholen), 'musubi');
  // Gemeinsam die Treppe hinauf, dabei wird geplaudert. Auf den Absätzen bleiben sie kurz stehen
  const X = 650, zug = async (y, v) => { r.geh('musubi', [[X - 24, y - 62]], v, 'back'); r.geh('suzu', [[X + 28, y - 44]], v, 'back'); r.geh('mizore', [[X - 34, y + 40]], v, 'back'); r.geh(M, [[X + 34, y + 30]], v, 'back'); await r.lauf([[X, y]], v); r.blick(4); };
  const plaudern = async (l) => { for (const z of l) await r.sag(z); }, stufen = [150, 60, -30, -120, -232], teile = teil(q.treppe).map((z) => [z.who, z.mood, z.text]);
  const weg = (async () => { for (const y of stufen) { await zug(y, 31); await r.pause(1.2); } })(); await Promise.all([weg, (async () => { await r.pause(0.8); await plaudern(teile); })()]);
  // Oben: Zwei laufen zum Stand, die anderen machen den Rundgang
  await zug(-300, 90); const oben = teil(q.oben).map((z) => [z.who, z.mood, z.text]); if (oben[0]) await r.sag(oben[0]); r.geh('mizore', [[760, -350], [962, -424]], 165, 'back'); if (oben[1]) await r.sag(oben[1]); r.geh('suzu', [[770, -340], [1036, -420]], 120, 'back'); for (const z of oben.slice(2)) await r.sag(z);
  const gang = async (hero, musubi, mimi, v = 135) => { r.geh('musubi', musubi, v + 12, 'side', musubi.at(-1)[0] < hero.at(-1)[0] ? 1 : -1); r.geh(M, mimi, v, 'side', mimi.at(-1)[0] < hero.at(-1)[0] ? 1 : -1); await r.lauf(hero, v); };
  await gang([[560, -450], [300, -498]], [[540, -470], [244, -500]], [[570, -424], [356, -494]]); r.blick(4); await r.pause(0.35); await r.gespraech(teil(q.rundgang[0]), 'musubi');
  await gang([[424, -536], [476, -552]], [[400, -540], [420, -556]], [[430, -520], [530, -548]], 120); r.blick(4); await r.pause(0.35); await r.gespraech(teil(q.rundgang[1]), 'musubi');
  r.veli('mizore').look = 'eat'; r.veli('suzu').look = ''; await gang([[640, -460], [998, -384]], [[640, -480], [944, -378]], [[620, -440], [1056, -378]], 165); r.blick(4); await r.pause(0.35); await r.gespraech(teil(q.rundgang[2]), 'mizore');
  await gang([[1120, -420], [1136, -620], [1076, -716]], [[1120, -450], [1140, -640], [1024, -722]], [[1110, -410], [1136, -600], [1130, -716]], 165); r.blick(4); await r.pause(0.35); await r.gespraech(teil(q.rundgang[3]), 'musubi');
  await r.feuerwerk(q.feuerwerk.slice(0, 5).map(([, , t], i) => [2 + i * 3.7, r.say(t)]));
  // Vor dem Schrein sind schon alle versammelt
  await r.schnitt(() => {
    r.stelle('homura', 650, -612); r.stelle('mizore', 560, -520, 'back'); r.stelle('suzu', 742, -520, 'back'); r.stelle(M, 706, -470, 'back'); r.stelle('musubi', 596, -470, 'back');
    [[500, -560], [800, -560], [476, -492], [826, -492]].forEach(([x, y], i) => crowd[i] && r.stelle(crowd[i], x, y, 'back')); Object.assign(w.hero, { x: 650, y: -462 }); r.blick(4); if (![M, 'homura'].includes(w.buddy.id)) Object.assign(w.buddy, { x: 650, y: -420, spot: null, goal: null, dir: 4, goalDir: 4, rest: 'back', wait: 60 });
  });
  await r.pause(0.7); await r.gespraech(teil(q.fest), 'homura'); r.play('schrein'); w.schwenk = -150; w.joy = w.t + 9; await r.zeig('extra', 'homura');
  w.schwenk = 0; await r.pause(0.9); r.veli('musubi').look = 'side'; r.veli('musubi').side = 1; r.blick(-2); await r.gespraech(teil(q.ende), 'musubi');
};
