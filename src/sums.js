// Every marketplace sum, in one place, so all tabs give the same answer. No page code and no figures here.
// A = settings, f = one marketplace's fee row. Percentages are whole numbers, as typed on the edit page.
export const step = (f, price) => { const L = Array.isArray(f.fix) ? f.fix : JSON.parse(f.fix); return +(L.find((x) => price <= x[0]) || L[L.length - 1])[1]; };
export const refusedShare = (A, f) => (+f.cod * A.cod_refuse + (100 - f.cod) * A.prepaid_refuse) / 1e4;

/* One order the customer keeps, carrying its share of the refused and returned ones. All lines add up to the price. */
export function order(A, f, i) {
  const p = +i.price, m = +i.make, refused = i.refused == null ? refusedShare(A, f) : i.refused / 100, q = i.ret / 100, kept = (1 - refused) * (1 - q), back = q / (1 - q), pays = +f.rto, twice = pays && +f.rback;
  const ship = +(i.ship ?? (+i.big ? f.ship_big : f.ship)), rate = +(i.comm ?? (p > +f.split ? i.above ?? f.above : f.pct)), sale = p / (1 + A.gst / 100), G = A.gst / 100, SG = A.service_gst / 100;
  const pack = A.pack / kept, delivery = pays ? ship / kept : ship / (1 - q), again = twice ? refused * ship / kept : 0, returnFee = back * f.ret, spoil = back * A.spoil / 100 * m + refused / kept * A.refused_spoil / 100 * m;
  const commission = p * rate / 100, fees = step(f, p) + p * f.coll / 100, ads = p * (i.adv ?? f.ad) / 100 / kept, unsold = m * (i.dead ?? A.unsold) / 100;
  const gstLoss = Math.max(0, G * m + SG * (pack + delivery + again + returnFee + commission + fees + ads) - (p - sale));
  const parts = {gst: p - sale, make: m, pack, delivery, commission, fees, returns: returnFee + again + spoil, ads, unsold, gstLoss};
  return {...parts, spoil, left: p - Object.values(parts).reduce((a, b) => a + b, 0), kept, refused, rate, ship};
}
/* The lowest price, in ₹1 steps, that does not lose money. */
export function breakEven(A, f, i) { for (let p = 150; p <= 2500; p++) if (order(A, f, {...i, price: p}).left >= 0) return p; return null; }
/* Prices above the lowest good one that still lose, because a fee goes up in a step. Gives [[from, to]]. */
export function gaps(A, f, i, from, to = 1500) { const L = []; let a = null; for (let p = from; p <= to; p++) { const bad = order(A, f, {...i, price: p}).left < 0; if (bad && a == null) a = p; if (!bad && a != null) { L.push([a, p - 1]); a = null; } } if (a != null) L.push([a, to]); return L; }
/* The highest whole number for one input that still does not lose money. */
export function limit(A, f, i, key, top) { for (let v = top; v >= 0; v--) if (order(A, f, {...i, [key]: v}).left >= 0) return v; return null; }

/* Averages for one order placed, over a list of [weight, fee row, input, pieces]. */
export function average(A, L) {
  const t = {price: 0, sales: 0, make: 0, kept: 0, sell: 0, pack: 0, ads: 0, waste: 0, sent: 0, piece: 0, gst: 0, left: 0, sale: 0};
  for (const [w, f, i, n = 1] of L) { const u = order(A, f, i), k = w * u.kept; t.price += w * i.price; t.sales += k * i.price; t.sale += k * (i.price - u.gst); t.make += k * u.make; t.kept += k; t.pack += k * u.pack; t.ads += k * u.ads; t.waste += k * (u.unsold + u.spoil); t.sell += k * (u.delivery + u.commission + u.fees + u.returns - u.spoil); t.gst += k * (u.gst + u.gstLoss); t.left += k * u.left; t.sent += w * i.make; t.piece += w * i.make / n; }
  return t;
}

/* Five years, month by month. Cash, stock and money still owed are kept apart. avg(year) = averages for one order placed. */
export function fiveYears(A, avg) {
  const G = A.gst / 100, SG = A.service_gst / 100, Y = [0, 1, 2, 3, 4].map(avg), a = (m) => Y[Math.min(4, Math.floor(m / 12))];
  const orders = (m) => { const y = Math.floor(m / 12), part = (m % 12 + 1) / 12; return y ? (A.o1_listings + A.o1_add * (y - 1 + part)) * A.o1_per * (1 + A.o1_grow / 100) ** y : A.o1_listings * part * A.o1_per; };
  let stock = A.o1_first * a(0).piece, credit = G * stock, owed = 0, held = 0, was = 0, cash = A.start_money * 1e5 - stock * (1 + G) - A.o1_setup, total = -credit - A.o1_setup; const rows = [];
  for (let m = 0; m < 60; m++) {
    const u = a(m), n = orders(m), nx = orders(m + 1), sales = n * u.sales, net = sales / (1 + G), make = n * u.make, sell = n * u.sell, pack = n * u.pack, ads = n * u.ads, waste = n * u.waste;
    const used = make + waste, buy = Math.max(0, nx * a(m + 1).make * A.stock_days / 30 + n * u.sent * A.days_out / 30 + used - stock), inGst = G * buy + SG * (sell + pack + ads), newCredit = Math.max(0, credit + inGst - (sales - net)), pay = Math.max(0, sales - net - credit - inGst);
    const fixed = A.month_fixed + A.helper_pay * Math.max(0, Math.ceil(n / 30 / A.helper_orders) - 1), profit = net - make - sell - pack - ads - waste - (newCredit - credit) - fixed, newOwed = (sales - (1 + SG) * sell) * A.pay_days / 30, newHeld = A.tax_held / 100 * (net + was);
    cash += sales - (1 + SG) * sell + owed - newOwed - (1 + G) * buy - (1 + SG) * (pack + ads) - fixed - pay - (newHeld - held);
    const lost = newCredit - credit; stock += buy - used; owed = newOwed; held = newHeld; was = net; credit = newCredit; total += profit;
    rows.push({m, n, kept: n * u.kept, sales, make: make + waste, sell, pack, ads, gst: sales - net + lost, fixed, profit, cash, stock, owed: owed + held, total});
  }
  const start = -G * A.o1_first * a(0).piece - A.o1_setup, sum = (y, k) => rows.slice(y * 12, y * 12 + 12).reduce((t, r) => t + r[k], 0), out = rows.findIndex((r) => r.cash < 0);
  return {rows, out: out < 0 ? null : out + 1, total, years: [0, 1, 2, 3, 4].map((y) => { const e = rows[y * 12 + 11]; return {y: y + 1, day: sum(y, 'kept') / 365, sales: sum(y, 'sales'), profit: sum(y, 'profit') + (y ? 0 : start), cash: e.cash, stock: e.stock, owed: e.owed, parts: {make: sum(y, 'make'), sell: sum(y, 'sell'), ads: sum(y, 'ads'), gst: sum(y, 'gst') + (y ? 0 : -start - A.o1_setup), fixed: sum(y, 'fixed') + sum(y, 'pack'), setup: y ? 0 : A.o1_setup}}; })};
}

/* The 36-month plan. o.items = [{w, price or at(fee row), make, ret, big}], o.sites = [[share, fee row]]. */
export function plan(A, o) {
  const avg = (y) => average(A, o.items.flatMap((x) => o.sites.filter(([s]) => s > 0).map(([s, f]) => [x.w * s, f, {price: x.at ? x.at(f) : x.price, make: x.make * o.make[y], ret: Math.max(3, x.ret + +f.extra - o.retCut[y]), adv: o.ads[y], big: x.big}]))), Y = [0, 1, 2].map(avg), rows = [];
  let cash = o.money - o.setup, stock = 0, owed = 0, total = -o.setup; const ramp = [A.plan_ramp1 / 100, A.plan_ramp2 / 100];
  const orders = (m) => { let n = 0; for (let a = 0; a <= m; a++) n += (o.styles(a) - (a ? o.styles(a - 1) : 0)) * o.per * (ramp[m - a] ?? 1); return n; };
  for (let m = 0; m < 36; m++) {
    const y = Math.floor(m / 12), a = Y[y], n = orders(m), nx = Y[Math.min(2, Math.floor((m + 1) / 12))], fixed = o.fixed + Math.max(0, Math.ceil(n / A.plan_pack_each) - 1) * A.helper_pay + (n > A.plan_manager_at ? A.plan_manager : 0), left = n * a.left, profit = left - fixed;
    const pieces = m < 3 ? A.plan_first_lot * o.styles(0) : A.plan_low_lot * o.styles(m), want = Math.max(orders(m + 1) * A.plan_stock_days / 30 * nx.make, pieces * nx.make / nx.kept), wantOwed = n * a.sale * A.pay_days / 30;
    cash += profit - (want - stock) - (wantOwed - owed); stock = want; owed = wantOwed; total += profit;
    rows.push({m, y, n, sales: n * a.sale, ads: n * a.ads, make: n * a.make, fixed, left, profit: m ? profit : profit - o.setup, cash, stock, owed, total});
  }
  const years = [0, 1, 2].map((y) => { const r = rows.filter((x) => x.y === y), s = (k) => r.reduce((t, x) => t + x[k], 0); return {orders: s('n'), sales: s('sales'), ads: s('ads'), make: s('make'), fixed: s('fixed'), left: s('left'), profit: s('profit'), cash: r[11].cash, stock: r[11].stock, owed: r[11].owed, per: s('left') / s('n')}; });
  return {rows, years, total, low: rows.reduce((a, b) => b.cash < a.cash ? b : a), out: rows.findIndex((r) => r.cash < 0) + 1 || null};
}
