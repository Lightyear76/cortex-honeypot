// Erklaertexte, Monatsbericht-Link, englische Ansicht
(() => {
  let lang = 'de';
  try { lang = localStorage.getItem('lang') || 'de'; } catch {}
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'de' || q === 'en') lang = q;

  document.head.append(el('style', { textContent: '#x-cats tr{cursor:pointer}dialog{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:20px;max-width:520px}dialog::backdrop{background:#000a}dialog h3{margin:0 0 10px}dialog p{margin:0 0 12px}dialog button,.head a.btn,.head .bar-tools a{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit;cursor:pointer;text-decoration:none}' }));

  // ---- Erklaertexte ----
  const dlg = el('dialog');
  document.body.append(dlg);
  $('x-cats').addEventListener('click', e => {
    const cell = e.target.closest('tr')?.cells[0];
    const key = cell && (cell.dataset.de ?? cell.textContent);
    const t = window.TEXTS[lang][key];
    if (!t) return;
    const close = el('button', { textContent: lang === 'en' ? 'Close' : 'Schließen' });
    close.addEventListener('click', () => dlg.close());
    dlg.replaceChildren(el('h3', { textContent: cell.textContent }),
      el('p', { textContent: t[0] }), el('p', {}, el('b', { textContent: lang === 'en' ? 'Protection: ' : 'Schutz: ' }), t[1]), close);
    dlg.showModal();
  });

  // ---- Werkzeugleiste ----
  const report = el('a', { href: '/report', textContent: 'Monatsbericht' });
  const other = el('button', { textContent: lang === 'en' ? 'DE' : 'EN' });
  other.addEventListener('click', () => {
    const next = lang === 'en' ? 'de' : 'en';
    try { localStorage.setItem('lang', next); } catch {}
    const url = new URL(location.href); url.searchParams.set('lang', next); location.href = url;
  });
  document.querySelector('.bar-tools').append(report, el('a', { href: '/export.csv', textContent: 'CSV' }), other);

  if (lang !== 'en') return;

  // ---- Englisch: Texte beim Erscheinen uebersetzen ----
  document.documentElement.lang = 'en';
  const nfEn = new Intl.NumberFormat('en-GB');
  Object.defineProperty(nf, 'format', { value: v => nfEn.format(v) });
  const words = {
    'Herkunft der Angriffe': 'Attack origins', 'Angriffe pro Tag': 'Attacks per day', 'Top-Länder': 'Top countries', 'Top-Netze (gekürzt)': 'Top networks (masked)',
    'Top 10 aufgerufene Pfade': 'Top 10 requested paths', 'Aktiv in den letzten 24 Stunden': 'Active in the last 24 hours', 'Dieser Monat': 'This month',
    'Aktualisieren:': 'Refresh:', 'Aus': 'Off', '30 Sekunden': '30 seconds', '1 Minute': '1 minute', '5 Minuten': '5 minutes', '15 Minuten': '15 minutes',
    'Angriffe': 'Attacks', 'Netze': 'Networks', 'Länder': 'Countries', 'Länder, letzte 24 h': 'Countries, last 24 h', 'Letzter Angriff': 'Last attack',
    'Zeit im Tarpit': 'Time in tarpit', 'Land': 'Country', 'Netz': 'Network', 'Pfad': 'Path', 'Treffer': 'Hits', 'Gesamt': 'Total', 'Zuletzt': 'Last seen',
    'Di': 'Tu', 'Mi': 'We', 'Do': 'Th', 'So': 'Su', 'Worauf haben es die Bots abgesehen?': 'What are the bots after?', 'Top-Provider': 'Top providers',
    'Auffälligkeiten': 'Observations', 'Live-Ticker: die letzten 10 Zugriffe': 'Live ticker: last 10 requests', 'Angriffe nach Uhrzeit': 'Attacks by hour',
    'Angriffe, letzte 24 h': 'Attacks, last 24 h', 'Längster Tarpit': 'Longest tarpit', 'Ziel': 'Target', 'Merkmal': 'Metric', 'Wert': 'Value',
    'Hartnäckigstes Netz': 'Most persistent network', 'Tage mit Zugriffen': 'Days with requests', 'Zugriffe von dort': 'Requests from there',
    'Zeit': 'Time', 'Methode': 'Method', 'Zugangsdaten': 'Credentials', 'Terminal: aktuelle Angriffe im Detail': 'Terminal: current attacks in detail', 'Git-Repository': 'Git repository', 'Router & Geräte': 'Routers & devices', 'Server & Entwicklung': 'Servers & development', 'Backups & Dateien': 'Backups & files', 'Startseite': 'Home page', 'Sonstiges': 'Other', 'unbekannt': 'unknown',
    'Ziele': 'Targets', 'Bekannte Scanner (7 Tage)': 'Known scanners (7 days)', 'Schwachstellen hinter den Pfaden (30 Tage)': 'Vulnerabilities behind the paths (30 days)',
    'Dienst': 'Service', 'Produkt': 'Product', 'Bekannte Lücken': 'Known vulnerabilities', 'Übrige Zugriffe': 'All other requests', 'Kein passender Pfad bisher.': 'No matching path yet.',
    'Erkannt am Netzbetreiber oder an der Selbstauskunft des Programms. Beides ist nicht fälschungssicher.': 'Detected by network operator or self-identification of the client. Neither is forgery-proof.',
    'Ein Aufruf zeigt Interesse am Produkt. Er heißt nicht, dass die Lücke ausgenutzt wurde.': 'A request shows interest in the product. It does not mean the vulnerability was exploited.', 'zum Vortag': 'vs. previous day', 'Tagesschnitt': 'Daily average', 'heute, noch unvollständig': 'today, still incomplete',
    'Tarpit-Wartezimmer': 'Tarpit waiting room', 'Neu heute': 'New today', '24-Stunden-Radar': '24-hour radar',
    'Kampagnen: Netze mit gleichem Vorgehen (7 Tage)': 'Campaigns: networks behaving alike (7 days)', 'Jahreskalender': 'Year calendar',
    'Wochenbild für LinkedIn': 'Weekly image for LinkedIn', 'Bild herunterladen (PNG)': 'Download image (PNG)', 'Pfade': 'Paths', 'Provider': 'Providers',
    'nichts Neues': 'nothing new', 'Braucht Daten von mindestens zwei Tagen.': 'Needs at least two days of data.', 'Noch kein gemeinsames Muster erkannt.': 'No shared pattern detected yet.',
    'Webmail, VPN, NAS': 'Webmail, VPN, NAS', 'Aktivität nach Wochentag und Uhrzeit': 'Activity by weekday and hour',
    'Vom Land über den Provider zum Ziel': 'From country via provider to target', '24 Stunden': '24 hours', '7 Tage': '7 days', '30 Tage': '30 days',
    '▶ Zeitraffer 30 Tage': '▶ Replay 30 days', '■ Stopp': '■ Stop', '⛶ Präsentation': '⛶ Presentation', '✕ Beenden': '✕ Exit', 'Monatsbericht': 'Monthly report',
    'Im Moment hängt kein Bot fest.': 'No bot is stuck right now.', 'Andere Länder': 'Other countries', 'Andere Provider': 'Other providers',
    'Provider unbekannt': 'Unknown provider', 'Keine Daten im Zeitraum.': 'No data in this period.', 'Impressum': 'Legal notice', 'Datenschutz': 'Privacy',
  };
  const de = new Intl.DisplayNames(['de'], { type: 'region' }), en = new Intl.DisplayNames(['en'], { type: 'region' });
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A) for (const b of A) { const x = de.of(a + b), y = en.of(a + b); if (x !== a + b && x !== y) words[x] ??= y; }
  const rules = [
    [/^vor (\d+) Min\.$/, '$1 min ago'], [/^vor (\d+) Std\.$/, '$1 h ago'], [/^vor (\d+) T\.$/, '$1 d ago'],
    [/^([\d.,]+) Std\.$/, '$1 h'], [/^([\d.,]+) Min\.$/, '$1 min'], [/^Maximum: /, 'Maximum: '],
    [/^(\d+) Verbindung\(en\) hängen fest$/, '$1 connection(s) stuck'], [/^Anteil (.+)$/, 'Share of $1'],
    [/^Honeypot aktiv seit (.+) · Tag (.+)$/, 'Honeypot active since $1 · day $2'], [/ Zugriffe$/, ' requests'],
    [/^\s*Die Seite zeigt .*Schätzung\.\s*IP-Geolokation:$/s, 'This page shows masked networks, requested paths and the latest requests. Country mapping is an estimate. IP geolocation: '],
  ];
  function translate(node) {
    const s = node.nodeValue, key = s.trim();
    if (!key || key.startsWith('/')) return;
    let out = Object.hasOwn(words, key) ? words[key] : key;
    if (out === key) for (const [re, to] of rules) out = out.replace(re, to);
    if (out === key && key.startsWith('⏳')) out = key.split(' · ').map(p => words[p] ?? p).join(' · ');
    if (out === key && key.endsWith(' ✕')) out = (words[key.slice(0, -2)] ?? key.slice(0, -2)) + ' ✕';
    if (out === key) return;
    if (node.parentElement) node.parentElement.dataset.de = key;
    node.nodeValue = s.replace(key, () => out);
  }
  function walk(root) {
    if (root.nodeType === 3) return translate(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement?.closest('script,style,dialog') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n; (n = w.nextNode());) translate(n);
  }
  walk(document.body);
  new MutationObserver(list => {
    for (const m of list) m.type === 'characterData' ? translate(m.target) : m.addedNodes.forEach(walk);
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
})();
