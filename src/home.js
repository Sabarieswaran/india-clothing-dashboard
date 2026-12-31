// The pictures that carry the answers: the garment cut into its costs, three years as bars, a number against its limit, and products against marketplaces.
import {h, draw, redo, rs, pill, fee, siteAt, topFive, split, lines, A} from './app.js';
import {order, limit} from './sums.js';
import {M, FOUR, big, sg, left, fresh, run, studyAll, turning} from './market.js';
const NS = 'http://www.w3.org/2000/svg', s = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const x in a) if (a[x] != null) e.setAttribute(x, a[x]); e.append(...k); return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Shapes are drawn in a 200 by 226 box. Each has an outline, seams, and the part of its height that the bands fill. */
const SHAPE = {
  crew: ['M70 14C80 32 120 32 130 14L152 21L196 60L171 93L154 80V218Q100 225 46 218V80L29 93L4 60L48 21Z', 'M62 17C76 43 124 43 138 17M46 80C48 62 49 50 52 40M154 80C152 62 151 50 148 40'],
  polo: ['M66 10L100 26L134 10L152 21L196 60L171 93L154 80V218Q100 225 46 218V80L29 93L4 60L48 21Z', 'M66 10L82 42L100 26L118 42L134 10M92 34V84H108V34M46 80C48 62 49 50 52 40M154 80C152 62 151 50 148 40M100 52V52.1M100 68V68.100'],
  track: ['M54 10H146L153 70L160 219H113L100 100L87 219H40L47 70Z', 'M53 25H147M100 25V100M56 219L64 50M144 219L136 50']
};
const shapeOf = (x) => /pants/i.test(x.name) ? 'track' : /polo/i.test(x.name) ? 'polo' : 'crew', short = (x) => shapeOf(x) === 'track' ? 'Track pants' : shapeOf(x) === 'polo' ? 'Polo' : 'Crew neck';
const PART = [['make', 'Making'], ['sell', 'Fees and delivery'], ['ad', 'Adverts'], ['gst', 'GST'], ['left', 'Yours']], TOP = 10, LONG = 210;
const cuts = (p, f, x) => split(lines(order(A, fee(f, 'Flipkart'), siteAt(x, fee(f, 'Flipkart')))), +x.best);
let made = 0;
/* The garment's height is the selling price. If the costs are more than the price, the extra hangs below the hem. */
function garment(x, v, names, from) {
  const kind = shapeOf(x), id = 'cut' + ++made, loss = Math.max(0, -v.left), L = PART.filter(([k]) => k !== 'left' || v.left > 0), W = names ? 344 : 200, dx = names ? 2 : 0;
  const bands = L.map(([k]) => s('rect', {x: 0, width: 200, class: 'g-' + k})), over = loss ? s('rect', {x: 46, width: 108, rx: 3, class: 'loss'}) : null;
  const svg = s('svg', {viewBox: '0 0 ' + W + ' ' + (names ? 248 : 240), role: 'img', 'aria-label': short(x) + ' sold at ' + rs(v.price) + ': ' + L.map(([k, n]) => n.toLowerCase() + ' ' + rs(v[k])).join(', ') + (loss ? ', loss ' + rs(loss) : '')},
    s('defs', {}, s('clipPath', {id}, s('path', {d: SHAPE[kind][0]}))));
  const g = s('g', {transform: 'translate(' + dx + ' 0)'}, s('g', {'clip-path': 'url(#' + id + ')'}, ...bands), s('path', {d: SHAPE[kind][1], class: 'st'})); if (over) g.append(over); svg.append(g);
  const per = LONG / v.price, end = {}; let y = 0; for (const [k] of L) { end[k] = [y, y += v[k]]; }
  const paint = (t) => { L.forEach(([k], i) => { const a = from?.[k] || [0, 0], b = end[k], y0 = a[0] + (b[0] - a[0]) * t, y1 = a[1] + (b[1] - a[1]) * t; bands[i].setAttribute('y', i ? TOP + y0 * per : 0); bands[i].setAttribute('height', Math.max(0, (y1 - y0) * per + (i ? 0 : TOP) + (i === L.length - 1 ? 12 : .4))); }); if (over) { over.setAttribute('y', 229); over.setAttribute('height', Math.max(5, loss * per) * t); } };
  if (names) { const at = L.map(([k, n]) => [k, n, v[k], TOP + (end[k][0] + Math.min(end[k][1], v.price)) / 2 * per]); if (loss) at.push(['loss', 'Your loss', loss, 233]); const gap = 41; at.forEach((q) => q.push(q[3])); for (let i = 1; i < at.length; i++) at[i][4] = Math.max(at[i][4], at[i - 1][4] + gap); const room = 234; if (at.at(-1)[4] > room) { at.at(-1)[4] = room; for (let i = at.length - 2; i >= 0; i--) at[i][4] = Math.min(at[i][4], at[i + 1][4] - gap); }
    at.forEach(([k, n, m, y0, y1]) => { const edge = k === 'loss' ? 156 : kind === 'track' ? 156 : y0 < 75 ? 180 : 156; svg.append(s('path', {class: 'ld', d: 'M' + (edge + dx) + ' ' + y0 + 'H' + 206 + 'L216 ' + y1 + 'H222'}), s('text', {x: 228, y: y1 - 1, class: 'v'}, rs(m)), s('text', {x: 228, y: y1 + 14, class: 'n'}, n)); }); }
  paint(calm() ? 1 : 0);
  if (!calm()) { const t0 = performance.now(), go = (now) => { const t = Math.min(1, Math.max(0, now - t0) / 750), e = 1 - (1 - t) ** 3; paint(e); if (t < 1 && svg.isConnected) requestAnimationFrame(go); }; setTimeout(() => requestAnimationFrame(go)); setTimeout(() => paint(1), 900); }
  return [svg, end];
}
const H = {k: null, from: null};
draw('homeTee', ['p_range', 'm_fees'], (el, p, f) => { const L = topFive(p), x = L.find((q) => q.name === H.k) || L[0], v = cuts(p, f, x), [svg, end] = garment(x, v, true, H.from); H.from = end;
  return [h('div', {class: 'mi-seg', role: 'group', 'aria-label': 'Product'}, L.map((q) => h('button', {type: 'button', 'data-hm': q.name, 'aria-pressed': q === x ? 'true' : 'false', on: {click: () => { H.k = q.name; redo('homeTee'); document.querySelector('[data-hm="' + CSS.escape(q.name) + '"]')?.focus({preventScroll: true}); }}}, short(q)))), svg,
    h('p', {class: 'cap', 'aria-live': 'polite'}, 'Sold at ' + rs(v.price) + ' on Flipkart. ', h('b', {class: v.left < 0 ? 'mi-neg' : 'mi-pos'}, (v.left < 0 ? 'You lose ' : 'You keep ') + rs(Math.abs(v.left))))]; });

/* three years around a zero line */
function bars(y) { const v = y.map((x) => x.profit), hi = Math.max(0, ...v), lo = Math.max(0, ...v.map((x) => -x)), k = 120 / Math.max(hi, lo, 1), H1 = hi * k + 44, H2 = lo * k + 46;
  return h('div', {class: 'mi-yrs'}, v.map((x, i) => h('div', {}, h('div', {class: 'h', style: 'height:' + H1 + 'px'}, x >= 0 ? [h('b', {class: 'mi-pos'}, '+' + big(x)), h('i', {style: 'height:' + Math.max(4, x * k) + 'px'})] : null), h('div', {class: 'l', style: 'height:' + H2 + 'px'}, x < 0 ? [h('i', {style: 'height:' + Math.max(4, -x * k) + 'px'}), h('b', {class: 'mi-neg'}, big(x))] : null), h('span', {class: 'y'}, 'Year ' + (i + 1))))); }
const P30 = ['p_range', 'm_fees', 'plan_inputs'];
draw('homeYears', P30, (el, p, f) => { const r = run(p, f, fresh('smallImp')), z = run(p, f, fresh('smallNow')), bad = z.years.every((y) => y.profit < 0);
  return h('div', {class: 'mi-exp'}, bars(r.years), h('div', {}, h('p', {class: 'mi-sum'}, 'Together: ', h('b', {class: r.total < 0 ? 'mi-neg' : 'mi-pos'}, (r.total < 0 ? 'a loss of about ' : 'about ') + big(Math.abs(r.total)) + (r.total < 0 ? '' : ' profit')), ' in three years, if making, adverts and returns get cheaper.'),
    h('p', {class: 'mi-pill say', 'data-m': 'bad'}, 'If those costs stay as today, ' + (bad ? 'every year loses money' : 'you end with ' + big(z.total)) + (z.out ? ', and cash runs out in month ' + z.out : '') + '.'))); });
draw('plYears', P30, (el, p, f) => bars(run(p, f, fresh('smallImp')).years));

/* a number against its limit */
const scale = (name, now, lim, lo, hi, a, b, text) => { const at = (v) => Math.min(100, Math.max(0, (v - lo) / (hi - lo) * 100)), side = (q) => '--s:' + (q < 24 ? '0%' : q > 76 ? '-100%' : '-50%'), N = at(now), Z = at(lim); return h('div', {}, h('h3', {}, name), h('div', {class: 'tr', role: 'img', 'aria-label': a + ', ' + b}, h('i', {class: 'ok', style: 'width:' + Z + '%'}), h('i', {class: 'no'}), h('i', {class: 'at', style: 'left:' + N + '%'}), h('span', {class: 't1', style: 'left:' + N + '%;' + side(N)}, a), h('span', {class: 't2', style: 'left:' + Z + '%;' + side(Z)}, b)), h('p', {}, text)); };
draw('homeLimits', ['p_range', 'm_fees', 'ship_range'], (el, p, f, r) => { const x = topFive(p)[0], F = fee(f, 'Flipkart'), mm = limit(A, F, siteAt(x, F), 'make', 600), {zero} = turning(p, f), top = Math.max(...r.map((q) => +q.ship));
  return h('div', {class: 'mi-lim'}, mm && scale('Making one crew neck', +x.make, mm, +x.lo, +x.hi, 'Our guess ' + rs(+x.make), 'No loss up to ' + rs(mm), 'Your cousin’s written price settles this one.'), zero && scale('Flipkart delivery for one parcel', +F.ship, zero, 0, top, 'We use ' + rs(+F.ship), 'Loss from ' + rs(zero), 'The rate card in your Flipkart seller login settles this one. The limit is for the average of the three products.')); });

/* products against marketplaces. A tap picks both and opens the sliders */
draw('stMatrix', ['p_range', 'm_fees'], (el, p, f) => h('table', {class: 'mi-mx'}, h('thead', {}, h('tr', {}, ['', ...FOUR].map((t) => h('th', {scope: 'col'}, t)))), h('tbody', {}, topFive(p).map((x) => h('tr', {}, h('th', {scope: 'row'}, short(x), h('span', {class: 'sm'}, rs(+x.best))), FOUR.map((n) => { const v = left(x, fee(f, n)); return h('td', {}, h('button', {type: 'button', class: v < 0 ? 'dn' : 'up', 'aria-label': short(x) + ' on ' + n + ': ' + (v < 0 ? 'lose ' : 'keep ') + rs(Math.abs(v)) + '. Open the sliders', on: {click: () => { M.k = x.name; M.site = n; studyAll(); document.getElementById('st-try').scrollIntoView({block: 'start', behavior: calm() ? 'auto' : 'smooth'}); }}}, sg(v))); }))))));
draw('scThree', ['p_range', 'm_fees'], (el, p, f) => h('div', {class: 'mi-shirt mi-three'}, topFive(p).map((x) => { const v = cuts(p, f, x), [svg] = garment(x, v, false); return h('button', {type: 'button', 'data-nav': 'study', on: {click: () => { M.k = x.name; M.site = 'Flipkart'; }}}, svg, h('span', {class: 'nm'}, short(x) + ', ' + rs(v.price)), h('span', {class: 'am ' + (v.left < 0 ? 'mi-neg' : 'mi-pos')}, sg(v.left))); })));
