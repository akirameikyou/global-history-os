// base/toolbox.js — 道具箱：地球のまわりの欄を、左の細い印の列にしまう。
// 段階は三つ。すべて出す／道具箱だけ（最初の姿。年代バーは残る）／地球だけ。
// しまい方は body の class だけで表す（x-ev＝「この年」をしまった、bare＝地球だけ、peek＝地球だけのまま、開いたカードは見せる）。
// 幅の狭い画面では、欄の出し入れは下のタブが受け持ち、ここは「地球だけ」だけを使う。
const ICON = {
  find: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.6-4.6"/>', ev: '<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/>',
  pl: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-4 2.6-5.6 5.5-5.6s4.9 1.6 5.5 5.6M15.5 5.2a3.2 3.2 0 0 1 0 5.8M17.4 13.9c1.9.7 2.9 2.4 3.2 5.1"/>', fp: '<circle cx="12" cy="8" r="3.8"/><path d="M5 20c.7-4.6 3.2-6.4 7-6.4s6.3 1.8 7 6.4"/>',
  lk: '<circle cx="6" cy="17" r="2.6"/><circle cx="18" cy="7" r="2.6"/><path d="M8.2 15.3l7.6-6.6"/>', ask: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.6c-.9.5-1.4 1-1.4 2.1M12 17.2v.2"/>',
  focus: '<circle cx="12" cy="12" r="3"/><path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4"/>', geo: '<path d="M12 4l8 4.3-8 4.3-8-4.3zM4 12.3l8 4.3 8-4.3M4 16.2l8 4.3 8-4.3"/>',
  WORLD: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.4 3.4 14.6 0 18M12 3c-3.4 3.4-3.4 14.6 0 18"/>', JAPAN: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  desk: '<path d="M3 10h18M5 10v9M19 10v9M8 10V5h8v5"/>', tl: '<path d="M3 12h18M7 9v6M12 6.5v11M17 9v6"/>', all: '<path d="M4 4.5h6v15H4zM14 4.5h6v6h-6zM14 14.5h6v5h-6z"/>',
  bare: '<path d="M2.5 12c2.6-4.4 5.8-6.5 9.5-6.5s6.9 2.1 9.5 6.5c-2.6 4.4-5.8 6.5-9.5 6.5S5.1 16.4 2.5 12zM4.5 20l15-16"/>', more: '<path d="M5.5 12h.1M12 12h.1M18.5 12h.1" stroke-width="3"/>',
};
const PARTS = ['find', 'ev', 'pl', 'fp', 'lk', 'tl'], $ = s => document.querySelector(s), B = document.body;
export function mountToolbox({ box, keep, small, rows, changed, words }) {
  const on = box.on ||= { tl: true }, btn = p => $(`[data-tool="${p}"]`), full = () => rows() ? on.find && on.tl && (on.ev || on.pl) && (on.fp || on.lk) : PARTS.every(p => on[p]);
  document.querySelectorAll('[data-i]').forEach(n => n.insertAdjacentHTML('afterbegin', `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n.dataset.i]}</svg>`));
  function apply() {
    if (rows()) { if (on.ev) on.pl = false; if (on.fp) on.lk = false; } // 帯を広げている間は、左右の列は一つずつ
    PARTS.forEach(p => { B.classList.toggle('x-' + p, !on[p]); btn(p)?.setAttribute('aria-pressed', String(!!on[p])); });
    B.classList.toggle('bare', !!box.bare); if (!box.bare) B.classList.remove('peek'); B.classList.toggle('named', box.named !== false); $('#mini').hidden = !box.bare && (!!on.tl || small.matches);
    $('#allBtn .t').textContent = full() ? words.stow : words.all; $('#allBtn').setAttribute('aria-label', full() ? words.stow : words.all); changed();
  }
  const save = () => { keep(); apply(); };
  const show = (p, v = true) => { on[p] = v; const twin = { ev: 'pl', pl: 'ev', fp: 'lk', lk: 'fp' }[p]; if (v && twin && rows()) on[twin] = false; };
  const api = {
    get left() { return (on.ev || on.pl) && !box.bare; },
    open(p) { if (small.matches || box.bare || on[p]) return; show(p); save(); },
    toggle(p) { box.named = box.named === true; show(p, !on[p]); save(); return on[p]; },
    all() { const v = !full(); box.named = box.named === true; PARTS.forEach(p => { on[p] = v || p === 'tl'; }); save(); return v; },
    bare(v = !box.bare) { box.bare = v; B.classList.remove('peek'); save(); (v ? $('#miniBox') : $('#bareBtn')).focus({ preventScroll: true }); },
    names() { box.named = !B.classList.contains('named'); save(); },
    peek() { if (box.bare) B.classList.add('peek'); }, get isBare() { return !!box.bare; }, apply,
  };
  $('#miniBox').onclick = () => { if (box.bare) api.bare(false); else api.all(); };
  $('#miniYear').onclick = () => { on.tl = true; box.bare = false; save(); };
  small.addEventListener('change', apply);
  return api;
}
