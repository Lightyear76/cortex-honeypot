// Zahlen fuer Monatsbericht und CORTEX-Kachel (nur zusammengefasst)
import { CATEGORY } from './categories.js';

const startOfMonth = (y, m, tz) => {
  const guess = Date.UTC(y, m - 1, 1);
  const at = zone => Date.parse(new Date(guess).toLocaleString('en-US', { timeZone: zone }) + ' UTC');
  return guess - (at(tz) - at('UTC'));
};

export function monthReport(db, cname, tz, month) {
  const [y, m] = month.split('-').map(Number);
  const from = startOfMonth(y, m, tz), to = startOfMonth(y, m + 1, tz), before = startOfMonth(y, m - 1, tz);
  const all = (sql, ...p) => db.prepare(sql).all(...p);
  const range = 'ts>=? AND ts<?';
  const top = col => all(`SELECT ${col} k, COUNT(*) n FROM hits WHERE ${range} AND ${col} IS NOT NULL GROUP BY k ORDER BY n DESC LIMIT 10`, from, to);
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: tz });
  const days = new Map();
  for (const r of all(`SELECT (ts/3600000) h, COUNT(*) n FROM hits WHERE ${range} GROUP BY h`, from, to)) {
    const d = day.format(r.h * 3600000);
    days.set(d, (days.get(d) ?? 0) + r.n);
  }
  return {
    month,
    ...all(`SELECT COUNT(*) attacks, COUNT(DISTINCT net) networks, COUNT(DISTINCT country) countries, COALESCE(SUM(held_ms),0) held FROM hits WHERE ${range}`, from, to)[0],
    previous: all(`SELECT COUNT(*) n FROM hits WHERE ${range}`, before, from)[0].n,
    days: [...days].sort(),
    topCountries: top('country').map(r => ({ k: cname(r.k), n: r.n })),
    providers: top('org'),
    paths: top('path'),
    categories: all(`SELECT ${CATEGORY} k, COUNT(*) n FROM hits WHERE ${range} GROUP BY k ORDER BY n DESC`, from, to),
  };
}

export function summary(db) {
  const now = Date.now(), D = 86400_000;
  const one = (sql, ...p) => db.prepare(sql).get(...p);
  const count = (a, b) => one('SELECT COUNT(*) n FROM hits WHERE ts>? AND ts<=?', a, b).n;
  return {
    total: one('SELECT COUNT(*) n FROM hits').n,
    last24: count(now - D, now),
    prev24: count(now - 2 * D, now - D),
    countries24: one('SELECT COUNT(DISTINCT country) n FROM hits WHERE ts>?', now - D).n,
    categories: db.prepare(`SELECT ${CATEGORY} k, COUNT(*) n FROM hits WHERE ts>? GROUP BY k ORDER BY n DESC LIMIT 3`).all(now - 7 * D),
  };
}
