// A small stand-in for Supabase, for tests only. The rules are the real ones: every request runs in Postgres as anon or authenticated.
import http from 'node:http'; import pg from 'pg'; import {WebSocketServer} from 'ws'; import {readFileSync, existsSync, statSync} from 'node:fs';
const pool = new pg.Pool({host: process.env.PGHOST, port: +process.env.PGPORT, user: 'postgres', database: 'dash'}), DIST = process.env.DIST || 'dist';
const USERS = {'admin@example.test': ['00000000-0000-0000-0000-0000000000a1', 'admin-test-pass'], 'stranger@example.test': ['00000000-0000-0000-0000-0000000000b2', 'stranger-pass'], 'viewer@example.test': ['00000000-0000-0000-0000-0000000000c3', 'viewer-pass']};
let down = false; const socks = new Set();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), tok = (id, email) => [b64({alg: 'HS256', typ: 'JWT'}), b64({sub: id, email, role: 'authenticated', aud: 'authenticated', exp: Date.now() / 1000 + 3600 | 0}), 'x'].join('.'), who = (q) => { const m = (q.headers.authorization || '').match(/^Bearer ([^.]+)\.([^.]+)\./); try { const c = JSON.parse(Buffer.from(m[2], 'base64url')); return c.sub ? c : null; } catch { return null; } };
const user = (id, email) => ({id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z'});
const ident = (s) => { if (!/^[a-z_]+$/.test(s)) throw new Error('bad name ' + s); return '"' + s + '"'; };
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x'); let body = ''; for await (const c of q) body += c;
  const send = (c, o, h = {}) => { s.writeHead(c, {'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', ...h}); s.end(o == null ? '' : typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)); };
  if (q.method === 'OPTIONS') return send(200, '');
  if (u.pathname === '/__down') { down = u.searchParams.get('v') === '1'; if (down) socks.forEach((w) => w.terminate()); return send(200, {down}); }
  if (down && /^\/(rest|auth)/.test(u.pathname)) return send(503, {message: 'project paused'});
  if (u.pathname === '/auth/v1/token') { const b = JSON.parse(body), x = USERS[b.email]; if (!x || x[1] !== b.password) return send(400, {code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials'}); return send(200, {access_token: tok(x[0], b.email), token_type: 'bearer', expires_in: 3600, expires_at: Date.now() / 1000 + 3600 | 0, refresh_token: 'r', user: user(x[0], b.email)}); }
  if (u.pathname === '/auth/v1/user') { const c = who(q); return c ? send(200, user(c.sub, c.email)) : send(401, {message: 'no user'}); }
  if (u.pathname.startsWith('/auth/')) return send(204, '');
  if (u.pathname.startsWith('/rest/v1/')) {
    const t = ident(u.pathname.slice(9)), c = who(q), db = await pool.connect(), v = [], W = []; let sent = [];
    try {
      const sel = (u.searchParams.get('select') || '*').split(',').map((x) => x === '*' ? '*' : ident(x)).join(','); let tail = '';
      for (const [k, x] of u.searchParams) { if (['select', 'columns'].includes(k)) continue; if (k === 'or') { const m = x.match(/^\(is_public\.eq\.true,id\.in\.\(([^)]*)\)\)$/); v.push(m[1].split(',')); W.push('(is_public or id = any($' + v.length + '))'); } else if (k === 'order') { const [a, d] = x.split('.'); tail = ' order by ' + ident(a) + (d === 'desc' ? ' desc' : '') + tail; } else if (k === 'limit') tail += ' limit ' + +x; else if (x.startsWith('eq.')) { v.push(x.slice(3)); W.push(ident(k) + '::text = $' + v.length); } else if (x.startsWith('in.(')) { v.push(x.slice(4, -1).split(',')); W.push(ident(k) + '::text = any($' + v.length + ')'); } else if (x.startsWith('lt.')) { v.push(+x.slice(3)); W.push(ident(k) + ' < $' + v.length); } else throw new Error('unsupported ' + k); }
      const where = W.length ? ' where ' + W.join(' and ') : '';
      await db.query('begin'); const n0 = (await db.query('select count(*)::int n from realtime.sent')).rows[0].n; await db.query("select set_config('request.jwt.claim.sub', $1, true)", [c ? c.sub : '']); await db.query('set local role ' + (c ? 'authenticated' : 'anon')); let r;
      if (q.method === 'GET') r = await db.query('select ' + sel + ' from public.' + t + where + tail, v);
      if (q.method === 'PATCH') { const b = JSON.parse(body), set = Object.keys(b).map((k) => { v.push(JSON.stringify(b[k])); return ident(k) + ' = (select ' + ident(k) + ' from jsonb_populate_record(null::public.' + t + ', jsonb_build_object(\'' + k + '\', $' + v.length + '::jsonb)))'; }); r = await db.query('update public.' + t + ' set ' + set + where + ' returning ' + sel, v); }
      if (q.method === 'POST') { const b = [JSON.parse(body)].flat(), K = Object.keys(b[0]).map(ident).join(','); r = await db.query('insert into public.' + t + ' (' + K + ') select ' + K + ' from jsonb_populate_recordset(null::public.' + t + ', $1::jsonb)', [JSON.stringify(b)]); }
      if (q.method === 'DELETE') r = await db.query('delete from public.' + t + where, v);
      await db.query('reset role'); sent = (await db.query('select payload, event, topic from realtime.sent offset $1', [n0])).rows; await db.query('commit');
      if (/pgrst\.object/.test(q.headers.accept || '')) return r.rows.length ? send(200, r.rows[0]) : send(406, {code: 'PGRST116', details: 'The result contains 0 rows', message: 'none'});
      send(q.method === 'POST' ? 201 : 200, q.method === 'POST' ? '' : r.rows);
      if (process.env.SIGNAL !== '0') for (const m of sent) for (const w of socks) w.send(JSON.stringify(w.v2 ? [null, null, 'realtime:' + m.topic, 'broadcast', {type: 'broadcast', event: m.event, payload: m.payload}] : {topic: 'realtime:' + m.topic, event: 'broadcast', ref: null, payload: {type: 'broadcast', event: m.event, payload: m.payload}}));
    } catch (e) { await db.query('rollback'); if (!s.headersSent) send(e.code === '42501' ? 403 : 400, {code: e.code, message: e.message}); } finally { db.release(); }
    return;
  }
  if (!u.pathname.startsWith('/site/')) return send(404, 'no'); if (u.pathname === '/site/admin') return send(301, '', {location: '/site/admin/'}); const w = u.pathname.slice(5); let f = DIST + (w.endsWith('/') ? w + 'index.html' : w); if (!existsSync(f) || statSync(f).isDirectory()) return send(404, 'no');
  send(200, readFileSync(f), {'content-type': {html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', md: 'text/markdown', woff2: 'font/woff2'}[f.split('.').pop()] || 'text/plain'});
}).listen(5555).on('upgrade', (q, s, h) => { if (down) return s.destroy(); new WebSocketServer({noServer: true}).handleUpgrade(q, s, h, (w) => { w.v2 = /vsn=2/.test(q.url); socks.add(w); w.on('close', () => socks.delete(w)); w.on('message', (m) => { let x; try { x = JSON.parse(m); } catch { return; } const [jr, ref, topic, ev] = Array.isArray(x) ? x : [x.join_ref, x.ref, x.topic, x.event]; const p = {status: 'ok', response: ev === 'phx_join' ? {postgres_changes: []} : {}}; w.send(JSON.stringify(Array.isArray(x) ? [jr, ref, topic, 'phx_reply', p] : {topic, event: 'phx_reply', ref, payload: p})); }); }); });
