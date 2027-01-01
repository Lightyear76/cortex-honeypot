import { CATEGORY } from './categories.js';
import { SCANNER } from './scanners.js';
import { cveHits } from './cves.js';

// Die letzten Zugriffe fuer die Terminal-Kachel. Nur Angaben, die auch sonst oeffentlich sind.
export function terminal(db, cname) {
  const rows = db.prepare(`SELECT hits.id id, ts, net, country cc, asn, org, method, path, held_ms held, held.since since, tool,
    ${CATEGORY} cat, ${SCANNER} scanner
    FROM hits LEFT JOIN held ON held.id=hits.id AND held.since>? ORDER BY ts DESC, hits.id DESC LIMIT 50`).all(Date.now() - 120_000);
  // Vorgeschichte der angezeigten Netze
  const nets = [...new Set(rows.map(r => r.net))];
  const history = new Map(db.prepare(`SELECT net, COUNT(*) n, COUNT(DISTINCT path) paths, MIN(ts) first FROM hits
    WHERE net IN (${nets.map(() => '?').join(',')}) GROUP BY net`).all(...nets).map(h => [h.net, h]));
  for (const r of rows) {
    const h = history.get(r.net), cve = cveHits([{ path: r.path, n: 1 }])[0];
    Object.assign(r, { land: cname(r.cc), netHits: h.n, netPaths: h.paths, netFirst: h.first });
    if (cve) Object.assign(r, { product: cve.product, cves: cve.cves });
  }
  return { now: Date.now(), rows: rows.reverse() };
}
