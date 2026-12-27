// Einmal am Tag begrüßt dich dein Begleit-Veli. Eine Zeile: [wer, Stimmung, Text] wie in js/story.js, wer ist 'veli' oder 'hero'.
const ZEIT = {
  morgen: ['Guten Morgen, {name}! Ich bin schon wach. Fast ganz.', 'Guten Morgen! Die Sonne und ich haben auf dich gewartet, {name}.'],
  tag: ['Hallo, {name}! Da bist du ja endlich.', '{name}! Ich habe dich schon von Weitem gehört.'],
  abend: ['Guten Abend, {name}! Der gemütliche Teil des Tages beginnt.', 'Da bist du ja, {name}! Ich habe dir einen Platz warm gehalten.'],
  nacht: ['Psst, {name}! Die anderen schlafen schon.', 'So spät noch wach, {name}? Ich auch. Nachts bin ich am besten.'],
};
const ANTWORT = ['Schön, dich zu sehen! Wie geht es dir?', 'Hallo, {veli}! Hast du gut geschlafen?', 'Na, {veli}? Was machen wir heute?', 'Ich habe dich auch vermisst, {veli}!'];
// Je Typ, damit jedes Veli ein bisschen nach sich selbst klingt
const ART = {
  klassik: ['Bestens! Ich habe heute schon dreimal nichts getan, und alles davon richtig gut.', 'Zuerst eine Runde über die Wiese, dann Streicheln. Oder gleich Streicheln.'],
  chonk: ['Ich habe vom Frühstück geträumt. Jetzt hätte ich gern noch das echte.', 'Prima! Ich bin heute besonders flauschig. Das ist kein Bauch, das ist Vorrat.'],
  longboi: ['Ich habe mich vorhin gestreckt und war kurz an zwei Orten gleichzeitig.', 'Wunderbar! Reichst du mir ein Leckerli? Ich komme dir auch entgegen.'],
  floof: ['Mein Fell sitzt, der Tag kann also losgehen. Schau ruhig genau hin.', 'Ich wurde heute noch gar nicht bewundert. Magst du anfangen?'],
  smol: ['Ich bin klein, aber ich habe riesige Pläne! Zuerst verfolge ich ein Blatt.', 'Super! Heute bin ich bestimmt schon wieder ein Stück gewachsen. Siehst du es?'],
  zoomie: ['Ich bin schon viermal um den Brunnen gerannt! Oder fünfmal! Kommst du mit?', 'Los, los, los! Was es ist, weiß ich nicht, aber ich will es schnell machen!'],
  eule: ['¡Hola! Das Wort des Tages heißt „alegría“. Das ist Freude, und genau die habe ich gerade.', '¡Bien! Ich habe heute schon zwei Vokabeln geübt. Mit mir selbst, sonst war niemand wach.'],
  spatz: ['Ich habe schon dreimal nachgezählt: Alle sind da. Du jetzt auch! Dann ist ja alles gut.', 'Oh! Ich wollte gerade aufräumen. Oder singen. Magst du mir beim Entscheiden helfen?'],
  schaf: ['Alles in Ordnung hier. Ich habe nachgesehen. Zweimal. Auch, ob du warm genug angezogen bist.', 'Der Tag ist geplant und die Pflichten sind verteilt. Deine lautet: eine Pause mit mir.'],
};
export const tageszeit = (h) => (h >= 5 && h < 11 ? 'morgen' : h >= 11 && h < 18 ? 'tag' : h >= 18 && h < 23 ? 'abend' : 'nacht');
export function gruss(cat, hour, rng = Math.random) {
  const eins = (l) => l[Math.floor(rng() * l.length)]; return [['veli', 'happy', eins(ZEIT[tageszeit(hour)])], ['hero', '', eins(ANTWORT)], ['veli', 'happy', eins(ART[cat.type])]];
}
export const ALLE = [...Object.values(ZEIT), ANTWORT, ...Object.values(ART)].flat();
export const TYPEN = Object.keys(ART);
