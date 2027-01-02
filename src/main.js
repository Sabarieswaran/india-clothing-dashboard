import {T, state, start, onChange, own, sb, signedIn, signOut, plainError} from './store.js';
import {plain} from './plain.js';
import {apply} from './words.js';
import './slide.js';

/* The small drawing layer the page was written for: draw(name, fn) fills every visible [data-draw=name]. */
const F = {}, seen = (e) => !e.closest('[hidden]'), day = (s) => new Date(s).toLocaleDateString('en-IN', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'});
const one = (e, keep) => { const f = F[e.dataset.draw]; if (!f) return; const open = keep === true ? [...e.querySelectorAll('details')].map((d) => d.open) : []; f(e); if (open.includes(true)) e.querySelectorAll('details').forEach((d, i) => { d.open = !!open[i]; }); };
const run = (n, keep) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((e) => { if (seen(e)) one(e, keep); });
window.dash = {
  own,
  data: (id) => { const d = T.get(id); return d ? {status: 'ok', data: d.data} : {status: 'missing', data: []}; },
  info: (id) => { const d = T.get(id); return d && {title: d.title, basis: d.basis, updated: day(d.updated_at)}; },
  draw: (n, f) => { if (f) F[n] = f; run(n); },
  setLink: (id) => history.replaceState(null, '', id === 'summary' ? location.pathname + location.search : '#' + id)
};
new MutationObserver((L) => { for (const m of L) if (!m.target.hidden && m.target.classList.contains('mi-page')) m.target.querySelectorAll('[data-draw]').forEach((e) => one(e)); }).observe(document.documentElement, {attributes: true, attributeFilter: ['hidden'], subtree: true});

const live = document.getElementById('live'); let t;
function note(text, stay) { clearTimeout(t); live.textContent = text; live.hidden = !text; if (text && !stay) t = setTimeout(() => status(), 5000); }
function status() { if (state.preview) note('Preview of your changes. Nothing is saved yet.', true); else if (!state.live) note('Showing the saved figures from ' + day(state.saved) + '. Live figures will load when the connection is back.', true); else note(''); }

const gate = document.getElementById('gate'), say = document.getElementById('login-say'), wrong = (t) => { say.textContent = t; say.className = t ? 'bad' : ''; };
async function login() { gate.hidden = false; const f = document.getElementById('login'); f.email.focus();
  await new Promise((done) => f.addEventListener('submit', async (e) => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; wrong(''); const {error} = await sb.auth.signInWithPassword({email: f.email.value.trim(), password: f.password.value}); if (error) wrong(plainError(error)); else { try { await start(); f.password.value = ''; done(); } catch (x) { wrong(plainError(x)); await signOut(); } } b.disabled = false; })); }
if (await signedIn()) { try { await start(); } catch (e) { wrong(plainError(e)); await login(); } } else await login();
gate.remove(); document.getElementById('mi-top').hidden = false; document.getElementById('mi-bot').hidden = false; document.getElementById('foot').hidden = false;
document.getElementById('sign-out').addEventListener('click', async () => { await signOut(); location.assign(location.pathname); });
const words = () => apply([...T.get('page_words').data, ...(T.get('own_words') || {data: []}).data]), mine = () => document.querySelectorAll('[data-own]').forEach((e) => { e.hidden = !own(); });
words(); mine();
await import('./engine.js');
const app = await import('./app.js'); await import('./market.js'); await import('./checklist.js'); await import('./rivals.js'); await import('./round.js'); await import('./home.js'); await import('./designs.js'); await import('./search.js');
app.refresh(); status(); document.documentElement.dataset.ready = '1';
onChange((ids) => { if (!ids.length) return status(); words(); mine(); app.refresh(); Object.keys(F).forEach((n) => run(n, true)); if (state.live) note('The figures were just updated.'); });
window.addEventListener('hashchange', () => { const id = location.hash.slice(1) || 'summary'; document.querySelector('.mi-nav [data-nav="' + CSS.escape(id) + '"]')?.click(); });
document.getElementById('for-ai').addEventListener('click', () => { const a = document.createElement('a'), day = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'}); a.href = URL.createObjectURL(new Blob([plain([...T.values()], day)], {type: 'text/markdown'})); a.download = 'india-clothing-figures-' + day + '.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
