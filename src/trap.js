import http from 'node:http';
import { existsSync } from 'node:fs';
import { open } from 'maxmind';
import { openDb } from './db.js';
import { uaScanner, uaTool } from './scanners.js';
import { cleanIp, maskIp } from './ip.js';

const env = (k, d) => Number(process.env[k] ?? d);
const PORT = env('PORT', 8080);
const TARPIT_MS = env('TARPIT_SECONDS', 20) * 1000;
const DRIP_MS = env('DRIP_SECONDS', 5) * 1000;
const MAX_HELD = env('MAX_HELD', 200);
const MAX_PER_IP = env('MAX_HELD_PER_IP', 4);
const MAX_LOG = env('MAX_LOG_PER_IP_MIN', 120);
const RETENTION = env('RETENTION_DAYS', 30) * 86400_000;
const DIR = process.env.DATA_DIR ?? './data';

const db = openDb(`${DIR}/hits.db`);
const geo = async f => (existsSync(`${DIR}/${f}`) ? open(`${DIR}/${f}`, { watchForUpdates: true }) : null);
const countryDb = await geo('country.mmdb');
const asnDb = await geo('asn.mmdb');
if (!countryDb) console.warn('Keine GeoIP-Datenbank gefunden: Laender bleiben leer.');

const insert = db.prepare('INSERT INTO hits (ts,ip,net,country,asn,org,method,path,scanner,tool) VALUES (?,?,?,?,?,?,?,?,?,?)');
const setHeld = db.prepare('UPDATE hits SET held_ms=? WHERE id=?');
db.exec('DELETE FROM held');
const addHeld = db.prepare('INSERT OR REPLACE INTO held (id, since) VALUES (?, ?)');
const dropHeld = db.prepare('DELETE FROM held WHERE id=?');
const purge = () => db.prepare('UPDATE hits SET ip=NULL WHERE ip IS NOT NULL AND ts<?').run(Date.now() - RETENTION);
purge();
setInterval(purge, 3600_000).unref();

const held = new Map();
let heldTotal = 0;
let minute = new Map();
setInterval(() => { minute = new Map(); }, 60_000).unref();

// Koeder: ohne Eingabefelder, ohne Skripte, nur erfundene Werte
function bait(path) {
  if (path.startsWith('/.env')) return ['text/plain', 'APP_ENV=production\nDB_HOST=127.0.0.1\nDB_USERNAME=app\nDB_PASSWORD=not-a-real-password\n' + canary()];
  if (path.startsWith('/.aws')) return ['text/plain', '[default]\n' + canary()];
  if (path.startsWith('/.git')) return ['text/plain', '[core]\n\trepositoryformatversion = 0\n\tbare = false\n'];
  return ['text/html', loginPage(path)];
}

const server = http.createServer((req, res) => {
  // Der Port ist nur an 127.0.0.1 gebunden, X-Real-IP kommt also vom Plesk-nginx.
  const ip = cleanIp(req.headers['x-real-ip'] || req.socket.remoteAddress);
  const path = (req.url || '/').split('?')[0].slice(0, 120);
  if (path === '/robots.txt') return res.end('User-agent: *\nDisallow: /\n');
  if (path === '/favicon.ico') { res.writeHead(404); return res.end(); }
  req.resume(); // POST-Daten werden verworfen, nie gespeichert

  let id = null;
  const n = (minute.get(ip) ?? 0) + 1;
  minute.set(ip, n);
  if (ip && n <= MAX_LOG) {
    try {
      const c = countryDb?.get(ip), a = asnDb?.get(ip);
      id = insert.run(Date.now(), ip, maskIp(ip), c?.country?.iso_code ?? null,
        a?.autonomous_system_number ?? null, a?.autonomous_system_organization ?? null,
        String(req.method).slice(0, 10), path, uaScanner(req.headers['user-agent']), uaTool(req.headers['user-agent'])).lastInsertRowid;
    } catch (e) { console.error('Speichern fehlgeschlagen:', e.message); }
  }

  const [type, body] = bait(path);
  res.writeHead(200, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
  if (req.method === 'HEAD' || heldTotal >= MAX_HELD || (held.get(ip) ?? 0) >= MAX_PER_IP) return res.end(body);

  heldTotal++; held.set(ip, (held.get(ip) ?? 0) + 1);
  const start = Date.now();
  res.write(body);
  if (id !== null) try { addHeld.run(id, start); } catch (e) { console.error(e.message); }
  const drip = setInterval(() => res.write('\n'), DRIP_MS);
  const stop = setTimeout(() => res.end(), TARPIT_MS);
  res.on('close', () => {
    clearInterval(drip); clearTimeout(stop);
    heldTotal--;
    const left = held.get(ip) - 1;
    left ? held.set(ip, left) : held.delete(ip);
    if (id !== null) try { dropHeld.run(id); setHeld.run(Date.now() - start, id); } catch (e) { console.error(e.message); }
  });
});
server.maxConnections = MAX_HELD * 2;
server.headersTimeout = 10_000;
server.requestTimeout = 15_000;
server.listen(PORT, () => console.log('Koeder auf Port', PORT));
process.on('SIGTERM', () => process.exit(0));

// Canary-Schluessel (z. B. von canarytokens.org), nur wenn in .env gesetzt
function canary() {
  const id = process.env.CANARY_AWS_ID, key = process.env.CANARY_AWS_SECRET;
  return id && key ? `AWS_ACCESS_KEY_ID=${id}\nAWS_SECRET_ACCESS_KEY=${key}\n` : '';
}
// Neutrale Attrappen ohne Logos und ohne Eingabefelder
function loginPage(path) {
  const p = path.toLowerCase();
  const title = p.startsWith('/owa') || p.startsWith('/ecp') ? 'Webmail Login'
    : p.startsWith('/remote') || p.startsWith('/vpn') || p.startsWith('/global-protect') ? 'VPN Login'
    : p.startsWith('/webman') ? 'NAS Login' : 'Log In';
  return `<!doctype html><html><head><meta name="robots" content="noindex"><title>${title}</title></head><body><h1>${title}</h1><p>Loading...</p>`;
}
