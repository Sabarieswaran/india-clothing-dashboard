// The same checks as the database, so mistakes show before saving. The database has the last word.
const empty = (v) => v == null || (typeof v === 'string' && !v.trim());
export const choice = (c) => c && typeof c === 'object' ? c : {value: c, label: String(c)[0].toUpperCase() + String(c).slice(1)};
export function check(d, rows) {
  const out = [], seen = new Set(), bad = (i, key, text) => out.push({row: i, key, text});
  if (!Array.isArray(rows)) return [{row: 0, key: null, text: 'This table is not a list.'}];
  rows.forEach((r, i) => {
    for (const f of d.fields) {
      const v = r[f.key];
      if (empty(v)) { if (f.required) bad(i, f.key, 'Fill this in.'); continue; }
      if (f.type === 'number') {
        const lo = Math.max(f.min ?? -Infinity, f.key === 'value' ? r.min ?? -Infinity : -Infinity), hi = Math.min(f.max ?? Infinity, f.key === 'value' ? r.max ?? Infinity : Infinity);
        if (typeof v !== 'number' || !Number.isFinite(v)) bad(i, f.key, 'This must be a number.');
        else if (v < lo || v > hi) bad(i, f.key, 'Use a number ' + (hi === Infinity ? 'from ' + lo + ' up.' : lo === -Infinity ? 'up to ' + hi + '.' : 'from ' + lo + ' to ' + hi.toLocaleString('en-IN') + '.'));
      }
      if (f.type === 'text' && typeof v !== 'string') bad(i, f.key, 'This must be words.');
      if (f.type === 'list' && d.key_field && !Array.isArray(v)) bad(i, f.key, 'This must be a list, like [[250, 16], [500, 23]].');
      if (f.choices && !f.choices.some((c) => choice(c).value === v)) bad(i, f.key, 'Pick one from the list.');
      if (f.url && !/^https?:\/\/\S+$/.test(v)) bad(i, f.key, 'Start the link with http:// or https://');
    }
    if (d.key_field) { const k = r[d.key_field]; if (seen.has(k)) bad(i, d.key_field, 'This is there twice.'); seen.add(k); }
  });
  for (const k of d.keep || []) if (!seen.has(k)) out.push({row: null, key: null, text: 'The page needs “' + k + '”. Put it back, or press Discard.'});
  return out;
}
