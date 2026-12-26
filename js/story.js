// Paraloge: kleine Geschichten mit Gesprächen, Aufgaben und Fortschritt. Die Anzeige der Gespräche steht in js/dialog.js.
//
// Eine Zeile im Gespräch: [wer, Stimmung, Text]
//   wer        Kennung aus js/data.js, '?' für die noch unbekannte Hauptperson, 'veli' für das angesprochene Veli
//   Stimmung   '' ruhig, 'happy' fröhlich, 'cross' verärgert (das Bild wackelt), 'sleep' müde
//   Text       wie in js/text.js: {name}, [er/sie]. Dazu {veli} für das angesprochene und {v1} bis {v3} für die befragten Veli
// Ein Paralog läuft über: Gespräch start → frag drei Veli (fragen) → Gespräch ende. npc: Hauptperson und ihr Platz auf der Wiese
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
};

/** Stand eines Paralogs: 0 noch nicht begonnen, 1 Veli befragen, 2 zurückkehren, 3 abgeschlossen. asked: befragte Veli in dieser Reihenfolge */
export const progress = (state, id) => state.quests[id] ?? { step: 0, asked: [] };
export const ready = (state, id) => progress(state, id).step > 0 || Object.keys(state.cats).length >= QUESTS[id].min;
/** Der Paralog, der gerade auf der Wiese stattfindet, sonst null */
export const current = (state) => Object.keys(QUESTS).find((id) => ready(state, id) && progress(state, id).step < 3) ?? null;
/** Kann dieses Veli gerade gefragt werden? */
export const canAsk = (state, cat) => { const id = current(state); if (!id) return false; const q = QUESTS[id], p = progress(state, id); return p.step === 1 && !!state.cats[cat] && cat !== q.guide && cat !== q.npc.id && !p.asked.includes(cat); };
export function begin(state, id) { if (!ready(state, id) || progress(state, id).step) return false; state.quests[id] = { step: 1, asked: [] }; return true; }
/** Antwort eines Veli festhalten. Nach dem letzten geht es zurück zur Hauptperson */
export function ask(state, cat) { if (!canAsk(state, cat)) return false; const id = current(state), p = state.quests[id]; p.asked.push(cat); if (p.asked.length >= QUESTS[id].talks) p.step = 2; return true; }
/** Abschließen, dabei schließt sich ein Ko-Veli an */
export function finish(state, id) { const p = progress(state, id); if (p.step !== 2) return false; p.step = 3; const j = QUESTS[id].join; if (j) state.cats[j] ??= { n: 1, bond: 0 }; return true; }
