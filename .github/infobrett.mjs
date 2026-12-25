// Macht aus allen offenen Einträgen des Formulars „Neue Nachricht fürs Infobrett“ die Datei news/brett.json samt Bildern
// und trägt sie in version.json ein. Läuft auf GitHub (workflows/infobrett.yml). Es zählen nur Einträge des Repo-Besitzers.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const FELDER = ['Kurztext', 'Art', 'Erscheint ab', 'Text', 'Titelbild'];
const BILD = /!\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)|<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/gi;
const HOST = /^https:\/\/(github\.com\/user-attachments\/assets\/[\w-]+|user-images\.githubusercontent\.com\/[\w./-]+)$/;
const ART = { '\x89PNG': 'png', '\xff\xd8\xff': 'jpeg', GIF8: 'gif', RIFF: 'webp' };

/** Antworten des Formulars: Überschrift → Text. Unbekannte Überschriften gehören zum Text davor. */
export function felder(body) {
  const f = {}; let k = null;
  for (const z of String(body ?? '').replaceAll('\r', '').split('\n')) { const h = /^### (.+?)\s*$/.exec(z)?.[1]; if (FELDER.includes(h) && !(h in f)) { k = h; f[k] = []; } else if (k) f[k].push(z); }
  return Object.fromEntries(Object.entries(f).map(([q, l]) => { const t = l.join('\n').trim(); return [q, t === '_No response_' ? '' : t]; }));
}
/** „31.12.2026“ oder „2026-12-31“ → „2026-12-31“, leer → Tag des Eintrags, unlesbar → null */
export function datum(text, created) {
  if (!text) return new Date(created).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
  const a = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text), b = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/.exec(text), [y, m, d] = a ? a.slice(1).map(Number) : b ? b.slice(1).reverse().map(Number) : [];
  const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
const glatt = (z) => z.replace(/\*\*|__/g, '').replace(/^\s*[-*]\s+/, '• ').replace(/^#+\s+/, '').trim();
export const bilder = (text) => [...String(text ?? '').matchAll(BILD)].map((m) => m[1] ?? m[2]);
/** Absätze und Bilder in der Reihenfolge, in der sie im Text stehen */
export function absaetze(text) {
  const out = []; let at = 0; const rest = (t) => { for (const z of t.split('\n')) if (glatt(z)) out.push(glatt(z)); };
  for (const m of String(text ?? '').matchAll(BILD)) { rest(text.slice(at, m.index)); out.push({ url: m[1] ?? m[2] }); at = m.index + m[0].length; }
  rest(String(text ?? '').slice(at)); return out;
}
/** Eintrag → Nachricht mit Bildadressen. Wirft bei fehlenden Angaben einen Fehler mit verständlichem Text */
export function nachricht(issue) {
  const f = felder(issue.body), ab = datum(f['Erscheint ab'], issue.created_at); if (!ab) throw new Error(`Das Datum „${f['Erscheint ab']}“ kann ich nicht lesen. Schreib es wie 31.12.2026.`);
  const text = absaetze(f.Text); if (!text.length) throw new Error('Der Text fehlt.');
  return { id: `brett-${issue.number}`, ab, art: f.Art ?? '', titel: issue.title.trim(), kurz: glatt((f.Kurztext ?? '').replaceAll('\n', ' ')), bild: bilder(f.Titelbild)[0] ?? '', text };
}
/** Formular-Einträge des Besitzers, neueste zuerst. Pull Requests und freie Einträge zählen nicht */
export const gueltig = (issues, owner) => issues.filter((q) => !q.pull_request && q.state === 'open' && q.user?.login === owner && 'Text' in felder(q.body) && 'Kurztext' in felder(q.body)).sort((a, b) => b.number - a.number);

export async function holen(url, ziel) {
  // Neben hochgeladenen Bildern sind auch Bilder aus diesem Repo erlaubt
  if (!HOST.test(url) && !url.startsWith(`https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/main/`)) throw new Error('Ein Bild liegt nicht bei GitHub. Zieh es direkt in das Feld.');
  const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`Ein Bild ließ sich nicht laden (${r.status}).`);
  const d = Buffer.from(await r.arrayBuffer()); if (d.length > 25e6) throw new Error('Ein Bild ist größer als 25 MB.');
  const kopf = d.subarray(0, 4).toString('latin1'), art = Object.entries(ART).find(([k]) => kopf.startsWith(k))?.[1]; if (!art) throw new Error('Ein Bild ist weder PNG, JPG, GIF noch WebP.');
  try { execFileSync('convert', ['-version'], { stdio: 'ignore' }); } catch { execFileSync('sudo', ['apt-get', 'update', '-qq'], { stdio: 'ignore' }); execFileSync('sudo', ['apt-get', 'install', '-y', '-qq', 'imagemagick'], { stdio: 'ignore' }); }
  const tmp = join(await mkdtemp(join(tmpdir(), 'brett-')), 'bild'); await writeFile(tmp, d);
  const mach = (...mehr) => execFileSync('convert', [`${art}:${tmp}[0]`, '-auto-orient', '-strip', '-resize', '960x1200>', ...mehr, `png:${ziel}`]); mach(); if ((await readFile(ziel)).length > 7e5) mach('-colors', '256');
}

async function los() {
  const repo = process.env.GITHUB_REPOSITORY, owner = repo.split('/')[0], issues = []; let fehler = 0;
  for (let p = 1; p < 20; p++) { const l = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/issues?state=open&per_page=100&page=${p}`], { maxBuffer: 5e7 })); issues.push(...l); if (l.length < 100) break; }
  await mkdir('news/brett', { recursive: true }); const liste = [], behalten = new Set();
  for (const q of gueltig(issues, owner)) {
    try {
      const n = nachricht(q), bild = async (url) => { const name = `${createHash('sha256').update(url).digest('hex').slice(0, 16)}.png`; if (!existsSync(`news/brett/${name}`)) await holen(url, `news/brett/${name}`); behalten.add(name); return `news/brett/${name}`; };
      if (n.bild) n.bild = await bild(n.bild); else delete n.bild; n.text = await Promise.all(n.text.map(async (t) => (t.url ? { bild: await bild(t.url) } : t))); liste.push(n);
    } catch (e) { fehler++; console.log(`::error title=Eintrag ${q.number}::${e.message.replace(/[\r\n]+/g, ' ')}`); if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `- Eintrag ${q.number} fehlt am Infobrett: ${e.message}\n`); }
  }
  for (const f of await readdir('news/brett')) if (!behalten.has(f)) await rm(join('news/brett', f));
  await writeFile('news/brett.json', `${JSON.stringify(liste, null, 1)}\n`);
  // Nur wenn sich etwas geändert hat, gibt es eine neue Version
  const v = JSON.parse(await readFile('version.json', 'utf8')), alt = JSON.stringify(v.files); for (const k of Object.keys(v.files)) if (k.startsWith('news/brett')) delete v.files[k];
  for (const f of ['news/brett.json', ...[...behalten].map((b) => `news/brett/${b}`)]) v.files[f] = createHash('sha256').update(await readFile(f)).digest('hex');
  v.files = Object.fromEntries(Object.entries(v.files).sort());
  if (JSON.stringify(v.files) !== alt) { const now = new Date(); v.version = Math.max(v.version + 1, Math.floor(now / 60000)); v.name = now.toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' }).slice(0, 16).replaceAll('-', '.'); await writeFile('version.json', JSON.stringify(v, null, 1)); }
  console.log(`${liste.length} Nachrichten, ${behalten.size} Bilder, ${fehler} Fehler`); if (fehler && process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'fehler=ja\n');
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await los();
