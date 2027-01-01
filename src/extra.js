import { CATEGORY } from './categories.js';

// base: ohne Zeitraumfilter, damit der Vergleich zum Vortag stimmt
export function extraStats(db, cname, tz, base = db) {
  const all = (sql, ...p) => db.prepare(sql).all(...p);
  const now = Date.now(), D = 86400_000;
  const count = (a, b) => base.prepare('SELECT COUNT(*) n FROM hits WHERE ts>? AND ts<=?').get(a, b).n;

  const hourOf = new Intl.DateTimeFormat('de-DE', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' });
  const hours = Array(24).fill(0);
  for (const r of all('SELECT (ts/3600000) h, COUNT(*) n FROM hits GROUP BY h'))
    hours[parseInt(hourOf.format(r.h * 3600000), 10)] += r.n;

  return {
    last24: count(now - D, now),
    prev24: count(now - 2 * D, now - D),
    longest: all('SELECT COALESCE(MAX(held_ms),0) n FROM hits')[0].n,
    hours,
    providers: all('SELECT org, COUNT(*) n FROM hits WHERE org IS NOT NULL GROUP BY org ORDER BY n DESC LIMIT 10'),
    categories: all(`SELECT ${CATEGORY} cat, COUNT(*) n FROM hits GROUP BY cat ORDER BY n DESC`),
    methods: all(`SELECT CASE WHEN method IN ('GET','POST') THEN method ELSE 'andere' END m, COUNT(*) n FROM hits GROUP BY m ORDER BY n DESC`),
    persistent: all(`SELECT net, COUNT(DISTINCT date(ts/1000,'unixepoch')) days, COUNT(*) n FROM hits
      GROUP BY net ORDER BY days DESC, n DESC LIMIT 1`)[0] ?? null,
    ticker: all('SELECT ts, country, net, method, path FROM hits ORDER BY ts DESC, id DESC LIMIT 10')
      .map(r => ({ ...r, land: cname(r.country) })),
  };
}
