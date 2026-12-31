import {createClient} from '@supabase/supabase-js';
import {check, choice} from './shape.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_KEY, app = document.getElementById('app'), HOME = location.pathname.replace(/admin\/?(index\.html)?$/, '');
const KIND = {disclosed: 'Verified', industry: 'Industry estimate', derived: 'Our calculation', assumption: 'Assumption', projection: 'Projection', own: 'Your own figures', mixed: 'Mixed. See each row'};
const DRAFT = 'clothes-dashboard-draft', copy = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const when = (s) => new Date(s).toLocaleString('en-IN', {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'});
let uid = 0;
function h(tag, a, ...kids) { const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(3).filter((x) => x != null && x !== false)); return e; }
const btn = (t, f, c = 'btn', o = {}) => h('button', {type: 'button', class: c, on: {click: f}, ...o}, t);
const S = {list: [], id: null, rows: null, found: '', say: null, open: new Set(), extra: false, tried: false};
const cur = () => S.list.find((d) => d.id === S.id), dirty = () => S.rows && !same(S.rows, cur().data);
const sb = URL_ && KEY ? createClient(URL_, KEY, {auth: {storageKey: 'clothes-dashboard-login'}}) : null;
const plain = (e) => { const m = e && e.message || String(e); return /fetch|network/i.test(m) ? 'Could not reach the database. Check your connection, then try again.' : /invalid login/i.test(m) ? 'That email and password do not match.' : /JWT|expired/i.test(m) ? 'Your sign-in ended. Sign in again.' : m; };

/* ---------- sign in ---------- */
function field(label, attrs) { const id = 'f' + ++uid; return h('div', {}, h('label', {class: 'lab', for: id}, label), h('input', {id, ...attrs})); }
function signIn(msg, kind = 'bad') {
  const email = field('Email', {type: 'email', autocomplete: 'username', required: true}), pass = field('Password', {type: 'password', autocomplete: 'current-password', required: true}), out = h('div', {role: 'alert'}, msg ? h('p', {class: 'say ' + kind}, msg) : null), go = h('button', {class: 'btn main'}, 'Sign in');
  const tell = (t, k) => out.replaceChildren(h('p', {class: 'say ' + k}, t));
  app.replaceChildren(h('main', {class: 'sign'}, h('h1', {}, 'Edit the dashboard'), out, h('form', {on: {submit: async (e) => { e.preventDefault(); go.disabled = true; const {error} = await sb.auth.signInWithPassword({email: email.lastChild.value.trim(), password: pass.lastChild.value}); go.disabled = false; if (error) tell(plain(error), 'bad'); else open(); }}}, email, pass, go),
    btn('Forgot your password?', async () => { const m = email.lastChild.value.trim(); if (!m) return tell('Type your email first, then press this again.', 'bad'); const {error} = await sb.auth.resetPasswordForEmail(m, {redirectTo: location.origin + HOME + 'admin/'}); tell(error ? plain(error) : 'If that email has an account, a link is on its way.', error ? 'bad' : 'good'); }, 'lnk'), h('p', {}, h('a', {href: HOME}, 'Back to the dashboard'))));
}
function newPass() { const p = field('New password, 12 letters or more', {type: 'password', autocomplete: 'new-password', minlength: 12, required: true}), out = h('div', {role: 'alert'});
  app.replaceChildren(h('main', {class: 'sign'}, h('h1', {}, 'Choose a new password'), out, h('form', {on: {submit: async (e) => { e.preventDefault(); const {error} = await sb.auth.updateUser({password: p.lastChild.value}); if (error) out.replaceChildren(h('p', {class: 'say bad'}, plain(error))); else { history.replaceState(null, '', location.pathname); open(); } }}}, p, h('button', {class: 'btn main'}, 'Save password')))); }

/* ---------- load ---------- */
async function open() {
  const {data: {user}} = await sb.auth.getUser(); if (!user) return signIn();
  const me = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (me.error) return signIn(plain(me.error)); if (!me.data) { app.replaceChildren(h('main', {class: 'sign'}, h('h1', {}, 'This login can only look'), h('p', {}, 'It cannot edit figures.'), h('p', {}, h('a', {href: HOME}, 'Back to the dashboard')), btn('Sign in as someone else', async () => { await sb.auth.signOut({scope: 'local'}); signIn(); }, 'lnk'))); return; }
  S.email = user.email; if (await load()) { const w = decodeURIComponent(location.hash.slice(1)); pick(S.list.some((d) => d.id === w) ? w : S.list[0] && S.list[0].id, true); }
}
async function load() { const {data, error} = await sb.from('datasets').select('*').order('pos'); if (error) { signIn(plain(error)); return false; } S.list = data; return true; }
function pick(id, force) { if (!force && dirty() && !confirm('Leave without saving? Your changes to “' + cur().title + '” will be lost.')) return draw(); S.id = id; S.rows = id ? copy(cur().data) : null; S.open.clear(); S.found = ''; S.tried = false; if (!force) S.say = null; if (id) history.replaceState(null, '', '#' + id); draw(); window.scrollTo(0, 0); }

/* ---------- inputs ---------- */
const parse = (f, t) => { if (t.trim() === '') return f.required && f.type === 'text' ? '' : null; if (f.type === 'number') { const n = Number(t.replace(/[,₹\s]/g, '')); return Number.isFinite(n) ? n : t; } if (f.type === 'list') { try { return JSON.parse(t); } catch { return t; } } return t; };
const show = (f, v) => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
function input(f, r, i, errs, label) {
  const e = errs.find((x) => x.row === i && x.key === f.key), id = 'f' + ++uid, base = {id, 'aria-label': label ? null : f.label, 'aria-invalid': e ? 'true' : null, 'aria-describedby': e ? id + 'e' : null, readonly: f.fixed};
  const set = (v) => { r[f.key] = v; if (f.key === cur().key_field) {/* names are checked on save */} mark(); }; let el;
  if (f.choices) { const L = f.choices.map(choice), v = r[f.key]; el = h('select', {...base, on: {change: (q) => set(q.target.value === '' ? null : L[+q.target.value].value)}}, L.some((c) => c.value === v) ? null : h('option', {value: ''}, 'Choose'), L.map((c, n) => h('option', {value: String(n), selected: c.value === v}, KIND[c.value] && f.key === 'basis' ? KIND[c.value] : c.label))); }
  else if (f.long) el = h('textarea', {...base, rows: Math.min(6, Math.max(1, Math.ceil(show(f, r[f.key]).length / 70))), on: {input: (q) => set(parse(f, q.target.value))}}, show(f, r[f.key]));
  else el = h('input', {...base, value: show(f, r[f.key]), inputmode: f.type === 'number' ? 'decimal' : null, on: {input: (q) => set(parse(f, q.target.value))}});
  return [label ? h('label', {class: 'lab', for: id}, f.label + (f.required || f.fixed ? '' : ' (can be empty)')) : null, el, e ? h('span', {class: 'err', id: id + 'e'}, e.text) : null];
}
const blank = (d) => Object.fromEntries(d.fields.map((f) => [f.key, f.required && f.choices ? choice(f.choices[0]).value : null]));
const move = (i, by) => { const [r] = S.rows.splice(i, 1); S.rows.splice(i + by, 0, r); S.open.clear(); draw(); };
const acts = (d, i, name) => { const r = S.rows[i], locked = d.keep.includes(r[d.key_field]); return [i > 0 ? btn('Up', () => move(i, -1), 'lnk', {'aria-label': 'Move ' + name + ' up'}) : null, ' ', i < S.rows.length - 1 ? btn('Down', () => move(i, 1), 'lnk', {'aria-label': 'Move ' + name + ' down'}) : null, ' ', locked ? h('span', {class: 'sm'}, 'Needed by the page') : btn('Remove', () => { S.rows.splice(i, 1); S.open.clear(); draw(); }, 'lnk red', {'aria-label': 'Remove ' + name})]; };

/* ---------- the editor ---------- */
function body(d, errs) {
  const q = S.found.toLowerCase(), hit = (r) => !q || JSON.stringify(Object.values(r)).toLowerCase().includes(q), rows = S.rows.map((r, i) => [r, i]).filter(([r]) => hit(r)), F = d.fields.filter((f) => S.extra || !f.extra);
  const groups = (k) => { const m = new Map(); rows.forEach((x) => m.set(x[0][k], [...(m.get(x[0][k]) || []), x])); return [...m]; }, fd = (k) => d.fields.find((f) => f.key === k);
  if (['assumptions', 'own_assumptions'].includes(d.id)) return groups('group').map(([g, L]) => h('section', {class: 'g'}, h('h2', {}, g), L.map(([r, i]) => h('div', {class: 'set'}, h('div', {}, h('b', {}, r.name), h('p', {class: 'sm'}, r.note)), h('div', {}, h('div', {class: 'in'}, inputNamed(fd('value'), r, i, errs, r.name), h('span', {class: 'sm'}, r.unit))), h('div', {}, inputNamed(fd('basis'), r, i, errs, 'Kind of number for ' + r.name))))));
  if (['page_words', 'own_words'].includes(d.id)) return [h('p', {class: 'sm', style: 'margin-bottom:14px'}, 'Put ** on both sides of words to make them bold. [[word|Term]] links a word to its meaning. Sentences do not change by themselves when you change a number, so check any that mention one.'), ...groups('tab').map(([g, L]) => h('section', {class: 'g'}, h('h2', {}, g), L.map(([r, i]) => h('div', {class: 'word'}, h('span', {class: 'sm'}, r.kind), h('div', {}, inputNamed(fd('text'), r, i, errs, r.kind + ' on the ' + r.tab + ' tab'))))))];
  if (F.length <= 6 && !F.some((f) => f.long)) return h('div', {class: 'scroll'}, h('table', {}, h('thead', {}, h('tr', {}, F.map((f) => h('th', {}, f.label)), h('th', {}, ''))), h('tbody', {}, rows.map(([r, i]) => h('tr', {}, F.map((f) => h('td', {class: f.type === 'number' && !f.choices ? 'num' : f.choices ? '' : 'wide'}, input(f, r, i, errs))), h('td', {class: 'act'}, acts(d, i, 'row ' + (i + 1))))))));
  const nameK = d.key_field === 'id' && fd('publisher') ? 'publisher' : (['name', 'term', 'product', 'title', 'label'].find(fd) || d.fields[0].key), hint = (r) => [r.seg && choice(r.seg).label, r.year, r.best != null && typeof r.best === 'number' ? '₹' + r.best : null, r.pct != null && d.id === 'ad_brands' ? r.pct + '%' : null, d.id === 'sources' ? r.title : null].filter(Boolean).join(', ').slice(0, 90);
  const L = rows.slice(0, 400); return [L.map(([r, i]) => { const bad = errs.some((e) => e.row === i), el = h('details', {class: 'card' + (bad ? ' bad' : ''), open: S.open.has(r) || bad}, h('summary', {}, h('b', {}, show({}, r[nameK]) || 'New row'), h('span', {class: 'sm'}, bad ? 'Needs fixing' : hint(r)))); const fill = () => { if (el.children.length < 2) el.append(h('div', {class: 'grid'}, F.map((f) => h('div', {class: f.long || f.type === 'list' ? 'full' : ''}, input(f, r, i, errs, true))), h('div', {class: 'full'}, acts(d, i, show({}, r[nameK]))))); };
    if (el.open) fill(); el.addEventListener('toggle', () => { if (el.open) { S.open.add(r); fill(); } else S.open.delete(r); }); return el; }), rows.length > L.length ? h('p', {class: 'sm'}, 'Showing 400 of ' + rows.length + '. Search to find the rest.') : null];
}
const inputNamed = (f, r, i, errs, name) => { const x = input(f, r, i, errs).filter(Boolean); x[0].setAttribute('aria-label', name); return x; };
const FEEDS = ['own_assumptions', 's_online', 's_cats', 'p_range', 'unit', 'm_fees', 'assumptions', 'ad_brands', 'b_price', 'price_points'];

function draw() {
  const d = cur(), sections = [...new Set(S.list.map((x) => x.section))];
  if (!d) { app.replaceChildren(top(), h('main', {class: 'sign'}, S.say ? h('p', {class: 'say ' + S.say[0], role: 'status'}, S.say[1]) : null, h('h1', {}, 'The database is empty'), h('p', {}, 'Choose the file starting-data.json to load the research. You only do this once.'), btn('Choose the file', () => document.querySelector('input[type=file]').click(), 'btn main'))); return; }
  const errs = S.tried ? check(d, S.rows) : [], loose = errs.filter((e) => e.key == null);
  const find = h('input', {type: 'search', placeholder: 'Search this table', 'aria-label': 'Search this table', value: S.found, on: {input: (e) => { S.found = e.target.value; const b = document.getElementById('rows'); b.replaceChildren(...[body(d, errs)].flat(3).filter(Boolean)); }}});
  const free = !['assumptions', 'page_words', 'own_assumptions', 'own_words'].includes(d.id);
  app.replaceChildren(top(), h('div', {class: 'pick'}, h('label', {class: 'lab', for: 'pick'}, 'What to edit'), h('select', {id: 'pick', on: {change: (e) => pick(e.target.value)}}, sections.map((s) => h('optgroup', {label: s}, S.list.filter((x) => x.section === s).map((x) => h('option', {value: x.id, selected: x.id === d.id}, x.title)))))),
    h('div', {class: 'wrap'}, h('nav', {class: 'side', 'aria-label': 'What to edit'}, sections.map((s) => [h('h2', {}, s), ...S.list.filter((x) => x.section === s).map((x) => btn(x.title, () => pick(x.id), '', {'aria-current': x.id === d.id ? 'page' : null}))])),
      h('main', {}, S.say ? h('div', {class: 'say ' + S.say[0], role: 'status'}, S.say[1]) : null, loose.length ? h('div', {class: 'say bad', role: 'alert'}, loose.map((e) => h('p', {}, e.text))) : null,
        h('header', {class: 'head'}, h('h1', {}, d.title), h('p', {}, d.description), h('p', {class: 'sm'}, h('span', {class: 'tag'}, KIND[d.basis]), ' ', d.is_public ? 'Every viewer login can see this. ' : 'Only you can see this. ', 'Last saved ' + when(d.updated_at) + '.')),
        h('div', {class: 'tools'}, S.rows.length > 8 ? find : null, free ? btn('Add a row', () => { const r = blank(d); S.rows.unshift(r); S.open.add(r); S.found = ''; draw(); }) : null, btn('Earlier copies', history_, 'lnk'), d.fields.some((f) => f.extra) ? btn(S.extra ? 'Hide fields the page does not show' : 'Show fields the page does not show', () => { S.extra = !S.extra; draw(); }, 'lnk') : null),
        h('div', {id: 'rows'}, body(d, errs)))), h('div', {class: 'bar', id: 'bar', hidden: true}));
  mark();
}
const top = () => { const file = h('input', {type: 'file', accept: '.json,application/json', hidden: true, on: {change: async (e) => { const f = e.target.files[0]; if (!f) return; try { await bring(JSON.parse(await f.text())); } catch (x) { S.say = ['bad', 'That file could not be read. ' + plain(x)]; draw(); } }}});
  return h('header', {class: 'top'}, h('b', {}, 'Edit the dashboard'), h('a', {href: HOME, target: '_blank'}, 'See the page'), btn('Download a backup', backup, 'lnk'), btn('Add from a backup', () => file.click(), 'lnk'), file, btn('Sign out', async () => { if (dirty() && !confirm('Sign out without saving?')) return; S.rows = null; localStorage.removeItem('clothes-dashboard-copy'); await sb.auth.signOut({scope: 'local'}); signIn('You are signed out.', 'good'); }, 'lnk')); };
function mark() { const b = document.getElementById('bar'); if (!b) return; const on = dirty(); if (b.hidden === !on && b.childNodes.length) return; b.hidden = !on; if (on) b.replaceChildren(h('p', {}, 'You have changes that are not saved.'), btn('Discard', () => pick(S.id, true)), cur().pos < 100 ? btn('Preview', preview) : null, btn('Save', save, 'btn main')); }
function preview() { S.tried = true; if (check(cur(), S.rows).length) return fail(); localStorage.setItem(DRAFT, JSON.stringify({id: S.id, data: S.rows})); window.open(HOME + '?preview=1', 'preview'); }
const fail = () => { S.say = ['bad', 'Fix the fields marked in red, then save again.']; S.found = ''; draw(); (document.querySelector('[aria-invalid=true]') || document.querySelector('.say')).scrollIntoView({block: 'center'}); };

async function save() {
  const d = cur(); S.tried = true; if (check(d, S.rows).length) return fail();
  const b = document.querySelector('#bar .main'); b.disabled = true; b.textContent = 'Saving…';
  const {data, error} = await sb.from('datasets').update({data: S.rows}).eq('id', d.id).eq('version', d.version).select('*');
  if (error || !data.length) { S.say = ['bad', error ? 'Not saved. ' + plain(error) : 'Not saved. This table was changed somewhere else after you opened it. Copy your change, press Discard, reload this page and try again.']; draw(); window.scrollTo(0, 0); return; }
  S.list = S.list.map((x) => x.id === d.id ? data[0] : x); S.rows = copy(data[0].data); S.tried = false; localStorage.removeItem(DRAFT);
  const nums = d.id !== 'page_words' && FEEDS.includes(d.id); S.say = ['good', ['Saved.' + (d.pos < 100 ? ' Open pages update in a few seconds.' : ''), nums ? [' Some sentences quote numbers. ', btn('Check the words on the page', () => { S.say = null; pick('page_words', true); }, 'lnk')] : null]]; draw(); window.scrollTo(0, 0);
}
async function history_() {
  const d = cur(), {data, error} = await sb.from('dataset_versions').select('id,version,saved_at,data').eq('dataset_id', d.id).order('version', {ascending: false}).limit(50), dlg = h('dialog', {'aria-label': 'Earlier copies'});
  const L = error ? [h('p', {class: 'say bad'}, plain(error))] : data.length ? data.map((v) => h('div', {class: 'row'}, h('div', {}, h('b', {}, when(v.saved_at)), h('p', {class: 'sm'}, v.data.length + ' rows')), btn('Put this back', () => { dlg.close(); S.rows = copy(v.data); S.open.clear(); S.say = ['good', 'The copy from ' + when(v.saved_at) + ' is loaded below. Press Save to use it.']; draw(); }))) : [h('p', {}, 'No earlier copies yet. One is kept each time you save.')];
  dlg.append(h('h2', {}, 'Earlier copies of “' + d.title + '”'), ...L, h('div', {class: 'end'}, btn('Close', () => dlg.close()))); dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
}
function backup() { const a = h('a', {href: URL.createObjectURL(new Blob([JSON.stringify({saved_at: new Date().toISOString(), datasets: S.list.map(({updated_by, ...x}) => x)})], {type: 'application/json'})), download: 'dashboard-backup-' + new Date().toISOString().slice(0, 10) + '.json'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* Adds tables that are not in the database yet. It never overwrites one that is. */
async function bring(file) {
  if (!file || !Array.isArray(file.datasets)) throw new Error('It is not a dashboard backup.');
  const have = new Set(S.list.map((d) => d.id)), add = file.datasets.filter((d) => d && !have.has(d.id)).map((d) => ({id: d.id, section: d.section, title: d.title, description: d.description, basis: d.basis, fields: d.fields, key_field: d.key_field, keep: d.keep, data: d.data, is_public: d.is_public === true, pos: d.pos}));
  if (!add.length) { S.say = ['good', 'Every table in that file is already here. Nothing changed.']; return draw(); }
  const {error} = await sb.from('datasets').insert(add); S.say = error ? ['bad', 'Nothing was added. ' + plain(error)] : ['good', add.length + ' tables were added. Tables already here were not touched.'];
  if (await load()) pick(S.id || (S.list[0] && S.list[0].id), true);
}
window.addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });
if (!sb) app.replaceChildren(h('p', {class: 'wait'}, 'The database is not connected yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY.'));
else { const recovering = /type=(recovery|invite)/.test(location.hash) || new URLSearchParams(location.search).has('code'); sb.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') setTimeout(newPass, 0); }); const {data} = await sb.auth.getSession(); if (recovering && data.session) newPass(); else if (data.session) open(); else signIn(); }
