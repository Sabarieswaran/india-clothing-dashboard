import {max, sum, groups} from 'd3-array';
import {order, average, fiveYears, refusedShare} from './sums.js';
const d3 = {max, sum, groups}, dash = window.dash;
const MI = window.MI;
const S = MI.state = {page: 'summary', d: null};
const COL = {men: 'var(--men)', women: 'var(--women)', kids: 'var(--kids)'};
const KIND = {disclosed: 'Verified', industry: 'Industry estimate', derived: 'Our calculation', assumption: 'Assumption', na: 'Data unavailable', projection: 'Projection', own: 'Your own figures'};
const NA = 'Data unavailable';

/* ---------- small helpers ---------- */
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false).map((x) => typeof x === 'string' ? x.replace(/(T|[Qq]uick)-(?=shirt|dry)/g, '$1\u2011') : x));
  return e;
}
const list = (x) => Array.isArray(x) ? x : typeof x === 'string' && x[0] === '[' ? JSON.parse(x) : [];
const n0 = (v) => Math.round(v).toLocaleString('en-IN');
const rs = (v) => (Math.round(v) < 0 ? '−₹' : '₹') + n0(Math.abs(v));
const cr = (v) => v >= 100000 ? '₹' + (v / 100000).toFixed(2) + ' lakh cr' : '₹' + n0(v) + ' cr';
const lakh = (v) => { const a = Math.abs(v), s = v < 0 ? '−₹' : '₹'; return a >= 1e7 ? s + (a / 1e7).toFixed(2) + ' cr' : a >= 1e5 ? s + (a / 1e5).toFixed(2) + ' lakh' : s + n0(a); };
const pct = (v, d = 0) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%';
const tag = (kind) => h('span', {class: 'mi-tag', 'data-kind': kind}, KIND[kind] || kind);
const isNA = (v) => v == null || v === NA;
const val = (v) => isNA(v) ? h('span', {class: 'mi-na'}, NA) : v;

/* Settings the owner can edit. They are read again before every drawing, so a change shows at once. */
const A = MI.A = MI.A || {};
function settings() { for (const id of ['assumptions', 'plan_inputs', 'own_assumptions']) for (const x of dash.data(id).data) if (Number.isFinite(+x.value)) A[x.id] = +x.value; }
settings();
function draw(name, ids, fn) {
  dash.draw(name, (el) => {
    settings();
    const got = ids.map((i) => dash.data(i));
    if (got.some((g) => g.status === 'error' || g.status === 'missing')) { el.replaceChildren('This part could not load.'); return; }
    if (got.some((g) => g.status !== 'ok')) { el.replaceChildren('—'); return; }
    let out;
    try { out = [fn(el, ...got.map((g) => g.data))].flat().filter((x) => x != null && x !== false); } catch (err) { console.error('Could not draw ' + name, err); el.replaceChildren('No data. A figure this part needs is missing.'); return; }
    if (out.some((x) => /NaN|undefined|Infinity/.test(typeof x === 'string' ? x : x.textContent))) { console.error('Missing figure in ' + name); el.replaceChildren('No data. A figure this part needs is missing.'); return; }
    el.replaceChildren(...out);
  });
}
const redo = (...n) => n.forEach((x) => dash.draw(x));

/* side panel */
function openD(o) { S.d = o; redo('drawer'); const e = document.querySelector('.mi-sd'); if (!e) return; if (!e.open) { if (e.showModal) e.showModal(); else e.setAttribute('open', ''); } e.scrollTop = 0; redo('drawer'); }
function closeD() { document.querySelectorAll('.mi-drawer').forEach((e) => { if (e.open) { if (e.close) e.close(); else e.removeAttribute('open'); } }); }
draw('drawer', ['sources'], (el, src) => { const o = S.d; if (!o) return null;
  return [h('div', {class: 'mi-dh'}, h('div', {}, o.kind ? tag(o.kind) : null, h('h2', {}, o.title), o.sub ? h('p', {}, o.sub) : null), h('button', {type: 'button', class: 'mi-x', 'aria-label': 'Close', on: {click: closeD}}, '×')),
    o.metric ? h('div', {class: 'mi-dm'}, h('b', {}, o.metric), o.growth ? h('span', {}, o.growth) : null) : null, o.text ? h('p', {class: 'mi-dt'}, o.text) : null,
    o.rows ? h('dl', {class: 'mi-dr'}, o.rows.filter((r) => r[1] != null && r[1] !== '').flatMap(([l, v]) => [h('dt', {}, l), h('dd', {}, val(v))])) : null, o.note ? h('p', {class: 'mi-src'}, o.note) : null,
    kinds(o.kinds), srcList(o.sources, [...src, ...dash.data('own_source_list').data])]; });
const srcBtn = (ids) => h('button', {type: 'button', class: 'mi-srcb', 'aria-haspopup': 'dialog', on: {click: () => openD({title: 'Sources', sub: 'Where the figures in this card come from', sources: ids})}}, 'Sources (' + ids.length + ')');
const rowD = (fn) => ({class: 'go', on: {click: fn}});
const nameB = (n, sub) => [h('button', {type: 'button', class: 'link', 'aria-haspopup': 'dialog'}, n), sub ? h('span', {class: 'sm'}, sub) : null];
function srcList(ids, sources) {
  const rows = list(ids).map((i) => sources.find((s) => s.id === i)).filter(Boolean);
  if (!rows.length) return null;
  return h('div', {class: 'mi-src'}, 'Sources', h('ul', {}, rows.map((s) => h('li', {}, /^https?:/.test(s.url) ? h('a', {href: s.url, target: '_blank', rel: 'noopener'}, s.publisher) : s.publisher, ', ' + s.title + ' (' + [s.date, s.tier].filter(Boolean).join(', ') + ')'))));
}
const fee = (f, n) => f.find((x) => x.name === n);
/* One order the customer keeps. The sum itself is in sums.js, and every tab uses it. */
const retAt = (x, f) => { const r = x.ret == null ? A.ret_usual : +x.ret; return r + (r > 5 ? +f.extra : 0); };
const bare = (x, f) => ({make: +x.make, ret: retAt(x, f), big: x.big, above: f.name === 'Amazon' && x.am ? +x.am : undefined});
/* The lowest price that keeps at least ₹1 on one kept order, looking up from a given price. */
const needs = (x, f, o = {}, from = 150) => { const i = {...bare(x, f), ...o}; for (let p = from; p < 4000; p++) if (order(A, f, {...i, price: p}).left >= 1) return p; return 4000; };
/* Where a product opens on a marketplace: the price you chose, or today's usual price, or more if that keeps less than ₹1. */
const usual = (x, f) => Math.round(Math.max(+x.best, +x.open || 0) * f.cut / 100), opens = (x, f) => needs(x, f, {}, usual(x, f));
/* A warning when the price is above what similar products sell for. */
const above = (x, price) => price > +x.top ? ['bad', 'Too high: buyers pay up to ' + rs(+x.top)] : price > +x.best ? ['mid', rs(price - x.best) + ' above the usual ' + rs(+x.best)] : null;
const siteAt = (x, f, o = {}) => ({price: o.price ?? opens(x, f), ...bare(x, f), ...o});
const lines = (u) => ({...u, sell: u.pack + u.delivery + u.commission + u.fees + u.returns, ad: u.ads, tax: u.gst + u.gstLoss, dead: u.unsold});
const PAIR = (d) => [d.unit.find((x) => x.product === 'Crew neck'), d.unit.find((x) => x.product === 'Polo')], polo = (d) => { const [c, p] = PAIR(d); return +p.units / (+c.units + +p.units); }, avgP = (d) => { const [c, p] = PAIR(d); return +c.price * (1 - polo(d)) + +p.price * polo(d); };
const mid = (r) => +r.make;
const OWN = () => ({ads: A.web_ads, refund: A.web_refund, refuse: A.web_refuse});
const tbl = (w, heads, rows, cls) => h('div', {class: 'mi-scroll'}, h('table', {class: 'mi-table' + (cls ? ' ' + cls : ''), style: 'min-width:' + w + 'px'}, h('thead', {}, h('tr', {}, heads.map((x) => h('th', {class: x[0] === '>' ? 'r' : null}, x.replace('>', ''))))), h('tbody', {}, rows)));
const pill = (m, x) => h('span', {class: 'mi-pill', 'data-m': m}, x);

const k100 = (v) => rs(Math.round(v / 100) * 100), about = (v) => '₹' + (v / 1e5).toFixed(1) + ' lakh';


const T = (head, rows, cls) => h('table', {class: 'mi-table' + (cls ? ' ' + cls : '')}, h('thead', {}, h('tr', {}, head.map((x, i) => h('th', {class: i && x[0] === '>' ? 'r' : null}, x.replace('>', ''))))), h('tbody', {}, rows));
const td = (x, r) => h('td', {class: r ? 'r' : null}, x), big = (v) => (v < 0 ? '−' : '') + (Math.abs(v) >= 1e7 ? '₹' + (Math.abs(v) / 1e7).toFixed(2) + ' crore' : '₹' + (Math.abs(v) / 1e5).toFixed(1) + ' lakh');
const col = (v, x) => h('b', {class: v < 0 ? 'mi-neg' : 'mi-pos'}, x);

/* ---------- one kept sale ---------- */
const sale = (x, f, price, more = {}) => lines(order(A, f, siteAt(x, f, {price, ...more})));
const split = (u, price) => { const v = {price, make: Math.round(u.make + u.dead), sell: Math.round(u.sell), ad: Math.round(u.ad), left: Math.round(u.left)}; v.gst = price - v.make - v.sell - v.ad - v.left; return v; };
const minus = (v) => (v ? '−' : '') + '₹' + n0(v);
const tacU = (d, i) => +PAIR(d)[i].make, tacP = (d, i) => +PAIR(d)[i].price;
const webU = (d, i) => MI.tee(tacU(d, i), tacP(d, i), avgP(d), OWN());
const ownU = (d, i, n) => { const f = fee(d.fees, n); return lines(order(A, f, {price: tacP(d, i), make: tacU(d, i), ret: A.ret_usual + +f.extra, refused: A.own_refuse})); }, fkU = (d, i) => ownU(d, i, 'Flipkart');

/* ---------- ₹10 lakh over the years. a = orders a day, assumed ---------- */
const YRS = [1, 2, 3, 4, 5], SHOW = [0, 1, 2, 4];
const yr = (k) => YRS.map((y) => A[k + y]), PLANS = () => ({o2: {a: yr('o2_day_y'), setup: A.o2_setup}, web: {a: yr('o2_day_y'), setup: A.o2_setup}});
const CREW = 'Quick-dry crew neck T-shirt', MIXM = () => { const m = [[CREW, A.mix_tee], ['Sports shorts', A.mix_shorts], ['Quick-dry T-shirts, pack of 2', A.mix_pack]], t = m[0][1] + m[1][1] + m[2][1]; return m.map(([n, w]) => [n, w / t]); };
const bulk = (price) => price - A.bulk_tee - A.bulk_print - A.bulk_send - price * A.bulk_interest / 100 * A.bulk_days / 365;
function each(d, id) { const Z = (L) => { const o = {}; for (const k of ['price', 'make', 'dead', 'sell', 'ad', 'gst', 'left']) o[k] = d3.sum(L, ([w, v]) => w * v[k]); return o; };
  const POLO = polo(d), w = id === 'web' ? 1 : A.web_share / 100, W = (i) => { const u = webU(d, i), dead = A.unsold / 100 * u.make; return {price: tacP(d, i), make: u.make, dead, sell: u.courier + u.swaps + u.back + u.fees, ad: u.ads, gst: u.gst + u.leak, left: u.left - dead}; }, K = (i) => { const u = fkU(d, i); return {...u, price: tacP(d, i), gst: u.tax}; };
  return Z([[w * (1 - POLO), W(0)], [w * POLO, W(1)], [(1 - w) * (1 - POLO), K(0)], [(1 - w) * POLO, K(1)]]); }
const NAMES = () => ['Making, with ' + A.unsold + '% unsold', 'Fees and delivery', 'Adverts', 'GST', 'Rent, packing, staff', 'Set-up, once'];
function five(d, slow) { const F = fee(d.fees, 'Flipkart'), avg = (y) => average(A, MIXM().map(([n, w]) => { const x = d.p.find((q) => q.name === n); return [w, F, siteAt(x, F, {price: +x.best, adv: A['ads_y' + (y + 1)]}), n.includes('pack of 2') ? 2 : 1]; })); return fiveYears(slow ? {...A, o1_per: A.o1_per / 2} : A, avg); }
function years(d, id, slow) { const nm = NAMES(); if (id === 'o1') return five(d, slow).years.map((y) => ({...y, parts: ['make', 'sell', 'ads', 'gst', 'fixed', 'setup'].map((k, i) => [nm[i], y.parts[k]])}));
  const P = PLANS()[id], k = slow ? 0.5 : 1, start = A.start_money * 1e5; let cash = start - P.setup; const e = each(d, id);
  return YRS.map((y, i) => { const want = P.a[i] * k, wn = want * (A.stock_days * e.make + A.pay_days * e.price), day = Math.max(0, Math.min(want, want * cash / wn)), n = day * 365, sales = n * e.price, fixed = (A.month_fixed + A.helper_pay * Math.max(0, Math.ceil(day / A.helper_orders) - 1)) * 12;
    const profit = n * e.left - fixed - (i ? 0 : P.setup); cash += profit + (i ? 0 : P.setup); return {y, day, sales, profit, parts: [n * (e.make + e.dead), n * e.sell, n * e.ad, n * e.gst, fixed, i ? 0 : P.setup].map((v, j) => [nm[j], v])}; }); }
MI.years = years; MI.each = each; MI.five = five;
const DS = ['p_range', 'm_fees'], DO = [...DS, 'unit'], D3 = (p, fees) => ({p, fees, unit: dash.data('unit').data});
const L1 = (v) => Math.round(v / 1e4), lk = (t) => (t < 0 ? '−' : '') + '₹' + (Math.abs(t) / 10).toFixed(1) + '\u00a0lakh';
const START = () => '₹' + A.start_money + ' lakh';
const story = (N) => { let m = Math.round(A.start_money * 10); return N.map((y) => { const s = L1(y.sales), p = L1(y.profit); m += p; return {s, p, m}; }); };
const simple = (id) => (el, ...r) => { const R = story(years(D3(...r), id)); return T(['', '>You sell', '>You spend', '>Profit or loss', '>Your money'], [h('tr', {class: 'mi-soft'}, td('Start'), td('', 1), td('', 1), td('', 1), td(h('b', {}, START()), 1)), ...R.map((x, i) => h('tr', {}, td(h('b', {}, 'Year ' + (i + 1))), td(lk(x.s), 1), td(lk(x.s - x.p), 1), td(col(x.p, lk(x.p)), 1), td(h('b', {}, lk(x.m)), 1)))], 'mi-story'); };
draw('o2Story', DO, simple('o2'));
const future = (id) => (el, ...r) => { const d = D3(...r), N = years(d, id), L = years(d, id, 1), R = (n, f, c) => h('tr', {class: c || null}, td(c === 'mi-tot' ? h('b', {}, n) : n), SHOW.map((i) => td(f(i), 1)));
  const cells = N.map((y) => { const s = L1(y.sales), p = L1(y.profit), q = y.parts.map((x) => L1(x[1])), g = y.parts.findIndex((x) => x[0] === 'GST'); q[g] += s - p - d3.sum(q); return {s, p, q}; });
  return T(['', ...SHOW.map((i) => '>Year ' + (i + 1))], [R(id === 'o2' ? 'Tees sold a day' : 'Orders kept a day', (i) => n0(N[i].day), 'mi-soft'), R('Sales', (i) => lk(cells[i].s), 'mi-tot'), ...N[0].parts.map(([n], j) => R(n, (i) => cells[i].q[j] ? lk(-cells[i].q[j]) : '₹0')), R('Profit or loss', (i) => col(cells[i].p, lk(cells[i].p)), 'mi-tot'), R('If you sell only half', (i) => col(L[i].profit, lk(L1(L[i].profit))), 'mi-soft')].filter(Boolean), 'mi-yt'); };
draw('o2Years', DO, future('o2'));
['o2'].forEach((id) => draw(id + 'Split', ['own_split'], (el, r) => { const L = r.filter((x) => x.plan === id), sum = Math.round(d3.sum(L, (x) => +x.lakh) * 10) / 10; return T(['Where the first ₹' + sum + ' lakh goes', '>Amount'], [...L.map((x) => h('tr', {}, td([x.name, x.note ? h('span', {class: 'sm'}, x.note) : null]), td('₹' + +x.lakh + ' lakh', 1))), h('tr', {class: 'mi-tot'}, td(h('b', {}, 'Total')), td(h('b', {}, '₹' + sum + ' lakh'), 1))]); }));

/* ---------- summary ---------- */
draw('cmp', DO, (el, ...r) => { const d = D3(...r); return T(['Way to sell', '>Year 1 profit or loss', '>Year 5 profit or loss', '>Your ' + START() + ' after 5 years'], [['o1', 'Marketplace only'], ['web', 'Own website only'], ['o2', 'Own website + Flipkart']].map(([id, n]) => { const y = story(years(d, id)); return h('tr', {class: id === 'o1' ? 'mi-hi' : null}, td(id === 'web' ? h('b', {}, n) : h('button', {type: 'button', class: 'link', 'data-nav': id}, n)), td(col(y[0].p, lk(y[0].p)), 1), td(col(y[4].p, lk(y[4].p)), 1), td(h('b', {}, lk(y[4].m)), 1)); }), 'mi-story'); });
const BAND = {most: 'Sells most', well: 'Sells well', less: 'Sells less'};
draw('sumCats', ['s_online', 's_cats'], (el, r, c) => { const M = d3.max(r, (x) => +x.online); return r.map((x) => h('section', {class: 'mi-sc'}, h('h3', {}, x.name), h('p', {class: 'v'}, '₹' + n0(+x.lo) + ' to ' + n0(+x.hi) + ' cr'), h('p', {class: 'sm'}, 'Middle estimate ₹' + n0(+x.online) + ' cr'), h('i', {class: 'mi-bar', style: 'width:' + x.online / M * 100 + '%;background:' + COL[x.id]}), Object.entries(BAND).map(([b, n]) => h('p', {class: 'mi-bl'}, h('b', {}, n), c.filter((y) => y.seg === x.id && y.band === b).map((y, i) => { const q = y.name.replace(', in winter', ''); return i ? q[0].toLowerCase() + q.slice(1) : q; }).join(', ').replace(/t-shirt/g, 'T-shirt'))))); });

/* ---------- the measuring tape: the length is the price, cut into costs and profit ---------- */
const CUT = [['make', 'Making, with unsold'], ['sell', 'Fees and delivery'], ['ad', 'Adverts'], ['gst', 'GST'], ['left', 'Profit']];
function tape(v, max, big) { const cost = v.make + v.sell + v.ad + v.gst, full = Math.max(v.price, cost), step = max > 700 ? 200 : 100;
  return h('div', {class: 'mi-tape' + (big ? ' big' : ''), style: 'width:' + Math.min(100, full / max * 100) + '%', role: 'img', 'aria-label': rs(v.price) + ' price: ' + CUT.filter(([k]) => k !== 'left' || v.left > 0).map(([k, n]) => n.toLowerCase() + ' ' + rs(v[k])).join(', ') + (v.left < 0 ? ', loss ' + rs(-v.left) : '')},
    h('div', {class: 'cut'}, CUT.filter(([k]) => v[k] > 0).map(([k, n]) => h('span', {class: 'c-' + k, style: 'flex:' + v[k] + ' 1 0', title: n + ' ' + rs(v[k])}, v[k] / max > (big ? 0.05 : 0.085) ? [big ? h('em', {}, n) : null, h('b', {}, rs(v[k]))] : null))),
    h('div', {class: 'rule', style: 'width:' + v.price / full * 100 + '%;--s:' + step / 4 / v.price * 100 + '%'}, h('i', {}, rs(v.price))),
    v.left < 0 ? h('div', {class: 'over', style: 'width:' + -v.left / full * 100 + '%'}, 'Loss ' + rs(-v.left)) : null); }
const legend = () => h('p', {class: 'mi-leg'}, CUT.map(([k, n]) => h('span', {}, h('i', {class: 'c-' + k}), n)));
const kept = (v) => h('span', {class: 'kp ' + (v < 0 ? 'mi-neg' : 'mi-pos')}, h('b', {}, rs(Math.abs(v))), h('i', {}, v < 0 ? 'loss' : 'profit'));
const trow = (n, sub, v, max, end) => h('div', {class: 'mi-tr'}, h('div', {class: 'n'}, h('b', {}, n), sub ? h('span', {class: 'sm'}, sub) : null, end || null), tape(v, max), kept(v.left));

/* ---------- 1. marketplace ---------- */
const topFive = (p) => p.filter((x) => +x.pick).sort((a, b) => a.pick - b.pick);
const words = (el, r) => d3.groups(r, (x) => x.group).map(([g, L]) => h('section', {class: 'mi-wg'}, h('h3', {}, g), h('dl', {}, L.map((x) => h('div', {}, h('dt', {}, x.term, x.full ? h('span', {class: 'sm'}, x.full) : null), h('dd', {}, x.mean, h('span', {class: 'sm'}, 'Example: ' + x.ex)))))));
draw('words', ['m_words'], words); draw('wordsD', ['m_words'], (el, r) => S.words ? words(el, r) : null);
function openW(t) { const e = document.querySelector('.mi-wd'); if (!e) return; S.words = 1; if (!e.open) { if (e.showModal) e.showModal(); else e.setAttribute('open', ''); } redo('wordsD'); e.scrollTop = 0; if (t) e.querySelectorAll('dt').forEach((d) => { const on = d.firstChild.textContent === t; d.parentNode.classList.toggle('on', on); if (on) d.scrollIntoView({block: 'center'}); }); }


draw('brands', ['ad_brands'], (el, r) => { const M = d3.max(r, (x) => +x.pct); return r.map((x) => h('div', {class: 'mi-hb br', 'data-t': +x.ok ? 'u' : 'd'}, h('div', {class: 'n'}, h('b', {}, x.name), h('span', {class: 'sm'}, x.res + ', ' + x.year)), h('div', {class: 't'}, h('i', {style: 'width:' + x.pct / M * 100 + '%'})), h('b', {class: 'v'}, '₹' + Math.round(x.pct * 5)))); });
const wide = (d) => Math.max(tacP(d, 0), tacP(d, 1));
draw('whyFk', DO, (el, ...q) => { const d = D3(...q), U = (i, n) => split(ownU(d, i, n), tacP(d, i)); return [legend(), ...['Flipkart', 'Amazon', 'Myntra'].flatMap((n) => [trow('Crew neck, ' + n, 'Sell at ' + rs(tacP(d, 0)), U(0, n), wide(d) + 101), trow('Polo, ' + n, 'Sell at ' + rs(tacP(d, 1)), U(1, n), wide(d) + 101)])]; });

/* ---------- 2. TACTOISE ---------- */
draw('o2Cost', DO, (el, ...q) => { const d = D3(...q), W = (i) => { const u = webU(d, i), P = tacP(d, i), v = {price: P, make: Math.round(u.make), sell: Math.round(u.courier + u.swaps + u.back + u.fees), ad: Math.round(u.ads), left: Math.round(u.left)}; v.gst = P - v.make - v.sell - v.ad - v.left; return v; }; return [legend(), ...[0, 1].flatMap((i) => { const n = ['Crew neck', 'Polo'][i], P = tacP(d, i), s = 'Sell at ' + rs(P); return [trow(n + ', website', s, W(i), wide(d)), trow(n + ', Flipkart', s, split(fkU(d, i), P), wide(d))]; })]; });

/* ---------- 3. bulk ---------- */
draw('o3Bulk', ['b_price'], (el, r) => [legend(), ...r.map((x) => { const P = +x.price, v = {price: P, make: A.bulk_tee + A.bulk_print, ad: 0, gst: 0, left: Math.round(bulk(P))}; v.sell = P - v.make - v.left; return trow(n0(+x.qty) + ' pieces', rs(P) + ' each, ' + k100(bulk(P) * x.qty) + ' in all', v, d3.max(r, (y) => +y.price)); })]);
['summary', 'check', 'scope', 'study', 'plan', 'o2', 'o3'].forEach((id) => draw('src_' + id, [id === 'o2' ? 'own_sources' : 'page_sources', 'sources'], (el, r, pub) => { const src = [...pub, ...dash.data('own_source_list').data], ids = r.filter((x) => x.tab === id && src.some((s) => s.id === x.source)).map((x) => x.source); return h('button', {type: 'button', class: 'mi-srcb', 'aria-haspopup': 'dialog', on: {click: () => openD({title: 'Sources', sub: 'Where the figures on this page come from', sources: ids, kinds: id})}}, 'Sources (' + ids.length + ')'); }));
function kinds(id) { if (!id) return null; const seen = new Set(); document.querySelectorAll('.mi-page[id="' + id + '"] [data-source]').forEach((e) => e.dataset.source.split(' ').forEach((x) => seen.add(x))); ['sources', 'page_sources', 'm_words'].forEach((x) => seen.delete(x)); if (id !== 'o3') seen.add('assumptions'); if (id === 'o2') seen.add('own_assumptions'); ['own_sources', 'own_split'].forEach((x) => seen.delete(x));
  const L = [...seen].map((x) => dash.info(x)).filter(Boolean); return L.length ? h('div', {class: 'mi-src'}, 'What kind of numbers are these?', h('dl', {class: 'mi-dr'}, L.flatMap((x) => [h('dt', {}, x.title), h('dd', {}, KIND[x.basis] || x.basis, x.updated ? h('span', {class: 'sm'}, 'Updated ' + x.updated) : null)]), id === 'o1' || id === 'o2' || id === 'summary' || id === 'plan' ? [h('dt', {}, 'Results for year 1 to year 5'), h('dd', {}, KIND.projection)] : null)) : null; }

/* ---------- navigation ---------- */
const PAGES = ['summary', 'check', 'scope', 'study', 'plan', 'o2', 'o3'];
const MORE = document.querySelector('.mi-bot [data-more]');
function show(id, first) { S.page = id; const edit = document.getElementById('edit-link'); if (edit) edit.hidden = id === 'summary'; PAGES.forEach((p) => document.querySelectorAll('.mi-page[id="' + p + '"]').forEach((e) => { e.hidden = p !== id; }));
  let main = false; document.querySelectorAll('.mi-nav [data-nav], .mi-bot [data-nav]').forEach((b) => { if (b.dataset.nav === id) { b.setAttribute('aria-current', 'page'); main ||= !!b.closest('.mi-bot'); } else b.removeAttribute('aria-current'); });
  if (MORE) { if (main) MORE.removeAttribute('aria-current'); else MORE.setAttribute('aria-current', 'page'); }
  if (!first) { if (dash.setLink) dash.setLink(id); window.scrollTo({top: 0, behavior: 'instant'}); } }
function go(id, first) { if (!PAGES.includes(id) || (id === 'o2' && !dash.own())) return; closeD();
  if (first || id === S.page || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) show(id, first); else document.startViewTransition(() => show(id)).ready.catch(() => {}); }
function openMore() { const e = document.querySelector('.mi-sheet'); if (e.showModal) e.showModal(); else e.setAttribute('open', ''); }
document.querySelectorAll('.mi, .mi-bot').forEach((root) => root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.nav) go(b.dataset.nav); else if (b && b.dataset.more) openMore(); else if (b && b.dataset.press) { closeD(); document.getElementById(b.dataset.press).click(); } else if (b && b.dataset.close) closeD(); else if (b && b.dataset.words != null) { if (b.closest('.mi-sheet')) closeD(); openW(b.dataset.words); } else if (b && b.dataset.jump) document.querySelectorAll('[id="' + b.dataset.jump + '"]').forEach((s) => s.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})); else if (e.target.classList && e.target.classList.contains('mi-drawer')) closeD(); }));
const want = (location.hash || '').slice(1); if (PAGES.includes(want) && want !== 'summary') go(want, true);
let was; window.addEventListener('beforeprint', () => { was = S.page; document.querySelectorAll('.mi-page').forEach((e) => { e.hidden = false; }); }); window.addEventListener('afterprint', () => { if (was) go(was, true); });

if (window.IntersectionObserver) { const io = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) document.querySelectorAll('.mi-idx [data-jump]').forEach((b) => { if (b.dataset.jump === x.target.id) { if (!b.hasAttribute('aria-current')) { b.setAttribute('aria-current', 'true'); const n = b.parentNode; if (n.scrollWidth > n.clientWidth) n.scrollTo({left: b.offsetLeft - n.offsetLeft - 40, behavior: 'smooth'}); } } else b.removeAttribute('aria-current'); }); }), {rootMargin: '-15% 0px -70% 0px'}); document.querySelectorAll('.mi-q[id]').forEach((e) => io.observe(e)); }

export {h, draw, redo, T, td, rs, n0, col, pill, fee, siteAt, needs, opens, above, retAt, topFive, trow, legend, split, lines, S, A};

/* called after the database sends new figures */
export function refresh() { settings(); }
