(() => {
  const style = `
.bar-tools{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-bottom:10px}
.bar-tools button,.bar-tools select{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit;cursor:pointer}
#countries tr,#active tr{cursor:pointer}
#globe{position:relative}
#toasts,#replayday{position:absolute;left:8px;z-index:5;pointer-events:none}
#toasts{bottom:8px;font-size:12px}#toasts div{background:#111824dd;border:1px solid var(--hot);border-radius:6px;padding:4px 8px;margin-top:4px}
#replayday{top:4px;font-size:26px;font-weight:700}
body.present{max-width:none}
body.present .grid>section:not(.keep),body.present footer,body.present .bar-tools select,body.present #refresh,body.present label{display:none}
body.present #globe{height:calc(100vh - 340px);min-height:380px}
body.present .kpi b{font-size:clamp(24px,2.6vw,40px);white-space:nowrap}`;
  document.head.append(el('style', { textContent: style }));

  const grid = document.querySelector('.grid');
  const card = (cls, title, id, tag = 'div') => {
    const s = el('section', { className: 'card ' + cls }, el('h2', { textContent: title }), el(tag, { id }));
    grid.append(s); return s;
  };
  $('globe').closest('section').classList.add('keep');
  $('kpis').classList.add('keep');
  $('x-ticker')?.closest('section').classList.add('keep');
  card('keep wide', 'Tarpit-Wartezimmer', 'held');
  document.head.append(el('style', { textContent: '.room{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}.bot{width:150px;border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center;word-break:break-all}.bot i{display:block;font-size:34px;font-style:normal;animation:wait 1.6s ease-in-out infinite}.bot b{display:block;font-size:22px;color:var(--acc)}.bot small{display:block;color:var(--mute)}@keyframes wait{50%{transform:translateY(-4px) rotate(6deg)}}@media(prefers-reduced-motion:reduce){.bot i{animation:none}}' }));
  card('wide', 'Aktivität nach Wochentag und Uhrzeit', 'heat');
  card('wide', 'Vom Land über den Provider zum Ziel', 'flow');

  // ---- Werkzeugleiste: Zeitraum, Laenderfilter, Zeitraffer, Praesentation ----
  const range = el('select', { title: 'Zeitraum' });
  for (const [v, t] of [['24h', '24 Stunden'], ['7d', '7 Tage'], ['30d', '30 Tage'], ['all', 'Gesamt']]) range.append(el('option', { value: v, textContent: t }));
  range.value = 'all';
  const chip = el('button', { hidden: true });
  const play = el('button', { textContent: '▶ Zeitraffer 30 Tage' });
  const show = el('button', { textContent: '⛶ Präsentation' });
  grid.before(el('div', { className: 'bar-tools' }, chip, range, play, show));

  let country = '', latest = null;
  window.query = () => `?range=${range.value}&country=${country}`;
  range.addEventListener('change', () => load());
  const setCountry = (code, name) => { country = code; chip.hidden = !code; chip.textContent = `${name} ✕`; load(); };
  chip.addEventListener('click', () => setCountry('', ''));
  for (const id of ['countries', 'active']) $(id).addEventListener('click', e => {
    const cell = e.target.closest('tr')?.cells[0];
    const name = cell && (cell.dataset.de ?? cell.textContent);
    const c = latest?.countries.find(x => x.name === name);
    if (c) setCountry(c.code, c.name);
  });

  // ---- Praesentationsmodus ----
  const fit = () => setTimeout(() => { const b = $('globe'); globe?.width(b.clientWidth).height(b.clientHeight); }, 150);
  const present = on => { document.body.classList.toggle('present', on); show.textContent = on ? '✕ Beenden' : '⛶ Präsentation'; fit(); };
  show.addEventListener('click', () => {
    const on = !document.body.classList.contains('present');
    present(on);
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) present(false); else fit(); });
  addEventListener('resize', fit);
  if (new URLSearchParams(location.search).has('present')) present(true);

  // ---- Echtzeit-Einschlaege ----
  const toasts = el('div', { id: 'toasts' }), dayLabel = el('div', { id: 'replayday' });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let liveArcs = [], liveRings = [], reload;
  const paint = () => {
    globe.live = liveArcs; globe.liveRings = liveRings;
    globe.arcsData([...(globe.base ?? []), ...liveArcs]).ringsData([...(globe.baseRings ?? []), ...liveRings]);
  };
  function impact(h) {
    const t = el('div', { textContent: `${h.code ?? '??'} → ${h.path.slice(0, 40)}` });
    toasts.append(t); setTimeout(() => t.remove(), 4000);
    while (toasts.children.length > 5) toasts.firstChild.remove();
    if (!globe || !h.pos || !latest || globe.replaying || calm) return;
    const [lat, lng] = latest.home;
    const comet = { startLat: h.pos[0], startLng: h.pos[1], endLat: lat, endLng: lng, color: ['rgba(255,200,80,0)', '#ffd35c'], lift: 0.6,
      stroke: 0.8, len: 0.35, gap: 2, offset: 1, time: 3400 };
    const src = { lat: h.pos[0], lng: h.pos[1], rgb: '255,211,92', max: 8, speed: 6, period: 9000 };
    liveArcs.push(comet); liveRings.push(src); paint();
    setTimeout(() => {
      const hit = { lat, lng, rgb: '255,211,92', max: 9, speed: 8, period: 9000 };
      liveRings.push(hit); paint();
      setTimeout(() => { liveArcs = liveArcs.filter(x => x !== comet); liveRings = liveRings.filter(x => x !== src && x !== hit); paint(); }, 1200);
    }, 1900);
  }

  // ---- Tarpit live ----
  let held = [], offset = 0, shown = '';
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function drawHeld() {
    const box = $('held');
    if (!held.length) { shown = ''; box.textContent = 'Im Moment hängt kein Bot fest.'; return; }
    // Figuren nur neu bauen, wenn sich die Liste aendert, sonst startet die Animation staendig neu
    const key = held.map(h => h.since + h.net + h.path).join('|');
    if (key !== shown) {
      shown = key;
      box.replaceChildren(el('div', { textContent: `${held.length} Verbindung(en) hängen fest` }),
        el('div', { className: 'room' }, ...held.map(h => el('div', { className: 'bot' },
          el('i', { textContent: '🤖' }), el('b'), el('span', { textContent: h.land }),
          el('small', { textContent: h.net }), el('small', { textContent: h.path.slice(0, 40) })))));
    }
    box.querySelectorAll('.bot b').forEach((b, i) => b.textContent = clock(Math.max(0, Math.round((Date.now() + offset - held[i].since) / 1000))));
  }
  setInterval(drawHeld, 1000); drawHeld();

  const stream = new EventSource('/api/live');
  stream.addEventListener('hit', e => {
    impact(JSON.parse(e.data));
    // Zahlen kurz danach nachziehen, ausser die Aktualisierung steht auf "Aus"
    if (+$('refresh').value && !reload) reload = setTimeout(() => { reload = null; load(); }, 12000);
  });
  stream.addEventListener('held', e => { const d = JSON.parse(e.data); offset = d.now - Date.now(); held = d.list; drawHeld(); });

  // ---- Zeitraffer ----
  let timer;
  function stop() {
    clearInterval(timer); timer = null; play.textContent = '▶ Zeitraffer 30 Tage'; dayLabel.textContent = '';
    if (globe) { globe.replaying = false; drawn = ''; if (latest) drawAttacks(latest); }
  }
  play.addEventListener('click', async () => {
    if (timer) return stop();
    if (!globe || !latest) return;
    const r = await fetch('/api/replay'); if (!r.ok) return;
    const days = await r.json(); if (!days.length) return;
    const pos = new Map(latest.countries.map(c => [c.code, c.pos]));
    const full = await (await fetch('/api/stats?range=all&country=')).json();
    for (const c of full.countries) pos.set(c.code, c.pos);
    globe.replaying = true; liveArcs = []; liveRings = []; globe.live = []; globe.liveRings = [];
    play.textContent = '■ Stopp';
    let i = 0;
    const step = () => {
      if (i >= days.length) return stop();
      const d = days[i++];
      dayLabel.textContent = `${d.d.split('-').reverse().join('.')} · ${nf.format(d.c.reduce((a, x) => a + x[1], 0))} Zugriffe`;
      drawAttacks({ replay: true, home: latest.home, countries: d.c.map(([code, n]) => ({ code, n, n24: 1, pos: pos.get(code) })) });
    };
    step(); timer = setInterval(step, 1000);
  });

  // ---- Heatmap ----
  function drawHeat(heat) {
    const max = Math.max(1, ...heat.flat());
    const cell = (text, css, title) => { const d = el('div', { textContent: text, title: title ?? '' }); d.style.cssText = css; return d; };
    const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:28px repeat(24,minmax(14px,1fr));gap:2px;font-size:11px;color:var(--mute)';
    ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((name, d) => {
      g.append(cell(name, 'line-height:20px'));
      heat[d].forEach((n, h) => g.append(cell('', `height:20px;border-radius:3px;background:rgba(59,157,255,${n ? 0.12 + 0.88 * n / max : 0.05})`, `${name} ${h} Uhr: ${nf.format(n)}`)));
    });
    g.append(cell('', ''));
    for (let h = 0; h < 24; h++) g.append(cell(String(h), 'text-align:center'));
    $('heat').replaceChildren(g);
  }

  // ---- Flussdiagramm ----
  function drawFlow(rows) {
    const NS = 'http://www.w3.org/2000/svg', W = 1200, H = 380, GAP = 8, NW = 10;
    const svg = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text) e.textContent = text; return e; };
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%' });
    const total = rows.reduce((a, r) => a + r[3], 0);
    if (!total) { $('flow').textContent = 'Keine Daten im Zeitraum.'; return; }
    const cols = [0, 1, 2].map(i => {
      const m = new Map(); for (const r of rows) m.set(r[i], (m.get(r[i]) ?? 0) + r[3]);
      return [...m].sort((a, b) => b[1] - a[1]);
    });
    const scale = (H - GAP * (Math.max(...cols.map(c => c.length)) - 1)) / total;
    const x = [0, (W - NW) / 2, W - NW];
    const nodes = cols.map(c => { let y = 0; return new Map(c.map(([k, n]) => { const v = { y, h: n * scale, in: y, out: y }; y += v.h + GAP; return [k, v]; })); });
    for (const [a, b] of [[0, 1], [1, 2]]) {
      const links = new Map();
      for (const r of rows) { const k = JSON.stringify([r[a], r[b]]); links.set(k, (links.get(k) ?? 0) + r[3]); }
      const order = [...links].map(([k, n]) => [...JSON.parse(k), n])
        .sort((p, q) => nodes[a].get(p[0]).y - nodes[a].get(q[0]).y || nodes[b].get(p[1]).y - nodes[b].get(q[1]).y);
      for (const [s, t, n] of order) {
        const from = nodes[a].get(s), to = nodes[b].get(t), h = n * scale;
        const x0 = x[a] + NW, x1 = x[b], mid = (x0 + x1) / 2, y0 = from.out + h / 2, y1 = to.in + h / 2;
        from.out += h; to.in += h;
        const path = svg('path', { d: `M${x0},${y0}C${mid},${y0} ${mid},${y1} ${x1},${y1}`, fill: 'none', stroke: '#3b9dff', 'stroke-opacity': 0.25, 'stroke-width': Math.max(1, h) });
        path.append(svg('title', {}, `${s} → ${t}: ${nf.format(n)}`)); root.append(path);
      }
    }
    nodes.forEach((col, i) => col.forEach((v, name) => {
      root.append(svg('rect', { x: x[i], y: v.y, width: NW, height: Math.max(1, v.h), fill: '#3b9dff' }));
      if (v.h >= 9) root.append(svg('text', { x: i === 2 ? x[i] - 6 : x[i] + NW + 6, y: v.y + v.h / 2 + 4, fill: '#e6edf7', 'font-size': 13, 'text-anchor': i === 2 ? 'end' : 'start' },
        String(name).slice(0, 36)));
    }));
    $('flow').replaceChildren(root);
  }

  // ---- Zahlen hochzaehlen ----
  const before = new Map();
  function countUp() {
    for (const k of document.querySelectorAll('.kpi')) {
      const label = k.querySelector('small').textContent, b = k.querySelector('b'), text = b.textContent;
      const m = text.match(/^(\d{1,3}(?:[.,]\d{3})*)($| [▲▼●].*)/);
      if (!m) continue;
      const to = Number(m[1].replace(/[.,]/g, '')), from = before.get(label) ?? 0;
      before.set(label, to);
      if (calm || from === to) continue;
      const t0 = performance.now();
      const tick = now => {
        const p = Math.min(1, (now - t0) / 900);
        b.textContent = nf.format(Math.round(from + (to - from) * (1 - (1 - p) ** 3))) + m[2];
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  const previous = window.renderExtra;
  window.renderExtra = s => {
    previous?.(s);
    latest = s;
    if (!toasts.isConnected) $('globe').append(toasts, dayLabel);
    if (s.more) { drawHeat(s.more.heat); drawFlow(s.more.flow); }
    countUp();
  };
})();

// Titel, Werkzeuge und Aktualisierung in einer Zeile
(() => {
  document.head.append(el('style', { textContent: '.head{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:14px}.head h1{margin:0 auto 0 0}.head .bar-tools{margin:0 24px 0 0}.head label{float:none!important;margin:0!important}#since{float:right;margin-left:24px}' }));
  const h1 = document.querySelector('h1'), head = el('div', { className: 'head' });
  h1.before(head);
  head.append(h1, document.querySelector('.bar-tools'), $('refresh').parentElement);
})();
