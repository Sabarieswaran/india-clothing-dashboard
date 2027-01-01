/* Touch sliders. Once a finger has a slider, the page under it stays still: the browser's own drag lets the page scroll along. */
const GRIP = 34, THUMB = 32;
const at = (e) => { const r = e.getBoundingClientRect(), s = (+e.value - +e.min) / (+e.max - +e.min || 1); return r.left + THUMB / 2 + s * (r.width - THUMB); };
/* What must not move on the screen while the numbers above it change. */
const anchor = (e) => { const bar = e.closest('.mi-fbar'); if (!bar) return e; const y = bar.getBoundingClientRect().bottom + 24; return document.elementFromPoint(innerWidth / 2, y)?.closest('.mi-q, .mi-hero') || e; };
document.addEventListener('touchstart', (ev) => {
  const e = ev.target; if (!(e instanceof HTMLInputElement) || e.type !== 'range' || ev.touches.length > 1) return;
  const t0 = ev.touches[0], v0 = e.value, id = t0.identifier, off = t0.clientX - at(e); let held = Math.abs(off) <= GRIP, shift = held ? off : 0, moved = false;
  if (held) { ev.preventDefault(); e.focus({preventScroll: true}); }
  /* A swipe that only passes over a slider must not change it. */
  const undo = () => { if (e.value !== v0) { e.value = v0; e.dispatchEvent(new Event('input', {bubbles: true})); } };
  const find = (L) => [...L].find((t) => t.identifier === id);
  const move = (m) => { const t = find(m.touches); if (!t) return;
    if (!held) { const dx = Math.abs(t.clientX - t0.clientX), dy = Math.abs(t.clientY - t0.clientY); if (dy > dx && dy > 6) { end(); undo(); return setTimeout(undo, 60); } if (dx < 6) return; held = true; }
    if (m.cancelable) m.preventDefault();
    const r = e.getBoundingClientRect(), lo = +e.min, hi = +e.max, st = +e.step || 1, s = Math.min(1, Math.max(0, (t.clientX - shift - r.left - THUMB / 2) / (r.width - THUMB))), v = Math.min(hi, lo + Math.round(s * (hi - lo) / st) * st);
    if (v === +e.value) return; moved = true;
    const a = anchor(e), top = a.getBoundingClientRect().top; e.value = v; e.dispatchEvent(new Event('input', {bubbles: true}));
    const by = a.isConnected ? a.getBoundingClientRect().top - top : 0; if (Math.abs(by) > .5) scrollBy({top: by, behavior: 'instant'}); };
  const end = () => { e.removeEventListener('touchmove', move); e.removeEventListener('touchend', end); e.removeEventListener('touchcancel', end); document.documentElement.style.overflowAnchor = ''; if (moved) e.dispatchEvent(new Event('change', {bubbles: true})); };
  document.documentElement.style.overflowAnchor = 'none';
  e.addEventListener('touchmove', move, {passive: false}); e.addEventListener('touchend', end); e.addEventListener('touchcancel', end);
}, {passive: false});
