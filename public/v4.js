// Neu heute, Kampagnen-Netz, 24-h-Radar, Jahreskalender, Wochenbild
(() => {
  const en = document.documentElement.lang === 'en' || new URLSearchParams(location.search).get('lang') === 'en'
    || (() => { try { return !location.search.includes('lang=de') && localStorage.getItem('lang') === 'en'; } catch { return false; } })();
  const card = (cls, title, id) => {
    document.querySelector('.grid').append(el('section', { className: 'card ' + cls }, el('h2', { textContent: title }), el('div', { id })));
    return $(id);
  };
  const svg = (tag, attrs = {}, ...kids) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  const title = t => svg('title', {}, t);
  const COLORS = { 'Zugangsdaten': '#ff5d6c', 'Git-Repository': '#ffb02e', 'phpMyAdmin': '#b07cff', 'WordPress': '#38d39f', 'Webmail, VPN, NAS': '#3b9dff', 'Router & Geräte': '#ff8a3d', 'Server & Entwicklung': '#2fd5e0', 'Backups & Dateien': '#f06fc1', 'Startseite': '#e6e86a', 'Sonstiges': '#8a98ae' };
  const RING = 144 / Object.keys(COLORS).length;

  document.head.append(el('style', { textContent: 'body.present #kpis{grid-column:1/-1;grid-template-columns:repeat(8,1fr)}@media(max-width:1200px){body.present #kpis{grid-template-columns:repeat(4,1fr)}}.chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.chips span{border:1px solid var(--line);border-radius:20px;padding:2px 10px;word-break:break-all}.chips b{color:var(--acc);margin-left:6px}.sub{color:var(--mute);margin-top:6px}.cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 18px}@media(max-width:900px){.cols{grid-template-columns:1fr}}#radar{display:block;margin:auto;max-width:100%}.legend{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:center;margin-top:8px}.legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}#year{overflow-x:auto}#share canvas{width:100%;max-width:720px;display:block;border:1px solid var(--line);border-radius:8px;margin-bottom:10px}#share button{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px 12px;font:inherit;cursor:pointer}' }));

  const neuBox = card('wide', 'Neu heute', 'neu');
  const radarBox = card('', '24-Stunden-Radar', 'radarbox');
  const campBox = card('wide', 'Kampagnen: Netze mit gleichem Vorgehen (7 Tage)', 'camp');
  // Radar rechts neben die Weltkugel, auch in der Praesentation
  const radarCard = radarBox.closest('section');
  radarCard.classList.add('keep');
  radarCard.style.cssText = 'display:flex;flex-direction:column';
  radarBox.style.margin = 'auto 0';
  $('globe').closest('section').after(radarCard);
  const scanBox = card('', 'Bekannte Scanner (7 Tage)', 'scan');
  const cveBox = card('two', 'Schwachstellen hinter den Pfaden (30 Tage)', 'cve');
  const yearBox = card('wide', 'Jahreskalender', 'year');
  const shareBox = card('wide', 'Wochenbild für LinkedIn', 'share');

  // ---- Neu heute ----
  function drawNew(neu) {
    if (!neu) { neuBox.textContent = 'Braucht Daten von mindestens zwei Tagen.'; return; }
    const block = (label, list) => el('div', {}, el('div', { className: 'sub', textContent: label }),
      list.length ? el('div', { className: 'chips' }, ...list.map(r => el('span', {}, r.k, el('b', { textContent: nf.format(r.n) }))))
        : el('div', { textContent: 'nichts Neues' }));
    neuBox.replaceChildren(el('div', { className: 'cols' }, block('Pfade', neu.paths), block('Länder', neu.countries), block('Provider', neu.providers)));
  }

  // ---- Scanner und Schwachstellen ----
  const cell = (tag, ...kids) => el(tag, {}, ...kids);
  const tableOf = (head, rows) => el('table', {}, cell('tr', ...head.map(h => el('th', { textContent: h }))), ...rows.map(r => cell('tr', ...r.map(c => cell('td', c)))));
  function drawScanners(s) {
    const known = s.known.reduce((a, r) => a + r.n, 0);
    const share = n => `${nf.format(n)} (${s.total ? Math.round(100 * n / s.total) : 0} %)`;
    scanBox.replaceChildren(tableOf(['Dienst', 'Zugriffe'], [...s.known.map(r => [r.k, share(r.n)]), ['Übrige Zugriffe', share(s.total - known)]]),
      el('div', { className: 'sub', textContent: 'Erkannt am Netzbetreiber oder an der Selbstauskunft des Programms. Beides ist nicht fälschungssicher.' }));
  }
  function drawCves(list) {
    if (!list.length) { cveBox.textContent = 'Kein passender Pfad bisher.'; return; }
    const link = id => el('a', { href: 'https://nvd.nist.gov/vuln/detail/' + id, target: '_blank', rel: 'noopener noreferrer', textContent: id, style: 'color:var(--acc);margin-right:10px' });
    cveBox.replaceChildren(tableOf(['Produkt', 'Zugriffe', 'Bekannte Lücken'], list.map(c => [c.product, nf.format(c.n), el('span', {}, ...c.cves.map(link))])),
      el('div', { className: 'sub', textContent: 'Ein Aufruf zeigt Interesse am Produkt. Er heißt nicht, dass die Lücke ausgenutzt wurde.' }));
  }

  // ---- Kampagnen ----
  function drawCampaigns(list) {
    if (!list.length) { campBox.textContent = 'Noch kein gemeinsames Muster erkannt.'; return; }
    const W = 360, H = 270;
    campBox.replaceChildren(el('div', {}, ...list.map((c, i) => {
      const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, style: 'width:33.3%;min-width:300px;display:inline-block' });
      c.nets.forEach((n, j) => {
        const a = (j / c.nets.length) * 2 * Math.PI - Math.PI / 2, x = W / 2 + 105 * Math.cos(a), y = H / 2 + 92 * Math.sin(a);
        root.append(svg('line', { x1: W / 2, y1: H / 2, x2: x, y2: y, stroke: '#3a5277' }),
          svg('circle', { cx: x, cy: y, r: 7, fill: '#ff5d6c' }, title(`${n.net} · ${n.land}`)),
          svg('text', { x, y: y + (y < H / 2 ? -12 : 19), 'text-anchor': 'middle', fill: '#8a98ae', 'font-size': 10 }, n.net));
      });
      const name = String.fromCharCode(65 + i);
      root.append(svg('circle', { cx: W / 2, cy: H / 2, r: 30, fill: '#1d2c45', stroke: '#3b9dff', 'stroke-width': 2 }, title(c.paths.join('\n'))),
        svg('text', { x: W / 2, y: H / 2 - 2, 'text-anchor': 'middle', fill: '#e6edf7', 'font-size': 15, 'font-weight': 700 }, name),
        svg('text', { x: W / 2, y: H / 2 + 13, 'text-anchor': 'middle', fill: '#8a98ae', 'font-size': 10 }, `${c.size} × ${c.paths.length}`));
      return root;
    })), ...list.map((c, i) => el('div', { className: 'sub', textContent: `${String.fromCharCode(65 + i)}: ${c.paths.join(' → ').slice(0, 220)}` })));
  }

  // ---- Radar: Winkel = Uhrzeit (0 Uhr oben), Ring = Ziel ----
  const S = 340, ratio = window.devicePixelRatio || 1;
  const cv = el('canvas', { id: 'radar' });
  cv.width = cv.height = S * ratio; cv.style.width = S + 'px';
  radarBox.append(cv, el('div', { className: 'legend' }, ...Object.entries(COLORS).map(([k, c]) => {
    const dot = el('i'); dot.style.background = c; return el('span', {}, dot, k);
  })));
  const g = cv.getContext('2d'); g.scale(ratio, ratio);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dots = [];
  const angle = ts => { const d = new Date(ts); return ((d.getHours() * 60 + d.getMinutes()) / 1440) * 2 * Math.PI; };
  const at = (a, r) => [S / 2 + r * Math.sin(a), S / 2 - r * Math.cos(a)];
  function frame(t) {
    const sweep = still ? angle(Date.now()) : ((t / 12000) % 1) * 2 * Math.PI;
    g.clearRect(0, 0, S, S);
    g.strokeStyle = '#1f2a3b'; g.fillStyle = '#8a98ae'; g.font = '11px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= Object.keys(COLORS).length; i++) { g.beginPath(); g.arc(S / 2, S / 2, i * RING, 0, 7); g.stroke(); }
    for (let h = 0; h < 24; h += 3) g.fillText(String(h), ...at((h / 24) * 2 * Math.PI, 158));
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(59,157,255,${0.35 * (1 - i / 40)})`;
      g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(...at(sweep - i * 0.02, 144)); g.stroke();
    }
    for (const d of dots) {
      const age = ((sweep - d.a + 4 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
      g.globalAlpha = still ? 0.9 : 0.25 + 0.75 * (1 - age);
      g.fillStyle = d.color;
      g.beginPath(); g.arc(...at(d.a, d.r), !still && age < 0.04 ? 5 : 2.6, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (!still) requestAnimationFrame(frame);
  }
  const rings = Object.keys(COLORS);
  function drawRadar(list) {
    dots = list.map(x => ({ a: angle(x.ts), r: RING * (rings.indexOf(x.cat) + 1) - 2 - (x.ts % Math.floor(RING - 4)), color: COLORS[x.cat] ?? '#8a98ae' }));
    if (still) frame(0);
  }
  if (!still) requestAnimationFrame(frame);

  // ---- Jahreskalender ----
  function drawYear(rows) {
    const map = new Map(rows), max = Math.max(1, ...map.values());
    const end = new Date(); end.setHours(12, 0, 0, 0);
    const start = new Date(end); start.setDate(start.getDate() - 52 * 7 - ((end.getDay() + 6) % 7));
    const root = svg('svg', { viewBox: '0 0 742 116', style: 'width:100%;min-width:600px' });
    for (let d = new Date(start), i = 0; d <= end; d.setDate(d.getDate() + 1), i++) {
      const key = d.toLocaleDateString('sv-SE'), n = map.get(key) ?? 0, col = Math.floor(i / 7), row = i % 7;
      if (d.getDate() === 1) root.append(svg('text', { x: col * 14, y: 10, fill: '#8a98ae', 'font-size': 10 }, d.toLocaleDateString(en ? 'en-GB' : 'de-DE', { month: 'short' })));
      root.append(svg('rect', { x: col * 14, y: 16 + row * 14, width: 11, height: 11, rx: 2, fill: n ? '#3b9dff' : '#1a2334', 'fill-opacity': n ? 0.25 + 0.75 * Math.sqrt(n / max) : 1 },
        title(`${d.toLocaleDateString(en ? 'en-GB' : 'de-DE')}: ${nf.format(n)}`)));
    }
    yearBox.replaceChildren(root);
  }

  // ---- Wochenbild 1200 x 627 ----
  const pic = el('canvas', { width: 1200, height: 627 });
  const save = el('button', { textContent: 'Bild herunterladen (PNG)' });
  shareBox.append(pic, save);
  save.addEventListener('click', () => pic.toBlob(b => {
    const a = el('a', { href: URL.createObjectURL(b), download: `honeypot-woche-${new Date().toLocaleDateString('sv-SE')}.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }));
  const EN_CAT = { 'Zugangsdaten': 'Credentials', 'Git-Repository': 'Git repository', 'Router & Geräte': 'Routers & devices', 'Server & Entwicklung': 'Servers & development', 'Backups & Dateien': 'Backups & files', 'Startseite': 'Home page', 'Sonstiges': 'Other' };
  const region = new Intl.DisplayNames([en ? 'en' : 'de'], { type: 'region' });
  const land = fetch('/land.json').then(r => r.json());
  async function drawShare(w) {
    const geo = await land, c = pic.getContext('2d'), loc = en ? 'en-GB' : 'de-DE', num = new Intl.NumberFormat(loc);
    const text = (t, x, y, size, color = '#e6edf7', weight = 400) => { c.fillStyle = color; c.font = `${weight} ${size}px system-ui,Segoe UI,sans-serif`; c.fillText(t, x, y); };
    c.fillStyle = '#090d14'; c.fillRect(0, 0, 1200, 627);
    text('CORTEX', 40, 62, 34, '#3b9dff', 800);
    text(en ? 'by dynamIT · One week on our honeypot' : 'by dynamIT · Eine Woche Honeypot', 196, 62, 30, '#e6edf7', 600);
    const date = t => new Date(t).toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: 'numeric' });
    text(`${date(w.from)} – ${date(w.to)}`, 40, 96, 18, '#8a98ae');
    const trend = w.previous ? `${w.attacks >= w.previous ? '+' : ''}${Math.round(100 * (w.attacks - w.previous) / w.previous)} %` : '–';
    [[en ? 'Attacks' : 'Angriffe', num.format(w.attacks)], [en ? 'vs. previous week' : 'zur Vorwoche', trend], [en ? 'Countries' : 'Länder', num.format(w.countries)],
      [en ? 'Bot time wasted' : 'Bot-Zeit gebunden', `${num.format(Math.round(w.held / 360000) / 10)} ${en ? 'h' : 'Std.'}`]].forEach(([k, v], i) => {
      text(v, 40 + i * 285, 158, 46, '#e6edf7', 700); text(k, 40 + i * 285, 184, 17, '#8a98ae');
    });
    // Karte (Plattkarte, ohne Antarktis)
    const X = lon => 40 + ((lon + 180) / 360) * 700, Y = lat => 215 + ((84 - lat) / 142) * 370;
    c.save(); c.beginPath(); c.rect(40, 210, 700, 376); c.clip();
    c.fillStyle = '#1d2c45';
    for (const f of geo.features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
      const ring = poly[0];
      if (ring.some((p, i) => i && Math.abs(p[0] - ring[i - 1][0]) > 180)) continue;
      c.beginPath(); ring.forEach(([lon, lat], i) => i ? c.lineTo(X(lon), Y(lat)) : c.moveTo(X(lon), Y(lat))); c.fill();
    }
    const max = Math.max(1, ...w.top.map(t => t.n));
    for (const t of w.top) if (t.pos) {
      c.beginPath(); c.arc(X(t.pos[1]), Y(t.pos[0]), 4 + 18 * Math.sqrt(t.n / max), 0, 7);
      c.fillStyle = 'rgba(255,93,108,.6)'; c.fill();
    }
    c.restore();
    const list = (head, rows, y) => { text(head, 780, y, 19, '#3b9dff', 700); rows.forEach(([k, v], i) => {
      text(k, 780, y + 30 + i * 28, 17); const s = num.format(v); c.textAlign = 'right'; text(s, 1160, y + 30 + i * 28, 17, '#8a98ae'); c.textAlign = 'left';
    }); };
    list(en ? 'Top countries' : 'Top-Länder', w.top.slice(0, 5).map(t => [t.code ? region.of(t.code) : '?', t.n]), 235);
    list(en ? 'What bots wanted' : 'Worauf die Bots aus waren', w.categories.map(x => [en ? EN_CAT[x.k] ?? x.k : x.k, x.n]), 430);
    text(location.host, 40, 610, 16, '#8a98ae');
    c.textAlign = 'right'; text(en ? 'Decoy system · country mapping estimated · DB-IP' : 'Köder-System · Länderzuordnung geschätzt · DB-IP', 1160, 610, 14, '#8a98ae'); c.textAlign = 'left';
  }

  async function update() {
    try {
      const res = await fetch('/api/insights');
      if (!res.ok) return;
      const d = await res.json();
      drawNew(d.neu); drawScanners(d.scanners); drawCves(d.cves); drawCampaigns(d.campaigns); drawRadar(d.radar); drawYear(d.year); await drawShare(d.week);
    } catch (e) { console.warn('insights', e); }
  }
  update();
  setInterval(update, 60_000);

  // ---- Terminal ----
  document.head.append(el('style', { textContent: '#term{background:#04070b;border:1px solid var(--line);border-radius:8px;padding:10px 12px;height:440px;overflow:auto;font:12px/1.7 ui-monospace,Consolas,Menlo,monospace;color:#b8f5c8;white-space:pre}#term .t{color:#6b7a90}#term .n{color:#7cc4ff}#term .m{color:#ffd479}#term .p{color:#e6edf7}#term .d{color:#53627a;margin-bottom:4px}#term .c{color:#ffb02e}#term .w{color:#ff5d6c;font-weight:700}#term .cur{display:inline-block;width:8px;height:13px;background:#b8f5c8;vertical-align:-2px;animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}@media(prefers-reduced-motion:reduce){#term .cur{animation:none}}' }));
  const term = card('wide', 'Terminal: aktuelle Angriffe im Detail', 'term');
  $('kpis').after(term.closest('section'));
  let termSig = '';
  const countryEn = new Intl.DisplayNames(["en"], { type: "region" });
  // Pfade stammen von Angreifern: Steuerzeichen sichtbar machen, nur als Text einsetzen
  const clean = (s, n) => { const t = String(s ?? '').replace(/\p{C}/gu, '·'); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const part = (cls, text) => el('span', { className: cls, textContent: text });
  function drawTerm({ now, rows }) {
    const lines = rows.map(r => {
      const state = r.since ? part('w', `${en ? 'TARPIT running' : 'TARPIT läuft'} ${Math.max(0, Math.round((now - r.since) / 1000))} s`)
        : part('t', r.held ? `${en ? 'held' : 'gehalten'} ${Math.round(r.held / 1000)} s` : en ? 'answered' : 'beantwortet');
      const cat = part('', en ? EN_CAT[r.cat] ?? r.cat : r.cat); cat.style.color = COLORS[r.cat] ?? '';
      const toolName = en ? { 'ohne Kennung': 'no identification', 'sonstiges Programm': 'other program', 'Browser-Kennung': 'browser identification' }[r.tool] ?? r.tool : r.tool;
      const since = new Date(r.netFirst).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      const info = [clean((en ? countryEn.of(r.cc || 'ZZ') : r.land) ?? '', 30),
        en ? `this network: ${nf.format(r.netHits)} ${r.netHits === 1 ? 'request' : 'requests'}, ${nf.format(r.netPaths)} ${r.netPaths === 1 ? 'path' : 'paths'}, since ${since}`
          : `dieses Netz: ${nf.format(r.netHits)} ${r.netHits === 1 ? 'Zugriff' : 'Zugriffe'}, ${nf.format(r.netPaths)} ${r.netPaths === 1 ? 'Pfad' : 'Pfade'}, seit ${since}`,
        ...(r.tool ? [`${en ? 'tool' : 'Werkzeug'}: ${toolName}`] : [])].join('  ·  ');
      const first = el('div', {},
        part('t', new Date(r.ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '  '),
        part('n', clean(r.net, 24).padEnd(20) + ' ' + (r.cc ?? '??').padEnd(3)),
        part('t', clean((r.asn ? `AS${r.asn} ` : '') + (r.org ?? 'unbekannt'), 34).padEnd(35)),
        part('m', clean(r.method, 7).padEnd(8)),
        part('p', clean(r.path, 60).padEnd(44) + ' '),
        cat, part('t', '  · '), state, ...(r.scanner ? [part('m', `  [Scanner: ${r.scanner}]`)] : []));
      return el('div', {}, first, el('div', { className: 'd' }, '                └─ ' + info,
        ...(r.cves ? [part('c', `  ·  ${r.product}: ${r.cves.join(', ')}`)] : [])));
    });
    const sig = lines.map(l => l.textContent).join();
    if (sig === termSig) return;
    termSig = sig;
    const stick = term.scrollHeight - term.scrollTop - term.clientHeight < 30, left = term.scrollLeft;
    term.replaceChildren(el('div', { className: 't', textContent: 'cortex@honeypot:~$ tail -f angriffe.log' }), ...lines,
      el('div', {}, part('t', 'cortex@honeypot:~$ '), part('cur', '')));
    if (stick) term.scrollTop = term.scrollHeight;
    term.scrollLeft = left;
  }
  async function pollTerm() {
    try {
      if (!document.hidden) { const res = await fetch('/api/terminal'); if (res.ok) drawTerm(await res.json()); }
    } catch (e) { console.warn('terminal', e); }
    setTimeout(pollTerm, 3000);
  }
  pollTerm();
})();
