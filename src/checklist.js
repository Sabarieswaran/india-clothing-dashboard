// Study checklist: the 12 studies, and study 1 with the four marketplaces side by side. The words and rules are in the database.
import {h, draw, redo, pill} from './app.js';
import {USE, FEE, SURE, link} from './market.js';
const FOUR = ['Flipkart', 'Amazon', 'Myntra', 'AJIO'], ST = {Done: 'good', Started: 'mid', 'Waiting for you': 'mid', 'Not started': 'off'}, C = {site: 'Flipkart'};
const over = (x) => x.research === 'Done' && x.check === 'Done';
draw('ckCount', ['studies'], (el, r) => { const n = r.filter(over).length, now = r.find((x) => !over(x)); return [h('b', {}, n + ' of ' + r.length + ' finished'), now ? h('span', {}, 'Now: study ' + now.n + ', ' + now.name) : null, h('i', {class: 'bar', 'aria-hidden': 'true'}, r.map((x) => h('i', {class: over(x) ? 'full' : x === now ? 'now' : null})))]; });
draw('ckList', ['studies'], (el, r) => { const now = r.find((x) => !over(x)); return h('div', {class: 'mi-ck'}, r.map((x) => h('details', {class: 'mi-pd', open: x === now}, h('summary', {}, h('b', {class: 'no'}, x.n), h('span', {class: 'nm'}, h('b', {}, x.name), h('span', {class: 'sm'}, x.ask)), h('span', {class: 'two'}, over(x) ? pill('good', 'Finished') : x === now ? pill('mid', 'Now') : null)),
  h('dl', {}, h('div', {}, h('dt', {}, 'Research ', pill(ST[x.research], x.research)), h('dd', {}, x.ours)), h('div', {}, h('dt', {}, 'Your check ', pill(ST[x.check], x.check)), h('dd', {}, x.yours)))))); });
draw('ckSites', ['site_rules', 'm_fees', 'fee_sources', 'sources'], (el, r, f, fs, src) => {
  const cell = (site, text, sure, source, date) => h('div', {'data-site': site, class: site === C.site ? 'on' : null}, h('b', {class: 'who'}, site), h('p', {}, text), h('p', {class: 'sm'}, pill(SURE[sure], sure), ' ', source ? link(src, source) : 'No source found', date ? ', ' + date : null));
  const fees = ['comm', 'ship', 'ret', 'fix', 'coll'].map((k) => [FEE[k], FOUR.map((s) => { const F = f.find((x) => x.name === s), q = fs.find((x) => x.site === s && x.fee === k); return cell(s, USE[k](F), q.sure, q.source, q.date); })]);
  const topics = [...new Set(r.map((x) => x.topic))].map((t) => [t, FOUR.map((s) => { const q = r.find((x) => x.topic === t && x.site === s); return q ? cell(s, q.text, q.sure, q.source, q.date) : cell(s, 'No Data', 'Not published'); })]);
  return [h('div', {class: 'mi-seg', role: 'group', 'aria-label': 'Marketplace'}, FOUR.map((s) => h('button', {type: 'button', 'data-cs': s, 'aria-pressed': s === C.site ? 'true' : 'false', on: {click: () => { C.site = s; redo('ckSites'); document.querySelector('[data-cs="' + s + '"]')?.focus({preventScroll: true}); }}}, s))),
    h('div', {class: 'mi-by4'}, [...fees, ...topics].map(([t, cells]) => h('section', {}, h('h4', {}, t), h('div', {class: 'g'}, cells))))]; });
