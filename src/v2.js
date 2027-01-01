// Filter, Heatmap, Flussdiagramm, Zeitraffer und Live-Kanal
import { CATEGORY } from './categories.js';

export const RANGES = { '24h': 1, '7d': 7, '30d': 30, all: 0 };

// Datenbank-Sicht, in der "FROM hits" nur die gefilterten Zeilen meint.
// range und country sind vorher geprueft, deshalb darf man sie einsetzen.
export function filtered(db, range, country) {
  const where = [];
  if (RANGES[range]) where.push(`ts>${Math.floor(Date.now() - RANGES[range] * 86400_000)}`);
  if (country) where.push(`country='${country}'`);
  if (!where.length) return db;
  const sub = `FROM (SELECT * FROM hits WHERE ${where.join(' AND ')}) AS hits`;
  return { prepare: sql => db.prepare(sql.replace(/\bFROM hits\b/g, sub)) };
}

export function moreStats(db, cname, tz) {
  const all = sql => db.prepare(sql).all();
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const heat = days.map(() => Array(24).fill(0));
  for (const r of all('SELECT (ts/3600000) h, COUNT(*) n FROM hits GROUP BY h')) {
    const p = Object.fromEntries(fmt.formatToParts(r.h * 3600000).map(x => [x.type, x.value]));
    heat[days.indexOf(p.weekday)][Number(p.hour)] += r.n;
  }
  const rows = all(`SELECT country, org, ${CATEGORY} cat, COUNT(*) n FROM hits GROUP BY country, org, cat`);
  const top = key => {
    const sum = new Map();
    for (const r of rows) sum.set(r[key], (sum.get(r[key]) ?? 0) + r.n);
    return new Set([...sum].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]));
  };
  const tc = top('country'), to = top('org');
  const flow = new Map();
  for (const r of rows) {
    const key = JSON.stringify([
      tc.has(r.country) ? cname(r.country) : 'Andere Länder',
      to.has(r.org) ? (r.org ?? 'Provider unbekannt') : 'Andere Provider', r.cat]);
    flow.set(key, (flow.get(key) ?? 0) + r.n);
  }
  return { heat, flow: [...flow].map(([k, n]) => [...JSON.parse(k), n]) };
}

export function replay(db, tz) {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: tz });
  const map = new Map();
  for (const r of db.prepare('SELECT (ts/3600000) h, country c, COUNT(*) n FROM hits WHERE ts>? AND country IS NOT NULL GROUP BY h, c').all(Date.now() - 30 * 86400_000)) {
    const d = day.format(r.h * 3600000);
    const m = map.get(d) ?? map.set(d, new Map()).get(d);
    m.set(r.c, (m.get(r.c) ?? 0) + r.n);
  }
  return [...map].sort().map(([d, m]) => ({ d, c: [...m] }));
}

// Server-Sent Events: neue Zugriffe und laufende Tarpit-Verbindungen
export function liveChannel(getDb, cname, center) {
  const clients = new Set();
  let last = null, lastHeld = '', beat = 0, heldNow = [];
  const send = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  setInterval(() => {
    if (!clients.size) { last = null; return; }
    try {
      const db = getDb();
      last ??= db.prepare('SELECT COALESCE(MAX(id),0) i FROM hits').get().i;
      const fresh = db.prepare('SELECT id, country, net, path FROM hits WHERE id>? ORDER BY id LIMIT 500').all(last);
      if (fresh.length) last = fresh.at(-1).id;
      heldNow = db.prepare(`SELECT hits.id id, held.since since, country, net, path FROM held JOIN hits ON hits.id=held.id
        WHERE held.since>? ORDER BY held.since LIMIT 50`).all(Date.now() - 120_000)
        .map(r => ({ ...r, land: cname(r.country) }));
      const key = heldNow.map(r => r.id).join();
      for (const res of clients) {
        for (const r of fresh.slice(-8)) send(res, 'hit', { code: r.country, land: cname(r.country), net: r.net, path: r.path, pos: center[r.country] ?? null });
        if (key !== lastHeld) send(res, 'held', { now: Date.now(), list: heldNow });
        if (++beat % 10 === 0) res.write(': ping\n\n');
      }
      lastHeld = key;
    } catch (e) { console.error('Live:', e.message); }
  }, 2000).unref();

  return (req, res) => {
    if (clients.size >= 50) { res.writeHead(503); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    res.write('retry: 5000\n\n');
    send(res, 'held', { now: Date.now(), list: heldNow });
    clients.add(res);
    res.on('close', () => clients.delete(res));
  };
}
