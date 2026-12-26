// Lesen und Schreiben über die GitHub-Schnittstelle. Der Schlüssel bleibt in diesem Browser und geht nur an api.github.com.
import { DATEI, TEILE, neueVersion } from './modell.js';

export const OWNER = 'CorinCy', SPIEL = 'samtpfoten', PRIVAT = 'SCGame';
const ZWEIG = 'main', ENTWURF = 'pflege-entwurf', API = 'https://api.github.com';
export class Fehler extends Error { constructor(text, art, status) { super(text); this.art = art; this.status = status; } }

export function github(key, hole = (...a) => fetch(...a)) {
  async function ruf(repo, pfad, { method = 'GET', body, roh = false, leer = false } = {}) {
    let r; try { r = await hole(`${API}/repos/${OWNER}/${repo}/${pfad}`, { method, cache: 'no-store', headers: { Accept: roh ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: `Bearer ${key}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw new Fehler('GitHub ist gerade nicht erreichbar. Prüf deine Internetverbindung.', 'netz'); }
    if (r.status === 404 && leer) return null;
    if (r.status === 401) throw new Fehler('Der Schlüssel ist ungültig oder abgelaufen. Leg unter „Zugang“ einen neuen an.', 'key', 401);
    if (r.headers.get('x-ratelimit-remaining') === '0') throw new Fehler('GitHub nimmt gerade keine weiteren Anfragen an. Versuch es in einer Stunde noch einmal.', 'pause', r.status);
    if (r.status === 403 || r.status === 404) throw new Fehler(`Der Schlüssel darf im Repo „${repo}“ nicht ${method === 'GET' ? 'lesen' : 'schreiben'}. Er braucht dort „Contents: Read and write“.`, 'recht', r.status);
    if (!r.ok) throw new Fehler(`GitHub meldet einen Fehler (${r.status}).`, 'fehler', r.status);
    return roh ? r.text() : r.json();
  }
  const pfad = (p) => p.split('/').map(encodeURIComponent).join('/');
  const lies = async (ref, p, leer = true) => { const t = await ruf(SPIEL, `contents/${pfad(p)}?ref=${ref}`, { roh: true, leer }); return t === null ? undefined : JSON.parse(t); };
  const kopf = async (repo, zweig, leer) => (await ruf(repo, `git/ref/heads/${zweig}`, { leer }))?.object.sha;
  /** Die drei Dateien eines Standes. ref: Zweig oder Commit */
  const stand = async (ref = ZWEIG) => Object.fromEntries(await Promise.all(TEILE.map(async (t) => [t, await lies(ref, DATEI[t])])));
  const commit = async (repo, zweig, eltern, baum, message) => {
    const c = await ruf(repo, 'git/commits', { method: 'POST', body: { message, tree: baum, parents: eltern ? [eltern] : [] } });
    if (eltern) await ruf(repo, `git/refs/heads/${zweig}`, { method: 'PATCH', body: { sha: c.sha, force: false } }); else await ruf(repo, 'git/refs', { method: 'POST', body: { ref: `refs/heads/${zweig}`, sha: c.sha } });
    return c.sha;
  };
  return {
    stand: async () => stand(await kopf(SPIEL, ZWEIG)), standVon: stand,
    /** Darf der Schlüssel schreiben? Legt dafür eine lose Datei an, die in keinem Zweig auftaucht */
    pruefen: async (repo) => { await ruf(repo, 'git/blobs', { method: 'POST', body: { content: 'pruefung', encoding: 'utf-8' } }); },
    verlauf: async () => (await ruf(SPIEL, `commits?path=inhalte&sha=${ZWEIG}&per_page=30`)).map((c) => ({ sha: c.sha, text: c.commit.message.split('\n')[0], zeit: c.commit.committer.date })),
    /**
     * Alles in einem Schritt veröffentlichen. texte: Pfad → Inhalt, bilder: Pfad → Base64. pruefe(stand) darf abbrechen, wenn sich live etwas geändert hat.
     * Kommt gleichzeitig ein anderes Update, wird auf dessen Stand neu angesetzt. Liefert die Versionsnummer.
     */
    async veroeffentlichen(texte, bilder, message, pruefe = () => {}) {
      const enc = new TextEncoder(), bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), sha = async (d) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', d))].map((b) => b.toString(16).padStart(2, '0')).join('');
      const summen = {}, baum = []; for (const [p, t] of Object.entries(texte)) { summen[p] = await sha(enc.encode(t)); baum.push({ path: p, mode: '100644', type: 'blob', content: t }); }
      for (const [p, b] of Object.entries(bilder)) { summen[p] = await sha(bytes(b)); baum.push({ path: p, mode: '100644', type: 'blob', sha: (await ruf(SPIEL, 'git/blobs', { method: 'POST', body: { content: b, encoding: 'base64' } })).sha }); }
      for (let i = 0; ; i++) {
        const alt = await kopf(SPIEL, ZWEIG); pruefe(await stand(alt)); const v = neueVersion(await lies(alt, 'version.json', false), summen);
        const t = await ruf(SPIEL, 'git/trees', { method: 'POST', body: { base_tree: (await ruf(SPIEL, `git/commits/${alt}`)).tree.sha, tree: [...baum, { path: 'version.json', mode: '100644', type: 'blob', content: JSON.stringify(v, null, 1) }] } });
        try { await commit(SPIEL, ZWEIG, alt, t.sha, message); return v.version; } catch (e) { if (![409, 422].includes(e.status) || i >= 3) throw e; }
      }
    },
    entwurf: async () => { const t = await ruf(PRIVAT, `contents/entwurf.json?ref=${ENTWURF}`, { roh: true, leer: true }); return t === null ? null : JSON.parse(t); },
    async entwurfSichern(daten) {
      const alt = await kopf(PRIVAT, ENTWURF, true), t = await ruf(PRIVAT, 'git/trees', { method: 'POST', body: { tree: [{ path: 'entwurf.json', mode: '100644', type: 'blob', content: JSON.stringify(daten) }] } });
      await commit(PRIVAT, ENTWURF, alt, t.sha, 'Entwurf aus dem Pflege-Tool');
    },
  };
}
