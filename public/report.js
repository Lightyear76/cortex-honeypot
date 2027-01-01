const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('de-DE');
const el = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const rows = (id, list) => $(id).replaceChildren(...list.map(r => { const tr = el('tr'); tr.append(el('td', r.k), el('td', nf.format(r.n))); return tr; }));

// Vorbelegung: letzter abgeschlossener Monat
const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
$('month').value = new URLSearchParams(location.search).get('month') || d.toLocaleDateString('sv-SE').slice(0, 7);

async function load() {
  const res = await fetch('/api/report?month=' + $('month').value);
  if (!res.ok) return;
  const r = await res.json();
  const [y, m] = r.month.split('-').map(Number);
  $('title').textContent = new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const trend = r.previous ? `${r.attacks >= r.previous ? '+' : ''}${Math.round(100 * (r.attacks - r.previous) / r.previous)} %` : '–';
  $('kpis').replaceChildren(...[['Zugriffe', nf.format(r.attacks)], ['zum Vormonat', trend], ['Länder', nf.format(r.countries)], ['Bot-Zeit im Tarpit', `${nf.format(Math.round(r.held / 360000) / 10)} Std.`]]
    .map(([k, v]) => { const box = el('div'); box.append(el('span', k), el('b', v)); return box; }));
  const byDay = new Map(r.days), count = new Date(y, m, 0).getDate();
  const max = Math.max(1, ...byDay.values());
  $('days').replaceChildren(...Array.from({ length: count }, (_, i) => {
    const n = byDay.get(`${r.month}-${String(i + 1).padStart(2, '0')}`) ?? 0, bar = el('i');
    bar.style.height = 100 * n / max + '%'; bar.title = `${i + 1}.: ${n}`; return bar;
  }));
  rows('countries', r.topCountries); rows('providers', r.providers); rows('paths', r.paths);
  $('tips').replaceChildren(...r.categories.filter(c => window.TEXTS.de[c.k]).map(c => {
    const box = el('div', '', 'tip'), [what, fix] = window.TEXTS.de[c.k];
    box.append(el('b', `${c.k} (${nf.format(c.n)})`), el('div', what), el('div', 'Schutz: ' + fix)); return box;
  }));
}
$('month').addEventListener('change', load);
$('print').addEventListener('click', () => print());
load();
