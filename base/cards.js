// base/cards.js — 欄とカードを、つかんで動かし、角で伸ばし、文字を拡大縮小し、畳む。
// 欄（.panel）は動かすまで左右の列に並び、動かした欄だけが .free になって置いた所に残る。
const MIN = [190, 110];
let z = 45;
export const front = el => { if (z > 48) { z = 45; document.querySelectorAll('.card,.panel.free').forEach(n => { n.style.zIndex = 45; }); } el.style.zIndex = ++z; };
export function put(el, r) {
  const w = Math.max(MIN[0], Math.min(r.w, innerWidth - 16)), h = r.h ? Math.max(MIN[1], Math.min(r.h, innerHeight - 16)) : 0;
  Object.assign(el.style, { left: Math.max(60 - w, Math.min(r.x, innerWidth - 60)) + 'px', top: Math.max(0, Math.min(r.y, innerHeight - 40)) + 'px', right: 'auto', bottom: 'auto', width: w + 'px' });
  if (h) { el.style.height = h + 'px'; el.style.maxHeight = 'none'; }
}
export const unput = el => { el.classList.remove('free', 'fold'); ['left', 'top', 'right', 'bottom', 'width', 'height', 'maxHeight', 'zIndex'].forEach(k => { el.style[k] = ''; }); };
export function scale(el, s) { el.style.setProperty('--fs', s); el.classList.toggle('scaled', s !== 1); }
export const nextScale = (s, d) => Math.max(.8, Math.min(1.8, Math.round((s + d * .1) * 10) / 10));
// つかむ所：.hd（見出し）＝動かす、.grip（右下の角）＝伸ばす。done(rect) はつかみ終わりに一度呼ぶ
export function movable(el, { on = () => true, start = () => {}, done = () => {}, move = () => {} }) {
  el.addEventListener('pointerdown', ev => {
    if (!on()) return; front(el);
    const grip = ev.target.closest('.grip'), hd = ev.target.closest('.hd');
    if (ev.button || !grip && (!hd || ev.target.closest('button,a,input,select'))) return;
    ev.preventDefault(); const b = el.getBoundingClientRect(), r = { x: b.left, y: b.top, w: b.width, h: b.height }, r0 = { ...r }, sx = ev.clientX, sy = ev.clientY; let moved = false;
    const h = grip || hd; h.setPointerCapture(ev.pointerId);
    const mv = e => {
      const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved) { if (Math.abs(dx) + Math.abs(dy) < 4) return; moved = true; start(r0); el.classList.add('moving'); }
      if (grip) { r.w = Math.max(MIN[0], r0.w + dx); r.h = Math.max(MIN[1], r0.h + dy); } else { r.x = r0.x + dx; r.y = r0.y + dy; }
      put(el, grip ? r : { ...r, h: el.style.height || el.classList.contains('free') ? r.h : 0 }); move();
    };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); el.classList.remove('moving'); if (moved) done(r, !!grip); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}
