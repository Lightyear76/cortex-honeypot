// Neu heute, Kampagnen, Radar, Jahreskalender, Wochenbild. Nur gekuerzte Netze.
import { CATEGORY } from './categories.js';
import { SCANNER } from './scanners.js';
import { cveHits } from './cves.js';

const D = 86400_000;

export function insights(db, cname, center, tz) {
  const now = Date.now();
  const all = (sql, ...p) => db.prepare(sql).all(...p);
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: tz });

  // Erstmals in den letzten 24 h gesehen (erst sinnvoll, wenn aeltere Daten da sind)
  const first = all('SELECT MIN(ts) t FROM hits')[0].t;
  const fresh = col => all(`SELECT ${col} k, COUNT(*) n FROM hits WHERE ${col} IS NOT NULL GROUP BY k HAVING MIN(ts)>? ORDER BY n DESC LIMIT 8`, now - D);
  const neu = first && first < now - D
    ? { paths: fresh('path'), countries: fresh('country').map(r => ({ k: cname(r.k), n: r.n })), providers: fresh('org') }
    : null;

  // Kampagne: mehrere Netze mit denselben Pfaden in derselben Reihenfolge (7 Tage)
  const nets = new Map();
  for (const r of all('SELECT net, country, path, MIN(ts) t FROM hits WHERE ts>? AND net IS NOT NULL GROUP BY net, path ORDER BY net, t', now - 7 * D)) {
    const e = nets.get(r.net) ?? nets.set(r.net, { net: r.net, land: cname(r.country), paths: [] }).get(r.net);
    if (e.paths.length < 12) e.paths.push(r.path);
  }
  const groups = new Map();
  for (const e of nets.values()) {
    if (e.paths.length < 3) continue;
    const key = JSON.stringify(e.paths);
    (groups.get(key) ?? groups.set(key, { paths: e.paths, nets: [] }).get(key)).nets.push({ net: e.net, land: e.land });
  }
  const campaigns = [...groups.values()].filter(g => g.nets.length > 1).sort((a, b) => b.nets.length - a.nets.length)
    .slice(0, 6).map(g => ({ paths: g.paths, size: g.nets.length, nets: g.nets.slice(0, 10) }));

  const radar = all(`SELECT ts, country, ${CATEGORY} cat FROM hits WHERE ts>? ORDER BY ts DESC LIMIT 800`, now - D)
    .map(r => ({ ts: r.ts, land: cname(r.country), cat: r.cat }));

  const perDay = new Map();
  for (const r of all('SELECT (ts/3600000) h, COUNT(*) n FROM hits WHERE ts>? GROUP BY h', now - 371 * D)) {
    const d = day.format(r.h * 3600000);
    perDay.set(d, (perDay.get(d) ?? 0) + r.n);
  }

  const from = now - 7 * D;
  const count = (a, b) => all('SELECT COUNT(*) n FROM hits WHERE ts>? AND ts<=?', a, b)[0].n;
  const week = {
    from, to: now,
    ...all('SELECT COUNT(*) attacks, COUNT(DISTINCT country) countries, COALESCE(SUM(held_ms),0) held FROM hits WHERE ts>?', from)[0],
    previous: count(from - 7 * D, from),
    top: all('SELECT country c, COUNT(*) n FROM hits WHERE ts>? AND country IS NOT NULL GROUP BY c ORDER BY n DESC', from)
      .map(r => ({ code: r.c, name: cname(r.c), n: r.n, pos: center[r.c] ?? null })),
    categories: all(`SELECT ${CATEGORY} k, COUNT(*) n FROM hits WHERE ts>? GROUP BY k ORDER BY n DESC LIMIT 4`, from),
  };
  const scanners = {
    total: count(from, now),
    known: all(`SELECT ${SCANNER} k, COUNT(*) n FROM hits WHERE ts>? GROUP BY k HAVING k IS NOT NULL ORDER BY n DESC`, from),
  };
  const cves = cveHits(all('SELECT path, COUNT(*) n FROM hits WHERE ts>? GROUP BY path ORDER BY n DESC', now - 30 * D));
  return { neu, campaigns, radar, year: [...perDay].sort(), week, scanners, cves };
}
