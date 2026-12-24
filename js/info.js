// Texte für Hilfe und Einführung. Bilder kommen aus assets/welt/.
export const HELP = [
  { id: 'wiese', icon: 'wegweiser', title: 'Laufen und tippen', text: ['Zieh mit dem Finger über die Wiese, dann läuft deine Figur in diese Richtung. Tippst du auf eine Stelle, läuft sie von allein dorthin.', 'Stehst du vor einem Ort wie dem Wunschbrunnen, erscheint unten ein Knopf. Auf Bänke kannst du dich setzen, deine Begleitung springt dazu.'] },
  { id: 'pawli', icon: 'pawli', title: 'Pawli verdienen', text: ['Pawli ist die einzige Währung im Spiel. Du bekommst sie als Tagesgeschenk, in den Minispielen, auf der Wiese und von Gästen im Resort.', 'Ausgeben kannst du sie für Wünsche, Kleidung und Möbel. Mit echtem Geld lässt sich nichts kaufen.'] },
  { id: 'wuenschen', icon: 'stern', title: 'Wünschen und Pfotentickets', text: ['Am Wunschbrunnen findest du neue Katzen. Saisonale Banner laufen nur eine Zeit lang, „Samtpfoten“ ist immer da.', 'Bei 10 Wünschen ist mindestens eine Katze mit 4 Sternen dabei, spätestens nach 50 Wünschen eine mit 5 Sternen. Doppelte Katzen bringen Pawli zurück.', 'Mit einem Pfotenticket suchst du dir eine Katze mit 5 Sternen selbst aus. Tickets verfallen nicht.'] },
  { id: 'katzen', icon: 'hand', title: 'Begleitung und Herzen', text: ['Tippe eine Katze an, um sie zu streicheln, zu füttern oder mit ihr zu spielen. „Mitnehmen“ macht sie zu deiner Begleitung.', 'Gemeinsame Zeit füllt ihre Herzen. Mit jedem Herz lernt deine Begleitung einen neuen Trick.', 'Zeigt sie eine Gedankenblase, wünscht sie sich etwas. Erfüllst du den Wunsch, gibt es Pawli und besonders viel Freundschaft.'] },
  { id: 'spiele', icon: 'wolle1', title: 'Minispiele', text: ['Alle Minispiele findest du unter „Spiele“, die meisten auch auf der Wiese. Vor jeder Runde steht kurz, wie es geht.', 'Jeder Katzentyp hat eine Stärke in einem Spiel. Welche, steht in der Sammlung bei der Katze.'] },
  { id: 'resort', icon: 'korb', title: 'Pfotenresort', text: ['Im Haus richtest du dein eigenes Resort ein. Mehr verschiedene Möbel schaffen Platz für mehr Gäste.', 'Tippe Gäste an, wenn sie sich etwas wünschen, oder zieh sie auf ein Möbelstück.'] },
  { id: 'faehrte', icon: 'lupe', title: 'Fährten-Dienst', text: ['Im kleinen Haus mit dem Schild „MIAU“ übernimmt eine Katze 24 Stunden lang den Fährten-Dienst. Sie sammelt die Hälfte der Pawli ein, die auf der Wiese auftauchen, auch wenn du nicht spielst.', 'Dabei verdient sie langsam Freundschaft und bleibt für alles andere verfügbar. Du kannst den Dienst jederzeit beenden und behältst, was sie gefunden hat.'] },
  { id: 'laden', icon: 'feder', title: 'Kleiderladen', text: ['Im Laden unten auf der Wiese gibt es neue Kleidung und Kopfschmuck. Anprobieren kostet nichts, Gekauftes gehört dir für immer.', 'Umziehen kannst du dich im Profil. Das öffnest du oben links über deinen Namen.'] },
];
export const INTRO = [
  { icon: 'wegweiser', title: 'So läufst du', text: 'Zieh mit dem Finger über die Wiese oder tippe auf eine Stelle.' },
  { icon: 'hand', title: 'Katzen antippen', text: 'Streicheln, füttern, spielen: Gemeinsame Zeit füllt die Herzen deiner Katzen.' },
  { icon: 'stern', title: 'Neue Katzen wünschen', text: 'Am Wunschbrunnen tauschst du Pawli gegen Wünsche. Neue Pawli gibt es jeden Tag, in den Minispielen und auf der Wiese.' },
  { icon: 'brett', title: 'Noch Fragen?', text: 'Das „?“ oben erklärt dir alles in Ruhe. Neuigkeiten hängen am Infobrett daneben.' },
];

/** Nachrichten vom Infobrett, neueste zuerst. ab: Datum, ab dem eine Nachricht erscheint */
export async function loadNews(now = new Date()) {
  const r = await fetch('news/news.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
  return sortNews(await r.json(), now);
}
export const sortNews = (list, now) => list.filter((n) => n?.id && n.titel && new Date(`${n.ab}T00:00`) <= now).sort((a, b) => b.ab.localeCompare(a.ab));
