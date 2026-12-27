// Alle Spielinhalte: Themen, Veli, Banner und Preise.
// Veli heißen alle Wesen, die man sich am Wunschbrunnen wünschen kann (das Veli, die Veli). Die meisten sind Katzen, dazu kommen Eule, Sperling und Schaf (siehe TIERE).
// Vahti heißt, wer über einen Wunschbrunnen wacht, also die Spielfigur.
// Neue Katze = neuer Eintrag in CATS. Das Bild dazu liegt unter assets/katzen/<id>.png (siehe README).

export const PRICE = { one: 100, ten: 900 };
export const RATES = { 5: 0.03, 4: 0.17, 3: 0.8 };
export const PITY = 50; // spätestens beim 50. Wunsch ohne 5 Sterne ist eine garantiert
export const FEATURED_SHARE = 0.7; // Anteil der Banner-Veli innerhalb einer Seltenheit
export const REFUND = { 3: 20, 4: 50, 5: 200 }; // feste Rückgabe in Pawli für doppelte Veli
export const RARITY = { 3: 'Gewöhnlich', 4: 'Selten', 5: 'Legendär' };
export const BOND_STEPS = [10, 30, 60, 100, 160];

// from/to: [Monat, Tag], jeweils einschließlich
export const THEMES = {
  alltag: { name: 'Alltag', accent: '#3f8f7f', deep: '#24493f', sky: ['#8fcbd6', '#e6f1dc'], ground: '#86ab62', ground2: '#7a9f57', path: '#d8bd86', leaf: ['#5f9a4a', '#8cbf5e'], fall: null },
  winter: { name: 'Winter', accent: '#4a7fc0', deep: '#26385f', sky: ['#8db4dc', '#e8eff8'], ground: '#dfe8f3', ground2: '#ccd9ea', path: '#b9c6da', leaf: ['#4d8a80', '#74ac9c'], fall: 'snow', snow: true, from: [12, 1], to: [2, 29] },
  fruehling: { name: 'Frühling', accent: '#cc5d84', deep: '#5c2f4d', sky: ['#f2b6ca', '#fdeef0'], ground: '#9cc070', ground2: '#8fb463', path: '#e6cda4', leaf: ['#e88fac', '#f8b9cc'], fall: 'petal', from: [3, 1], to: [5, 31] },
  sommer: { name: 'Sommer', accent: '#d9822b', deep: '#1f5563', sky: ['#5db6cf', '#d5efe6'], ground: '#e8cf94', ground2: '#dcc083', path: '#f4e3b8', leaf: ['#3f9a63', '#6fbd72'], fall: null, palm: true, from: [6, 1], to: [8, 31] },
  herbst: { name: 'Herbst', accent: '#c05f2c', deep: '#55291f', sky: ['#e8ad74', '#f9e4c4'], ground: '#b0a35a', ground2: '#a2954e', path: '#dcc08c', leaf: ['#cc6a30', '#e8a045'], fall: 'leaf', from: [9, 1], to: [11, 30] },
  weihnachten: { name: 'Weihnachten', accent: '#b93e49', deep: '#1d4438', sky: ['#24466a', '#8fabc8'], ground: '#dde6f1', ground2: '#c9d6e7', path: '#b7c3d8', leaf: ['#2c7558', '#4f9a72'], fall: 'snow', snow: true, xmas: true, holiday: true, season: 'winter', from: [12, 1], to: [12, 26] },
  neujahr: { name: 'Neujahr', accent: '#c2413c', deep: '#46233f', sky: ['#6f86c4', '#fbd3b4'], ground: '#e3e8f0', ground2: '#d2dae8', path: '#c9bfc4', leaf: ['#3f7d63', '#6ba583'], fall: 'neujahr', snow: true, schrein: true, holiday: true, season: 'winter', from: [12, 27], to: [1, 10] },
  halloween: { name: 'Halloween', accent: '#d9742a', deep: '#38254f', sky: ['#3b2a5c', '#b56f92'], ground: '#7a8058', ground2: '#6d734d', path: '#ab9484', leaf: ['#6b4685', '#8f66a6'], fall: 'bat', spooky: true, holiday: true, season: 'herbst', from: [10, 15], to: [11, 1] },
};

export const BANNERS = {
  alltag: { title: 'Samtpfoten', text: 'Die Katzen aus der Nachbarschaft. Immer da.' },
  winter: { title: 'Flockenzauber', text: 'Warm eingepackt durch den ersten Schnee.' },
  fruehling: { title: 'Blütenschnurren', text: 'Frisch geschlüpft aus dem Kirschgarten.' },
  sommer: { title: 'Strandpfoten', text: 'Sand zwischen den Krallen, Sonne im Fell.' },
  herbst: { title: 'Laubgeflüster', text: 'Was raschelt denn da im Blätterhaufen?' },
  weihnachten: { title: 'Weihnachtspfoten', text: 'Vier Pfoten unterm Tannenbaum.' },
  neujahr: { title: 'Die erste Flamme des Jahres', text: 'Am Schrein beginnt das Jahr des Feuerschafs.' },
  halloween: { title: 'Spukmiezen', text: 'Süßes, Saures oder Streicheln?' },
};

// Katzentypen: Körperbau und Bewegungen stehen in tools/art/cat.js (BUILD, ACTS).
/** Tierarten. froh, wohl, nein: was sie beim Streicheln sagen. Ihre Laute stehen in STIMMEN (js/sound.js), dort hat jede Art nur eigene */
export const TIERE = {
  katze: { name: 'Katze', froh: 'Purrr!', wohl: 'Schnurrr', nein: 'Fauch!' },
  eule: { name: 'Eule', froh: 'Huhu!', wohl: 'Huuu …', nein: 'Klapp!' },
  spatz: { name: 'Sperling', froh: 'Piep!', wohl: 'Tschilp …', nein: 'Zeter!' },
  schaf: { name: 'Schaf', froh: 'Mäh!', wohl: 'Mmmäh …', nein: 'Bäh!' },
};
// tier: Tierart aus TIERE, ohne Angabe eine Katze
// amp: Schrittlänge wie in BUILD, pace: Tempo in der Welt, w: Schattenbreite, perk: Stärke im Minispiel (abgefragt in js/games/index.js)
export const TYPES = {
  klassik: { name: 'Klassiker', amp: 5.6, pace: 1, w: 30, text: 'Die Katze, wie man sie kennt. Putzt sich, döst als Brotlaib und tut, als wäre nichts gewesen.', perk: 'Glückspfote: Als Begleitung bringt sie 10 % mehr Pawli in jedem Minispiel.' },
  chonk: { name: 'Chonk', amp: 3.6, pace: 0.72, w: 48, text: 'Rund, schwer und stolz darauf. Watschelt gemütlich und rollt sich zum Bauchkraulen auf den Rücken.', perk: 'Fischregen: breiter Korb, fängt Fische auch am Rand.' },
  longboi: { name: 'Long Boi', amp: 7.4, pace: 1.08, w: 34, text: 'Hört einfach nicht auf. Streckt sich ausgiebig und liegt gern in voller Länge im Weg.', perk: 'Wollknäuel-Lauf: angelt Wollknäuel aus größerer Entfernung.' },
  floof: { name: 'Floof', amp: 4.6, pace: 0.88, w: 38, text: 'Neunzig Prozent Fell, zehn Prozent Katze. Wedelt majestätisch mit dem Schweif.', perk: 'Streichelzeit: schnurrt deutlich schneller.' },
  smol: { name: 'Smol Bean', amp: 4.4, pace: 1.12, w: 22, text: 'Klein, flink und für jedes Wollknäuel zu haben. Hüpft mehr, als sie läuft.', perk: 'Streichelzeit: warnt länger, bevor sie genug hat.' },
  zoomie: { name: 'Zoomie', amp: 8.6, pace: 1.3, w: 28, text: 'Lange Beine, große Ohren, kein Bremspedal. Wackelt kurz mit dem Po, dann ist sie weg.', perk: 'Wollknäuel-Lauf: springt in der Luft ein drittes Mal.' },
  schaf: { name: 'Schaf', tier: 'schaf', amp: 4.4, pace: 0.86, w: 40, text: 'Ganz viel Wolle, darunter ein ruhiges Herz. Schreitet bedächtig, kaut nachdenklich und lässt sich nie hetzen.', perk: 'Pfotentakt: ruft auf Knopfdruck Flammen herbei. In jeder Bahn wehren sie dreimal von selbst perfekt ab.' },
  spatz: { name: 'Sperling', tier: 'spatz', amp: 3.4, pace: 1.06, w: 20, text: 'Klein, rund und immer in Bewegung. Hüpft lieber, als zu laufen, und plustert sich zu einer Kugel auf.', perk: 'Fischregen: bringt Glück, Goldfische fallen doppelt so oft.' },
  eule: { name: 'Eule', tier: 'eule', amp: 3.8, pace: 0.9, w: 30, text: 'Ein Vogel unter Katzen. Watschelt zu Fuß, plustert sich gern auf und dreht den Kopf einmal ganz nach hinten.', perk: 'Wollknäuel-Lauf: gleitet nach jedem Sprung langsam zu Boden.' },
};

const cat = (id, name, type, theme, r, coat, c, eye, acc, text) => ({ id, name, type, theme, r, coat, c, eye, acc, text });
export const CATS = [
  cat('mimi', 'Mimi', 'klassik', 'alltag', 3, 'tabby', ['#f6a857', '#d97a2c'], '#6fbf4a', ['bell:#2f9e8f'], 'Ist dir einfach nachgelaufen und nie wieder gegangen.'),
  cat('kruemel', 'Krümel', 'chonk', 'alltag', 3, 'tabby', ['#b7bccb', '#7e859b'], '#f0b429', [], 'Findet jeden Krümel. Wirklich jeden.'),
  cat('domino', 'Domino', 'klassik', 'alltag', 3, 'tuxedo', ['#4f4861', '#ffffff'], '#8bd450', ['bell:#d8434e'], 'Immer im Frack, selten pünktlich.'),
  cat('flecki', 'Flecki', 'smol', 'alltag', 4, 'calico', ['#fffaf2', '#ef9a4a', '#544a5e'], '#4fa9e0', ['bow:#ef6f9b'], 'Kein Fleck gleicht dem anderen, sagt sie stolz.'),
  cat('mokka', 'Mokka', 'longboi', 'alltag', 4, 'siam', ['#f5e4cb', '#7a5344'], '#4fb3ea', ['glasses'], 'Liest dir abends vor. Vor allem Speisekarten.'),
  cat('stella', 'Stella', 'klassik', 'alltag', 5, 'stars', ['#4d5fae', '#ffe27a'], '#ffd84f', ['wings:#c9d6ff', 'starcrown'], 'Fiel einst vom Nachthimmel und landete auf den Pfoten.'),

  cat('flocke', 'Flocke', 'floof', 'winter', 3, 'plain', ['#ffffff', '#d9e6f3'], '#58aee8', ['scarf:#e2495a'], 'Im Schnee nur an der Nase zu erkennen.'),
  cat('bommel', 'Bommel', 'chonk', 'winter', 3, 'tabby', ['#a9b3c6', '#727e97'], '#f3b63a', ['beanie:#3f7fc4'], 'Die Bommel ist mindestens so weich wie er.'),
  cat('polara', 'Polara', 'longboi', 'winter', 4, 'siam', ['#eef4fb', '#6f84a8'], '#46c5e8', ['earmuffs:#f08fb0', 'scarf:#7b6fd0'], 'Trinkt Kakao nur mit genau drei Marshmallows.'),
  cat('frostine', 'Frostine', 'floof', 'winter', 5, 'tabby', ['#bfe4fb', '#86c3ee'], '#7a6be8', ['wings:#e3f6ff', 'icecrown'], 'Wo sie gähnt, wachsen Eisblumen am Fenster.'),

  cat('keks', 'Keks', 'zoomie', 'weihnachten', 3, 'tabby', ['#c98d5c', '#96603a'], '#7cc552', ['antlers', 'rednose'], 'Hält sich für ein Rentier. Niemand widerspricht.'),
  cat('gloeckchen', 'Glöckchen', 'smol', 'weihnachten', 3, 'calico', ['#fffaf2', '#bfc4d0', '#e9a25d'], '#59b86a', ['holly', 'bell:#cf2f3f'], 'Man hört sie, lange bevor man sie sieht.'),
  cat('lametta', 'Lametta', 'longboi', 'weihnachten', 4, 'tuxedo', ['#4a4560', '#ffffff'], '#ffd24a', ['elfhat', 'lights'], 'Hat nur kurz am Baum gespielt. Ehrenwort.'),
  cat('santa', 'Santa Schnurr', 'chonk', 'weihnachten', 5, 'plain', ['#ffffff', '#e8e3ea'], '#4fa3e0', ['cape:#cf2f3f', 'beard', 'santa'], 'Kommt durch jeden Kamin, wenn es dort Lachs gibt.'),

  cat('bluete', 'Blüte', 'klassik', 'fruehling', 3, 'plain', ['#ffe9d6', '#f7cdb0'], '#79c26a', ['flower:#ff7fa8'], 'Niest bei jedem Gänseblümchen und liebt sie trotzdem.'),
  cat('hasi', 'Hoppel', 'smol', 'fruehling', 3, 'calico', ['#fffaf4', '#d9b48f', '#d9b48f'], '#c47ad6', ['bunny', 'bow:#8fd0f0'], 'Versteckt Eier und vergisst sofort, wo.'),
  cat('summsi', 'Summsi', 'smol', 'fruehling', 4, 'bee', ['#ffcf3f', '#54433f'], '#6fae3d', ['wings:#eafaff', 'antennae'], 'Macht kein Miau, sondern ein sehr überzeugtes Mrrrsss.'),
  cat('sakura', 'Sakura', 'floof', 'fruehling', 5, 'plain', ['#ffd0de', '#ff9fbd'], '#d6467f', ['wings:#ffb3cb', 'flowercrown'], 'Unter ihren Pfoten blüht selbst Asphalt.'),

  cat('sandy', 'Sandy', 'klassik', 'sommer', 3, 'tabby', ['#f7dba0', '#dcb068'], '#3fb6c9', ['strawhat'], 'Hält den Strand für das größte Katzenklo der Welt.'),
  cat('kiwi', 'Kiwi', 'longboi', 'sommer', 3, 'tuxedo', ['#8d6b57', '#fff4e0'], '#8bcf4d', ['sunglasses'], 'Zu cool, um auf seinen Namen zu hören.'),
  cat('planschi', 'Planschi', 'zoomie', 'sommer', 4, 'calico', ['#ffffff', '#8fb3cf', '#f0a75c'], '#2fa8dc', ['swimring', 'snorkel'], 'Die einzige Katze, die freiwillig badet.'),
  cat('sol', 'Sol', 'chonk', 'sommer', 5, 'tabby', ['#ffc23d', '#f28a1c'], '#e8502e', ['suncrown', 'lei'], 'Wo er liegt, ist der Sonnenfleck. Nicht umgekehrt.'),

  cat('eichel', 'Eichel', 'klassik', 'herbst', 3, 'plain', ['#dfb184', '#b98352'], '#7da83c', ['acorn'], 'Führt ein geheimes Tauschgeschäft mit den Eichhörnchen.'),
  cat('laubi', 'Rascheline', 'zoomie', 'herbst', 3, 'calico', ['#fff3e2', '#d9702b', '#8a4a2e'], '#c99a22', ['leaf:#e0622a', 'scarf:#a63d2f'], 'Springt in jeden Haufen. Auch in Wäsche.'),
  cat('pilzi', 'Pilzi', 'chonk', 'herbst', 4, 'plain', ['#fbeedd', '#e2c9ab'], '#7a9e4a', ['mushroom'], 'Bitte nicht essen. Kuscheln ist erlaubt.'),
  cat('ahorna', 'Ahorna', 'floof', 'herbst', 5, 'tuxedo', ['#d9502a', '#fff0dc'], '#f0b429', ['cape:#8a2f22', 'leafcrown'], 'Färbt jedes Jahr persönlich die Wälder ein.'),

  cat('mizore', 'Mizore', 'zoomie', 'neujahr', 4, 'plain', ['#fbfdff', '#b9d5ef'], '#4f9fe0', ['mizuhiki', 'kanzashi'], 'Hell wie frischer Schnee und ungefähr so still wie eine Lawine.'),
  cat('suzu', 'Suzu', 'chonk', 'neujahr', 4, 'calico', ['#fffaf0', '#f2a14a', '#4b4150'], '#5fae5a', ['koban', 'bell:#d2383f'], 'Winkt das Glück herbei und lässt ihre Freunde nie im Stich.'),
  { ...cat('homura', 'Homura', 'schaf', 'neujahr', 5, 'plain', ['#fff3e4', '#f0703a', '#6b4a4c', '#e9bd5a', '#c8323c'], '#f0912e', [], 'Hütet die heilige Flamme mit ernster Miene. Wer genau hinsieht, bemerkt sein warmes Lächeln.'), species: 'schaf' },

  cat('kuerbi', 'Kürbi', 'chonk', 'halloween', 3, 'tabby', ['#f59a45', '#cf6a1d'], '#6fbf3f', ['pumpkin'], 'Innen hohl? Frechheit. Innen ist Thunfisch.'),
  cat('buh', 'Buh', 'smol', 'halloween', 3, 'plain', ['#6a6280', '#4d4662'], '#8fe07a', ['ghosthood'], 'Erschrickt sich vor sich selbst am meisten.'),
  cat('mina', 'Hexe Mina', 'zoomie', 'halloween', 4, 'plain', ['#4c4360', '#393149'], '#b7e34a', ['witchhat', 'bow:#8b4fc0'], 'Im Kessel ist Suppe. Sagt sie.'),
  cat('miauzula', 'Graf Miauzula', 'longboi', 'halloween', 5, 'tuxedo', ['#443a55', '#f3ecf7'], '#f0414f', ['batwings', 'cape:#9c1f36', 'fangs', 'tophat'], 'Schläft den ganzen Tag. Wie alle Katzen, nur mit Stil.'),
];
// Ko-Veli: ganz normale Veli, die aber nie aus dem Wunschbrunnen kommen. how: so schließen sie sich an, quest: Eintrag in QUESTS (js/story.js)
// species: Körperbau, ohne Angabe eine Katze (tools/art/cat.js)
// species 'vogel': Bilder aus tools/art/bird.js, c: [Gefieder, dunkle Federn, Bauch, Schnabel, Halstuch]; 'schaf': tools/art/sheep.js, c: [Wolle, Glut, Gesicht und Beine, Hörner, Kordel]
export const CO_VELI = [
  { id: 'veluo', name: 'Veluo', type: 'eule', species: 'vogel', theme: 'alltag', r: 4, ko: true, quest: 'worte', how: 'Paralog „Geflügelte Worte“', c: ['#3f9b62', '#23664d', '#fbf0cf', '#f7bd2e', '#c8503c'], eye: '#ffb52e', acc: [], text: 'Reist durchs Land und bringt den Veli Sprachen bei. Geduld lernt er selbst noch.' },
  { id: 'musubi', name: 'Musubi', type: 'spatz', species: 'vogel', theme: 'neujahr', r: 4, ko: true, quest: 'neujahr', how: 'Paralog „Der erste Wunsch“', c: ['#b0764a', '#5f3b30', '#fbf1e2', '#f0b04a', '#d2383f'], eye: '#4a2c30', acc: [], text: 'Knüpft Wünsche an rote Bänder und zählt vorsichtshalber dreimal nach, ob alle da sind.' },
];
export const ALL = [...CATS, ...CO_VELI];
export const CAT = Object.fromEntries(ALL.map((c) => [c.id, c]));
/** Tierart eines Veli, Schlüssel aus TIERE */
export const tierVon = (id) => TYPES[CAT[id]?.type]?.tier ?? 'katze';
export const STARTER = 'mimi';

const inRange = (d, { from, to }) => {
  const v = (d.getMonth() + 1) * 100 + d.getDate(), a = from[0] * 100 + from[1], b = to[0] * 100 + to[1];
  return a <= b ? v >= a && v <= b : v >= a || v <= b;
};

/** Thema der Welt. override: Themen-ID aus den Einstellungen oder 'auto'. */
export function currentTheme(date, override = 'auto') {
  if (THEMES[override]?.from) return override;
  const live = Object.keys(THEMES).filter((k) => THEMES[k].from && inRange(date, THEMES[k]));
  return live.find((k) => THEMES[k].holiday) ?? live[0];
}

/** Laufende Banner: Feiertag, Jahreszeit, dann der dauerhafte. */
export function activeBanners(date, override = 'auto') {
  const t = currentTheme(date, override);
  return [...new Set([t, THEMES[t].season ?? t, 'alltag'])];
}

/** Verbleibende Tage inklusive heute, null beim dauerhaften Banner. */
export function daysLeft(theme, date) {
  const to = THEMES[theme].to;
  if (!to) return null;
  // Der 29.2. rutscht in Nicht-Schaltjahren auf den 1.3., daher auf den Monatsletzten begrenzen.
  const endIn = (y) => new Date(y, to[0] - 1, Math.min(to[1], new Date(y, to[0], 0).getDate()));
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let end = endIn(today.getFullYear());
  if (end < today) end = endIn(today.getFullYear() + 1);
  return Math.round((end - today) / 864e5) + 1;
}

// Login-Boni: taeglich gibt es immer, dazu die Aktionen von/bis (JJJJ-MM-TT, jeweils einschließlich). pawli gibt es täglich, ticket (Pfotenticket) einmal je id.
// text erscheint im Fenster, ende am letzten Tag. Im Pflege-Tool geänderte Boni ersetzen diese hier, siehe js/inhalte.js.
export const LOGIN = { taeglich: 300, aktionen: [
  { id: 'weihnachten2026', name: 'Dein Festtagsgeschenk', von: '2026-12-25', bis: '2027-01-01', pawli: 1800, ticket: true, text: '', ende: 'Das war das letzte Festtagsgeschenk. Ein frohes neues Jahr!' },
] };
/** Verbleibende Tage einer Aktion inklusive heute, 0 außerhalb */
export function bonusTage({ von, bis }, date) {
  const d = (s) => { const [y, m, t] = s.split('-').map(Number); return new Date(y, m - 1, t); }, today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return today < d(von) || today > d(bis) ? 0 : Math.round((d(bis) - today) / 864e5) + 1;
}

// Kleiderladen: kind wie im Aussehen der Figur, id wie in OUTFITS und EXTRAS (js/sprites.js). Alles andere gehört der Figur von Anfang an.
export const SHOP = [
  { kind: 'outfit', id: 'cafe', price: 400 }, { kind: 'outfit', id: 'pyjama', price: 400 }, { kind: 'outfit', id: 'blazer', price: 500 },
  { kind: 'outfit', id: 'weste', price: 500 }, { kind: 'outfit', id: 'katze', price: 700 }, { kind: 'outfit', id: 'fell', price: 700 }, { kind: 'outfit', id: 'sternen', price: 1000 },
  { kind: 'extra', id: 'strohhut', price: 250 }, { kind: 'extra', id: 'weihnachtsmuetze', price: 300 }, { kind: 'extra', id: 'kopfhoerer', price: 350 }, { kind: 'extra', id: 'hexenhut', price: 400 }, { kind: 'extra', id: 'krone', price: 1200 },
];

// Glanz-Tricks: Interaktionen, die jedes Veli lernen kann. Die Szenen dazu stehen in js/interact.js unter demselben Namen.
// quest: Belohnung für diesen Paralog, step: dessen letzter Schritt
// price: im Laden zu kaufen, level: Belohnung für dieses Level im Pfotentakt, theme: Belohnung für die vollständige Sammlung dieses Themas
export const LADUNG = 500; // Preis einer Glanz-Ladung
export const GLANZ = {
  oiiai: { name: 'OIIAI', icon: 'oiiai', text: 'Springt hoch und dreht sich zweimal um sich selbst.', how: 'Belohnung für Level 10 im Pfotentakt', level: 10 },
  peace: { name: 'Peace Out', icon: 'peace', text: 'Zeigt das Peace-Zeichen, löst sich in Luft auf und ist plötzlich wieder da.', how: 'Im Laden erhältlich', price: 1000 },
  snow: { name: 'Let it snow', icon: 'schneien', text: 'Lässt es dunkel werden und leise schneien, dazu klingen Weihnachtsglöckchen.', how: 'Im Laden erhältlich', price: 1000 },
  glocke: { name: 'Glöckchen', icon: 'glocke', text: 'Läutet ein kleines Weihnachtslied, und schon steht ein glänzendes Geschenk da.', how: 'Belohnung für den Paralog „Schnurrende Nacht“', quest: 'nacht', step: 4 },
  time: { name: 'It’s Time', icon: 'uhr', text: 'Holt eine Taschenuhr hervor und macht dir klar, wie spät es ist.', how: 'Belohnung für alle Weihnachts-Veli', theme: 'weihnachten' },
};
