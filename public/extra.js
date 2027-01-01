(() => {
  const card = (cls, title, id, tag = 'table') => {
    const s = el('section', { className: 'card ' + cls }, el('h2', { textContent: title }), el(tag, { id }));
    document.querySelector('.grid').append(s);
  };
  card('', 'Worauf haben es die Bots abgesehen?', 'x-cats');
  card('', 'Top-Provider', 'x-prov');
  card('', 'Auffälligkeiten', 'x-facts');
  card('wide', 'Live-Ticker: die letzten 10 Zugriffe', 'x-ticker');
  card('wide', 'Angriffe nach Uhrzeit', 'x-hours', 'div');
  const hours = document.getElementById('x-hours');
  hours.style.cssText = 'display:flex;align-items:flex-end;gap:4px;height:140px';

  window.renderExtra = s => {
    const x = s.extra;
    if (!x) return;
    const diff = x.prev24 ? Math.round(100 * (x.last24 - x.prev24) / x.prev24) : null;
    const trend = diff === null ? '' : diff > 0 ? ` ▲ ${diff} %` : diff < 0 ? ` ▼ ${-diff} %` : ' ●';
    const secs = x.longest < 120000 ? `${Math.round(x.longest / 1000)} s` : `${Math.round(x.longest / 60000)} Min.`;
    for (const [k, v] of [['Angriffe, letzte 24 h', nf.format(x.last24) + trend], ['Längster Tarpit', secs]])
      $('kpis').append(el('div', { className: 'kpi' }, el('small', { textContent: k }), el('b', { textContent: v })));

    table('x-cats', ['Ziel', 'Treffer'], x.categories.map(c => [c.cat, c.n]), 1);
    table('x-prov', ['Provider', 'Angriffe'], x.providers.map(p => [p.org.length > 34 ? p.org.slice(0, 33) + '…' : p.org, p.n]), 1);
    const p = x.persistent, total = s.total.attacks || 1;
    table('x-facts', ['Merkmal', 'Wert'], [
      ...(p ? [['Hartnäckigstes Netz', p.net], ['Tage mit Zugriffen', p.days], ['Zugriffe von dort', p.n]] : []),
      ...x.methods.map(m => [`Anteil ${m.m}`, `${Math.round(100 * m.n / total)} %`]),
    ]);
    table('x-ticker', ['Zeit', 'Land', 'Netz', 'Methode', 'Pfad'], x.ticker.map(t => [
      new Date(t.ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      t.land, t.net, t.method, t.path]));

    const max = Math.max(1, ...x.hours);
    hours.replaceChildren(...x.hours.map((n, h) => {
      const bar = el('div');
      bar.style.cssText = `height:${100 * n / max}px;background:var(--acc);border-radius:2px 2px 0 0;min-height:2px`;
      const col = el('div', { title: `${h} Uhr: ${nf.format(n)}` }, bar,
        el('div', { textContent: String(h).padStart(2, '0') }));
      col.style.cssText = 'flex:1;text-align:center;font-size:11px;color:var(--mute)';
      return col;
    }));
  };
})();
