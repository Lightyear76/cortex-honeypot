// Laedt die kostenlosen DB-IP-Lite-Datenbanken (CC BY 4.0). Monatlich ausfuehren.
import { writeFileSync, renameSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const DIR = process.env.DATA_DIR ?? './data';
const month = back => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - back); return d.toISOString().slice(0, 7); };

for (const kind of ['country', 'asn']) {
  let done = false;
  for (const m of [month(0), month(1)]) {
    const url = `https://download.db-ip.com/free/dbip-${kind}-lite-${m}.mmdb.gz`;
    const r = await fetch(url);
    if (!r.ok) continue;
    writeFileSync(`${DIR}/${kind}.tmp`, gunzipSync(Buffer.from(await r.arrayBuffer())));
    renameSync(`${DIR}/${kind}.tmp`, `${DIR}/${kind}.mmdb`);
    console.log('OK', kind, m); done = true; break;
  }
  if (!done) { console.error('Download fehlgeschlagen:', kind); process.exitCode = 1; }
}
