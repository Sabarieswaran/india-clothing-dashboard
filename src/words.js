// Headings and notes. **bold** and [[word|Term]] are the only marks allowed, and nothing is ever read as HTML.
export function build(text) {
  const out = []; let last = 0; text = text.replace(/(T|[Qq]uick)-(?=shirt|dry)/g, '$1\u2011');
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[\[([^\]|]+)\|([^\]|]+)\]\]/g)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) { const b = document.createElement('b'); b.textContent = m[1]; out.push(b); }
    else { const b = document.createElement('button'); b.type = 'button'; b.className = 'mi-term'; b.dataset.words = m[3]; b.textContent = m[2]; out.push(b); }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
export function apply(rows) {
  const by = new Map(rows.map((r) => [r.key, r.text || '']));
  document.querySelectorAll('[data-t]').forEach((e) => { const t = by.get(e.dataset.t); if (t == null || e.dataset.now === t) return; e.dataset.now = t; e.replaceChildren(...build(t)); e.hidden = !t.trim(); });
}
