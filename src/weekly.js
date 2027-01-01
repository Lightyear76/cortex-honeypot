// Wochenmail: Text auf stdout, Versand macht ops.sh
import { openDb } from './db.js';
import { insights } from './insights.js';

const DIR = process.env.DATA_DIR ?? './data';
const TZ = process.env.TZ || 'Europe/Berlin';
const names = new Intl.DisplayNames(['de'], { type: 'region' });
const cname = c => { try { return c ? names.of(c) : 'unbekannt'; } catch { return c; } };
const db = openDb(`${DIR}/hits.db`, { readOnly: true });
const d = insights(db, cname, {}, TZ);
const w = d.week, nf = new Intl.NumberFormat('de-DE');
// Pfade stammen von Angreifern
const clean = s => String(s).replace(/[^\x20-\x7e]/g, '?').slice(0, 120);
const list = (rows, fmt) => rows.length ? rows.map(r => '  ' + fmt(r)).join('\n') : '  -';
const fresh = db.prepare('SELECT path, COUNT(*) n FROM hits GROUP BY path HAVING MIN(ts)>? ORDER BY n DESC LIMIT 10').all(Date.now() - 7 * 86400_000);
const trend = w.previous ? `${w.attacks >= w.previous ? '+' : ''}${Math.round(100 * (w.attacks - w.previous) / w.previous)} %` : '-';
const known = d.scanners.known.reduce((a, r) => a + r.n, 0);

console.log(`Honeypot, letzte 7 Tage

Zugriffe:           ${nf.format(w.attacks)} (${trend} zur Vorwoche)
Laender:            ${w.countries}
Zeit im Tarpit:     ${nf.format(Math.round(w.held / 60000))} Min.
Bekannte Scanner:   ${nf.format(known)}

Top-Laender:
${list(w.top.slice(0, 5), r => `${r.name}: ${nf.format(r.n)}`)}

Ziele:
${list(w.categories, r => `${r.k}: ${nf.format(r.n)}`)}

Neue Pfade dieser Woche:
${list(fresh, r => `${clean(r.path)} (${r.n})`)}

Kampagnen:
${list(d.campaigns, c => `${c.size} Netze, ${c.paths.length} Pfade: ${clean(c.paths.join(' > '))}`)}

Produkte mit bekannten Luecken (30 Tage):
${list(d.cves, c => `${c.product}: ${nf.format(c.n)} (${c.cves.join(', ')})`)}

Das LinkedIn-Bild liegt im Dashboard in der Karte "Wochenbild".`);
