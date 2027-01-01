// Meldet IPs an AbuseIPDB: mind. ABUSEIPDB_MIN Koeder-Treffer in 24 h, ohne Ausnahmen
import { readFileSync, writeFileSync } from 'node:fs';
import { BlockList, isIPv6 } from 'node:net';
import { openDb } from './db.js';
import { BAIT } from './paths.js';

const e = process.env, DIR = e.DATA_DIR ?? './data', dry = process.argv.includes('--dry');
if (!dry && (e.ABUSEIPDB_ENABLED !== '1' || !e.ABUSEIPDB_KEY)) process.exit(0);
const fam = ip => (isIPv6(ip) ? 'ipv6' : 'ipv4');
const skip = new BlockList();
for (const n of ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', 'fc00::/7', 'fe80::/10', '::1',
  ...(e.ABUSEIPDB_EXCLUDE ?? '').split(',').map(s => s.trim()).filter(Boolean)]) {
  const [addr, bits] = n.split('/');
  bits ? skip.addSubnet(addr, Number(bits), fam(addr)) : skip.addAddress(addr, fam(addr));
}
let sent = {};
try { sent = JSON.parse(readFileSync(`${DIR}/reported.json`, 'utf8')); } catch {}
const now = Date.now();
for (const [ip, ts] of Object.entries(sent)) if (now - ts > 86400_000) delete sent[ip];

const db = openDb(`${DIR}/hits.db`, { readOnly: true });
const rows = db.prepare(`SELECT ip, COUNT(*) n FROM hits WHERE ts>? AND ip IS NOT NULL AND path IN (${BAIT.map(() => '?')})
  GROUP BY ip HAVING n>=? ORDER BY n DESC`).all(now - 86400_000, ...BAIT, Number(e.ABUSEIPDB_MIN || 5));
let done = 0;
for (const { ip, n } of rows) {
  if (done >= 40) break;
  if (sent[ip] || skip.check(ip, fam(ip))) continue;
  if (dry) { console.log('wuerde melden:', ip, n); done++; continue; }
  const r = await fetch('https://api.abuseipdb.com/api/v2/report', {
    method: 'POST', headers: { Key: e.ABUSEIPDB_KEY, Accept: 'application/json' }, signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ ip, categories: '21,19', comment: `Web honeypot: ${n} requests to decoy paths within 24h` }),
  });
  if (!r.ok) { console.error('AbuseIPDB:', r.status); if (r.status === 429 || r.status === 401) break; continue; }
  sent[ip] = now; done++;
}
if (!dry) writeFileSync(`${DIR}/reported.json`, JSON.stringify(sent));
console.log(`AbuseIPDB: ${done} ${dry ? 'Kandidaten' : 'gemeldet'}`);
