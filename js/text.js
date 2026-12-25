// Texte, die von der Figur abhängen. Schreibweise wie im Skript einer Geschichte:
//   „[Er/Sie] hat das gesagt“, „[sein/ihr] Brunnen“, „{name} nickt“
// Vor dem Schrägstrich steht immer die männliche, dahinter die weibliche Form. Eine Seite darf leer sein: „Freund[/in]“.

/** Figur in Texte einsetzen. hero.figur: 'm' oder 'w' (fehlt sie, gilt 'w') */
export const say = (text, hero) => String(text ?? '')
  .replace(/\[([^[\]/]*)\/([^[\]/]*)\]/g, (_, m, w) => (hero?.figur === 'm' ? m : w))
  .replaceAll('{name}', () => hero?.name ?? '');
