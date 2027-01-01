// blocklist: IPs fuer Firewalls. customers: Kunden-IPs im Honeypot (kunden.txt auf stdin)
import { readFileSync, writeFileSync } from 'node:fs';
import { BlockList, isIP } from 'node:net';
import { openDb } from './db.js';
import { BAIT } from './paths.js';

const DIR = process.env.DATA_DIR ?? './data';
const fam = ip => (isIP(ip) === 6 ? 'ipv6' : 'ipv4');

function netList(entries) {
  const list = new BlockList();
  for (const n of entries) {
    const [addr, bits] = n.trim().split('/');
    if (!isIP(addr)) continue;
    try { bits ? list.addSubnet(addr, Number(bits), fam(addr)) : list.addAddress(addr, fam(addr)); }
    catch { console.error('Ungueltiger Eintrag:', n); }
  }
  return list;
}
// Zeilen: Name;IP oder Netz   (# = Kommentar)
const customers = () => readFileSync(0, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  .map(l => { const [name, net = ''] = l.split(';'); return { name: name.trim(), net: net.trim() }; })
  .filter(c => c.name && isIP(c.net.split('/')[0]));

const db = openDb(`${DIR}/hits.db`, { readOnly: true });
const mode = process.argv[2];

if (mode === 'blocklist') {
  const skip = netList(['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8',
    ...(process.env.ABUSEIPDB_EXCLUDE ?? '').split(','), ...customers().map(c => c.net)]);
  const rows = db.prepare(`SELECT ip FROM hits WHERE ip IS NOT NULL AND path IN (${BAIT.map(() => '?')})
    GROUP BY ip HAVING COUNT(*)>=? ORDER BY ip`).all(...BAIT, Number(process.env.BLOCK_MIN || 5));
  for (const { ip } of rows) if (!skip.check(ip, fam(ip))) console.log(ip);
} else if (mode === 'customers') {
  const list = customers();
  let seen = {};
  try { seen = JSON.parse(readFileSync(`${DIR}/customers-seen.json`, 'utf8')); } catch {}
  const now = Date.now();
  const rows = db.prepare(`SELECT ip, COUNT(*) n, MAX(ts) last, group_concat(DISTINCT path) paths FROM hits
    WHERE ip IS NOT NULL AND ts>? GROUP BY ip`).all(now - 86400_000);
  for (const c of list) {
    const match = netList([c.net]);
    for (const r of rows) {
      const key = `${c.name}|${r.ip}`;
      if (!match.check(r.ip, fam(r.ip)) || now - (seen[key] ?? 0) < 86400_000) continue;
      seen[key] = now;
      console.log(`${c.name}: ${r.ip}, ${r.n} Zugriffe, zuletzt ${new Date(r.last).toLocaleString('de-DE', { timeZone: process.env.TZ || 'Europe/Berlin' })}\n  Pfade: ${String(r.paths).replace(/[^\x20-\x7e]/g, '?').slice(0, 300)}`);
    }
  }
  for (const k of Object.keys(seen)) if (now - seen[k] > 30 * 86400_000) delete seen[k];
  writeFileSync(`${DIR}/customers-seen.json`, JSON.stringify(seen));
}
