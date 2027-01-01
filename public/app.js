const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('de-DE');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const ago = ts => { if (!ts) return '–'; const m = Math.round((Date.now() - ts) / 60000);
  return m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} T.`; };
const duration = ms => ms < 3600000 ? `${Math.round(ms / 60000)} Min.` : `${nf.format(Math.round(ms / 360000) / 10)} Std.`;

function table(id, head, rows, barIndex) {
  const max = Math.max(1, ...rows.map(r => r[barIndex]));
  const num = v => typeof v === 'number';
  $(id).replaceChildren(
    el('tr', {}, ...head.map((h, i) => el('th', { textContent: h, className: rows[0] && num(rows[0][i]) ? 'num' : '' })), ...(barIndex === undefined ? [] : [el('th')])),
    ...rows.map(r => {
      const tr = el('tr', {}, ...r.map(v => el('td', { textContent: num(v) ? nf.format(v) : v, className: num(v) ? 'num' : '' })));
      if (barIndex !== undefined) { const i = el('i'); i.style.width = 100 * r[barIndex] / max + '%'; tr.append(el('td', { className: 'bar' }, i)); }
      return tr;
    }));
}

let globe;
async function initGlobe() {
  try {
    const land = await (await fetch('/land.json')).json();
    const box = $('globe');
    globe = new Globe(box).width(box.clientWidth).height(box.clientHeight).backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true).atmosphereColor('#3b9dff')
      .polygonsData(land.features).polygonCapColor(() => '#1d2c45').polygonSideColor(() => 'rgba(0,0,0,0)').polygonStrokeColor(() => '#3a5277')
      .arcColor('color').arcStroke('stroke').arcAltitudeAutoScale('lift')
      .arcDashLength('len').arcDashGap('gap').arcDashInitialGap('offset').arcDashAnimateTime('time').arcsTransitionDuration(0)
      .polygonAltitude(0.005).pointColor('color').pointRadius('size').pointAltitude('alt').ringAltitude(0.016)
      .ringColor(d => t => `rgba(${d.rgb},${1 - t})`).ringMaxRadius('max').ringPropagationSpeed('speed').ringRepeatPeriod('period');
    globe.globeMaterial().color.set('#0c1422');
    const c = globe.controls();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    globe.calm = calm;
    c.autoRotate = !calm;
    c.autoRotateSpeed = 0.5;
    c.enableZoom = true;                      // Mausrad bzw. Zwei-Finger-Geste
    c.minDistance = globe.getGlobeRadius() * 1.3;
    c.maxDistance = globe.getGlobeRadius() * 5;
    // beim Anfassen Drehung anhalten, nach 8 s Ruhe wieder starten
    let idle;
    c.addEventListener('start', () => { c.autoRotate = false; clearTimeout(idle); });
    c.addEventListener('end', () => { idle = setTimeout(() => { c.autoRotate = !calm; }, 8000); });
    addEventListener('resize', () => globe.width(box.clientWidth));
  } catch (e) { $('globe').textContent = 'Globus kann in diesem Browser nicht dargestellt werden.'; globe = null; }
}

const BLUE = '74,158,255', RED = '255,93,108', WHITE = '255,255,255';
// Leuchtpunkt aus uebereinanderliegenden Scheiben: weiter Schein, engerer Schein, heller Kern
const glow = (lat, lng, rgb, r, core = `rgba(${rgb},1)`) => [
  { lat, lng, color: `rgba(${rgb},0.14)`, size: r * 2.8, alt: 0.0065 },
  { lat, lng, color: `rgba(${rgb},0.35)`, size: r * 1.6, alt: 0.0075 },
  { lat, lng, color: core, size: r * 0.7, alt: 0.0095 },
];
let drawn = '';
function drawAttacks(s) {
  if (globe.replaying && !s.replay) return;
  const list = s.countries.filter(c => c.pos).slice(0, 60);
  const hot = c => Date.now() - c.last < 3600_000;   // rot: Zugriff in der letzten Stunde
  // nur neu aufbauen, wenn sich etwas geaendert hat, sonst springt die Animation
  const key = list.map(c => `${c.code}:${c.n}:${c.n24 > 0}:${hot(c)}`).join();
  if (key === drawn) return;
  drawn = key;
  const top = Math.log1p(Math.max(1, ...list.map(c => c.n)));
  const arcs = [], points = [], rings = [];
  list.forEach((c, i) => {
    const rgb = hot(c) ? RED : BLUE, weight = Math.log1p(c.n) / top;
    // unterschiedlich hohe Boegen, damit sie sich auffaechern
    const line = { startLat: c.pos[0], startLng: c.pos[1], endLat: s.home[0], endLng: s.home[1], lift: 0.4 + ((i * 7) % 10) * 0.035 };
    // haarfeine Spur, zum Ziel hin heller
    arcs.push({ ...line, color: [`rgba(${rgb},0.18)`, `rgba(${rgb},0.75)`], stroke: null, len: 1, gap: 0, offset: 0, time: 0 });
    // Komet: farbiger Schweif und weisse Spitze, aktive Laender schneller und haeufiger
    if (!globe.calm) {
      const time = c.n24 ? 2200 : 4200, cycle = c.n24 ? 1.15 : 1.6, start = (i * 0.37) % 1;
      const comet = (from, len, color, stroke) => ({ ...line, color, stroke, len, gap: cycle - len, offset: from, time });
      // groesserer Versatz = weiter hinten: erst die Spitze, dahinter der verblassende Schweif
      arcs.push(comet(start, 0.02, `rgba(${WHITE},1)`, 0.95),
        ...[[1, 0.75], [0.75, 0.6], [0.5, 0.46], [0.28, 0.32]].map(([alpha, stroke], k) => comet(start + 0.02 + k * 0.06, 0.06, `rgba(${rgb},${alpha})`, stroke)));
    }
    points.push(...glow(c.pos[0], c.pos[1], rgb, 0.35 + weight * 0.75));
    if (!globe.calm && c.n24) rings.push({ lat: c.pos[0], lng: c.pos[1], rgb, max: 2 + weight * 4, speed: 1.6, period: 1600 });
  });
  points.push(...glow(s.home[0], s.home[1], BLUE, 2.6, 'rgba(190,220,255,0.75)'), { lat: s.home[0], lng: s.home[1], color: '#fff', size: 1, alt: 0.012 });
  if (!globe.calm) rings.push({ lat: s.home[0], lng: s.home[1], rgb: WHITE, max: 6, speed: 3, period: 700 });
  globe.base = arcs; globe.baseRings = rings;
  globe.arcsData([...arcs, ...(globe.live ?? [])]).pointsData(points).ringsData([...rings, ...(globe.liveRings ?? [])]);
}

// Label mit Fadenkreuz am Tagesbalken (Maus und Antippen)
const dayTip = (() => {
  const chart = $('days'), card = chart.closest('section');
  const div = cls => el('div', { className: cls });
  const box = div('tip'), vline = div('cross v'), hline = div('cross h');
  card.append(vline, hline, box);
  let days = [];
  const hide = () => { card.classList.remove('hover'); chart.querySelector('i.on')?.classList.remove('on'); };
  const row = (label, value, dot) => el('div', { className: 'row' }, el('span', {}, ...(dot ? [div('dot')] : []), el('span', { textContent: label })), el('b', { textContent: value }));
  const group = (label, list) => list.length ? [el('div', { className: 'head2', textContent: label }), ...list.map(([k, v]) => row(k, nf.format(v)))] : [];
  function show(e) {
    const bars = [...chart.querySelectorAll('i')];
    if (!bars.length) return;
    // naechster Balken zur Zeigerposition, so trifft man auch sehr kleine Balken
    const mid = b => { const r = b.getBoundingClientRect(); return r.left + r.width / 2; };
    let i = 0;
    bars.forEach((b, j) => { if (Math.abs(mid(b) - e.clientX) < Math.abs(mid(bars[i]) - e.clientX)) i = j; });
    const d = days[i], bar = bars[i], prev = days[i - 1];
    chart.querySelector('i.on')?.classList.remove('on');
    bar.classList.add('on');
    const avg = Math.round(days.reduce((a, x) => a + x.n, 0) / days.length);
    const date = new Date(d.d + 'T12:00:00').toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
    const diff = prev?.n ? Math.round(100 * (d.n - prev.n) / prev.n) : null;
    box.replaceChildren(el('div', { className: 'date', textContent: date }),
      ...(d.d === new Date().toLocaleDateString('sv-SE') ? [el('div', { className: 'head2', textContent: 'heute, noch unvollständig' })] : []),
      row('Angriffe', nf.format(d.n), true),
      ...(diff === null ? [] : [row('zum Vortag', `${diff >= 0 ? '▲ +' : '▼ '}${diff} %`)]),
      ...(days.length > 1 ? [row('Tagesschnitt', nf.format(avg))] : []),
      ...group('Top-Länder', d.c), ...group('Ziele', d.k));
    card.classList.add('hover');
    const c = card.getBoundingClientRect(), b = bar.getBoundingClientRect(), g = chart.getBoundingClientRect();
    const x = b.left + b.width / 2 - c.left;
    vline.style.cssText = `left:${x}px;top:${g.top - c.top}px;height:${g.height}px`;
    hline.style.cssText = `left:${g.left - c.left}px;top:${b.top - c.top}px;width:${g.width}px`;
    // neben den Balken, bei Platzmangel auf die andere Seite
    const left = x + 14 + box.offsetWidth > c.width ? x - 14 - box.offsetWidth : x + 14;
    box.style.left = Math.max(4, left) + 'px';
    box.style.top = Math.max(4, Math.min(g.top - c.top, c.height - box.offsetHeight - 4)) + 'px';
  }
  chart.addEventListener('pointermove', show);
  chart.addEventListener('pointerdown', show);
  chart.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  document.addEventListener('pointerdown', e => { if (!chart.contains(e.target)) hide(); });
  return { set(list) { days = list; hide(); } };
})();

function render(s) {
  const t = s.total;
  showSince(t.first);
  $('kpis').replaceChildren(...[
    ['Angriffe', nf.format(t.attacks)], ['Netze', nf.format(t.networks)], ['Länder', nf.format(t.countries)],
    ['Länder, letzte 24 h', nf.format(t.countries24)], ['Letzter Angriff', ago(t.last)], ['Zeit im Tarpit', duration(t.held)],
  ].map(([k, v]) => el('div', { className: 'kpi' }, el('small', { textContent: k }), el('b', { textContent: v }))));

  if (globe) drawAttacks(s);
  if (globe) {
    if (!globe.aimed) { globe.pointOfView({ lat: s.home[0] - 15, lng: s.home[1], altitude: 2 }); globe.aimed = true; }
  }

  // fehlende Tage mit 0 auffuellen, ab dem ersten Treffer
  const byDay = new Map(s.days.map(d => [d.d, d]));
  const days = [];
  if (s.days.length) for (let d = new Date(s.days[0].d + 'T12:00:00Z'), end = new Date().toLocaleDateString('sv-SE'); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const k = d.toISOString().slice(0, 10); if (k > end) break; days.push(byDay.get(k) ?? { d: k, n: 0, c: [], k: [] });
  }
  const max = Math.max(1, ...days.map(d => d.n));
  const de = k => k.split('-').reverse().join('.');
  // Raster auf runde Werte, Anzahl ueber jedem Balken (bei Platzmangel hochkant, sonst nur im Tooltip)
  const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, mag * [1, 2, 5, 10].find(f => f * mag >= raw));
  const top = Math.ceil(max / step) * step;
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, k) => {
    const line = el('b', {}, el('span', { textContent: nf.format(k * step) }));
    line.style.bottom = 100 * k * step / top + '%';
    return line;
  });
  const bars = days.map(d => {
    const i = el('i', { ariaLabel: `${de(d.d)}: ${nf.format(d.n)}` });
    i.style.height = 100 * d.n / top + '%';
    if (d.n) i.dataset.n = nf.format(d.n);
    return i;
  });
  const slot = Math.min(26, $('days').clientWidth / Math.max(1, days.length));
  $('days').className = slot < 11 ? 'nolabel' : slot < nf.format(max).length * 7 + 2 ? 'dense' : '';
  $('days').replaceChildren(...lines, ...bars);
  dayTip.set(days);
  $('axis').replaceChildren(...(days.length ? [el('span', { textContent: de(days[0].d) }), el('span', { textContent: `Maximum: ${nf.format(max)}` }), el('span', { textContent: de(days.at(-1).d) })] : []));

  table('countries', ['Land', 'Angriffe'], s.countries.slice(0, 10).map(c => [c.name, c.n]), 1);
  table('networks', ['Netz', 'Land', 'Angriffe'], s.networks.map(n => [n.net, n.code ?? '–', n.n]), 2);
  table('paths', ['Pfad', 'Treffer'], s.paths.map(p => [p.path, p.n]), 1);
  table('active', ['Land', '24 h', 'Gesamt', 'Zuletzt'],
    s.countries.filter(c => c.n24).sort((a, b) => b.n24 - a.n24).slice(0, 10).map(c => [c.name, c.n24, c.n, ago(c.last)]));

  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const cells = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => el('div', { className: 'h', textContent: x }));
  for (let i = 0; i < (new Date(y, m, 1).getDay() + 6) % 7; i++) cells.push(el('div'));
  const monthDays = Array.from({ length: now.getDate() }, (_, i) => `${y}-${String(m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
  const mMax = Math.max(1, ...monthDays.map(k => byDay.get(k)?.n ?? 0));
  for (const k of monthDays) {
    const n = byDay.get(k)?.n ?? 0, c = el('div', { textContent: nf.format(n), title: de(k) });
    c.style.background = `rgba(59,157,255,${0.08 + 0.72 * n / mMax})`; cells.push(c);
  }
  $('month').replaceChildren(...cells);
  window.renderExtra?.(s);
}

async function load() {
  try { const r = await fetch('/api/stats' + (window.query?.() ?? '')); if (r.ok) render(await r.json()); } catch { /* naechster Versuch */ }
}
initGlobe().then(load);

let timer;
const pick = $('refresh');
try { const v = localStorage.getItem('refresh'); if ([...pick.options].some(o => o.value === v)) pick.value = v; } catch {}
function schedule() {
  clearInterval(timer);
  due = Date.now() + pick.value * 1000; tick(); if (+pick.value) timer = setInterval(tick, 500);
}
pick.addEventListener('change', () => {
  try { localStorage.setItem('refresh', pick.value); } catch {}
  schedule();
  if (+pick.value) load();
});
schedule();

var due;
function tick() {
  let clock = $('clock');
  if (!clock) {
    clock = el('span', { id: 'clock' });
    clock.style.cssText = 'display:inline-block;min-width:64px;margin-right:12px;font-variant-numeric:tabular-nums';
    pick.parentElement.prepend(clock);
  }
  if (!+pick.value) { clock.textContent = ''; return; }
  if (Date.now() >= due) { due = Date.now() + pick.value * 1000; load(); }
  const s = Math.ceil((due - Date.now()) / 1000);
  clock.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function showSince(first) {
  if (!first) return;
  let box = $('since');
  if (!box) {
    box = el('div', { id: 'since' });
    document.querySelector('footer').append(box);
  }
  const day = ts => Date.parse(new Date(ts).toLocaleDateString('sv-SE'));
  const n = Math.round((day(Date.now()) - day(first)) / 86400000) + 1;
  box.textContent = `Honeypot aktiv seit ${new Date(first).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })} · Tag ${nf.format(n)}`;
}
