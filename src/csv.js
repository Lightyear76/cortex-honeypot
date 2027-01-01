// Tageswerte als CSV (Semikolon und BOM fuer deutsches Excel). Keine Pfade oder Netze.
import { CATEGORY, CATEGORIES as CATS } from './categories.js';
import { SCANNER } from './scanners.js';

export function dailyCsv(db, tz) {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: tz });
  const days = new Map();
  for (const r of db.prepare(`SELECT ts/3600000 h, net, country, ${CATEGORY} k, ${SCANNER} IS NOT NULL s, COUNT(*) n, SUM(held_ms) held
      FROM hits GROUP BY h, net, country, k, s ORDER BY h`).all()) {
    const d = day.format(r.h * 3600000);
    const e = days.get(d) ?? days.set(d, { n: 0, nets: new Set(), lands: new Set(), held: 0, s: 0, k: {} }).get(d);
    e.n += r.n; e.held += r.held; e.nets.add(r.net); if (r.country) e.lands.add(r.country);
    if (r.s) e.s += r.n;
    e.k[r.k] = (e.k[r.k] ?? 0) + r.n;
  }
  const head = ['Datum', 'Zugriffe', 'Netze', 'Laender', 'Tarpit_Sekunden', ...CATS.map(c => c.replaceAll(', ', '_').replaceAll(' & ', '_').replace('ä', 'ae')), 'Bekannte_Scanner'];
  const rows = [...days].map(([d, e]) => [d, e.n, e.nets.size, e.lands.size, Math.round(e.held / 1000), ...CATS.map(c => e.k[c] ?? 0), e.s]);
  return '\ufeff' + [head, ...rows].map(r => r.join(';')).join('\r\n') + '\r\n';
}
