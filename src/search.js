// Search for the whole app. The list is made from what is on the page and in the database each time it opens, so no words are kept here.
import {h, go, openW, closeD, redo, n0, rs} from './app.js';
import {M} from './market.js';
import {seek} from './rivals.js';
const box = document.querySelector('.mi-sr'), field = document.getElementById('find'), found = document.getElementById('found'), text = (e) => e.textContent.trim().replace(/\s+/g, ' ');
/* "T-shirt", "tshirt" and "tee" are one word here, and so are "dry fit" and "quick-dry". */
const flat = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/dry[\s\u2011-]*fit|quick[\s\u2011-]*dry/g, 'quickdry').replace(/\bt[\s\u2011-]*shirt|\btees?\b/g, 'tshirt').replace(/[^\p{L}\p{M}\p{N}₹]+/gu, ' ').trim();
/* Other words people type for a page. */
const ALSO = {summary: 'start main முகப்பு', check: 'study steps to do list படிப்பு', scope: 'what to make items பொருள் துணி', rivals: 'brands rivals competition market price போட்டி பிராண்ட்', study: 'profit price cost fees one piece லாபம் விலை செலவு', plan: 'money cash flow rotation investment invest lakh yearly monthly growth பணம் முதலீடு'};
const PART = {'s-look': 'colour color design fabric cloth shoulder print நிறம் டிசைன்', 'pl-flow': 'cash flow rotation diagram money round பணம்', 'pl-cut': 'investment split money first', 'pl-turn': 'profit month', 'rv-bad': 'reviews ratings negative pain points 1 star', 'rv-cloth': 'fabric gsm polyester elastane material துணி', 'rv-top': 'best sellers selling', 'rv-look': 'colour color styles', 'st-fees': 'commission delivery returns adverts charges proof source', 'ck-one': 'rules terms payment penalties documents'};
const reach = (id, then) => { closeD(); go(id); let n = 0; const wait = () => { const p = document.getElementById(id); if (p && !p.hidden) setTimeout(then, 60); else if (n++ < 60) requestAnimationFrame(wait); }; requestAnimationFrame(wait); };
const land = (e, far) => { if (!e) return; for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; (far || e).scrollIntoView({block: far && far.matches('.mi-q') ? 'start' : 'center', behavior: 'instant'}); e.classList.remove('mi-seen'); void e.offsetWidth; e.classList.add('mi-seen'); };
function make() {
  const d = (id) => dash.data(id).data, L = [], add = (kind, name, sub, more, open, hint) => L.push({kind, name, sub, a: ' ' + flat(name), b: ' ' + flat([name, sub, more].filter(Boolean).join(' ')), c: ' ' + flat(hint || ''), open});
  const pages = [...document.querySelectorAll('.mi-nav [data-nav]')].filter((b) => !b.hidden), P = Object.fromEntries(pages.map((b) => [b.dataset.nav, text(b)]));
  for (const id in P) add('Pages', P[id], '', ALSO[id], () => reach(id, () => {}));
  for (const x of d('rv_brands')) add('Brands', x.name, 'Prices, best sellers and complaints', 'brand', () => { const c = d('rv_cover').filter((y) => y.brand === x.id && y.price_mid), y = c.find((y) => y.market === 'flipkart') || c[0]; seek({market: y && y.market !== 'own' ? y.market : 'flipkart', product: y ? y.product : 'crew'}); reach('rivals', () => land([...document.querySelectorAll('#rivals .mi-rv .n > b')].find((b) => text(b) === x.name) || document.getElementById('rv-price'))); });
  for (const x of d('p_range')) add('Products', x.name + (x.seg === 'women' && !/women/i.test(x.name) ? ' (women)' : ''), x.group + '. See what one piece leaves', x.seg, () => { M.k = x.name; M.site = 'Flipkart'; redo('stTop', 'stCtl', 'stOut', 'stBar', 'stFees'); reach('study', () => {}); });
  for (const e of document.querySelectorAll('.mi-page .mi-q')) { const p = e.closest('.mi-page').id, t = e.querySelector('h2'); if (P[p] && t && text(t) && !e.hidden) add('Parts of a page', text(t).replace(/^\d\. /, ''), P[p], (PART[e.id] || '') + ' ' + [...e.querySelectorAll('.mi-ans')].filter((a) => a.closest('.mi-q') === e).map(text).join(' '), () => reach(p, () => land(t, e)), PART[e.id]); }
  for (const e of document.querySelectorAll('.mi-page .mi-fold')) { const p = e.closest('.mi-page').id, t = e.querySelector('summary h2'); if (P[p] && t) add('Parts of a page', text(t), P[p], PART[e.id], () => reach(p, () => { e.open = true; land(t, e); })); }
  for (const x of d('studies')) add('Studies', x.n + '. ' + x.name, x.ask, 'study', () => reach('check', () => { const e = [...document.querySelectorAll('#check .mi-ck details')][x.n - 1]; if (e) { e.open = true; land(e.querySelector('.nm > b'), e); } }));
  for (const t of new Set(d('site_rules').map((x) => x.topic))) add('Marketplace rules', t, 'Flipkart, Amazon, Myntra and AJIO', 'rule', () => reach('check', () => { const e = [...document.querySelectorAll('#ck-one h4')].find((b) => text(b) === t); land(e); }));
  for (const x of d('m_words')) add('Word meanings', x.term + (x.full ? ' (' + x.full + ')' : ''), x.mean, '', () => { closeD(); openW(x.term); });
  const B = Object.fromEntries(d('rv_brands').map((b) => [b.id, b.name]));
  for (const x of d('rv_items')) if (x.market !== 'own') add('Competitor products', x.name, [B[x.brand], x.price ? rs(+x.price) : null, x.ratings ? n0(+x.ratings) + ' ratings' : null].filter(Boolean).join(', '), [x.colour, x.type, x.cloth, x.market].join(' '), () => { seek({market: x.market, product: x.product, more: true}); reach('rivals', () => land([...document.querySelectorAll('#rivals .mi-rvi .n b')].find((b) => text(b) === flatName(x.name)) || document.getElementById('rv-top'))); });
  return L; }
const flatName = (s) => text(h('b', {}, s));
let list = [], top = null;
const row = (x) => h('button', {type: 'button', class: 'hit', on: {click: (e) => { e.stopPropagation(); x.open(); }}}, x.name, x.sub ? h('span', {class: 'sm'}, x.sub.length > 90 ? x.sub.slice(0, 88).replace(/\s\S*$/, '') + '…' : x.sub) : null);
function look() {
  const q = flat(field.value), T = q.split(' ').filter(Boolean); let hits;
  if (!T.length) hits = list.filter((x) => x.kind === 'Pages').map((x) => [x, 1]);
  else hits = list.map((x) => { if (!T.every((t) => x.b.includes(' ' + t) || (t.length > 3 && t.endsWith('s') && x.b.includes(' ' + t.slice(0, -1))))) return [x, 0]; return [x, 1 + (T.every((t) => x.a.includes(' ' + t)) ? 4 : 0) + (x.a.startsWith(' ' + q) ? 3 : 0) + (x.c.includes(' ' + q) ? 2 : 0)]; }).filter((x) => x[1]);
  const G = new Map(); for (const [x, s] of hits) { if (!G.has(x.kind)) G.set(x.kind, {best: 0, L: []}); const g = G.get(x.kind); g.best = Math.max(g.best, s); g.L.push([x, s]); }
  const sorted = [...G].sort((a, b) => b[1].best - a[1].best).map(([k, g]) => [k, g.L.sort((a, b) => b[1] - a[1]).map((x) => x[0])]); top = T.length && sorted[0] ? sorted[0][1][0] : null;
  found.replaceChildren(...(sorted.length ? sorted.flatMap(([k, L]) => [h('h3', {}, T.length ? k : 'Go to a page'), ...L.slice(0, T.length ? 5 : 9).map(row)]) : [h('p', {class: 'say'}, 'Nothing found for “' + field.value.trim() + '”. Try one short word, such as polo, returns or Puma.')])); box.scrollTop = 0; }
field.addEventListener('input', look); field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && top) { e.preventDefault(); field.blur(); top.open(); } });
dash.find = () => { list = make(); field.value = ''; look(); if (!box.open) { if (box.showModal) box.showModal(); else box.setAttribute('open', ''); } field.focus(); };
