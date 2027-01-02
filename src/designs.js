// Products page: the cloth, colours and designs for each product. Everything written here is in the database; only the drawings are code.
import {h, draw, redo} from './app.js';
import {SHAPE, s} from './home.js';
const KINDS = [['crew', 'Crew neck'], ['polo', 'Polo'], ['zip', 'Zip-neck']], WHEN = {first: 'Make first', next: 'Next', later: 'Later'}, D = {product: 'crew', colour: {}};
const YOKE = 'M0 0H200V96L154 66Q100 84 46 66L0 96Z';
/* What each design adds on top of the plain garment. a is the main colour, b the second one. */
const ADD = {
  shoulder: (b) => [s('path', {d: YOKE, fill: b})],
  texture: (b) => Array.from({length: 19}, (_, r) => s('path', {d: 'M0 ' + (18 + r * 11) + 'H200', stroke: b, 'stroke-width': 3, 'stroke-dasharray': '3 8', 'stroke-dashoffset': r % 2 ? 5.5 : 0, 'stroke-linecap': 'round', opacity: .55})),
  print: (b) => [0, 1, 2, 3].map((k) => s('path', {d: 'M' + (116 + k * 9) + ' 204L' + (122 + k * 9) + ' ' + (182 - k * 5), stroke: b, 'stroke-width': 4, 'stroke-linecap': 'round'})),
  tip: (b) => [s('path', {d: 'M66 10L82 42L100 26L118 42L134 10', fill: 'none', stroke: b, 'stroke-width': 5}), s('path', {d: 'M8 56L33 89M192 56L167 89', stroke: b, 'stroke-width': 5})],
  zip: (b) => [s('path', {d: 'M100 14V82', stroke: b, 'stroke-width': 4}), s('path', {d: 'M100 24V36', stroke: b, 'stroke-width': 7, 'stroke-linecap': 'round'})],
  pocket: (b) => [s('path', {d: 'M50 44L66 92M150 44L134 92', stroke: b, 'stroke-width': 3, 'stroke-linecap': 'round'})],
  side: (b) => [s('path', {d: 'M59 25L52 72L45 219M141 25L148 72L155 219', fill: 'none', stroke: b, 'stroke-width': 5})]
};
let made = 0;
function picture(x, c) { const id = 'ds' + ++made, [edge, seam] = SHAPE[x.product];
  return s('svg', {viewBox: '-4 2 208 228', role: 'img', 'aria-label': x.name + ' in ' + c.name.toLowerCase()}, s('defs', {}, s('clipPath', {id}, s('path', {d: edge}))), s('path', {d: edge, fill: c.hex}), s('g', {'clip-path': 'url(#' + id + ')'}, ...ADD[x.draw](c.second), ...(x.product === 'zip' && x.draw !== 'zip' ? ADD.zip(x.draw === 'shoulder' ? c.hex : c.second) : [])), s('path', {d: seam, class: 'sm1'}), s('path', {d: edge, class: 'ed'})); }
const dot = (x) => h('i', {style: 'background:linear-gradient(135deg,' + x.hex + ' 62%,' + x.second + ' 62%)'});
const again = (key) => { redo('scLook'); document.querySelector('[data-ds="' + key + '"]')?.focus({preventScroll: true}); };
draw('scLook', ['mk_colour', 'mk_design', 'rv_cloth_ask'], (el, colours, designs, cloth) => { const mine = (x) => x.product === D.product, C = colours.filter(mine), now = C.find((x) => x.name === D.colour[D.product]) || C[0], a = cloth.find(mine);
  return [h('div', {class: 'mi-seg', role: 'group', 'aria-label': 'Product'}, KINDS.map(([k, n]) => h('button', {type: 'button', 'data-ds': k, 'aria-pressed': k === D.product ? 'true' : 'false', on: {click: () => { D.product = k; again(k); }}}, n))),
    a ? h('div', {class: 'mi-ask'}, h('h3', {}, 'Cloth'), h('p', {class: 'mi-big'}, a.first), h('p', {class: 'sm'}, 'Second choice: ' + a.second + '. GSM is the weight of the cloth. ' + a.guess)) : null,
    h('h3', {class: 'mi-gh'}, 'Designs'), h('div', {class: 'mi-sw', role: 'group', 'aria-label': 'Colour'}, C.map((x) => h('button', {type: 'button', 'data-ds': x.name, 'aria-pressed': x === now ? 'true' : 'false', on: {click: () => { D.colour[D.product] = x.name; again(x.name); }}}, dot(x), x.name))),
    h('div', {class: 'mi-ds'}, designs.filter(mine).map((x) => h('section', {'data-w': x.when}, picture(x, now), h('div', {}, h('span', {class: 'mi-pill', 'data-m': x.when === 'first' ? 'good' : 'off'}, WHEN[x.when]), h('h4', {}, x.name), h('p', {}, x.what), h('p', {class: 'sm'}, x.why))))),
    h('h3', {class: 'mi-gh'}, 'Colours'), h('div', {class: 'mi-co'}, C.map((x) => h('div', {}, dot(x), h('span', {}, h('b', {}, x.name + (x.kind === 'test' ? ' (test colour)' : '')), h('span', {class: 'sm'}, x.why)))))]; });
