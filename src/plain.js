// All the figures as one plain text file, for ChatGPT, Claude or any other model.
const KIND = {disclosed: 'Verified', industry: 'Industry estimate', derived: 'Our calculation', assumption: 'Assumption', projection: 'Projection', own: 'Own figures', mixed: 'Mixed'};
const cell = (v) => v == null || v === '' ? 'No data' : (typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/\|/g, '/').replace(/\s+/g, ' ');
export function plain(datasets, day) {
  const by = Object.fromEntries(datasets.map((d) => [d.id, d])), skip = new Set(['page_words', 'page_sources', 'own_words', 'own_sources']);
  const table = (d) => { const F = d.fields.filter((f) => !f.extra); return ['## ' + d.title, '', d.description, 'Kind of number: ' + (KIND[d.basis] || d.basis) + '. Last changed: ' + d.updated_at.slice(0, 10) + '.', '', '| ' + F.map((f) => f.label).join(' | ') + ' |', '|' + F.map(() => '---').join('|') + '|', ...d.data.map((r) => '| ' + F.map((f) => cell(f.choices ? (f.choices.find((c) => (c.value ?? c) === r[f.key]) || {}).label || KIND[r[f.key]] || r[f.key] : r[f.key])).join(' | ') + ' |'), ''].join('\n'); };
  const words = [by.page_words, by.own_words].filter(Boolean).flatMap((d) => d.data).filter((w) => w.text && !['Label', 'Hint'].includes(w.kind)), tabs = [...new Set(words.map((w) => w.tab))];
  return ['# Marketplace Planner: India online clothing market', '', 'Figures copied on ' + day + '. Amounts are in Indian rupees. 1 lakh is 100,000. 1 crore is 10,000,000.', 'Use only these figures. Keep verified numbers, estimates, assumptions and projections apart. Say "No data" where a figure is missing.', '',
    '# What the dashboard says', '', ...tabs.flatMap((t) => ['## ' + t + ' tab', '', ...words.filter((w) => w.tab === t).map((w) => (/heading/i.test(w.kind) ? '### ' : '') + w.text.replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1')), '']), '# Tables', '', ...datasets.filter((d) => !skip.has(d.id)).map(table)].join('\n');
}
