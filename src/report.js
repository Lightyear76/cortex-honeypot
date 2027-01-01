// Textbericht fuer die Tagesmail; mit --hour nur die Zugriffe der letzten Stunde
import { openDb } from './db.js';
const db = openDb(`${process.env.DATA_DIR ?? './data'}/hits.db`, { readOnly: true });
const all = (sql, ...p) => db.prepare(sql).all(...p);
const now = Date.now(), D = 86400_000;
const count = (a, b) => all('SELECT COUNT(*) n FROM hits WHERE ts>? AND ts<=?', a, b)[0].n;
if (process.argv.includes('--hour')) console.log(count(now - 3600_000, now));
else {
  const list = col => all(`SELECT ${col} k, COUNT(*) n FROM hits WHERE ts>? AND ${col} IS NOT NULL GROUP BY k ORDER BY n DESC LIMIT 10`, now - D)
    .map(r => `  ${String(r.n).padStart(6)}  ${String(r.k).replace(/[^\x20-\x7e]/g, '?')}`).join('\n') || '  -';
  console.log(`Zugriffe letzte 24 h: ${count(now - D, now)} (Vortag: ${count(now - 2 * D, now - D)})

Laender:
${list('country')}

Netze:
${list('net')}

Provider:
${list('org')}

Pfade:
${list('path')}`);
}
