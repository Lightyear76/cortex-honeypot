import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { openDb } from './db.js';
import { BAIT } from './paths.js';
import { CATEGORY } from './categories.js';
import { extraStats } from './extra.js';
import { monthReport, summary } from './reports.js';
import { insights } from './insights.js';
import { dailyCsv } from './csv.js';
import { terminal } from './terminal.js';
import { RANGES, filtered, moreStats, replay, liveChannel } from './v2.js';

const require = createRequire(import.meta.url);
const asset = name => readFileSync(new URL(`../public/${name}`, import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);
const DIR = process.env.DATA_DIR ?? './data';
const TZ = process.env.TZ || 'Europe/Berlin';
const pub = new URL('../public/', import.meta.url);

const names = new Intl.DisplayNames(['de'], { type: 'region' });
const cname = c => { try { return c ? names.of(c) : 'unbekannt'; } catch { return c; } };
const center = Object.fromEntries(require('world-countries').map(c => [c.cca2, c.latlng]));
const topo = require('world-atlas/countries-110m.json');

// Impressum und Datenschutz des Betreibers (nur https-Adressen aus .env)
const legal = [['IMPRINT_URL', 'Impressum'], ['PRIVACY_URL', 'Datenschutz']]
  .filter(([k]) => /^https:\/\/[^\s"<>]+$/.test(process.env[k] ?? ''))
  .map(([k, label]) => ` · <a href="${process.env[k].replaceAll('&', '&amp;')}">${label}</a>`).join('')
  + ` · <a href="${(/^https:\/\/[^\s"<>]+$/.test(process.env.SOURCE_URL ?? '') ? process.env.SOURCE_URL : 'https://github.com/Lightyear76/cortex-honeypot').replaceAll('&', '&amp;')}">Quellcode</a>`;

const files = {
  '/': ['text/html', readFileSync(new URL('index.html', pub), 'utf8').replace('__LEGAL__', () => legal)],
  '/app.js': ['text/javascript', readFileSync(new URL('app.js', pub))],
  '/extra.js': ['text/javascript', readFileSync(new URL('extra.js', pub))],
  '/v2.js': ['text/javascript', readFileSync(new URL('v2.js', pub))],
  '/texts.js': ['text/javascript', asset('texts.js')],
  '/v4.js': ['text/javascript', asset('v4.js')],
  '/v3.js': ['text/javascript', asset('v3.js')],
  '/report': ['text/html', asset('report.html')],
  '/report.js': ['text/javascript', asset('report.js')],
  '/logo-mark.png': ['image/png', asset('logo-mark.png')],
  '/globe.js': ['text/javascript', readFileSync(new URL('../node_modules/globe.gl/dist/globe.gl.min.js', import.meta.url))],
  '/land.json': ['application/json', JSON.stringify(feature(topo, topo.objects.countries))],
};

const day = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ });
let db;
const cache = new Map();
let seen;
let csv;
let term;
const getDb = () => (db ??= openDb(`${DIR}/hits.db`, { readOnly: true }));
const live = liveChannel(getDb, cname, center);

function stats(range, country) {
  const key = `${range}|${country}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10_000) return hit.data;
  const view = filtered(getDb(), range, country);
  const all = (sql, ...p) => view.prepare(sql).all(...p);
  const since = Date.now() - 86400_000;

  const total = all(`SELECT COUNT(*) attacks, COUNT(DISTINCT net) networks, COUNT(DISTINCT country) countries,
    MIN(ts) first, MAX(ts) last, COALESCE(SUM(held_ms),0) held FROM hits`)[0];
  total.countries24 = all('SELECT COUNT(DISTINCT country) n FROM hits WHERE ts>?', since)[0].n;

  // Tage in lokaler Zeit: in Stunden gruppieren, dann zusammenfassen
  const perDay = new Map();
  for (const r of all('SELECT (ts/3600000) h, COUNT(*) n FROM hits WHERE ts>? GROUP BY h', Date.now() - 220 * 86400_000)) {
    const d = day.format(r.h * 3600000);
    perDay.set(d, (perDay.get(d) ?? 0) + r.n);
  }

  // Je Tag die drei haeufigsten Laender und Ziele (fuer das Label am Balken)
  const detail = new Map();
  for (const r of all(`SELECT (ts/3600000) h, country c, ${CATEGORY} k, COUNT(*) n FROM hits WHERE ts>? GROUP BY h, c, k`, Date.now() - 220 * 86400_000)) {
    const d = day.format(r.h * 3600000);
    const e = detail.get(d) ?? detail.set(d, { c: new Map(), k: new Map() }).get(d);
    if (r.c) e.c.set(r.c, (e.c.get(r.c) ?? 0) + r.n);
    e.k.set(r.k, (e.k.get(r.k) ?? 0) + r.n);
  }
  const top3 = map => [...(map ?? [])].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const marks = BAIT.map(() => '?').join(',');
  const countries = all('SELECT country code, COUNT(*) n, SUM(ts>?) n24, MAX(ts) last FROM hits WHERE country IS NOT NULL GROUP BY country ORDER BY n DESC', since)
    .map(c => ({ ...c, name: cname(c.code), pos: center[c.code] ?? null }));

  total.first = getDb().prepare('SELECT MIN(ts) first FROM hits').get().first;

  const data = {
    total, countries,
    days: [...perDay].sort().map(([d, n]) => ({ d, n, c: top3(detail.get(d)?.c).map(([code, v]) => [cname(code), v]), k: top3(detail.get(d)?.k) })),
    networks: all('SELECT net, MAX(country) code, MAX(org) org, COUNT(*) n FROM hits GROUP BY net ORDER BY n DESC LIMIT 10'),
    paths: all('SELECT path, COUNT(*) n FROM hits GROUP BY path ORDER BY n DESC LIMIT 10'),
    extra: extraStats(view, cname, TZ, filtered(getDb(), 'all', country)),
    more: moreStats(view, cname, TZ),
    home: [Number(process.env.HOME_LAT ?? 51), Number(process.env.HOME_LON ?? 10)],
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, { at: Date.now(), data });
  return data;
}

http.createServer((req, res) => {
  const [path, search] = (req.url || '/').split('?');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:");
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  if (path === '/api/live') return live(req, res);
  if (path === '/api/terminal') {
    try {
      if (!term || Date.now() - term.at > 2000) term = { at: Date.now(), body: JSON.stringify(terminal(getDb(), cname)) };
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(term.body);
    } catch (e) { console.error(e.message); res.writeHead(503); return res.end(); }
  }
  if (path === '/export.csv') {
    try {
      if (!csv || Date.now() - csv.at > 60_000) csv = { at: Date.now(), body: dailyCsv(getDb(), TZ) };
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="honeypot-tageswerte.csv"' });
      return res.end(csv.body);
    } catch (e) { console.error(e.message); res.writeHead(503); return res.end(); }
  }
  if (path === '/api/insights') {
    try {
      if (!seen || Date.now() - seen.at > 30_000) seen = { at: Date.now(), body: JSON.stringify(insights(getDb(), cname, center, TZ)) };
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(seen.body);
    } catch (e) { console.error(e.message); res.writeHead(503); return res.end(); }
  }
  if (path === '/api/summary' || path === '/api/report') {
    try {
      const month = new URLSearchParams(search).get('month') ?? '';
      if (path === '/api/report' && !/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) { res.writeHead(400); return res.end(); }
      const body = JSON.stringify(path === '/api/summary' ? summary(getDb()) : monthReport(getDb(), cname, TZ, month));
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(body);
    } catch (e) { console.error(e.message); res.writeHead(503); return res.end(); }
  }
  if (path === '/api/stats' || path === '/api/replay') {
    try {
      const q = new URLSearchParams(search);
      const range = Object.hasOwn(RANGES, q.get('range') ?? '') ? q.get('range') : 'all';
      const country = /^[A-Z]{2}$/.test(q.get('country') ?? '') ? q.get('country') : '';
      const body = JSON.stringify(path === '/api/replay' ? replay(getDb(), TZ) : stats(range, country));
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(body);
    } catch (e) { console.error(e.message); res.writeHead(503); return res.end(); }
  }
  const f = Object.hasOwn(files, path) ? files[path] : null;
  if (!f) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': f[0] + '; charset=utf-8' });
  res.end(f[1]);
}).listen(PORT, () => console.log('Dashboard auf Port', PORT));
process.on('SIGTERM', () => process.exit(0));
