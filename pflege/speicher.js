// Merkt sich Entwurf und Schlüssel in diesem Browser. IndexedDB, damit der Spielstand im localStorage genug Platz behält.
let db;
const auf = () => (db ??= new Promise((ok, no) => { const r = indexedDB.open('samtpfoten-pflege', 1); r.onupgradeneeded = () => r.result.createObjectStore('daten'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tun = async (art, fn) => { const s = (await auf()).transaction('daten', art).objectStore('daten'), r = fn(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const lade = (k) => tun('readonly', (s) => s.get(k)).catch(() => undefined);
export const merke = (k, v) => tun('readwrite', (s) => (v === undefined ? s.delete(k) : s.put(v, k)));
