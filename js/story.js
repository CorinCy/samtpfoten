// Paraloge: kleine Geschichten mit Gesprächen, Aufgaben und Fortschritt. Die Anzeige der Gespräche steht in js/dialog.js.
//
// Eine Zeile im Gespräch: [wer, Stimmung, Text]
//   wer        Kennung aus js/data.js, '?' für die noch unbekannte Hauptperson, 'veli' für das angesprochene Veli
//   Stimmung   '' ruhig, 'happy' fröhlich, 'cross' verärgert (das Bild wackelt), 'sleep' müde
//   Text       wie in js/text.js: {name}, [er/sie]. Dazu {veli} für das angesprochene und {v1} bis {v3} für die befragten Veli
// Ein Paralog läuft über: Gespräch start → Aufgabe → Gespräch ende. npc: Hauptperson und ihr Platz auf der Wiese. Zwei Arten von Aufgaben:
//   fragen     Gespräche mit so vielen Veli, wie talks angibt
//   suche      ein Veli auf der Wiese finden, siehe unten
//   gifts      Plätze verlorener Geschenke [x, y], talks ist ihre Anzahl. Das letzte taucht erst auf, wenn alle anderen gefunden sind
// theme: spielt nur, solange diese Jahreszeit aktiv ist. dort: Platz der Hauptperson am Ende. gabe: Geschenk, das danach geöffnet wird
// suche: { id, x, y, mit } gesuchtes Veli mit seinem Platz und den Plätzen zweier Veli, die gerade bei ihm sind. Nach dem Gespräch treffen läuft es mit.
//   Danach führt js/regie.js durch die übrigen Gespräche: abholen, treppe und oben laufen teils von allein, dann rundgang, feuerwerk, fest und ende
//   dazu: Veli, das ab dem zweiten Schritt neben der Hauptperson wartet
// Im Pflege-Tool geänderte Texte ersetzen diese hier beim Start, siehe js/inhalte.js.
export const QUESTS = {
  worte: {
    title: 'Geflügelte Worte', kind: 'paralog', npc: { id: 'veluo', x: 786, y: 508 }, guide: 'mimi', min: 4, talks: 3, join: 'veluo',
    teaser: 'Neben dem Pfotenresort sitzt jemand mit grünem Gefieder und schaut sehr ungeduldig.',
    locked: 'Beginnt, sobald vier Veli bei dir leben.',
    steps: ['Sprich die Eule neben dem Pfotenresort an.', 'Frag drei Veli, ob sie eine neue Sprache lernen möchten.', 'Kehr zur Eule zurück und erzähl, was du gehört hast.'],
    done: 'Veluo ist geblieben und lebt jetzt bei dir.',
    start: [
      ['?', '', '¡Hola! Hallo! Ist hier jemand, der zuhören kann?'],
      ['mimi', '', 'Oh, eine Eule! Und so grün. Hast du dich verflogen?'],
      ['?', 'cross', 'Verflogen? ¡Por favor! Ich verfliege mich nie. Ich bin genau da, wo ich gebraucht werde!'],
      ['veluo', '', 'Mein Name ist Veluo. Ich reise durchs Land und schaue bei allen Veli vorbei.'],
      ['mimi', 'happy', 'Freut mich! Ich bin Mimi, und das ist {name}, [unser/unsere] Vahti. Was führt dich zu uns?'],
      ['veluo', '', 'Die Kommunikation, amiga! Ich stelle sie auf die Probe. Wie gut könnt ihr euch verständigen?'],
      ['mimi', 'happy', 'Ganz prima! Miau heißt „Ich habe Hunger“. Und Miau heißt „Mach die Tür auf“.'],
      ['veluo', 'cross', '¡Caramba! Das ist zweimal dasselbe Wort!'],
      ['mimi', '', 'Man muss es eben richtig betonen.'],
      ['veluo', 'cross', 'Ein einziges Wort für alles! So geht das doch nicht! Rápido, rápido, wir haben keine Zeit zu verlieren!'],
      ['mimi', '', 'Nicht aufregen, Veluo. Sag mal … wie nennt man da, wo du herkommst, eine Katze?'],
      ['veluo', '', '… Oh. Du möchtest das wissen? Gato. Und eine Katzendame wie dich nennt man gata.'],
      ['mimi', 'happy', 'Gata! Das klingt schön. Gata, gata, gata!'],
      ['veluo', 'happy', '¡Muy bien! Endlich mal jemand mit Neugier. Bueno, dann habe ich eine Aufgabe für euch.'],
      ['veluo', '', 'Fragt drei Veli, ob sie eine neue Sprache lernen möchten. Danach kommt ihr zu mir und berichtet, claro?'],
      ['mimi', 'happy', 'Claro! Das heißt doch „klar“, oder?'],
      ['veluo', 'happy', '¡Exacto! Und jetzt vamos, los mit euch!'],
    ],
    // Wer gefragt wird, ist egal: Die Antworten kommen immer in dieser Reihenfolge
    fragen: [
      [['mimi', '', 'Hallo, {veli}! Würdest du gern eine neue Sprache lernen?'], ['veli', '', 'Hm. Gibt es dafür Leckerli?'], ['mimi', '', 'Ich glaube nicht.'], ['veli', 'sleep', 'Dann eher nicht. War sonst noch was?']],
      [['mimi', 'happy', '{veli}, stell dir vor, du könntest dich mit Veli aus ganz fernen Ländern unterhalten!'], ['veli', '', 'Müsste ich dafür aufstehen?'], ['mimi', '', 'Wahrscheinlich schon, ja.'], ['veli', 'sleep', 'Ach, lass mal. Ich verstehe mich auch so ganz gut.']],
      [['mimi', '', 'Hast du kurz Zeit, {veli}? Es geht um Sprachen.'], ['veli', '', 'Ich kann schon eine. Die reicht bis zum Napf und zurück.'], ['mimi', 'happy', 'Und wenn du noch eine dazulernst?'], ['veli', 'sleep', 'Vielleicht morgen. Oder übermorgen. Frag mich nächstes Jahr noch mal.'], ['mimi', '', 'Das waren drei … Oje, {name}. Wie bringen wir das bloß Veluo bei?']],
    ],
    warten: [
      [['veluo', '', '¿Y? Und? Habt ihr schon alle gefragt?'], ['mimi', '', 'Noch nicht ganz. Wir müssen noch {rest} fragen.'], ['veluo', 'cross', 'Paciencia, Geduld … nicht gerade meine Stärke. Vamos!']],
    ],
    ende: [
      ['veluo', 'cross', '¡Por fin! Na endlich! Ich warte hier schon eine halbe Ewigkeit.'],
      ['veluo', '', 'Also, erzählt! Was haben die Veli gesagt?'],
      ['mimi', '', 'Na ja … {v1} wollte wissen, ob es dafür Leckerli gibt.'],
      ['mimi', '', '{v2} möchte nicht aufstehen. Und {v3} meinte, wir sollen nächstes Jahr noch mal fragen.'],
      ['veluo', 'cross', '¡¿Qué?! Nächstes Jahr?!'],
      ['veluo', 'cross', '¡Increíble! Unglaublich! Da fliege ich über sieben Berge, und niemand will auch nur ein einziges Wort lernen!'],
      ['mimi', '', 'Doch, ich! Was heißt denn „Entschuldigung“?'],
      ['veluo', '', '… Perdón. Man sagt perdón.'],
      ['mimi', '', 'Perdón, Veluo. Sie meinen es nicht böse. Sie sind einfach nur sehr gemütlich.'],
      ['veluo', '', 'Hm. Sí, sí. Vielleicht war ich ein klein wenig laut.'],
      ['veluo', '', 'Aber eins steht fest: Diese Veli brauchen meine Hilfe. Und zwar dringend!'],
      ['veluo', 'happy', 'Darum ist es entschieden: Ich bleibe hier! Bueno, {name}, wo darf ich schlafen?'],
      ['mimi', 'happy', 'Juhu! Willkommen, Veluo! Wie sagt man das bei dir?'],
      ['veluo', 'happy', '¡Bienvenido! Und morgen, gata, lernen wir das nächste Wort.'],
    ],
  },
  nacht: {
    title: 'Schnurrende Nacht', kind: 'paralog', theme: 'weihnachten', known: true, npc: { id: 'santa', x: 898, y: 1096 }, dort: { x: 946, y: 506 }, guide: 'mimi', min: 1, talks: 5,
    gifts: [[150, 890], [1190, 890], [345, 580], [1195, 1390], [642, 1538]], gabe: [1024, 540],
    teaser: 'Neben dem Pavillon steht Santa Schnurr und seufzt so laut, dass es wirklich alle hören.',
    locked: 'Spielt nur, solange auf der Wiese Weihnachten ist. Die Jahreszeit kannst du unter „Aktionen“ umstellen.',
    steps: ['Sprich mit Santa Schnurr neben dem Pavillon.', 'Finde die fünf verlorenen Geschenke. Sie glühen und glitzern.', 'Geh zu Santa Schnurr am großen Weihnachtsbaum oben rechts.', 'Öffne das letzte Geschenk vor dem Baum.'],
    done: 'Alle Geschenke sind angekommen, und du kennst jetzt den Glanz-Trick „Glöckchen“.',
    start: [
      ['santa', '', 'Ho … ho … ach. Nicht einmal das dritte „Ho“ bringe ich noch heraus.'],
      ['mimi', '', 'Santa Schnurr? Was machst du denn hier ganz allein neben dem Pavillon?'],
      ['santa', 'cross', 'Ich leide, Mimi! Und zwar dort, wo mich alle dabei sehen können!'],
      ['mimi', '', 'Oje. Was ist denn passiert?'],
      ['santa', '', 'Es war eine dunkle, stürmische Nacht …'],
      ['mimi', '', 'Es war sternenklar.'],
      ['santa', 'cross', 'Sie FÜHLTE sich stürmisch an! Mein Schlitten nahm eine scharfe Kurve, denn irgendwo roch es nach Lachs.'],
      ['santa', '', 'Und da fielen sie. Fünf Geschenke! Lautlos sanken sie in den Schnee, genau wie meine Hoffnung.'],
      ['mimi', '', 'Dann haben noch gar nicht alle Veli ein Geschenk bekommen?'],
      ['santa', 'cross', 'Fünf Veli sitzen jetzt vor leeren Kartons! Gut, sie lieben leere Kartons. Aber es geht ums Prinzip!'],
      ['mimi', '', 'Kannst du die Geschenke nicht einfach suchen?'],
      ['santa', '', 'Mit diesen müden Pfoten? Auf ihnen lastet ein ganzes Fest. Und ein wenig Lebkuchen.'],
      ['mimi', 'happy', 'Keine Sorge, {name} und ich finden sie. Wie sehen sie denn aus?'],
      ['santa', 'happy', 'Sie glühen und glitzern! Beim Einpacken habe ich etwas übertrieben. Das passiert mir sonst nie.'],
      ['santa', '', 'Bringt sie zum großen Baum oben rechts, {name}. Falls ich bis dahin nicht vor Kummer geschmolzen bin.'],
      ['mimi', '', 'Du bist doch gar kein Schneemann.'],
      ['santa', 'cross', 'Innerlich schon!'],
    ],
    warten: [
      [['santa', '', 'Ist es vollbracht? Nein? Dann seufze ich noch ein wenig. Haaaach.'], ['mimi', '', 'Wir brauchen noch {rest}. Halt durch!'], ['santa', '', 'Geht nur. Ich bleibe hier und blicke bedeutungsvoll in die Ferne.']],
    ],
    ende: [
      ['santa', 'happy', 'Ihr habt sie! Alle fünf! Das ist kein Schnee in meinem Bart, {name}, das sind Freudentränen!'],
      ['mimi', '', 'Das letzte lag ganz unten auf der Wiese. Das muss eine beachtliche Kurve gewesen sein.'],
      ['santa', '', 'Der Lachs roch wirklich sehr gut.'],
      ['santa', 'happy', 'Danke, {name}! Von ganzem Herzen. Dank dir bekommt jedes Veli in dieser Nacht sein Geschenk.'],
      ['mimi', '', 'Moment mal, da ist ja noch eins übrig. Hast du dich verzählt?'],
      ['santa', 'happy', 'Ich verzähle mich nie! Dieses hier ist für {name} und [seine/ihre] liebsten Veli.'],
      ['mimi', 'happy', 'Für uns? Santa Schnurr, du bist ja ein ganz Lieber!'],
      ['santa', '', 'Psst! Nicht weitersagen, sonst nimmt mir niemand mehr das Drama ab.'],
      ['santa', 'happy', 'Fröhliche Weihnachten und eine schnurrende Nacht! Ho, ho … HO! Da ist es ja wieder!'],
    ],
  },
  neujahr: {
    title: 'Der erste Wunsch', kind: 'paralog', theme: 'neujahr', npc: { id: 'musubi', x: 738, y: 262 }, guide: 'mimi', min: 1, talks: 1, join: 'musubi',
    suche: { id: 'mizore', x: 1006, y: 1152, mit: [[944, 1166], [1068, 1168]] }, dazu: { id: 'suzu', x: 696, y: 250 },
    teaser: 'Am Fuß der großen Treppe hinter dem Pfotenresort trippelt jemand sehr aufgeregt hin und her.',
    locked: 'Spielt nur, solange auf der Wiese Neujahr ist. Die Jahreszeit kannst du unter „Aktionen“ umstellen.',
    steps: ['Sprich mit dem kleinen Vogel an der Treppe hinter dem Pfotenresort.', 'Such Mizore auf der Wiese. Sie ist neugierig und kommt mit allen ins Gespräch.', 'Bring Mizore zu Musubi an die Treppe.'],
    done: 'Musubi hat sich gewünscht, bei euch zu bleiben, und lebt jetzt bei dir.',
    start: [
      ['?', '', 'Oh! Ähm, hallo. Habt ihr zufällig eine weiße Katze gesehen? Sehr flauschig, redet sehr viel?'],
      ['mimi', '', 'Weiße Katzen haben wir hier einige. Und wer bist du?'],
      ['?', '', 'Entschuldigung, wie unhöflich von mir! Ich bin Musubi.'],
      ['mimi', 'happy', 'Freut mich, Musubi! Ich bin Mimi, und das ist {name}, [unser/unsere] Vahti.'],
      ['musubi', '', 'Ich wollte mit meiner Freundin Mizore hinauf zum Schrein. Für unseren Neujahrswunsch.'],
      ['musubi', '', 'Sie wollte sich nur ganz kurz umsehen. Das war vor … oh nein. Das ist ja schon ewig her!'],
      ['mimi', '', 'Geh sie doch einfach suchen.'],
      ['musubi', 'cross', 'Das geht nicht! Suzu kommt auch noch, und wir sind genau hier verabredet!'],
      ['musubi', 'cross', 'Gehe ich weg, findet mich Suzu nicht. Bleibe ich hier, finde ich Mizore nicht. Was mache ich nur?'],
      ['mimi', '', 'Erst mal tief durchatmen. Und einmal die Flügel ausschütteln. Besser?'],
      ['musubi', '', '… Ein bisschen. Danke. Könntet ihr vielleicht nach ihr schauen? Nur, wenn es keine Umstände macht.'],
      ['mimi', 'happy', 'Na klar! Du wartest auf Suzu, und {name} und ich suchen Mizore. Wo könnte sie stecken?'],
      ['musubi', '', 'Sie ist furchtbar neugierig und kommt mit allen ins Gespräch. Ihr hört sie bestimmt, bevor ihr sie seht.'],
      ['mimi', 'happy', 'Das klingt nach einer Spur. Komm, {name}!'],
    ],
    warten: [
      [['musubi', '', 'Habt ihr Mizore gefunden? Noch nicht? Macht nichts! Ich bin ganz ruhig. Ganz, ganz ruhig.'], ['mimi', '', 'Dein Gefieder zittert.'], ['musubi', '', 'Das ist nur die Kälte!']],
    ],
    treffen: [
      ['mizore', 'happy', '… und dann sind wir diesen endlos langen Weg gelaufen, und auf einmal war da der Wunschbrunnen!'],
      ['v1', '', 'Ihr seid wohl zum ersten Mal hier?'],
      ['mizore', 'happy', 'Zum allerersten Mal! Musubi, Suzu und ich. Wart ihr schon auf dem Hügel? Steht da wirklich ein Schrein?'],
      ['v2', '', 'Ja, ganz oben hinter den Torii. Und es duftet dort nach Dango.'],
      ['mizore', 'happy', 'Dango! Ich wusste es! Ich muss alles sehen: den Teich, den Laden, diesen Pavillon, einfach alles!'],
      ['mimi', '', 'Entschuldigt die Störung. Bist du vielleicht Mizore?'],
      ['mizore', 'happy', 'Die bin ich! Kennen wir uns? Nein? Dann lernen wir uns jetzt kennen! Wer seid ihr?'],
      ['mimi', '', 'Ich bin Mimi, und das ist {name}. Musubi wartet an der Treppe auf dich, schon eine ganze Weile.'],
      ['mizore', '', 'Eine Weile? Ich bin doch gerade erst … oh. Der Schnee auf meiner Nase ist schon festgefroren.'],
      ['v1', 'happy', 'Dann aber los! Wir sehen uns nachher beim Fest.'],
      ['mizore', 'happy', 'Unbedingt! Geh ruhig vor, {name}, ich komme mit. Und unterwegs erzähle ich euch alles!'],
    ],
    abholen: [
      ['musubi', 'happy', 'Mizore! Da bist du ja! Ich dachte schon, du wärst in den Brunnen gefallen!'],
      ['mizore', 'happy', 'Nur beinahe! Musubi, das hier ist der schönste Ort der Welt. Sie haben einen Pavillon!'],
      ['suzu', '', 'Ich habe es dir doch gesagt, Musubi. Auf Mizore ist Verlass. Auf die Uhrzeit eher nicht.'],
      ['suzu', 'happy', 'Ich bin Suzu. Danke, dass ihr euch um meine Freundinnen gekümmert habt.'],
      ['mimi', 'happy', 'Gern geschehen! {name} findet einfach jeden.'],
      ['musubi', '', 'Ähm … wenn ihr mögt, kommt doch mit hinauf. Ich würde euch zum Dank gern alles zeigen.'],
      ['mizore', 'happy', 'Oh ja, alle zusammen! Wer zuletzt oben ist, gibt eine Runde Dango aus!'],
      ['suzu', '', 'Mizore. Auf der Treppe wird nicht gerannt.'],
    ],
    treppe: [
      ['mizore', '', 'Seht mal, die Torii! So rot wie Äpfel im Schnee!'],
      ['suzu', '', 'Durch ein Torii geht man mit guten Gedanken. Das hat mir meine Großmutter beigebracht.'],
      ['mimi', '', 'Zählt der Gedanke an Süßigkeiten auch?'],
      ['suzu', '', 'Der zählt sogar doppelt.'],
      ['musubi', '', 'Oben hängen Tafeln, auf die man seinen Wunsch schreibt.'],
      ['mizore', '', 'Und es gibt einen Stand mit Taiyaki! Und Daifuku! Und …'],
      ['musubi', '', 'Atmen, Mizore. Atmen.'],
      ['mizore', '', 'Und ein Feuerwerk! So. Jetzt atme ich.'],
    ],
    oben: [
      ['mizore', '', 'Ich rieche Dango! Suzu, komm schnell!'],
      ['suzu', '', 'Ich passe auf, dass sie etwas übrig lässt. Bis gleich!'],
    ],
    rundgang: [
      [
        ['musubi', '', 'Das hier sind die Wunschtafeln. Du schreibst deinen Wunsch auf, und der Wind trägt ihn weiter.'],
        ['musubi', '', 'Danach bringt dir eine Weile jeder Pawli, den du aufhebst, dreimal so viel Glück.'],
        ['mimi', 'happy', 'Und unten im Wunschbrunnen glitzert das Wasser in allen Farben. Das habe ich schon mal gesehen!'],
        ['musubi', '', 'Meinen Wunsch verrate ich aber nicht. Sonst geht er nicht in Erfüllung.'],
      ], [
        ['musubi', '', 'Solche Katzenstatuen stehen auch unten auf der Wiese. Man sagt, sie kennen geheime Wege.'],
        ['mimi', 'happy', 'Stimmt! Mit einem Katzensprung bist du im Nu von einer Statue zur anderen.'],
        ['musubi', 'cross', 'Moment. Heißt das, wir hätten die ganze Treppe gar nicht laufen müssen?!'],
        ['mimi', '', 'Dann hättest du aber das schöne Gespräch verpasst.'],
      ], [
        ['mizore', 'happy', 'Mampf … {name}! Mimi! Diese Dango sind unglaublich! Ich bin erst beim fünften Spieß!'],
        ['suzu', '', 'Beim achten.'],
        ['musubi', 'happy', 'Hier kannst du etwas Süßes kaufen und mit deinem Veli teilen. Geteilt schmeckt es am besten.'],
        ['suzu', 'happy', 'Geht ruhig weiter. Wir kommen gleich zum Schrein nach.'],
      ], [
        ['musubi', '', 'Und das ist mein Lieblingsplatz. Von hier sieht man bis zu den Bergen.'],
        ['musubi', '', 'Setzt euch doch. Also, nur wenn ihr möchtet! Gleich beginnt nämlich das Hanabi.'],
        ['mimi', '', 'Hanabi?'],
        ['musubi', 'happy', 'Das Feuerwerk! Hanabi bedeutet „Feuerblumen“.'],
      ],
    ],
    feuerwerk: [
      ['musubi', 'happy', 'Da! Das erste!'],
      ['musubi', '', 'Heute habe ich mir so viele Sorgen gemacht …'],
      ['musubi', '', 'Aber jetzt gerade ist einfach alles gut.'],
      ['musubi', 'happy', 'Danke, {name}.'],
    ],
    fest: [
      ['homura', '', 'Willkommen, ihr alle. Ich bin Homura und hüte in diesem Jahr die heilige Flamme.'],
      ['homura', '', 'Ein solches Fest richtet niemand allein aus. Ihr habt Schnee geräumt, Laternen aufgehängt und Teig gerührt.'],
      ['homura', '', 'Und manche haben dafür gesorgt, dass niemand verloren geht. Dafür danke ich euch. Dir besonders, {name}.'],
      ['mimi', 'happy', 'Hast du das gehört, {name}? So etwas spricht sich herum!'],
      ['homura', '', 'Ich nehme diese Aufgabe sehr ernst. Eine Flamme braucht jeden Tag jemanden, der auf sie achtet.'],
      ['suzu', 'happy', 'Er war die ganze Nacht wach, damit alle warme Pfoten haben.'],
      ['homura', 'cross', 'Das … war rein dienstlich! So steht es in den Vorschriften.'],
      ['mizore', 'happy', 'Steht da auch, dass du allen eine Decke bringst?'],
      ['homura', '', '… Ähem. Kommen wir zum wichtigsten Teil.'],
      ['homura', 'happy', 'Möge euch das Jahr des Feuerschafs wärmen. Ich wünsche euch allen ein frohes neues Jahr!'],
    ],
    ende: [
      ['musubi', 'happy', 'Ein frohes neues Jahr, {name}! Und dir auch, Mimi!'],
      ['musubi', '', 'Ähm, {name}? Mein Wunsch vorhin … eigentlich darf ich ihn ja nicht verraten.'],
      ['mimi', '', 'Jetzt musst du aber!'],
      ['musubi', '', 'Ich habe mir gewünscht, dass ich noch ein bisschen bei euch bleiben darf.'],
      ['mimi', 'happy', 'Dann ist er gerade in Erfüllung gegangen. Willkommen, Musubi!'],
    ],
  },
};

/** Stand eines Paralogs: step 0 noch nicht begonnen, 1 Aufgabe, 2 zurückkehren, 3 abgeschlossen (mit gabe erst nach dem Öffnen, dann 4). asked: befragte Veli oder Nummern gefundener Geschenke */
export const progress = (state, id) => state.quests[id] ?? { step: 0, asked: [] };
export const isDone = (state, id) => progress(state, id).step >= QUESTS[id].steps.length;
/** Kann der Paralog gerade gespielt werden? theme: Jahreszeit der Wiese */
export const ready = (state, id, theme) => { const q = QUESTS[id]; return isDone(state, id) || ((!q.theme || q.theme === theme) && (progress(state, id).step > 0 || Object.keys(state.cats).length >= q.min)); };
/** Paraloge, die gerade auf der Wiese stattfinden */
export const running = (state, theme) => Object.keys(QUESTS).filter((id) => !isDone(state, id) && ready(state, id, theme));
export const current = (state, theme) => running(state, theme)[0] ?? null;
/** Zu welchem Paralog kann dieses Veli gerade befragt werden? */
export const asks = (state, cat, theme) => running(state, theme).find((id) => { const q = QUESTS[id], p = progress(state, id); return q.fragen && p.step === 1 && !!state.cats[cat] && cat !== q.guide && cat !== q.npc.id && !p.asked.includes(cat); }) ?? null;
export const canAsk = (state, cat, theme) => !!asks(state, cat, theme);
export function begin(state, id, theme) { if (!ready(state, id, theme) || progress(state, id).step) return false; state.quests[id] = { step: 1, asked: [], ...(QUESTS[id].suche ? { gast: gaeste(state, id, 2) } : {}) }; return true; }
/** Bekannte Veli, die in einem Paralog als Gäste vorkommen, zuerst die eigenen. Wer eine Rolle hat, zählt nicht */
export function gaeste(state, id, n, ohne = []) {
  const q = QUESTS[id], rolle = new Set([q.guide, state.companion, 'homura', 'veluo', ...ohne, ...[q.npc, q.suche, q.dazu].map((r) => r?.id), ...(state.tag?.list ?? []).filter((t) => t.art === 'pflege' && !t.fertig).map((t) => t.veli)]);
  return [...new Set([...Object.keys(state.cats).reverse(), 'stella', 'flocke', 'keks', 'bommel', 'pilzi', 'mina'])].filter((c) => !rolle.has(c)).slice(0, n);
}
const tick = (id, p, what) => { p.asked.push(what); if (p.asked.length >= QUESTS[id].talks) p.step = 2; return true; };
/** Antwort eines Veli festhalten. Nach dem letzten geht es zurück zur Hauptperson */
export function ask(state, cat, theme) { const id = asks(state, cat, theme); return !!id && tick(id, state.quests[id], cat); }
/** Geschenke, die gerade auf der Wiese liegen: [Nummer, x, y] */
export const giftsLeft = (state, id) => { const q = QUESTS[id], p = progress(state, id); if (!q.gifts || p.step !== 1) return []; const all = q.gifts.map(([x, y], i) => [i, x, y]).filter(([i]) => !p.asked.includes(i)); return all.length > 1 ? all.filter(([i]) => i < q.gifts.length - 1) : all; };
/** Das gesuchte Veli ist gefunden und läuft von nun an mit */
export function gefunden(state, id) { const p = progress(state, id), q = QUESTS[id]; return !!q.suche && p.step === 1 && tick(id, p, q.suche.id); }
export function pickUp(state, id, i) { return giftsLeft(state, id).some(([n]) => n === i) && tick(id, state.quests[id], i); }
/** Letztes Gespräch vorbei. Ein Ko-Veli schließt sich an */
export function finish(state, id) { const p = progress(state, id); if (p.step !== 2) return false; p.step = 3; const j = QUESTS[id].join; if (j) state.cats[j] ??= { n: 1, bond: 0 }; return true; }
/** Geschenk am Ende öffnen */
export function openGift(state, id) { const p = progress(state, id); if (!QUESTS[id].gabe || p.step !== 3) return false; p.step = 4; return true; }
