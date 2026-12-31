// All figures and words live in the database and arrive only after sign-in. Nothing is built into this code.
import {createClient} from '@supabase/supabase-js';
import {check} from './shape.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_KEY;
const COLS = 'id,section,title,description,basis,fields,key_field,keep,data,pos,version,updated_at', CACHE = 'clothes-dashboard-copy', DRAFT = 'clothes-dashboard-draft';
const NEED = ['s_online', 's_cats', 'm_sell', 'p_range', 'price_points', 'b_price', 'm_fees', 'm_sites', 'ad_brands', 'assumptions', 'plan_inputs', 'fee_sources', 'ship_range', 'corrections', 'budget_split', 'page_words', 'm_words', 'sources', 'page_sources'];
export const sb = createClient(URL_, KEY, {auth: {storageKey: 'clothes-dashboard-login'}});
export const T = new Map(), state = {live: false, saved: null, preview: false};
export const own = () => ['unit', 'own_assumptions', 'own_split', 'own_words'].every((id) => T.has(id));
const listeners = new Set(); export const onChange = (f) => listeners.add(f); const tell = (ids) => listeners.forEach((f) => f(ids));
const offline = (e) => /fetch|network|timeout|abort|paused|50[234]/i.test((e && (e.name + ' ' + e.message + ' ' + e.status + ' ' + e.code)) || '');
export const plainError = (e) => offline(e) ? 'Could not reach the database. Check your connection. If this stays, the free database may be asleep: open it in Supabase and press Restore.' : /invalid login/i.test(e.message) ? 'That email and password do not match.' : e.message;

/* Takes in tables one by one. A broken one is skipped and the last good copy stays. */
function take(rows) { const changed = [];
  for (const d of rows) { if (!Array.isArray(d.data) || !Array.isArray(d.fields) || check(d, d.data).length) { console.error('Skipped a table with missing or wrong figures:', d.id); continue; } const old = T.get(d.id); if (!old || old.version !== d.version || old.updated_at !== d.updated_at) changed.push(d.id); T.set(d.id, d); }
  return changed; }
const ask = async (q) => { const {data, error, status} = await q; if (error) throw Object.assign(new Error(error.message), {code: error.code, status}); return data; };
const remember = () => { try { localStorage.setItem(CACHE, JSON.stringify({saved_at: state.saved, datasets: [...T.values()]})); } catch { /* full or private window: fine */ } };
async function all() { const rows = await ask(sb.from('datasets').select(COLS).lt('pos', 100)); if (!rows.length) throw new Error('This login cannot see the dashboard yet, or the figures are not loaded.'); const ids = take(rows), gone = NEED.filter((id) => !T.has(id)); if (gone.length) throw new Error('Some figures are missing: ' + gone.join(', ') + '.'); state.live = true; state.saved = new Date().toISOString(); remember(); return ids; }
let busy = false;
export async function pull() { if (busy || state.preview) return; busy = true; const was = state.live; let ids = [];
  try { if (!state.live) ids = await all(); else { const heads = await ask(sb.from('datasets').select('id,version,updated_at').lt('pos', 100)), want = heads.filter((x) => { const o = T.get(x.id); return !o || o.version !== x.version || o.updated_at !== x.updated_at; }).map((x) => x.id); state.saved = new Date().toISOString(); if (want.length) { ids = take(await ask(sb.from('datasets').select(COLS).in('id', want))); remember(); } }
  } catch (e) { state.live = false; console.warn(e.message); }
  busy = false; if (ids.length || was !== state.live) tell(ids); }

export async function signedIn() { const {data, error} = await sb.auth.getSession(); return !!data.session || (offline(error) && !!localStorage.getItem(CACHE)); }
export async function signOut() { try { localStorage.removeItem(CACHE); localStorage.removeItem(DRAFT); } catch { /* nothing kept */ } await sb.auth.signOut({scope: 'local'}); }

/* Draws the live figures, or this browser's last copy if the database cannot be reached. */
export async function start() {
  try { await all(); } catch (e) { let c = null; try { c = JSON.parse(localStorage.getItem(CACHE)); } catch { /* none */ } if (!offline(e) || !c) throw e; take(c.datasets); state.saved = c.saved_at; if (NEED.some((id) => !T.has(id))) throw e; }
  if (new URLSearchParams(location.search).has('preview')) { try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d && T.has(d.id)) { T.set(d.id, {...T.get(d.id), data: d.data}); state.preview = true; return; } } catch { /* no draft */ } }
  let timer, soon; const every = () => { clearTimeout(timer); timer = setTimeout(async () => { if (!document.hidden) await pull(); every(); }, 60000); }; every();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); window.addEventListener('online', pull);
  sb.channel('dashboard').on('broadcast', {event: 'changed'}, () => { clearTimeout(soon); soon = setTimeout(pull, 250 + Math.random() * 500); }).subscribe();
}
