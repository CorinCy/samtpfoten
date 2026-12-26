// Texte für Hilfe und Einführung. Bilder kommen aus assets/welt/, Platzhalter wie {name} und [er/sie] löst js/text.js auf.
export const HELP = [
  { id: 'vahti', icon: 'brunnen', title: 'Vahti und Veli', text: ['Du bist Vahti, so heißen die Wächter der Wunschbrunnen. Jeder Brunnen hat seinen eigenen, und dieser hier ist deiner.', 'Veli sind die Wesen, die einem Wunsch folgen und zu dir an den Brunnen kommen. An deinem Brunnen fühlen sich vor allem Katzen wohl.'] },
  { id: 'wiese', icon: 'wegweiser', title: 'Laufen und tippen', text: ['Zieh mit dem Finger über die Wiese, dann läuft deine Figur in diese Richtung. Tippst du auf eine Stelle, läuft sie von allein dorthin.', 'Stehst du vor einem Ort wie dem Wunschbrunnen, erscheint unten ein Knopf. Auf Bänke kannst du dich setzen, deine Begleitung springt dazu.'] },
  { id: 'pawli', icon: 'pawli', title: 'Pawli verdienen', text: ['Pawli ist die einzige Währung im Spiel. Du bekommst sie als Tagesgeschenk, in den Minispielen, auf der Wiese und von Gästen im Resort.', 'Ausgeben kannst du sie für Wünsche, Kleidung, Möbel und Glanz-Tricks. Mit echtem Geld lässt sich nichts kaufen.'] },
  { id: 'wuenschen', icon: 'stern', title: 'Wünschen und Pfotentickets', text: ['Am Wunschbrunnen kommen neue Veli zu dir. Saisonale Banner laufen nur eine Zeit lang, „Samtpfoten“ ist immer da.', 'Bei 10 Wünschen ist mindestens ein Veli mit 4 Sternen dabei, spätestens nach 50 Wünschen eins mit 5 Sternen. Doppelte Veli bringen Pawli zurück.', 'Mit einem Pfotenticket suchst du dir ein Veli mit 5 Sternen selbst aus. Tickets verfallen nicht.'] },
  { id: 'katzen', icon: 'hand', title: 'Begleitung und Herzen', text: ['Tippe ein Veli an, um es zu streicheln, zu füttern oder mit ihm zu spielen. „Mitnehmen“ macht es zu deiner Begleitung.', 'Gemeinsame Zeit füllt seine Herzen. Mit jedem Herz lernt deine Begleitung einen neuen Trick.', 'Manche Veli kommen nicht durch den Wunschbrunnen, sondern schließen sich dir auf anderen Wegen an. Sie heißen Ko-Veli.', 'Jedes Veli mit 5 Sternen hat dazu eine eigene Fähigkeit, die nur es selbst beherrscht. Du findest sie bei den Interaktionen auf der Wiese.', 'Zeigt sie eine Gedankenblase, wünscht sie sich etwas. Erfüllst du den Wunsch, gibt es Pawli und besonders viel Freundschaft.'] },
  { id: 'story', icon: 'reden', title: 'Story und Paraloge', text: ['Unter „Story“ findest du die Hauptstory und die Paraloge. Paraloge sind kleine Geschichten nebenher, dein Fortschritt steht direkt dabei.', 'Ein Ausrufezeichen auf der Wiese zeigt, wer mit dir sprechen möchte. Haben andere Veli etwas dazu zu sagen, schwebt über ihnen eine Sprechblase: Tippe sie an und wähle „Reden“.'] },
  { id: 'quests', icon: 'aufgabe', title: 'Quests', text: ['Unter deinem Namen findest du die Quests. Jeden Tag warten dort drei neue Aufgaben, für jede gibt es 100 Pawli.', 'Hast du alle drei geschafft, bekommst du eine Tagesbelohnung: abwechselnd 400 Pawli oder eine Glanz-Ladung.', 'Trägt ein Veli auf der Wiese das Quest-Symbol über dem Kopf, möchte es etwas von dir. Tippe es an, die gewünschten Interaktionen sind gelb markiert.'] },
  { id: 'spiele', icon: 'wolle1', title: 'Minispiele', text: ['Alle Minispiele findest du unter „Spiele“, die meisten auch auf der Wiese. Vor jeder Runde steht kurz, wie es geht.', 'Jeder Typ hat eine Stärke in einem Spiel. Welche, steht in der Sammlung bei deinen Veli.'] },
  { id: 'resort', icon: 'korb', title: 'Pfotenresort', text: ['Im Haus richtest du dein eigenes Resort ein. Mehr verschiedene Möbel schaffen Platz für mehr Gäste.', 'Tippe Gäste an, wenn sie sich etwas wünschen, oder zieh sie auf ein Möbelstück.'] },
  { id: 'faehrte', icon: 'lupe', title: 'Fährten-Dienst', text: ['Im kleinen Haus mit dem Schild „MIAU“ übernimmt ein Veli 24 Stunden lang den Fährten-Dienst. Es sammelt die Hälfte der Pawli ein, die auf der Wiese auftauchen, auch wenn du nicht spielst.', 'Dabei verdient es langsam Freundschaft und bleibt für alles andere verfügbar. Du kannst den Dienst jederzeit beenden und behältst, was es gefunden hat.'] },
  { id: 'glanz', icon: 'glanz', title: 'Glanz-Tricks', text: ['Glanz-Tricks sind besondere Interaktionen, die du jedem Veli beibringen kannst. Freischalten kannst du sie im Laden, im Pfotentakt, in Paralogen oder mit einer vollständigen Sammlung.', 'Mit jedem neuen Trick bekommst du eine Glanz-Ladung. Beim Beibringen wird eine Ladung verbraucht, der Trick bleibt dem Veli dann für immer. Weitere Ladungen gibt es im Laden für 500 Pawli.', 'Beibringen kannst du Tricks im Laden oder in der Sammlung, wenn du dein Veli antippst.'] },
  { id: 'studio', icon: 'kamera', title: 'Foto-Studio', text: ['Im Foto-Studio auf der Wiese oder im Profil wählst du ein Veli, eine Pose und einen Hintergrund. Deine Figur darf auch mit aufs Bild.', 'Das fertige Foto kannst du als Profilbild nehmen oder auf deinem Gerät speichern.'] },
  { id: 'laden', icon: 'feder', title: 'Laden', text: ['Im Laden unten auf der Wiese gibt es neue Kleidung, Kopfschmuck und Glanz-Tricks. Anprobieren kostet nichts, Gekauftes gehört dir für immer.', 'Umziehen kannst du dich im Profil, dort änderst du auch Figur, Frisur und Ansprache. Das öffnest du oben links über deinen Namen.'] },
];
export const INTRO = [
  { icon: 'brunnen', title: 'Willkommen, Vahti {name}!', text: 'Als Vahti wachst du über diesen Wunschbrunnen und über alle, die ein Wunsch hierher führt. Man nennt sie Veli.' },
  { icon: 'wegweiser', title: 'So läufst du', text: 'Zieh mit dem Finger über die Wiese oder tippe auf eine Stelle.' },
  { icon: 'hand', title: 'Veli antippen', text: 'Streicheln, füttern, spielen: Gemeinsame Zeit füllt die Herzen deiner Veli.' },
  { icon: 'stern', title: 'Neue Veli wünschen', text: 'Am Wunschbrunnen tauschst du Pawli gegen Wünsche. Neue Pawli gibt es jeden Tag, in den Minispielen und auf der Wiese.' },
  { icon: 'brett', title: 'Noch Fragen?', text: 'Auf der Wiese erklärt dir das „?“ oben rechts alles in Ruhe, Neuigkeiten zeigt das Infobrett links. Beides findest du auch in deinem Profil, wenn du oben auf deinen Namen tippst.' },
];

/** Nachrichten vom Infobrett, neueste zuerst. ab: Datum, ab dem eine Nachricht erscheint */
export async function loadNews(now = new Date()) {
  // news.json kommt mit dem Spiel, brett.json baut das Formular auf GitHub, inhalte/infobrett.json das Pflege-Tool (beide tools/pages). Was fehlt, zählt nicht.
  const get = (f) => fetch(`news/${f}.json`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const eigene = await fetch('inhalte/infobrett.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return sortNews(mergeNews(eigene, (await Promise.all([get('brett'), get('news')])).flat()), now);
}
/** Nachrichten aus dem Pflege-Tool gehen vor: gleiche id ersetzt eine Nachricht, verborgen nimmt sie vom Brett */
export function mergeNews(eigene, list) {
  const neu = Array.isArray(eigene?.nachrichten) ? eigene.nachrichten.filter((n) => typeof n?.ab === 'string') : [], weg = new Set([...neu.map((n) => n.id), ...(Array.isArray(eigene?.verborgen) ? eigene.verborgen : [])]);
  return [...neu, ...list.filter((n) => !weg.has(n?.id))];
}
export const sortNews = (list, now) => list.filter((n) => n?.id && n.titel && new Date(`${n.ab}T00:00`) <= now).sort((a, b) => b.ab.localeCompare(a.ab));
