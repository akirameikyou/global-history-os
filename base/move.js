// base/move.js — desk/layout.js の「置く・動かす・伸ばす」だけを写したもの
export const GRID = 24;
const snap = v => Math.max(0, Math.round(v / GRID) * GRID);
// パネルを動かせるようにする。onChange はつかみ終わりに呼ぶ
export function makeMovable(panel, rect, onChange) {
  const apply = () => Object.assign(panel.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px', zIndex: rect.z });
  apply();
  const front = () => { rect.z = bringFront(); apply(); };
  panel.addEventListener('pointerdown', front, true);

  const drag = (el, mode) => el.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || ev.target.closest('button, a, .label, summary')) return;
    ev.preventDefault();
    const sx = ev.clientX, sy = ev.clientY, r0 = { ...rect };
    el.setPointerCapture(ev.pointerId);
    panel.classList.add('moving');
    const mv = e => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (mode === 'move') { rect.x = snap(r0.x + dx); rect.y = snap(r0.y + dy); }
      else { rect.w = Math.max(GRID * 8, snap(r0.w + dx)); rect.h = Math.max(GRID * 6, snap(r0.h + dy)); }
      apply();
    };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); panel.classList.remove('moving'); onChange(); };
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', up);
  });
  drag(panel.querySelector('.handle'), 'move');
  drag(panel.querySelector('.grip'), 'resize');
  return apply;
}

let topZ = 100;
function bringFront() { return ++topZ; }
export function setTopZ(z) { topZ = Math.max(topZ, z); }
