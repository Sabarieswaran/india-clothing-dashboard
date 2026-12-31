// Shared arithmetic. No DOM here, so it can be checked on its own.
window.MI = window.MI || {};
(function (MI) {
  const GST = 0.05, EXCH = 0.30, HANDLE = 33, PACK = 27, GATE = 0.025, SPARE = 0.05, SPOIL = 0.08, DEP = 0.015, TAX = 0.25;
  MI.rules = {GST, EXCH, HANDLE, PACK, GATE, SPARE, SPOIL, DEP, TAX};
  MI.netPerOrder = (i) => i.aov * (1 - i.disc / 100) / (1 + GST);
  MI.pnl = function (i, gmv, fixed) {
    const orders = gmv / i.aov, cancelled = orders * i.cancel / 100, shipped = orders - cancelled;
    const rtoN = shipped * i.rto / 100, delivered = shipped - rtoN, returned = delivered * i.ret / 100;
    const exch = returned * EXCH, refunded = returned - exch, kept = delivered - refunded;
    const gross = kept * i.aov, discount = gross * i.disc / 100, gst = (gross - discount) * GST / (1 + GST), net = gross - discount - gst;
    const cogs = net * (1 - i.gm / 100), gp = net - cogs, unit = kept ? cogs / kept : 0;
    const fwd = shipped * i.ship, rev = (returned + exch) * i.ship, rtoLoss = rtoN * (i.ship + HANDLE), pack = (shipped + exch) * PACK;
    const comm = (gross - discount) * i.comm / 100, gate = delivered * i.aov * GATE;
    const cac = orders * (1 - i.repeat / 100) * i.cac, ads = net * i.ads / 100;
    const contribution = gp - fwd - rev - rtoLoss - pack - comm - gate - cac - ads;
    const writeoff = cogs * SPARE + refunded * unit * SPOIL;
    const ebitda = contribution - fixed.staff - fixed.ware - fixed.tech - writeoff;
    const dep = net * DEP, pbt = ebitda - dep, tax = pbt > 0 ? pbt * TAX : 0;
    return {gmv, orders, cancelled, shipped, rtoN, delivered, returned, exch, refunded, kept, gross, discount, gst, net, cogs, gp, fwd, rev, rtoLoss, pack, comm, gate, cac, ads,
      contribution, staff: fixed.staff, ware: fixed.ware, tech: fixed.tech, writeoff, ebitda, dep, tax, profit: pbt - tax};
  };
  // Money lost per 100 orders placed. Each order ends in exactly one place, so nothing is counted twice.
  MI.loss = function (seg, costs, aov) {
    const m = Object.fromEntries(costs.map((c) => [c.id, (+c.low + +c.high) / 2]));
    const cancelled = 5, shipped = 95, rto = shipped * seg.rto / 100, delivered = shipped - rto, returned = delivered * seg.ret / 100;
    const exch = returned * EXCH, refund = returned - exch, kept = delivered - refund;
    const spoil = aov / 1.05 * 0.43 * SPOIL;
    const eachRto = m.fwd + m.rev + m.hand + m.pack + m.insp + m.fee, eachRefund = m.fwd + m.rev + m.hand + m.pack + m.fee + spoil, eachExch = m.fwd + m.rev + m.hand + m.pack;
    const lRto = rto * eachRto, lRefund = refund * eachRefund, lExch = exch * eachExch, lCancel = cancelled * m.fee, total = lRto + lRefund + lExch + lCancel;
    return {cancelled, rto, returned, refund, exch, kept, delivered, eachRto, eachRefund, eachExch, spoil, lRto, lRefund, lExch, lCancel, total, pct: total / (100 * aov) * 100, per10: total / (100 * aov) * 1e6};
  };
  // Same formulas as the Costing and pricing tab.
  MI.tee = function (make, price, avgPrice, s) {
    const A = MI.A, cod = A.web_cod / 100, ref = s.refuse / 100, r = s.refund / 100, pack = A.pack, cour = A.web_courier, two = 2 * cour + pack, G = A.gst / 100, SG = A.service_gst / 100, RF = A.web_return_fee;
    const online = (1 - cod) / (1 - cod * ref), pay = online * A.web_pay_fee / 100 * price, codFee = (1 - online) * Math.max(A.web_cod_min, A.web_cod_fee / 100 * price);
    const FA = A.web_fault / 100, ex = A.web_exchange / 100 * two, fault = FA * (make + two), refused = cod * ref / (1 - cod * ref) * two;
    const ret = r * (price / (1 + G) - make - RF / (1 + G) + cour + pack), gst = price * G / (1 + G);
    const before = price - gst - make - pack - cour - pay - codFee - ex - fault - refused - ret, ads = s.ads / 100 * avgPrice;
    const bills = G * make + SG * (pack + cour + pay + codFee + ex + FA * two + refused + r * (cour + pack)), got = G / (1 + G) * (price * (1 - r) + r * RF);
    const leak = Math.max(0, bills + ads * SG - got);
    return {price, gst, make, courier: pack + cour, fees: pay + codFee, swaps: ex + fault, back: refused + ret, before, ads, leak, left: before - ads - leak};
  };
})(window.MI);
