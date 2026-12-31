// base/app.js — History OS 人物地球の画面（globe/index.html が読む）。
// 状態は五つ：年（S.y）・主軸の人（S.p）・選んだ人（S.o）・開いているもの（S.k）・見る窓（S.win）。
// 年を動かしても地球は回らない。地球が回るのは「地点を見る」・主軸を替えたとき・歩いているときだけ（北斎・合氣道 Focus と同じ原則）。
import { makeWorld, LANES, THEMES, yearText, spanText, tol, THIS_YEAR, FIRST } from '../world/core.js';
import { basePersons as people } from '../data/base_persons.js';
import { painters, STANCE } from '../data/painters.js';
import { baseEvents } from '../data/base_events.js';
import { makeMovable, setTopZ } from './move.js';
import { EXTRA, FOCUSES, PROFILES, FOCUS_OF_EVENT, PORTRAIT, focusHref } from './config.js';
import { EN, _ } from './lang.js';
import { movable, put, unput, scale, nextScale, front } from './cards.js';
import { mountGeo, LAYERS } from './geo.js';
import { mountToolbox } from './toolbox.js';
import { gengo } from '../data/gengo.js';
import { eventImages } from '../data/event_images.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const small = matchMedia('(max-width:820px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const root = new URL('../', import.meta.url);
const basePersons = [...people, ...painters];
const data = await (await fetch(new URL('world/data/world.json', root))).json();
if (EN) await (await import('./i18n_en.js')).english(root, data, basePersons, EXTRA, baseEvents, LANES, THEMES);
EXTRA.forEach(x => (x.events || []).forEach(id => data.events.find(e => e.id === id)?.p.push(x.id)));
const persons = [...basePersons, ...EXTRA], W = makeWorld(data, persons, baseEvents);
const worldEv = baseEvents._world || [], KIND = EN ? { event: 'event', pub: 'published', made: 'made', curated: 'crossing' } : { event: '出来事', pub: '刊行', made: '制作', curated: '交点' };
const has = k => !!W.nameOf(k || ''), obj = k => ({ e: W.ev, p: W.pe, a: W.ag, t: W.st })[k[0]].get(k.slice(2));
const clampY = y => { y = Math.round(Math.min(THIS_YEAR, Math.max(FIRST, y))); return y || 1; };
const Y4 = y => y < 0 ? _('前' + -y, -y + ' BC') : String(y), jp = p => /日本|Japan/.test(p.region || ''), KORO = _('ごろ', ' or so');

// ── 判定：生没年の精度で幅を取り、「生きていた」と「判定できない」を分ける（人物地球と同じ決まり）──
const spread = (y, p) => y == null ? null : (p ?? 9) >= 9 ? [y, y] : p === 8 ? [y - 9, y + 9] : p === 7 ? [y - 99, y + 99] : [y - 999, y + 999];
persons.forEach(p => { p.b = spread(p.born, p.bp); p.d = spread(p.died, p.dp); });
const full = p => p?.born != null && p.died != null, rough = p => (p.bp ?? 9) < 9 || (p.dp ?? 9) < 9;
function status(p, y) {
  const b = p.b, d = p.d; if (!b && !d) return 'unknown';
  if (b && b[0] > y || d && d[1] < y || !d && b[1] + 120 < y || !b && d[0] - 120 > y) return 'no';
  return b && d && b[1] <= y && y <= d[0] ? 'alive' : 'unsure';
}
const gap = (a, b) => b - a - (a < 0 && b > 0 ? 1 : 0);
function ageShort(p, y) {
  if (!p) return ''; if (p.b && y < p.b[0]) return _('誕生前', 'not yet born'); if (p.d && y > p.d[1]) return _(`没後${gap(p.died, y)}年`, `${gap(p.died, y)} yrs after death`);
  if (p.born == null) return _('生年不明', 'birth unknown'); const a = gap(p.born, y); return p.b[0] === p.b[1] ? _(a + '歳', 'age ' + a) : (p.bp === 8 ? _(a + '歳ごろ', 'age c. ' + a) : _('年齢不明', 'age unknown'));
}
const nick = p => EN ? (p.ja.length > 19 ? p.ja.split(' ').pop() : p.ja) : p.ja.length > 10 && p.ja.includes('・') ? p.ja.split('・').pop() : p.ja; // 狭い所だけの短い呼び方
const lifeText = p => p.born == null && p.died == null ? _('生没年は分かっていません', 'Dates unknown') : [[p.born, p.bp], [p.died, p.dp]].map(([y, q]) => y == null ? '?' : (q ?? 9) < 9 ? _(Y4(y) + 'ごろ', 'c. ' + Y4(y)) : Y4(y)).join(' — ');

// ── 状態 ──
const S = { y: 1831, p: 'b0384', o: '', k: '', win: [1740, 1870], view: 'WORLD', rows: false, mode: 'people', kk: 1, pick: '', who: '', gen: 'same', all: false, pins: [], mark: null, step: 0, lk: 'p', geo: [] };
const KEY = 'hos.world.v1'; let D = {}; try { D = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 初めから */ }
D.notes ||= {}; D.rects ||= {}; D.lay ||= {}; S.pins = (D.pins || []).filter(has);
const keep = () => { D.pins = S.pins; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* 残せなくても使える */ } };
const P = () => W.pe.get(S.p), O = () => W.pe.get(S.o);
let SP = null; // 主軸の人だけの特化データ
let walk = null; // 歩いているもの { kind, title, lead, L:[{k,y,note,items}], i }

let hashT, lastHash = location.hash;
function writeHash() {
  clearTimeout(hashT); hashT = setTimeout(() => {
    const h = '#' + [`y=${S.y}`, S.p && 'p=' + S.p, S.o && 'o=' + S.o, S.k && 's=' + S.k, walk?.id && 't=' + walk.id, walk?.to && `from=${walk.from}&to=${walk.to}`, walk && walk.i && 'n=' + walk.i, S.rows && 'b=' + S.mode, S.who in WHO && S.who && 'w=' + S.who, S.geo.length && 'g=' + S.geo.join(''), S.view === 'JAPAN' && 'v=jp'].filter(Boolean).join('&');
    if (h !== location.hash) history.replaceState(null, '', location.pathname + location.search.replace(/^\?(?!lang=).*/, '') + h); lastHash = h;
  }, 250);
}
const mark = () => history.pushState(null, '', location.href);
function readURL() { // #p=b0384&y=1831（人物地球の ?p=&y= も同じに読む）
  const q = new URLSearchParams(location.hash.slice(1) || location.search.slice(1)), id = s => String(s || '').replace(/^p:/, '');
  let sel = q.get('s') || '', y = Number(q.get('y')) || 0;
  if (sel[0] === 't' && has(sel)) { const t = sel.slice(2); sel = ''; q.set('t', t); }
  const p = W.pe.has(id(q.get('p'))) ? id(q.get('p')) : sel[0] === 'p' && has(sel) ? id(sel) : '';
  if (sel[0] === 'p') sel = '';
  S.p = p; S.o = W.pe.has(q.get('o')) ? q.get('o') : ''; S.k = has(sel) ? sel : '';
  if (!y) y = S.k ? obj(S.k).y : S.p ? yearOf(P()) : 0; if (y) S.y = clampY(y);
  S.rows = ['people', 'flow'].includes(q.get('b')); if (S.rows) S.mode = q.get('b'); S.who = q.get('w') in WHO ? q.get('w') : ''; S.view = q.get('v') === 'jp' ? 'JAPAN' : 'WORLD'; S.geo.splice(0, 9, ...[...(q.get('g') || '')].filter((k, i, a) => LAYERS[k] && a.indexOf(k) === i));
  walk = null; if (W.st.has(q.get('t'))) strandWalk(q.get('t'), Number(q.get('n')) || 0, true); else if (has(q.get('from')) && has(q.get('to'))) pathWalk(q.get('from'), q.get('to'), Number(q.get('n')) || 0, true);
}
// 人物を開いたときの年：書いてある出来事があれば、いちばん重い出来事の年
const yearOf = p => { const e = W.eventsOf(p.id).filter(e => !full(p) || W.alive(p, e.y)).sort((a, b) => a.w - b.w || b.y - a.y)[0]; return e ? e.y : !full(p) ? (p.born ?? p.died ?? S.y) : clampY(p.born + (p.died - p.born) * .6); };

// ── 時間の目盛り：今に近いほど広い。拡大すると、ふつうの等間隔に近づく ──
const T0 = THIS_YEAR + 100, END = THIS_YEAR + 4, u = y => -Math.log(T0 - y), v = t => T0 - Math.exp(-t);
const tl = $('#tl'), gut = () => small.matches ? 14 : EN ? 76 : 52, wide = () => WID;
let WID = 600, HT = 112, OFF = 0, NX = 300; const measure = () => { WID = tl.clientWidth || 600; HT = tl.clientHeight || 112; const l = tl.getBoundingClientRect().left; OFF = l - $('#tlBar').getBoundingClientRect().left; NX = Math.max(gut(), Math.min(WID - 16, innerWidth / 2 - l)); $('#tlBar').style.setProperty('--nx', NX + OFF - 1 + 'px'); }; // 描くたびに測ると遅いので、大きさが変わったときだけ測る
const X = y => { const a = u(S.win[0]), z = u(S.win[1]); return gut() + (u(y) - a) / (z - a) * (wide() - gut() - 16); };
const Yx = x => { const a = u(S.win[0]), z = u(S.win[1]); return v(a + (x - gut()) / (wide() - gut() - 16) * (z - a)); };
// ── 針は画面の真ん中に止まり、年代のほうが動く（?hari=0 で、針が動く前の形） ──
const PIN = !/[?&]hari=0/.test(location.search); if (PIN) document.body.classList.add('pin');
const nx = () => PIN ? NX : X(S.y); let SPAN = 0; // SPAN＝見えている幅（u の目盛りで）
const spanFit = s => Math.max(u(S.y + 6) - u(S.y - 6), Math.min(spanOf(FIRST, END), s));
function spanOf(a, z) { const w = wide() - gut() - 16, c = u(S.y); return Math.max((c - u(Math.max(FIRST, a))) / (NX - gut()), (u(Math.min(END, z)) - c) / Math.max(1, wide() - 16 - NX)) * w; } // いまの年を真ん中に置いて、a から z までが両側に入る幅
function pin(anim, y = S.y) { const w = wide() - gut() - 16; SPAN = spanFit(SPAN); const a = u(y) - (NX - gut()) / w * SPAN; pin.y = S.y; slide(a, a + SPAN, anim); }
function slide(a1, z1, anim) {
  const id = ++setWin.id; if (!anim || calm.matches) { S.win = [v(a1), v(z1)]; return drawTime(); }
  const [a0, z0] = S.win.map(u), t0 = performance.now();
  const f = t => { if (id !== setWin.id) return; const p = Math.max(0, Math.min(1, (t - t0) / 420)), q = 1 - (1 - p) ** 3; S.win = [v(a0 + (a1 - a0) * q), v(z0 + (z1 - z0) * q)]; drawTime(); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function setWin(a, z, anim) {
  if (PIN) { SPAN = spanOf(a, z); return pin(anim); }
  a = Math.max(FIRST, a); z = Math.min(END, z); if (z - a < 12) { const m = (a + z) / 2; a = m - 6; z = m + 6; if (z > END) { z = END; a = z - 12; } }
  const id = ++setWin.id; if (!anim || calm.matches) { S.win = [a, z]; return drawTime(); }
  const [a0, z0] = S.win.map(u), a1 = u(a), z1 = u(z), t0 = performance.now();
  const f = t => { if (id !== setWin.id) return; const p = Math.max(0, Math.min(1, (t - t0) / 420)), q = 1 - (1 - p) ** 3; S.win = [v(a0 + (a1 - a0) * q), v(z0 + (z1 - z0) * q)]; drawTime(); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
setWin.id = 0;
function frame(anim) { // 主軸の一生が入る窓。主軸がいなければ、いまの年のまわり
  const p = P(); let a, z;
  if (full(p) && !walk) { const d = Math.max(8, (p.died - p.born) * .14); a = p.born - d; z = p.died + d; if (S.y < a || S.y > z) { a = Math.min(a, S.y - 10); z = Math.max(z, S.y + 10); } }
  else { const r = Math.max(40, (T0 - S.y) * .3); a = S.y - r; z = S.y + r; }
  if (PIN) { SPAN = spanOf(a, z); return pin(anim); }
  if (anim) setWin(a, z, true); else { setWin.id++; S.win = [Math.max(FIRST, a), Math.min(END, z)]; }
}

// ── 年代バー ──
const cv = document.createElement('canvas').getContext('2d'); cv.font = '12px "Yu Gothic UI",sans-serif';
const wc = new Map(), tw = s => { if (!wc.has(s)) wc.set(s, cv.measureText(s).width * 1.04); return wc.get(s); };
function axisSVG(y) {
  const w = wide(), used = [], out = [], [a, z] = S.win;
  for (const st of [20000, 10000, 5000, 1000, 500, 100, 50, 20, 10, 5, 1]) {
    if ((z - a) / st > 3000) break;
    for (let q = Math.ceil(Math.max(a, FIRST) / st) * st; q <= Math.min(z, THIS_YEAR); q += st) { if (!q) continue; const x = X(q); if (x < gut() || x > w - 14 || used.some(m => Math.abs(m - x) < 54)) continue; used.push(x); out.push(`<line x1="${x}" x2="${x}" y1="6" y2="${y - 11}" stroke="#ffffff12"/><text class="ax" x="${x}" y="${y}" text-anchor="middle">${Y4(q)}</text>`); }
  }
  return out.join('');
}
// 年齢の札：暗い地＋細い縁。年の線にぴったり付ける（2026-11-04 決定の形）
function flag(x, y, t, c) { const w = tw(t) + 9, l = x + w > wide() - 2; return `<rect x="${l ? x - w : x}" y="${y - 8}" width="${w}" height="16" fill="#050c16" stroke="${c}"/><text x="${(l ? x - w : x) + 5}" y="${y + 4}" style="fill:${c};font-weight:600">${t}</text>`; }
const evYears = p => { if (evYears.id === p?.id) return evYears.v; const m = {}; if (full(p)) { persons.forEach(q => { if (q !== p) (baseEvents[q.id] || []).forEach(e => { if (e.y >= p.born && e.y <= p.died && status(q, e.y) === 'alive') m[e.y] = (m[e.y] || 0) + (e.k === 'curated' ? 3 : 1); }); }); worldEv.forEach(e => { if (e.y >= p.born && e.y <= p.died) m[e.y] = (m[e.y] || 0) + 3; }); } evYears.id = p?.id; return evYears.v = m; };
function drawBar() {
  $('#span').textContent = `${Y4(Math.max(FIRST, Math.round(S.win[0])) || 1)} – ${Y4(Math.min(THIS_YEAR, Math.round(S.win[1])) || 1)}`;
  const H = HT, w = wide(), [a, z] = S.win, p = P(), o = O(), out = [], x = nx(), mob = small.matches, L = H < 108 ? [14, 30, 45, 60, H - 21] : [16, 36, 55, 71, H - 21], cx = q => Math.max(gut(), Math.min(w - 4, X(Math.max(FIRST, Math.min(END, q)))));
  out.push(axisSVG(H - 3));
  const bar = (q, y, c, f) => { if (!q || q.died < a || q.born > z) return ''; if (!full(q)) return ''; const x0 = cx(q.born), x1 = cx(q.died); return `<rect x="${x0}" y="${y - 5}" width="${Math.max(2, x1 - x0)}" height="10" rx="2" fill="${f}" stroke="${c}" ${rough(q) ? 'stroke-dasharray="4 3"' : ''}/>`; };
  if (p) { out.push(bar(p, L[0], '#66e0ff', 'rgba(102,224,255,.34)'), life(p).filter(e => e.y >= a && e.y <= z).map(e => `<circle cx="${X(e.y)}" cy="${L[0]}" r="3" fill="#c8f4ff"><title>${yearText(e.y)}　${esc(e.t)}</title></circle>`).join('')); }
  if (o) { out.push(bar(o, L[1], '#fff', 'rgba(255,255,255,.2)')); if (full(o) && full(p)) { const s = Math.max(o.born, p.born), t = Math.min(o.died, p.died); if (t > s && t > a && s < z) out.push(`<rect x="${cx(s)}" y="${L[1] - 5}" width="${Math.max(1, cx(t) - cx(s))}" height="10" rx="2" fill="#ffffff66"><title>重なる年 ${gap(s, t)} 年</title></rect>`); } }
  const lk = S.k[0] === 'e' ? new Set([...W.before(S.k.slice(2)).map(l => l.a), ...W.after(S.k.slice(2)).map(l => l.b)]) : new Set(), cur = S.k[0] === 'e' ? S.k.slice(2) : '';
  const top = z - a > 900 ? 1 : z - a > 260 ? 2 : 3;
  data.events.forEach(e => { if (e.y < a || e.y > z || e.w > top && !lk.has(e.id) && e.id !== cur) return; const me = e.id === cur; out.push(`<circle data-go="e:${e.id}" cx="${X(e.y)}" cy="${e.lane === 'jp' ? L[2] : L[3]}" r="${me ? 5 : e.w === 1 ? 3.2 : 2.4}" fill="${me ? '#fff' : lk.has(e.id) ? '#c79bff' : 'var(--world)'}" ${me ? 'stroke="var(--world)" stroke-width="2"' : ''}><title>${esc(e.name)}　${spanText(e)}</title></circle>`); });
  const m = evYears(p); for (const q in m) if (q >= a && q <= z) { const h = Math.min(10, 2 + m[q] * 1.5); out.push(`<rect x="${X(+q) - 1}" y="${L[4] - h + 4}" width="2" height="${h}" fill="var(--worldL)" opacity=".8"><title>${yearText(+q)}　同じ時代を生きた人の出来事や作品 ${m[q]}</title></rect>`); }
  if (!mob) out.push([[p ? '主軸' : '', L[0]], [o ? '選んだ人' : '', L[1]], ['日本', L[2]], ['世界', L[3]], [p ? '同時代' : '', L[4]]].map(([t, y]) => t ? `<text x="0" y="${y + 4}">${t}</text>` : '').join(''));
  const name = (q, y, c) => q && full(q) && q.died >= a && q.born <= z ? `<text class="halo" x="${Math.max(gut(), Math.min(w - tw(nick(q)) - 12, cx(q.born) + 6))}" y="${y + 4}" style="fill:${c};font-size:11px;font-weight:600">${esc(nick(q))}</text>` : '';
  out.push(name(p, L[0], '#eafaff'), name(o, L[1], '#fff'));
  if (x >= gut() - 2 && x <= w) { out.push(`<line x1="${x}" x2="${x}" y1="4" y2="${H - 14}" class="hari"/><path d="M${x - 5},0h10l-5,7z" class="hari"/>`); if (p) out.push(flag(x, L[0], ageShort(p, S.y), '#66e0ff')); if (o) out.push(flag(x, L[1], ageShort(o, S.y), '#ffffff')); }
  tl.setAttribute('viewBox', `0 0 ${w} ${H}`); tl.innerHTML = out.join('');
  tl.setAttribute('aria-valuenow', S.y); tl.setAttribute('aria-valuetext', yearText(S.y));
}
function drawHead() {
  const p = P(), o = O(); $('#miniYear').textContent = Y4(S.y); $('#tlYear').innerHTML = S.y < 0 ? _(`<small>前</small>${-S.y}`, `${-S.y}<small>BC</small>`) : S.y;
  const era = W.agesAt(S.y).filter(g => g.lane === 'jp').sort((a, b) => a.w - b.w)[0];
  const g = !EN && gengo(S.y); $('#tlEra').innerHTML = [g || era && `日本は${era.short}`, p && `${nick(p)} ${ageShort(p, S.y)}`, o && `${nick(o)} ${ageShort(o, S.y)}`, S.who && _(`${whoName()}だけ表示`, `${whoName()} only`)].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('<i> ／ </i>');
}

// ── 帯：同時代の人を一生の長さで並べる／出来事を地域ごとに流す ──
const domains = [...new Set(basePersons.flatMap(p => p.domain || []))];
// ── 人の篩：帯・地球の点・同時代の人に、同じ篩をかける。主軸の人と選んだ人は、いつも残す ──
const WHO = { '': _('すべての人', 'Everyone'), j: _('日本の人', 'People of Japan'), x: _('日本の外の人', 'People outside Japan'), a: _('画家', 'Painters'), aj: _('日本の画家', 'Painters of Japan'), ax: _('日本の外の画家', 'Painters outside Japan') };
const who = p => { const w = S.who; if (!w) return true; if (!(w in WHO)) return (p.domain || []).includes(w); return (w[0] !== 'a' || !!STANCE[p.id]) && (!w.includes('j') || jp(p)) && (!w.includes('x') || !jp(p)); };
const whoName = () => WHO[S.who] ?? S.who, whoOpts = () => { const o = ([a, b]) => `<option value="${a}" ${a === S.who ? 'selected' : ''}>${b}</option>`; return Object.entries(WHO).map(o).join('') + `<optgroup label="${_('分野', 'Field')}">${domains.map(d => o([d, d])).join('')}</optgroup>`; };
const stance = p => STANCE[p.id] ? `<p class="stance"><b>${_('画家として', 'As a painter')}</b>${esc(STANCE[p.id][EN ? 1 : 0])}</p>` : '';
const relOf = id => { // 関係の記録：同じ出来事にかかわった人＋特化データの P-LINK
  const m = new Map(); W.eventsOf(id).forEach(e => e.p.forEach(q => { if (q !== id) (m.get(q) || m.set(q, []).get(q)).push(e); })); return m;
};
const la = new Map(), lifeAll = id => la.get(id) || la.set(id, W.lifeOf(id)).get(id);
function rowBar(p, i, cls, always) {
  const w = wide(), y = 5 + i * 19, a = Math.max(-40, X(Math.max(p.born, S.win[0] - 1e4))), z = Math.min(w + 40, X(Math.min(p.died, THIS_YEAR))), n = p.ja || p.en, yr = `${Y4(p.born)}–${Y4(p.died)}${rough(p) ? KORO : ''}`;
  if (z < 0 || a > w) return `<g class="b" data-go="p:${p.id}"><text x="${z < 0 ? 8 : w - 8}" y="${y + 12}" text-anchor="${z < 0 ? 'start' : 'end'}">${z < 0 ? '← ' : ''}${esc(n)}${z < 0 ? '' : ' →'}</text></g>`;
  const al = W.alive(p, S.y), inw = z - Math.max(a, 0), nw = tw(n), inside = inw > nw + 14, tx = inside ? Math.max(a, 0) + 7 : z + nw + 8 < w ? z + 6 : a - 6, tk = always || inw > 80 ? lifeAll(p.id).filter(e => e.y >= p.born && e.y <= p.died) : [], x = nx();
  const ag = al && W.exact(p) ? `<text class="ag" ${small.matches ? `x="${w - 8}" text-anchor="end"` : x > w - 50 ? `x="${x - 5}" text-anchor="end"` : `x="${x + 5}"`} y="${y + 12}">${gap(p.born, S.y)}</text>` : '';
  return `<g class="b ${cls} ${rough(p) ? 'fz' : ''} ${al ? 'al' : ''}" data-go="p:${p.id}"><title>${esc(n)}　${yr}　${esc(p.desc)}</title><rect class="life" x="${a}" y="${y}" width="${Math.max(3, z - a)}" height="15" rx="2"/>${tk.map(e => `<rect class="tk" x="${X(e.y) - 1}" y="${y + 1}" width="2" height="13"><title>${yearText(e.y)}　${esc(e.t)}</title></rect>`).join('')}<text class="halo" x="${tx}" y="${y + 12}" ${!inside && tx < a ? 'text-anchor="end"' : ''}>${esc(n)}${inw > nw + tw(yr) + 60 ? `<tspan class="yr" dx="8">${yr}</tspan>` : ''}</text>${ag}</g>`;
}
function drawPeople() {
  const f = P(), o = O(), rel = f ? relOf(f.id) : new Map();
  const l = persons.filter(p => p !== f && p !== o && full(p) && who(p) && (full(f) ? p.born <= f.died && p.died >= f.born : W.alive(p, S.y))).sort((a, b) => a.born - b.born || a.died - b.died);
  const head = [full(f) && [f, 'foc'], full(o) && [o, 'two']].filter(Boolean), hh = head.length * 19 + (head.length ? 7 : 0);
  $('#plot').innerHTML = (hh ? `<svg class="keep" height="${hh}">${head.map(([p, c], i) => rowBar(p, i, c, true)).join('')}</svg>` : '') + `<svg height="${l.length * 19 + 14}">${l.map((p, i) => rowBar(p, i, rel.has(p.id) ? 'rl' : '')).join('')}</svg>`;
  drawPeople.first = Math.max(0, l.findIndex(p => W.alive(p, S.y))) * 19;
  $('#cap').textContent = EN && S.who ? `${whoName()}: ${l.length} ${full(f) ? 'whose lives overlapped with ' + f.ja : 'alive in ' + yearText(S.y)}` : full(f) ? `${S.who ? whoName() + '：' : ''}${f.ja}と同じ時代を生きた ${l.length} 人。紫は同じ出来事にかかわった人、橙の印は本人の出来事` : `${S.who ? whoName() + '：' : ''}${yearText(S.y)}に生きていた ${l.length} 人`;
}
function drawFlow() {
  const w = wide(), out = [], pos = new Map(), L = new Set(), s = S.k[0] === 'e' ? S.k.slice(2) : '', [a, z] = S.win, wl = (walk?.L || []).map(x => x.k).filter(k => k?.[0] === 'e').map(k => k.slice(2));
  if (s && !wl.length) { W.before(s).forEach(l => L.add(l.a)); W.after(s).forEach(l => L.add(l.b)); } wl.forEach(i => L.add(i));
  const cur = s; let y = 4, gone = 0;
  const fit = (rows, x0, x1) => { let r = rows.findIndex(q => q.every(([p, t]) => x1 < p || x0 > t)); if (r < 0) { r = rows.length; rows.push([]); } return r; };
  for (const [lane, name] of Object.entries(LANES)) {
    out.push(`<line x1="0" x2="${w}" y1="${y + .5}" y2="${y + .5}" stroke="#ffffff14"/><text class="lane" x="6" y="${y + 13}">${name}</text>`); y += 18; const ar = [];
    data.ages.filter(g => g.lane === lane && g.z >= a && g.y <= z).sort((p, q) => p.w - q.w || (q.z - q.y) - (p.z - p.y)).forEach(g => { const x0 = Math.max(-4, X(Math.max(g.y, a))), x1 = Math.min(w + 4, X(Math.min(g.z, z))); if (x1 - x0 < 6) return; const r = fit(ar, x0 + 1, x1 - 1); if (r > 2) { ar.length = 3; return; } ar[r].push([x0 + 1, x1 - 1]);
      out.push(`<g class="a ${S.k === 'a:' + g.id ? 'sel' : ''}" data-go="a:${g.id}"><title>${esc(g.name)}　${spanText(g)}</title><rect x="${x0}" y="${y + r * 18}" width="${x1 - x0}" height="16"/>${tw(g.short) + 8 < x1 - x0 ? `<text x="${Math.max(x0, 0) + 6}" y="${y + r * 18 + 12}">${esc(g.short)}</text>` : ''}</g>`); });
    y += ar.length * 18 + 2; const er = [];
    data.events.filter(e => e.lane === lane && e.z >= a && e.y <= z && (!S.pick || e.th === S.pick || L.has(e.id) || e.id === cur)).sort((p, q) => (q.id === cur) - (p.id === cur) || L.has(q.id) - L.has(p.id) || p.w - q.w || p.y - q.y).forEach(e => {
      const hot = e.id === cur || L.has(e.id), x0 = X(Math.max(e.y, a)), x1 = Math.max(x0 + 7, X(Math.min(e.z, z))), t = tw(e.name) + 8, right = x1 + t < w - 4, l0 = right ? x0 - 5 : x0 - t - 5, r0 = right ? x1 + t : x1 + 3, r = fit(er, l0, r0);
      if (r >= 4 && !hot) { er.length = Math.min(er.length, 4); gone++; return; } er[r].push([l0, r0]); const cy = y + r * 17 + 9; pos.set(e.id, [x0, cy]);
      out.push(`<g class="e w${e.w} ${e.id === cur ? 'sel' : L.has(e.id) ? 'lk' : ''}" data-go="e:${e.id}"><title>${esc(e.name)}　${spanText(e)}</title>${x1 - x0 > 8 ? `<rect x="${x0}" y="${cy - 3}" width="${x1 - x0}" height="6" rx="1"/>` : `<circle cx="${x0}" cy="${cy}" r="${e.id === cur ? 5 : 3.5}"/>`}<text x="${right ? x1 + 4 : x0 - 7}" y="${cy + 4}" ${right ? '' : 'text-anchor="end"'}>${esc(e.name)}</text></g>`); });
    y += er.length * 17 + 6;
  }
  const wire = (p, q) => { const A = pos.get(p), B = pos.get(q); if (A && B) { const m = (A[0] + B[0]) / 2; out.unshift(`<path class="wire" d="M${A}C${m},${A[1]} ${m},${B[1]} ${B}"/>`); } };
  if (wl.length) wl.slice(1).forEach((q, i) => wire(wl[i], q)); else if (s) { W.before(s).forEach(l => wire(l.a, s)); W.after(s).forEach(l => wire(s, l.b)); }
  $('#plot').innerHTML = `<svg class="${L.size ? 'haslink' : ''}" height="${y}">${out.join('')}</svg>`;
  $('#cap').textContent = L.size ? '紫は、選んだ出来事とつながるもの' : gone ? `入りきらない ${gone} 件は、拡大すると出ます` : ''; return pos.get(cur);
}
let lastRows = '';
let tq = 0; const drawTime = () => { tq ||= requestAnimationFrame(() => { tq = 0; paintTime(); }); };
function paintTime() {
  if (PIN && pin.y !== S.y) return pin(true);
  drawBar(); if (!S.rows) return; const pos = S.mode === 'people' ? drawPeople() : drawFlow(), R = $('#rows'), key = S.mode + S.p + S.o + S.k + (walk?.i ?? '');
  const x = nx(); $('#line').style.left = x + OFF + 'px'; $('#line').style.visibility = x < 0 || x > wide() ? 'hidden' : '';
  if (lastRows !== key) { const first = !lastRows.startsWith(S.mode + S.p); lastRows = key; if (S.mode === 'people') { if (first) R.scrollTop = drawPeople.first; } else if (pos && (pos[1] < R.scrollTop + 20 || pos[1] > R.scrollTop + R.clientHeight - 20)) R.scrollTop = pos[1] - R.clientHeight / 2; }
}

// ── 左：WORLD EVENTS と W-LINK ──
const row = (k, y, name, note, tag, cls = '', side = '') => `<button class="r ${cls}" data-go="${k}"><i>${y}</i><span>${esc(name)}${tag ? `<span class="k">${esc(tag)}</span>` : ''}${note ? `<em>${esc(note)}</em>` : ''}</span>${side ? `<small>${side}</small>` : ''}</button>`;
const evRow = (e, note, tag, cls = '') => row('e:' + e.id, EN && e.ab ? 'c. ' + Y4(e.y) : Y4(e.y) + (e.ab ? '頃' : ''), e.name, note, tag, cls + (S.k === 'e:' + e.id ? ' sel' : ''));
function sameYear(y) { // 年まで分かる、同時代の人の出来事と作品（Wikidata）
  const out = []; persons.forEach(p => { if (status(p, y) === 'alive') (baseEvents[p.id] || []).forEach(e => { if (e.y === y) out.push({ p, e }); }); }); worldEv.forEach(e => { if (e.y === y) out.push({ p: null, e }); });
  return out.sort((a, b) => (b.p?.id === S.p) - (a.p?.id === S.p) || (b.e.k === 'curated') - (a.e.k === 'curated'));
}
let sameNow = [];
function drawEvents() {
  const n = tol(S.y, S.kk), l = W.around(S.y, S.kk), by = {}; l.forEach(e => (by[e.lane] ||= []).push(e)); sameNow = sameYear(S.y);
  $('#evSub').innerHTML = `${yearText(S.y)}${n ? _(`・前後 ${n} 年`, ` ± ${n}`) : ''}`;
  const near = l.length ? '' : `<p class="note">この幅に入る出来事は、まだ書いていません。いちばん近いのは</p>` + data.events.slice().sort((a, b) => W.dist(a, S.y) - W.dist(b, S.y)).slice(0, 4).sort((a, b) => a.y - b.y).map(e => evRow(e)).join('');
  const own = sameNow.map(({ p, e }, i) => `<button class="r ${p?.id === S.p ? 'mine' : ''}" data-same="${i}"><i>${p ? ageShort(p, S.y) : ''}</i><span><b>${esc(p ? p.ja : e.who?.ja || _('世界の出来事', 'World'))}</b>　${esc(e.ja || e.en)}<span class="k">${KIND[e.k]}</span>${e.pl ? '<span class="pin"></span>' : ''}${e.why ? `<em>${esc(e.why)}</em>` : ''}</span></button>`).join('');
  $('#evList').innerHTML = `<div class="g wr">${_('見る年の幅', 'Span of years')}　<span class="wq"><button data-kk=".5" title="見る年の幅をせまく">−</button><button data-kk="2" title="見る年の幅をひろく">＋</button></span></div>` + (own ? `<div class="g">${_(`${yearText(S.y)}の、人の出来事と作品`, `People’s events and works in ${yearText(S.y)}`)}　${sameNow.length}</div>` + own : '') + near + Object.entries(LANES).filter(([k]) => by[k]).map(([k, t]) => `<div class="g">${t}</div>` + by[k].slice(0, 7).sort((a, b) => a.y - b.y).map(e => evRow(e, '', '', e.y <= S.y && S.y <= e.z ? 'now' : '')).join('')).join('');
}
function drawLinks() {
  const L = $('#wlList'); let h = '';
  if (S.k[0] === 'e') {
    const e = obj(S.k), B = W.before(e.id), A = W.after(e.id), M = W.meanwhile(e); h = `<p class="top">${esc(e.name)}</p>` + (B.length ? '<div class="g">ここへ来るまで</div>' + B.map(l => evRow(W.ev.get(l.a), l.why, l.k, 'v')).join('') : '') + (A.length ? '<div class="g">ここから先へ</div>' + A.map(l => evRow(W.ev.get(l.b), l.why, l.k, 'v')).join('') : '')
      + (B.length + A.length ? '' : '<p class="note">前後のつながりは、まだ書いていません。</p>') + '<div class="g">同じころ、別の場所で（つながりは意味しません）</div>' + M.map(x => evRow(x, '', LANES[x.lane])).join('');
  } else if (S.p) {
    const p = P(), E = W.eventsOf(p.id).slice().sort((a, b) => a.y - b.y), ids = new Set(E.map(e => e.id)); 
    const seen = new Set(), out = []; E.forEach(e => { W.before(e.id).forEach(l => { if (!ids.has(l.a) && !seen.has(l.a)) { seen.add(l.a); out.push([W.ev.get(l.a), l, `→ ${e.name}`]); } }); W.after(e.id).forEach(l => { if (!ids.has(l.b) && !seen.has(l.b)) { seen.add(l.b); out.push([W.ev.get(l.b), l, `← ${e.name}`]); } }); });
    h = E.length ? `<div class="g">この人がかかわった出来事</div>` + E.map(e => evRow(e, '', '', 'v')).join('') + (out.length ? '<div class="g">その前と、その先</div>' + out.sort((a, b) => a[0].y - b[0].y).map(([e, l, t]) => evRow(e, l.why, '', 'v')).join('') : '') : '<p class="note">この人がかかわる出来事は、まだ書いていません。出来事を選ぶと、その前後のつながりがここに出ます。</p>';
  } else { h = '<p class="note">出来事を選ぶと、そこへ来るまでと、その先が、理由と一緒にここに出ます。</p>' + W.around(S.y, 4).filter(e => W.before(e.id).length + W.after(e.id).length > 2).slice(0, 8).map(e => evRow(e, '', '', 'v')).join(''); }
  L.innerHTML = h;
}

// ── 右：FOCUS PERSON と P-LINK ──
function life(p) {
  if (life.id === p.id && life.sp === SP) return life.v;
  const l = W.lifeOf(p.id).filter(x => p.d == null || x.y <= p.d[1]).map(x => ({ y: x.y, t: x.t, e: x.e, tag: x.k && KIND[x.k] }));
  if (SP?.events) SP.events.forEach(x => l.push({ y: x.year, t: x.title, pl: x.lat != null ? { lat: x.lat, lng: x.lng } : null }));
  if (p.born != null && !l.some(x => x.y === p.born && /誕生|生|born|birth/i.test(x.t))) l.push({ y: p.born, t: _('生まれる', 'Born') + (p.bpl ? _(`（${p.bpl.name}）`, ` (${p.bpl.name})`) : ''), pl: p.bpl, w: 'b' });
  if (p.died != null && !l.some(x => x.y === p.died && /没|死|die|death/i.test(x.t))) l.push({ y: p.died, t: _('亡くなる', 'Dies') + (p.dpl ? _(`（${p.dpl.name}）`, ` (${p.dpl.name})`) : ''), pl: p.dpl, w: 'd' });
  life.id = p.id; life.sp = SP; return life.v = l.sort((a, b) => a.y - b.y || (b.w === 'b') - (a.w === 'b') || (a.w === 'd') - (b.w === 'd'));
}
const placeB = (p, w, sh) => { const pl = w === 'b' ? p.bpl : p.dpl; return `<button class="b" data-fly="${p.id},${w}" ${pl?.lat == null ? 'disabled' : ''}>${w === 'b' ? sh ? _('生', 'Born') : _('生まれた所', 'Birthplace') : sh ? _('没', 'Died') : _('亡くなった所', 'Place of death')}${_('：', ': ')}${pl ? esc(pl.name) : _('記録なし', 'no record')}</button>`; };
function drawFocus() {
  const p = P(), H = $('#fpHead'), L = $('#lifeList');
  if (!p) {
    const al = persons.filter(q => status(q, S.y) === 'alive');
    H.innerHTML = `<div class="nm">${_(yearText(S.y) + 'の世界', 'The world in ' + yearText(S.y))}</div><p class="desc">主軸の人はいません。「同時代の人」から選んで「主軸にする」と、その一生を中心に、地球と年代バーが並び直します。</p>`;
    L.innerHTML = '<div class="g">この年にあった国と時代</div>' + W.agesAt(S.y).filter(g => g.w < 3).map(g => row('a:' + g.id, '', g.name, spanText(g), LANES[g.lane], S.k === 'a:' + g.id ? 'sel' : '')).join('') + `<p class="note">この年に生きていた基本人物は ${al.length} 人です。</p>`; if (drawFocus.at !== 'none') { drawFocus.at = 'none'; $('#fpBody').scrollTop = 0; } return;
  }
  const nm = SP?.nameAt?.(S.y), img = PORTRAIT[p.id];
  H.innerHTML = `<div class="fp">${img ? `<img src="${new URL(img, root)}" alt="${esc(p.ja)}の肖像">` : ''}<div><div class="nm" ${p.ja.length > 9 ? 'style="font-size:16px"' : ''}>${esc(p.ja)}</div><div class="yrs">${lifeText(p)}</div><div class="agel">${yearText(S.y)}　<b>${ageShort(p, S.y)}</b>${nm ? `<br><small>${_('このころの名：', 'Name at this time: ')}${esc(nm)}</small>` : ''}</div>${img ? '' : `<p class="desc">${esc(p.desc)}</p>`}</div></div>${img ? `<p class="desc">${esc(p.desc)}</p>` : ''}${stance(p)}<dl class="facts"><dt>地域</dt><dd>${esc(p.region)}</dd><dt>分野</dt><dd>${esc((p.domain || []).join(_('・', ', ')))}</dd></dl>${PROFILES[p.id]?.deep ? `<a class="deep" href="${focusHref(PROFILES[p.id].deep[0], root)}">${_(PROFILES[p.id].deep[1] + ' で詳しく見る', 'Open the ' + PROFILES[p.id].deep[2])} →</a>` : ''}<div class="acts">${placeB(p, 'b', 1)}${placeB(p, 'd', 1)}<button class="b" data-pin="p:${p.id}">${S.pins.includes('p:' + p.id) ? '机から外す' : '机に留める'}</button><button class="b" data-route="p:${p.id}">辿る</button><button class="b" data-main="" title="主軸の人を外して、年だけで見る">主軸を外す</button></div>`;
  const l = life(p); let last = -1; l.forEach((x, i) => { if (x.y <= S.y) last = i; });
  const wo = full(p) ? W.worldOf(p) : [];
  L.innerHTML = '<div class="g">LIFE　この人の年表</div>' + l.map((x, i) => `<button class="r c ${i === last ? 'near' : x.y > S.y ? 'fut' : ''}" ${x.e ? `data-go="e:${x.e}"` : `data-year="${x.y}" data-li="${i}"`}><i>${Y4(x.y)}</i><span>${esc(x.t)}${x.tag ? `<span class="k" style="border-color:var(--focus);color:var(--focusL)">${x.tag}</span>` : ''}</span><small>${W.exact(p) && x.y > p.born && x.y <= (p.died ?? x.y) ? _(gap(p.born, x.y) + '歳', gap(p.born, x.y)) : ''}</small></button>`).join('')
    + (wo.length ? '<div class="g">この人が生きた世界（本人が知っていたとは限りません）</div>' + wo.map(e => evRow(e)).join('') : '')
    + `<p class="note">生没年・場所・説明は ${p.qid ? `<a href="https://www.wikidata.org/wiki/${p.qid}" target="_blank" rel="noopener">Wikidata</a>` : 'History OS の各 Focus'} から。</p>`;
  if (drawFocus.at !== p.id + last) { drawFocus.at = p.id + last; const n = L.querySelector('.near'); const B = $('#fpBody'); if (n && B.dataset.id === p.id && B.scrollTop > 20) { const r = n.getBoundingClientRect(), q = B.getBoundingClientRect(); if (r.top < q.top || r.bottom > q.bottom) B.scrollTop += r.top - q.top - q.height * .5; } else if (B.dataset.id !== p.id) B.scrollTop = 0; B.dataset.id = p.id; }
}
function drawPLink() {
  const p = P(), y = S.y, G = S.p ? S.gen : 'same', L = $('#plList'), rel = p ? relOf(p.id) : new Map(); let h = '', hr = '';
  $$('#gen .tgl').forEach(b => b.classList.toggle('on', b.dataset.gen === G)); $('#gen').hidden = !p;
  const cls = (q, r) => `p ${r ? 'rel' : ''} ${S.o === q.id ? 'sel' : ''}`;
  if (p) { // 上の段＝関係の記録がある人（紫）
    const sp = (SP?.links || []).filter(l => !l.base || !rel.has(l.base)), n = rel.size + sp.length;
    if (n) hr += `<div class="g">関係の記録がある人　${n}人</div>` + [...rel].map(([id, E]) => [W.pe.get(id), E]).sort((a, b) => (a[0].born ?? 0) - (b[0].born ?? 0)).map(([q, E]) => `<button class="r ${cls(q, 1)}" data-go="p:${q.id}"><span><b>${esc(q.ja)}</b><em>${esc(E.slice(0, 2).map(e => e.name).join('、'))}</em></span><small>${ageShort(q, y)}</small></button>`).join('')
      + sp.sort((a, b) => a.birth - b.birth).map(l => l.base ? `<button class="r ${cls({ id: l.base }, 1)}" data-go="p:${l.base}"><span><b>${esc(l.name)}</b><em>${l.rel ? esc(l.rel) + '　' : ''}${l.from === l.to ? l.from : l.from + '–' + l.to}${l.cert === 'documented' ? '' : _('（概略）', ' (approx.)')}</em></span><small>${ageShort(W.pe.get(l.base), y)}</small></button>` : `<div class="r p rel"><span><b>${esc(l.name)}</b><em>${l.rel ? esc(l.rel) + '　' : ''}${l.from === l.to ? l.from : l.from + '–' + l.to}${l.cert === 'documented' ? '' : _('（概略）', ' (approx.)')}　${esc(l.note || '')}</em></span><small>${ageShort({ born: l.birth, died: l.death, b: [l.birth, l.birth], d: [l.death, l.death] }, y)}</small></div>`).join('');
  }
  const near = q => p && (q.domain || []).some(d => (p.domain || []).includes(d)); // 同じ分野の人を先に
  let l = persons.filter(q => q !== p && who(q) && (G === 'same' ? status(q, y) === 'alive' : p?.born != null && q.born != null && (G === 'prev' ? p.born - q.born >= 20 && p.born - q.born <= 50 : q.born - p.born >= 20 && q.born - p.born <= 50)));
  l = l.sort((a, b) => near(b) - near(a) || a.born - b.born);
  const uns = G === 'same' ? persons.filter(q => q !== p && who(q) && status(q, y) === 'unsure') : [], pr = q => `<button class="r ${cls(q, 0)}" data-go="p:${q.id}"><span><b>${esc(q.ja)}</b><em>${esc((q.domain || []).join('・'))}　${lifeText(q)}</em></span><small>${ageShort(q, y)}</small></button>`;
  $('#plSub').innerHTML = `<b>${l.length}</b>${_('人', '')}${uns.length ? `　<small>${_(`${uns.length}人は判定できない`, `${uns.length} uncertain`)}</small>` : ''}`;
  h += `<div class="g">${G === 'same' ? _(`${yearText(y)}に生きていた人`, `Alive in ${yearText(y)}`) : G === 'prev' ? '20〜50年 前に生まれた人' : '20〜50年 後に生まれた人'}</div><p class="note">${G === 'same' ? '同じ年に生きていたことは、関係を意味しません。' : '世代の近さで並べたもので、関係を意味しません。'}${near.length && p ? '同じ分野の人を先に出しています。' : ''}</p>`;
  const lim = S.all ? 999 : 6; [[_('日本', 'Japan'), l.filter(jp)], [_('日本の外', 'Outside Japan'), l.filter(q => !jp(q))]].forEach(([t, a]) => { if (a.length) h += `<div class="g">${t}　${a.length}</div>` + a.slice(0, lim).map(pr).join(''); });
  if (l.length > 12 || uns.length) h += `<button class="more" data-all>${S.all ? _('少なく見る', 'Show fewer') : _(`すべて見る（${l.length}人${uns.length ? `・判定できない ${uns.length}人` : ''}）`, `Show all (${l.length}${uns.length ? ` + ${uns.length} uncertain` : ''})`)}</button>`;
  if (S.all && uns.length) h += `<div class="g">生没年が粗く、判定できない人　${uns.length}</div>` + uns.map(pr).join('');
  if (SP?.world) { const w = SP.world.filter(x => x.birth <= y && y <= x.death); if (w.length) hr += `<div class="g">WORLD ART　この年に生きていた海外の画家</div>` + w.map(x => `<div class="r p"><span><b>${esc(x.name)}</b><em>${esc(x.country)}　${x.birth}–${x.death}。${esc(x.note || '')}</em></span><small>${_(y - x.birth + '歳', 'age ' + (y - x.birth))}</small></div>`).join(''); }
  L.innerHTML = h; $('#rlList').innerHTML = hr || `<p class="note">${p ? '関係の記録は、まだ入っていません。同じ時代の人は、左の欄にいます。' : '主軸の人を選ぶと、関係の記録がある人がここに出ます。'}</p>`;
  $$('[data-lk]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lk === S.lk))); $('#rlList').hidden = S.lk !== 'p'; $('#wlList').hidden = S.lk !== 'w';
}

// ── カード ──
const cards = new Map(), SIZE = '<button data-fs="-1" title="文字を小さく">A−</button><button data-fs="1" title="文字を大きく">A＋</button>';
const wiki = o => !o.wiki ? '' : EN ? (o.q ? `<a href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/${o.q}" target="_blank" rel="noopener">Wikipedia</a> · <a href="https://www.wikidata.org/wiki/${o.q}" target="_blank" rel="noopener">Wikidata</a>` : `<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(o.name || o.ja)}" target="_blank" rel="noopener">Search Wikipedia</a>`) : `<a href="https://ja.wikipedia.org/w${o.q ? 'iki/' + encodeURIComponent(o.wiki.replace(/ /g, '_')) : '/index.php?search=' + encodeURIComponent(o.wiki)}" target="_blank" rel="noopener">ウィキペディア${o.q ? '' : 'で探す'}</a>${o.q ? `・<a href="https://www.wikidata.org/wiki/${o.q}" target="_blank" rel="noopener">Wikidata</a>` : ''}`;
const chk = e => e.chk?.s === 'ok' ? '年は、Wikidata にある年と合っています。' : e.chk?.s === 'near' ? _(`Wikidata の年は${esc(e.chk.t)}です。`, `Wikidata gives ${/^前/.test(e.chk.t) ? parseInt(e.chk.t.slice(1)) + ' BC' : parseInt(e.chk.t) || 'another year'}.`) : e.chk?.s === 'note' ? esc(e.chk.t) : 'この年は、外の記録と機械で照らせていません。';
const pinB = k => `<button class="b" data-pin="${k}">${S.pins.includes(k) ? '机から外す' : '机に留める'}</button>`;
const pRow = (p, y) => `<button class="r p rel" data-go="p:${p.id}"><span><b>${esc(p.ja)}</b><em>${esc(p.desc)}</em></span><small>${ageShort(p, y)}</small></button>`;
// 出来事に添える画像。押すと拡大し、出どころと権利を出す。つらい場面のあるもの（soft）は、押すまで出さない
const figure = id => { const m = eventImages[id]; if (!m) return ''; const t = esc(_(m.ja, m.en)), n = esc(_(m.nja, m.nen));
  return m.soft ? `<p class="fig soft"><button class="b" data-img="${id}">${_('画像を見る', 'View image')}</button><small>${t}${_('。つらい場面があります', '. Distressing scene')}</small></p>`
    : `<figure class="fig"><button data-img="${id}" aria-label="${_('画像を大きく見る：', 'Enlarge image: ')}${t}"><img src="${new URL(`assets/events/${id}.jpg`, root)}" width="${m.w}" height="${m.h}" alt="${t}"></button><figcaption><b>${t}</b>${n}</figcaption></figure>`; };
let zoomFrom = null;
function bigImage(id) { const z = $('#zoom'), m = eventImages[id]; if (!id) { z.hidden = true; z.innerHTML = ''; document.querySelector(`:is(#walk,#cards) [data-img="${zoomFrom}"]`)?.focus(); zoomFrom = null; return; } play(false); zoomFrom = id;
  z.innerHTML = `<button class="b" data-img="">${_('閉じる', 'Close')}</button><img src="${new URL(`assets/events/${id}.jpg`, root)}" alt="${esc(_(m.ja, m.en))}"><p><b>${esc(_(m.ja, m.en))}</b>${esc(_(m.nja, m.nen))}<br><small>${m.by ? esc(_(m.by, m.byen)) + '　' : ''}${m.lic === 'CC0' ? 'CC0' : _('パブリックドメイン', 'Public domain')}　<a href="${esc(m.page)}" target="_blank" rel="noopener">${_('元の頁', 'Source page')}</a></small></p>`; z.hidden = false; z.querySelector('button').focus(); }
$('#zoom').addEventListener('click', e => { if (e.target.id === 'zoom' || e.target.closest('[data-img]')) bigImage(''); });
function cardHTML(k) {
  const o = obj(k); let tag, title, when, body;
  if (k[0] === 'e') {
    const B = W.before(o.id), A = W.after(o.id), T = W.strandsOf(o.id), f = FOCUS_OF_EVENT[o.id], pe = o.p.map(i => W.pe.get(i));
    tag = `WORLD EVENT　${THEMES[o.th]}`; title = o.name; when = `${spanText(o)}　${LANES[o.lane]}${o.pl ? '・' + esc(o.pl) : ''}`;
    body = `${figure(o.id)}<p class="txt">${esc(o.text)}</p><div class="acts"><button class="b main" data-fly="${k}" ${o.lat == null ? 'disabled' : ''}>地点を見る</button>${pinB(k)}<button class="b" data-route="${k}">ここから辿る</button>${f ? `<a class="b main" href="${focusHref(f[0], root)}">${_(f[1], f[2])}</a>` : ''}</div>`
      + (pe.length ? '<h4>かかわった人</h4>' + pe.map(p => pRow(p, o.y)).join('') : '') + (B.length ? '<h4>ここへ来るまで</h4>' + B.map(l => evRow(W.ev.get(l.a), l.why, l.k, 'v')).join('') : '') + (A.length ? '<h4>ここから先へ</h4>' + A.map(l => evRow(W.ev.get(l.b), l.why, l.k, 'v')).join('') : '')
      + (T.length ? '<h4>この出来事を通る問い</h4>' + T.map(t => `<button class="r v" data-strand="${t.id}" data-n="${t.s.findIndex(s => s[0] === o.id)}"><span>${esc(t.q)}<em>${esc(t.t)}</em></span></button>`).join('') : '')
      + `<p class="src">${chk(o)}${o.nu === 2 ? _('文は AI が書き、別の AI 一つが見直しました。専門家の監査はまだです。', 'Text written by AI and reviewed by one other AI; not yet audited by experts. ') : o.nu ? _('文は AI が書きました。別の AI の見直しと、専門家の監査はまだです。', 'Text written by AI; not yet reviewed by another AI or audited by experts. ') : '文は AI が書き、別の AI 二つの指摘で直しました。専門家の監査はまだです。'}確かめる入口：${wiki(o)}</p>`;
  } else if (k[0] === 'p') {
    const f = P(), rel = f && f !== o ? (relOf(f.id).get(o.id) || []) : [], ov = full(f) && full(o) && f !== o ? Math.min(f.died, o.died) - Math.max(f.born, o.born) : null, evs = (baseEvents[o.id] || []).filter(e => e.y === S.y), E = W.eventsOf(o.id);
    tag = o === f ? 'FOCUS PERSON' : rel.length ? 'P-LINK　関係の記録がある人' : 'P-LINK　同じ時代の人'; title = o.ja; when = `${lifeText(o)}　${esc(o.region)}・${esc((o.domain || []).join('・'))}`;
    body = `<p class="agel">${yearText(S.y)}　<b>${ageShort(o, S.y)}</b>${f && f !== o ? `<br>${esc(f.ja)}${_('は ', ': ')}${ageShort(f, S.y)}${ov != null ? ov >= 0 ? _(`。ともに生きた年は ${ov} 年${rough(f) || rough(o) ? 'ほど' : ''}`, `. Years in common: ${rough(f) || rough(o) ? 'about ' : ''}${ov}`) : _('。ともに生きた年はありません', '. No years in common') : ''}` : ''}</p>${PROFILES[o.id]?.deep ? `<a class="deep" href="${focusHref(PROFILES[o.id].deep[0], root)}">${_(PROFILES[o.id].deep[1] + ' で詳しく見る', 'Open the ' + PROFILES[o.id].deep[2])} →</a>` : ''}<p class="txt">${esc(o.desc)}</p>${stance(o)}${evs.map(e => `<p class="txt" style="color:var(--worldL)">${yearText(S.y)}　${esc(e.ja || e.en)}${_('（', ' (')}${KIND[e.k]}${_('）', ')')}</p>`).join('')}
    <div class="acts">${o !== f ? `<button class="b main" data-main="${o.id}">主軸にする</button>` : ''}${placeB(o, 'b')}${placeB(o, 'd')}${pinB(k)}${f && f !== o && E.length ? `<button class="b" data-path="p:${f.id},p:${o.id}">${_(`${esc(f.ja)}からの道`, `Path from ${esc(f.ja)}`)}</button>` : ''}</div>`
      + (rel.length ? '<h4>ともにかかわった出来事</h4>' + rel.map(e => evRow(e, '', '', 'v')).join('') : '') + (E.length > rel.length ? '<h4>この人の出来事</h4>' + E.filter(e => !rel.includes(e)).sort((a, b) => a.y - b.y).map(e => evRow(e)).join('') : '')
      + `<p class="src">${rel.length || o === f ? '' : '同じ時代に生きていたことは、関係を意味しません。'}生没年・場所・説明は ${o.qid ? `<a href="https://www.wikidata.org/wiki/${o.qid}" target="_blank" rel="noopener">Wikidata</a>` : 'History OS の各 Focus'} から。</p>`;
  } else {
    const E = data.events.filter(e => e.lane === o.lane && e.z >= o.y && e.y <= o.z), y = Math.max(o.y, Math.min(o.z, S.y)), same = W.agesAt(y).filter(x => x.lane !== o.lane && x.w === 1);
    tag = '国と時代'; title = o.name; when = `${spanText(o)}　${LANES[o.lane]}`;
    body = `<p class="txt">始まりと終わりの年は、よく使われる見方の一つです。国境は描いていません。</p><div class="acts"><button class="b main" data-fly="${k}">地点を見る</button>${pinB(k)}</div><h4>${_(`この間の、${LANES[o.lane]}の出来事`, `Events in ${LANES[o.lane]} in this period`)}</h4>${E.map(e => evRow(e)).join('') || '<p class="note" style="padding:0">まだ書いていません。</p>'}<h4>${_(`${yearText(y)}に、ほかの地域にあった国`, `Elsewhere in ${yearText(y)}`)}</h4>${same.map(x => row('a:' + x.id, '', x.name, '', LANES[x.lane])).join('')}<p class="src">確かめる入口：${wiki(o)}</p>`;
  }
  return `<header class="hd"><div class="tag">${tag}</div><h3>${esc(title)}</h3><div class="when">${when}</div></header><span class="ch">${SIZE}<button class="x" data-close="${k}" aria-label="閉じる">✕</button></span><div class="in">${body}</div><div class="grip"></div>`;
}
const color = k => k[0] === 'p' ? (k.slice(2) === S.p ? 'var(--focus)' : '#fff') : k[0] === 'a' ? '#8fc7de' : 'var(--world)';
const seat = c => { if (!c.dataset.moved) c.style.left = Math.min(innerWidth - 380, LEFT + c.dataset.n * 40) + 'px'; }; // 左の欄が開いていれば、その右に座る
function openCard(k) { // 留めていないカードは一枚だけ。留めたカードは画面に残る
  for (const [q, c] of cards) if (q !== k && !S.pins.includes(q)) { c.remove(); cards.delete(q); }
  let c = cards.get(k); if (!c) { c = document.createElement('article'); c.className = 'card'; scale(c, D.fs || 1); movable(c, { on: () => !small.matches, done: () => { c.dataset.moved = 1; tidy(); } }); const n = cards.size; c.dataset.n = n; seat(c); c.style.top = 92 + n * 36 + 'px'; cards.set(k, c); $('#cards').append(c); }
  refresh(k); c.querySelector('.in').scrollTop = 0; front(c); TB.peek();
}
function refresh(k) { const c = cards.get(k); if (!c || c.contains($('#to'))) return; const t = c.querySelector('.in')?.scrollTop || 0; c.innerHTML = cardHTML(k); c.classList.toggle('pinned', S.pins.includes(k)); c.style.setProperty('--cc', color(k)); c.querySelector('.in').scrollTop = t; }
function closeCard(k) { cards.get(k)?.remove(); cards.delete(k); if (S.k === k) S.k = ''; if (S.o && k === 'p:' + S.o) S.o = ''; }
// ── 欄もカードとして動く：動かした欄だけ、置いた所と大きさを覚える ──
const lay = id => D.lay[id] ||= {}; let LEFT = 76;
const TB = mountToolbox({ box: D.box ||= {}, keep, small, rows: () => S.rows, words: { all: _('すべて出す', 'Show everything'), stow: _('すべてしまう', 'Put everything away') },
  changed: () => { LEFT = TB?.left ? innerWidth < 1380 ? 334 : 376 : 76; if (document.body.classList.contains('named')) LEFT += 100; document.body.style.setProperty('--lft', LEFT + 'px'); cards.forEach(seat); measure(); globe.fit?.(); drawTime(); tidy(); } });
function layout() { $$('.panel').forEach(n => { const r = D.lay[n.id] || {}; unput(n); scale(n, r.s || 1); if (r.w && !small.matches) { n.classList.add('free'); put(n, r); } }); $$('.card').forEach(c => scale(c, D.fs || 1)); layWalk(); tidy(); }
$$('.panel').forEach(n => {
  const h = n.querySelector('.hd'); h.insertAdjacentHTML('beforeend', `<span class="ch">${SIZE}<button data-stow title="道具箱にしまう" aria-label="道具箱にしまう">−</button></span>`); n.insertAdjacentHTML('beforeend', '<div class="grip"></div>');
  movable(n, { on: () => !small.matches, start: r => { n.classList.add('free'); put(n, r); }, done: r => { Object.assign(lay(n.id), { x: r.x, y: r.y, w: r.w, h: r.h }); keep(); layout(); } });
});
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 150); });

// ── 歩く：交点の旅・問い・二つを結ぶ道は、同じ箱で進む ──
function strandWalk(id, i = 0, quiet) { const t = W.st.get(id); start({ id, kind: '問いから歩く', title: t.q, lead: t.d, L: t.s.map(([e, n]) => ({ k: 'e:' + e, y: W.ev.get(e).y, note: n })), i }, quiet); }
function pathWalk(from, to, i = 0, quiet) {
  const r = W.path(from, to); if (!r) { if (!quiet) toast('まだ書いていないつながりがあり、道が見つかりませんでした'); return; }
  let y = 0; start({ from, to, kind: '二つを結ぶ道', title: _(`${W.nameOf(from)}から${W.nameOf(to)}へ、${r.length - 1}歩`, `From ${W.nameOf(from)} to ${W.nameOf(to)} in ${r.length - 1} steps`), lead: 'この History OS に書いたつながりを、いちばん短く辿った道です。ほかの道もあります。', i, L: r.map(([k, l]) => ({ k, y: y = k[0] === 'e' ? obj(k).y : null, note: l ? (l.back ? _('さかのぼります。', 'Going back: ') : '') + l.why : '' })).map((s, n, a) => ({ ...s, y: s.y ?? (a[n + 1]?.y ?? a[n - 1]?.y) })) }, quiet);
}
function trip() { // 一生をたどり、本人の出来事・交点・同じ時代の大きな出来事の年で止まる
  const p = P(); if (!full(p)) return toast('生没年が分からない人は、たどれません'); const by = {}, add = (y, x) => { if (y >= p.born && y <= p.died) (by[y] ||= []).push(x); };
  life(p).forEach(x => add(x.y, { me: 1, k: x.e && 'e:' + x.e, t: x.t }));
  persons.forEach(q => (baseEvents[q.id] || []).forEach(e => { if (e.k === 'curated' && q !== p) add(e.y, { p: q, t: e.ja, why: e.why, pl: e.pl }); })); worldEv.forEach(e => add(e.y, { who: e.who?.ja || _('世界の出来事', 'World'), t: e.ja, why: e.why, pl: e.pl }));
  W.worldOf(p, 8).forEach(e => { if (!by[e.y]?.some(x => x.k === 'e:' + e.id)) add(e.y, { who: LANES[e.lane], k: 'e:' + e.id, t: e.name, why: e.text }); });
  const L = Object.keys(by).map(Number).sort((a, b) => a - b).map(y => ({ y, items: by[y], k: '' })), i = Math.max(0, L.findIndex(x => x.y >= S.y));
  start({ kind: '交点の旅', title: _(`${p.ja}の一生`, `The life of ${p.ja}`), trip: 1, L, i: i > L.length - 2 ? 0 : i }); play(true);
}
function start(w, quiet) { if (!quiet) mark(); walk = w; w.i = Math.max(0, Math.min(w.L.length - 1, w.i)); if (!w.trip) { S.p = w.keep || ''; S.o = ''; SP = null; } $('#cover').hidden = true; [...cards.keys()].forEach(k => S.pins.includes(k) || (cards.get(k).remove(), cards.delete(k))); if (!quiet) arrive(); }
function arrive(slow) { // 一歩ぶん：年・選んだもの・地球をそこへ
  const s = walk.L[walk.i], go = () => { if (!walk) return; if (!walk.trip) { S.k = s.k[0] === 'e' ? s.k : ''; S.o = s.k[0] === 'p' ? s.k.slice(2) : ''; } else { S.k = ''; S.o = s.items.find(x => x.p)?.p.id || ''; }
    if (!walk.trip) { const ys = walk.L.slice(Math.max(0, walk.i - 1), walk.i + 2).map(x => x.y), lo = Math.min(...ys), hi = Math.max(...ys), pad = Math.max(20, (hi - lo) * .2); setWin(lo - pad, hi + pad, !slow); }
    S.y = s.y; S.mark = null; const it = s.items?.find(x => x.pl) || s.items?.find(x => x.k && W.ev.get(x.k.slice(2)).lat != null) || s.items?.find(x => x.p), pl = walk.trip ? it ? it.pl || (it.k ? W.ev.get(it.k.slice(2)) : it.p.bpl) : P()?.bpl : s.k[0] === 'e' ? obj(s.k) : obj(s.k).bpl;
    all(); if (small.matches) tab(''); fly(pl, walk.trip ? null : undefined); };
  if (!slow || calm.matches) return go(); const y0 = S.y, t0 = performance.now(), d = Math.min(2600, 500 + Math.abs(s.y - y0) * 60), me = walk; const f = t => { if (walk !== me || !play.on) return; const q = Math.min(1, (t - t0) / d); setYear(y0 + (s.y - y0) * q); q < 1 ? requestAnimationFrame(f) : go(); }; requestAnimationFrame(f);
}
function step(n, slow) { if (!walk) return; walk.i = Math.max(0, Math.min(walk.L.length - 1, walk.i + n)); arrive(slow); }
function play(on) { clearTimeout(play.t); play.on = on; $('#play').classList.toggle('on', on); $('#play').textContent = on ? '止める ❚❚' : walk ? '続ける ▶' : '交点の旅 ▶'; if (walk) drawWalk(); if (!on || !walk) return; const s = walk.L[walk.i], n = s.items ? s.items.length * 1500 + s.items.reduce((a, x) => a + (x.why || '').length * 60, 0) : 2500 + (s.note + (s.k[0] === 'e' ? obj(s.k).text : '')).length * 85; play.t = setTimeout(() => { if (walk.i >= walk.L.length - 1) return play(false); step(1, true); play.t = setTimeout(() => play(true), calm.matches ? 100 : 3200); }, Math.min(15000, 3200 + n)); }
function stopWalk() { walk = null; S.mark = null; play(false); }
// 歩くカード：枠は一度だけ作る（自動で進む間も、つかんだままでいられる）。動かすだけなら高さは中身に合わせ、角を引いたときだけ高さを決める
{ const b = $('#walk'); b.innerHTML = `<header class="hd wk"><span></span><i></i><span class="ch">${SIZE}</span></header><div class="in"></div><nav></nav><div class="grip"></div>`;
  movable(b, { start: r => { b.classList.add('moved'); put(b, { ...r, h: lay('walk').h }); }, done: (r, grip) => { Object.assign(lay('walk'), { x: r.x, y: r.y, w: r.w }, grip ? { h: r.h } : {}); keep(); tidy(); } }); }
function layWalk() { const b = $('#walk'), r = D.lay.walk || {}; unput(b); b.classList.remove('moved'); scale(b, r.s || 1); if (r.w) { b.classList.add('moved'); put(b, r); } }
function drawWalk() {
  const b = $('#walk'); b.hidden = !walk; if (!walk) return; const s = walk.L[walk.i], e = s.k && s.k[0] === 'e' ? obj(s.k) : null, open = b.querySelector('ol') && !b.querySelector('ol').hidden;
  b.querySelector('.wk span').textContent = walk.kind; b.querySelector('.wk i').textContent = `${walk.i + 1} / ${walk.L.length}`;
  b.querySelector('.in').innerHTML = (s.items ? `<h3>${yearText(s.y)}　${esc(P().ja)} ${ageShort(P(), s.y)}</h3>` + s.items.map(x => `<div class="it"><b class="${x.me ? 'me' : ''}">${esc(x.me ? P().ja : x.p ? `${x.p.ja}${_('（', ' (')}${ageShort(x.p, s.y)}${_('）', ')')}` : x.who)}</b>${esc(x.t)}${x.why ? `<br><small>${esc(x.why)}</small>` : ''}${x.k ? ` <button class="b" data-go="${x.k}">開く</button>` : ''}</div>`).join('')
    : `${walk.i ? '' : `<h3>${esc(walk.title)}</h3><p>${esc(walk.lead)}</p>`}<h3>${esc(W.nameOf(s.k))}</h3><p style="color:var(--sub);margin:2px 0 0">${e ? `${spanText(e)}　${LANES[e.lane]}${e.pl ? '・' + esc(e.pl) : ''}` : lifeText(obj(s.k))}</p>${e ? figure(e.id) : ''}${s.note ? `<p class="why">${esc(s.note)}</p>` : ''}<p>${esc(e ? e.text : obj(s.k).desc)}</p>`)
    + (walk.trip ? '' : `<ol ${open ? '' : 'hidden'}>${walk.L.map((x, i) => `<li class="${i === walk.i ? 'on' : ''}"><button data-at="${i}"><i>${Y4(x.y)}</i><span>${esc(W.nameOf(x.k))}</span></button></li>`).join('')}</ol>`);
  b.querySelector('nav').innerHTML = `<button class="b" data-step="-1" ${walk.i ? '' : 'disabled'}>‹ 前へ</button><button class="b main" data-step="1" ${walk.i < walk.L.length - 1 ? '' : 'disabled'}>次へ ›</button><button class="b" data-play>${play.on ? '止める' : '自動で進む'}</button>${walk.trip ? '' : `<button class="b" data-go="${s.k}">詳しく</button><button class="b" data-steps>道のり</button>`}<button class="b end" data-stop>終わる</button>`;
}

// ── 地球と日本地図：同じ印を、二つの地図が写す ──
let world = null, map = null, mapReady = false; const pool = new Map(), jm = [];
function markers() {
  const out = [], cur = S.k, L = new Set(), w = walk && !walk.trip ? walk.L.map(x => x.k).filter(k => k[0] === 'e').map(k => k.slice(2)) : [], p = P(), o = O(), rel = p ? relOf(p.id) : new Map(), t = tol(S.y, S.kk);
  if (cur[0] === 'e' && !w.length) { W.before(cur.slice(2)).forEach(l => L.add(l.a)); W.after(cur.slice(2)).forEach(l => L.add(l.b)); } w.forEach(i => L.add(i));
  const show = new Map(W.around(S.y, S.kk).slice(0, 24).map(e => [e.id, e])); L.forEach(i => show.set(i, W.ev.get(i))); [cur, ...S.pins].forEach(k => k[0] === 'e' && show.set(k.slice(2), obj(k)));
  show.forEach(e => { if (e.lat == null) return; const me = cur === 'e:' + e.id, l = L.has(e.id); out.push({ id: 'e:' + e.id, lat: e.lat, lng: e.lng, pr: me ? 0 : l ? 2 : 3 + e.w + W.dist(e, S.y) / (t + 1), t: e.name, cls: `ev ${me ? 'on' : l ? 'lk' : W.dist(e, S.y) > t / 2 ? 'far' : ''}` }); });
  W.agesAt(S.y).forEach(g => out.push({ id: 'a:' + g.id, lat: g.lat, lng: g.lng, pr: cur === 'a:' + g.id ? .5 : 4 + g.w * 1.2, t: g.short, cls: `age w${g.w}` }));
  persons.forEach(q => { if (q.bpl?.lat == null) return; const me = q === p, two = q === o; if (!me && !two && (status(q, S.y) !== 'alive' || !who(q))) return; out.push({ id: 'p:' + q.id, lat: q.bpl.lat, lng: q.bpl.lng, pr: me ? 1 : two ? .5 : 9, t: q.ja + (me || two ? _('　生まれた所', ' (born here)') : ''), cls: `per ${me ? 'foc' : two ? 'two' : rel.has(q.id) ? 'rl' : ''} ${S.who[0] === 'a' ? 'nm' : ''}` }); });
  if (S.mark) out.push({ id: '', lat: S.mark.lat, lng: S.mark.lng, pr: .2, t: S.mark.t, cls: 'mark on' });
  return out;
}
const face = m => { const el = document.createElement('div'); el.innerHTML = '<span class="d"></span><span class="l"></span>'; el.addEventListener('click', ev => { ev.stopPropagation(); if (el.dataset.go) go(el.dataset.go); }); return el; };
const paint = (el, m) => { el.className = el.className.replace(/\b(mk|ev|on|lk|far|age|w1|w2|w3|per|nm|foc|two|rl|mark|mute|flip|gone)\b/g, '').trim() + ' mk ' + m.cls; el.dataset.go = m.id; el.lastChild.textContent = m.t; el.pr = m.pr; };
function drawGlobe() {
  const M = markers();
  if (S.view === 'JAPAN') { if (!mapReady) return; jm.splice(0).forEach(m => m.remove()); M.filter(m => m.lat > 23 && m.lat < 47 && m.lng > 121 && m.lng < 150 && !(m.cls.startsWith('age') && m.t.length > 9)).forEach(m => { const el = face(m); paint(el, m); jm.push(new maplibregl.Marker({ element: el, anchor: 'top-left' }).setLngLat([m.lng, m.lat]).addTo(map)); }); return tidy(); }
  if (!world) return;
  world.htmlElementsData(M.map(m => { let q = pool.get(m.id || 'mark'); if (!q) { q = {}; pool.set(m.id || 'mark', q); } Object.assign(q, m); if (q.el) paint(q.el, q); return q; }));
  const arcs = [], arc = (a, b) => { if (a?.lat != null && b?.lat != null && Math.abs(a.lat - b.lat) + Math.abs(a.lng - b.lng) > .8) arcs.push({ a, b }); }, w = walk && !walk.trip ? walk.L : null;
  if (w) w.slice(1).forEach((x, i) => { const g = k => k[0] === 'e' ? obj(k) : obj(k).bpl; arc(g(w[i].k), g(x.k)); }); else if (S.k[0] === 'e') { const i = S.k.slice(2); W.before(i).forEach(l => arc(W.ev.get(l.a), W.ev.get(i))); W.after(i).forEach(l => arc(W.ev.get(i), W.ev.get(l.b))); }
  world.arcsData(arcs); tidy(); setTimeout(tidy, 180); clearTimeout(drawGlobe.t); drawGlobe.t = setTimeout(tidy, 700);
}
let tid = 0;
function tidy() { // 名前が重なったら大事なものを残して隠す。欄やカードの下に入る名前も隠す。印は残る
  if (tid) return; tid = requestAnimationFrame(() => requestAnimationFrame(() => { tid = 0;
    const els = S.view === 'JAPAN' ? jm.map(m => m.getElement()) : world ? world.htmlElementsData().map(m => m.el).filter(e => e?.isConnected && e.style.visibility !== 'hidden') : [], W0 = innerWidth;
    const B = $('#tlBar').getBoundingClientRect(), tb = $('.title').getBoundingClientRect(), gone = els.map(e => { const r = e.getBoundingClientRect(); return r.top > B.top - 4 && r.top < B.bottom && r.left > B.left - 6 && r.left < B.right || r.top < tb.bottom && r.left > tb.left - 8 && r.left < tb.right + 8; }); // 年代バーに重なる印は、バーの点と見まちがえるので出さない
    els.forEach((e, i) => { e.classList.remove('mute', 'flip'); e.classList.toggle('gone', gone[i]); e.lastChild.style.marginTop = ''; });
    const box = [...$$('.panel,.card,#walk,#tlBar,.title h1,#find,#tools,#mini')].filter(n => n.offsetParent !== null || getComputedStyle(n).position === 'fixed').map(n => n.getBoundingClientRect()).filter(r => r.width), hit = (r, q, g = 0) => r.left < q.right + g && r.right > q.left - g && r.top < q.bottom && r.bottom > q.top;
    const R = els.filter((e, i) => !gone[i]).filter(e => !/\bper\b/.test(e.className) || /foc|two|\bnm\b/.test(e.className)).map(e => ({ e, r: e.lastChild.getBoundingClientRect() })).filter(({ r }) => r.right > 0 && r.left < W0 && r.bottom > 0 && r.top < innerHeight).sort((a, b) => a.e.pr - b.e.pr), done = [], act = [];
    for (const { e, r } of R) { const age = e.classList.contains('age'), c = [{ x: 0, y: 0 }], fx = -r.width - 18; if (!age) c.push({ x: 0, y: 17 }, { x: 0, y: -17 }, { x: fx, y: 0, f: 1 }, { x: fx, y: 17, f: 1 }, { x: fx, y: -17, f: 1 }, { x: 0, y: 34 }, { x: 0, y: -34 });
      const ok = c.find(d => { const q = { left: r.left + d.x, right: r.right + d.x, top: r.top + d.y, bottom: r.bottom + d.y }; return q.right < W0 && q.left > 0 && !box.some(b => hit(q, b, 4)) && !done.some(b => hit(q, b, 3)) && done.push(q); });
      act.push(() => { if (!ok) e.classList.add('mute'); else { if (ok.f) e.classList.add('flip'); if (ok.y) e.lastChild.style.marginTop = ok.y + 'px'; } }); }
    act.forEach(f => f());
  })); }
const inJapan = o => o?.lat > 24 && o.lat < 46 && o.lng > 122 && o.lng < 149;
function fly(o, m) { // 地球が回る、ただ一つの入口
  if (o?.lat == null) return; if (m !== undefined) S.mark = m;
  if (S.view === 'JAPAN') { if (!inJapan(o)) view('WORLD'); else { drawGlobe(); map?.flyTo({ center: [o.lng, o.lat], zoom: Math.max(map.getZoom(), 6.4), duration: calm.matches ? 0 : 900 }); return; } }
  if (m !== undefined) drawGlobe(); if (world) world.pointOfView({ lat: o.lat - (small.matches ? 6 : 5), lng: o.lng, altitude: Math.min(world.pointOfView().altitude, small.matches ? 2.3 : 1.7) }, calm.matches ? 0 : 1100);
}
let geo = null;
function drawGeo() { // 地球の層の欄
  $('#geoBtn').classList.toggle('on', !$('#pGeo').hidden || S.geo.length > 0); if (!geo || $('#pGeo').hidden) return; const fl = S.geo.some(k => 'cw'.includes(k)), m = geo.month;
  if ($('#geoBody').contains(document.activeElement) && document.activeElement.type === 'range') { $('#geoNote').textContent = geo.note(); $('#geoM').textContent = _(m + '月', 'Month ' + m); return; }
  $('#geoBody').innerHTML = `<div class="lay">${Object.entries(LAYERS).map(([k, t]) => `<button class="tgl" data-lay="${k}" aria-pressed="${S.geo.includes(k)}">${t}</button>`).join('')}</div>${fl ? `<div class="lay"><button class="tgl" data-flow aria-pressed="${geo.running}">${geo.running ? _('流れを止める ■', 'Stop the flow ■') : _('流す ▶', 'Let it flow ▶')}</button>${S.geo.includes('w') ? `<label><span id="geoM">${_(m + '月', 'Month ' + m)}</span><input type="range" id="month" min="1" max="12" value="${m}" aria-label="風の月"></label>` : ''}</div>` : ''}<p class="note" id="geoNote">${geo.note() || _('地球の上に重ねて見るものを選びます。いくつか一緒に出せます。', 'Choose what to lay over the globe. Several can be shown together.')}</p><p class="note at" id="geoAt">${_('地球を指すと、その場所の緯度と経度が出ます', 'Point at the globe to read latitude and longitude')}</p>`;
}
$('#geoBtn').onclick = () => { const p = $('#pGeo'); p.hidden = !p.hidden; $('#geoBtn').setAttribute('aria-expanded', !p.hidden); if (!p.hidden) { if (S.view === 'JAPAN') view('WORLD'); front(p); } drawGeo(); tidy(); };
$('#pGeo').addEventListener('input', e => { if (e.target.id === 'month') geo.month = Number(e.target.value); });
let atT = 0; $('#globeViz').addEventListener('pointermove', e => { if (!geo || $('#pGeo').hidden || atT) return; atT = setTimeout(() => { atT = 0; const t = geo.at(e.clientX, e.clientY), n = $('#geoAt'); if (n && t) n.textContent = t; }, 90); });
// つなぐ線の高さ。離れた二点では、地球の面に潜らない高さまで上げる（three-globe の曲線は、155度あたりから先で地面を割る）
const arcAlt = ({ a, b }) => { const r = Math.PI / 180, t = Math.acos(Math.max(-1, Math.min(1, Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lng - b.lng) * r)))); return Math.max(t * .16, ((1 + .08 * t - .25 * Math.cos(t / 2)) / (.75 * Math.cos(t / 4)) - 1) / 1.5); };
async function globe() {
  try {
    const { default: Globe } = await import('https://esm.sh/globe.gl@2.46.2?deps=three-globe@2.45.2'), h = document.createElement('div'); $('#globeViz').append(h);
    world = Globe({ rendererConfig: { preserveDrawingBuffer: !!navigator.webdriver } })(h).globeImageUrl('https://unpkg.com/three-globe@2.45.2/example/img/earth-blue-marble.jpg').backgroundColor('#050c16').atmosphereColor('#4aa8d8').atmosphereAltitude(.15)
      .htmlTransitionDuration(0).htmlLat('lat').htmlLng('lng').htmlAltitude(.004).htmlElement(m => { if (!m.el) { m.el = face(m); paint(m.el, m); } return m.el; }).htmlElementVisibilityModifier((n, on) => { n.style.visibility = on ? 'visible' : 'hidden'; })
      .arcStartLat(d => d.a.lat).arcStartLng(d => d.a.lng).arcEndLat(d => d.b.lat).arcEndLng(d => d.b.lng).arcColor(() => ['#c79bff55', '#e6d4ff']).arcStroke(.35).arcAltitude(arcAlt).arcDashLength(.5).arcDashGap(.12).arcDashAnimateTime(calm.matches ? 0 : 3200).arcsTransitionDuration(300);
    const fit = () => world.width(innerWidth).height(innerHeight).globeOffset([0, TB.isBare ? 0 : small.matches ? -90 : document.body.classList.contains('x-tl') ? 0 : S.rows ? -innerHeight * .2 : -62]); fit(); addEventListener('resize', fit); globe.fit = fit;
    world.controls().autoRotate = false; const o = placeNow(); world.pointOfView({ lat: (o?.lat ?? 32) - 5, lng: o?.lng ?? 138, altitude: small.matches ? 2.7 : 1.9 });
    let last = 0; world.controls().addEventListener('change', () => { const t = performance.now(); if (t - last > 120) { last = t; tidy(); } clearTimeout(globe.t); globe.t = setTimeout(tidy, 160); });
    world.enablePointerInteraction(false); geo = mountGeo(world, { on: S.geo, credit: s => { if (S.view !== 'JAPAN') $('#credit').textContent = _('地球：', 'Globe: ') + s; globe.credit = s; }, changed: drawGeo }); geo.apply();
    $('#gmsg').remove(); drawGlobe(); [1200, 2600, 5000].forEach(t => setTimeout(tidy, t)); // 読み込みが遅いと、名前が置かれる前に一度目が走る
    import('../assets/earth/fine_earth.js?v=20261227b').then(m => m.fineOnGlobe(world, { paused: () => S.view === 'JAPAN' })).then(f => { window.__fine = f; }).catch(e => console.error('細かい地球を読めませんでした（元の地球のまま）', e)); // 寄った所だけ細かい画像
    window.__world = world;
  } catch (e) { console.error(e); $('#gmsg').textContent = '地球を読み込めませんでした。年代バーと左右の欄は、そのまま使えます'; }
}
const placeNow = () => walk && !walk.trip ? (walk.L[walk.i].k[0] === 'e' ? obj(walk.L[walk.i].k) : obj(walk.L[walk.i].k).bpl) : S.k[0] === 'e' || S.k[0] === 'a' ? obj(S.k) : P()?.bpl;
async function view(v) {
  S.view = v; document.body.classList.toggle('jp', v === 'JAPAN'); $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v))); $('#globeViz').hidden = v === 'JAPAN'; $('#japanMap').hidden = v !== 'JAPAN';
  if (v === 'JAPAN' || globe.credit) $('#credit').innerHTML = v === 'JAPAN' ? '地図：<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>（ランドサット・全国最新写真）' : _('地球：', 'Globe: ') + globe.credit;
  world?.[v === 'JAPAN' ? 'pauseAnimation' : 'resumeAnimation'](); writeHash();
  if (v === 'JAPAN' && !map) {
    try {
      const B = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.'; document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${B}css">`);
      await new Promise((ok, ng) => { const s = document.createElement('script'); s.src = B + 'js'; s.onload = ok; s.onerror = ng; document.head.append(s); });
      const T = 'https://cyberjapandata.gsi.go.jp/xyz/'; const o = placeNow(), j = inJapan(o);
      map = new maplibregl.Map({ container: 'japanMap', attributionControl: false, center: j ? [o.lng, o.lat] : [138, 36.5], zoom: j ? 6 : 4.9, minZoom: 4, maxZoom: 17, dragRotate: false, canvasContextAttributes: { preserveDrawingBuffer: !!navigator.webdriver }, style: { version: 8, sources: { l: { type: 'raster', tiles: [T + 'lndst/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 2, maxzoom: 13 }, p: { type: 'raster', tiles: [T + 'seamlessphoto/{z}/{x}/{y}.jpg'], tileSize: 256, minzoom: 14, maxzoom: 18 } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#050c16' } }, { id: 'l', type: 'raster', source: 'l', maxzoom: 14, paint: { 'raster-saturation': -.15, 'raster-brightness-max': .85 } }, { id: 'p', type: 'raster', source: 'p', minzoom: 14 }] } });
      map.on('move', () => { clearTimeout(view.t); view.t = setTimeout(tidy, 80); }); mapReady = true; window.__map = map;
    } catch (e) { console.error(e); toast('日本地図を読み込めませんでした'); return view('WORLD'); }
  }
  map?.resize(); drawGlobe();
}

// ── 動かす ──
let yT = 0;
function setYear(y, live) { // live＝指で帯を引いている間（年のあいだも、なめらかに動かす）
  const f = Math.min(THIS_YEAR, Math.max(FIRST, y)); y = clampY(y); if (y === S.y) { if (PIN && live) pin(false, f); return; } S.y = y; if (PIN) pin(!live, live ? f : y); else if (S.y < S.win[0] || S.y > S.win[1]) { const d = (S.win[1] - S.win[0]) / 2; setWin(y - d, y + d); } else if (S.rows) { drawBar(); clearTimeout(setYear.t); setYear.t = setTimeout(drawTime, 40); } else drawBar();
  drawHead(); if (!yT) yT = setTimeout(() => { yT = 0; drawEvents(); drawFocus(); drawPLink(); if (!S.k && !S.p) drawLinks(); cards.forEach((c, k) => k[0] === 'p' && refresh(k)); drawGlobe(); }, 80); writeHash();
}
function all() {
  const p = P(), t = walk && !walk.trip ? W.nameOf(walk.id ? 't:' + walk.id : '') || _('二つを結ぶ道', 'A path between two') : p ? p.ja : 'History OS';
  $('#tName').textContent = t; $('#tName').classList.toggle('long', t.length > (EN ? 15 : 7)); $('#tSub').textContent = walk && !walk.trip ? 'HISTORY OS ・ WALK' : p && !EN ? [...p.en].join('').toUpperCase().slice(0, 28) : ''; $('#tSub').hidden = !$('#tSub').textContent;
  document.title = `${p || walk ? t + ' — ' : ''}${_('人物地球', 'Person Globe')} — History OS`;
  document.body.classList.toggle('rows', S.rows); measure(); $('#rowsBtn').textContent = S.rows ? '帯を閉じる ▼' : '帯で並べる ▲'; $('#rowsBtn').setAttribute('aria-expanded', S.rows); $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)));
  if (S.mode === 'people') $('#pick').innerHTML = whoOpts(); else { const opt = [['', 'すべての主題'], ...Object.entries(THEMES)]; if (!opt.some(o => o[0] === S.pick)) S.pick = ''; $('#pick').innerHTML = opt.map(([a, b]) => `<option value="${a}" ${a === S.pick ? 'selected' : ''}>${b}</option>`).join(''); }
  $('#who').innerHTML = whoOpts(); $('#who').classList.toggle('on', !!S.who); $('#pick').classList.toggle('on', S.mode === 'people' ? !!S.who : !!S.pick);
  $('#pinN').textContent = S.pins.length || ''; drawHead(); drawEvents(); drawLinks(); drawFocus(); drawPLink(); drawWalk(); drawGeo(); [...cards.keys()].forEach(refresh); drawTime(); drawGlobe(); writeHash();
}
async function setMain(id, o = {}) { // 主軸を替える
  if (!o.quiet) mark(); stopWalk(); S.p = id; S.o = ''; S.k = ''; S.mark = null; SP = null; S.gen = 'same'; S.all = false; S.lk = 'p'; closeCard('p:' + id); const p = P();
  if (p && !o.year && status(p, S.y) === 'no') S.y = yearOf(p); frame(true); all(); if (p) { fly(p.bpl || p.dpl); if (small.matches) tab(o.quiet ? '' : 'fp'); else if (!o.quiet) TB.open('fp'); }
  if (PROFILES[id]?.load) { try { const s = await PROFILES[id].load(); if (S.p === id) { SP = s; all(); } } catch (e) { console.warn('特化データを読めません', e); } }
}
function go(k, o = {}) { // 出来事・国・人を選ぶ。カードを開き、年を合わせる。地球は回さない
  if (!has(k)) return; if (k[0] === 't') return strandWalk(k.slice(2)); mark(); play(false); const x = obj(k); $('#cover').hidden = true; S.mark = null;
  if (k[0] === 'p') { if (k.slice(2) !== S.p) S.o = k.slice(2); } else { S.k = k; if (k[0] === 'e') S.lk = 'w'; if (S.y < x.y || S.y > x.z) { S.y = k[0] === 'a' ? clampY((x.y + x.z) / 2) : x.y; if (S.y < S.win[0] || S.y > S.win[1]) frame(true); } }
  openCard(k); all(); if (small.matches) tab(''); if (o.fly) fly(k[0] === 'p' ? x.bpl : x);
}
const tab = t => { document.body.dataset.tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); setTimeout(tidy, 60); };
const toast = t => { const n = $('#toast'); n.textContent = t; n.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('on'), 2600); };
const menus = () => { ['ask', 'focus', 'more'].forEach(n => { $(`#${n}Menu`).hidden = true; $(`#${n}Btn`).setAttribute('aria-expanded', 'false'); }); };
const setPin = k => { S.pins = S.pins.includes(k) ? S.pins.filter(x => x !== k) : [...S.pins, k]; keep(); all(); toast(S.pins.includes(k) ? '机に留めました。カードは画面に残ります' : '机から外しました'); };

let dragged = false;
document.addEventListener('click', ev => {
  if (dragged) { dragged = false; return; }
  if (!ev.target.closest('#find')) $('#hits').hidden = true; if (!ev.target.closest('.menu,#askBtn,#focusBtn,#moreBtn')) menus();
  const b = ev.target.closest('[data-img],[data-go],[data-main],[data-same],[data-strand],[data-pin],[data-fly],[data-route],[data-path],[data-to],[data-close],[data-year],[data-kk],[data-all],[data-gen],[data-mode],[data-view],[data-step],[data-at],[data-play],[data-steps],[data-stop],[data-cover],[data-fs],[data-stow],[data-tool],[data-lk],[data-lay],[data-flow],button[data-tab]'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.img) bigImage(d.img); else if ('main' in d) { menus(); setMain(d.main); } else if ('go' in d) go(d.go); else if (d.same) { const { p, e } = sameNow[+d.same]; if (p && p.id !== S.p) go('p:' + p.id); if (e.pl) fly(e.pl, { lat: e.pl.lat, lng: e.pl.lng, t: e.ja || e.en }); }
  else if (d.strand) { menus(); strandWalk(d.strand, Number(d.n) || 0); } else if (d.pin) setPin(d.pin);
  else if (d.fly) { const [a, w] = d.fly.split(','); if (!w) return fly(obj(a)); const p = W.pe.get(a), pl = w === 'b' ? p.bpl : p.dpl; fly(pl, w === 'b' ? null : { lat: pl.lat, lng: pl.lng, t: `${p.ja}　亡くなった所` }); }
  else if (d.route) { b.outerHTML = `<input id="to" data-from="${d.route}" type="search" placeholder="行き先を書く（例：月、源氏物語）" autocomplete="off"><div id="tohits" style="width:100%"></div>`; const i = $('#to'); i.focus(); i.oninput = () => { $('#tohits').innerHTML = W.search(i.value, 16).filter(r => (r.k[0] === 'e' || r.k[0] === 'p' && W.eventsOf(r.k.slice(2)).length) && r.k !== d.route).slice(0, 6).map(r => `<button class="r v" data-to="${r.k}"><i>${r.y != null ? Y4(r.y) : ''}</i><span>${esc(r.t)}</span></button>`).join(''); }; }
  else if (d.to) { const f = $('#to').dataset.from; $('#to').remove(); pathWalk(f, d.to); } else if (d.path) { const [f, t] = d.path.split(','); pathWalk(f, t); }
  else if (d.close) { closeCard(d.close); all(); } else if (d.year) { setYear(Number(d.year)); const x = d.li != null && life(P())[+d.li]; if (x?.pl) { S.mark = { lat: x.pl.lat, lng: x.pl.lng, t: x.t }; drawGlobe(); } } else if (d.kk) { S.kk = Math.max(.25, Math.min(8, S.kk * Number(d.kk))); drawEvents(); drawGlobe(); }
  else if ('all' in d) { S.all = !S.all; drawPLink(); } else if (d.gen) { S.gen = d.gen; drawPLink(); $('#plList').scrollTop = 0; } else if (d.mode) { S.mode = d.mode; S.pick = ''; all(); } else if (d.view) view(d.view);
  else if (d.step) { play(false); step(Number(d.step)); } else if (d.at) { play(false); walk.i = Number(d.at); arrive(); } else if ('play' in d) play(!play.on); else if ('steps' in d) { const o = $('#walk ol'); o.hidden = !o.hidden; if (!o.hidden) o.scrollIntoView({ block: 'nearest' }); }
  else if (d.fs) { const n = b.closest('.panel,.card,#walk'), i = n.classList.contains('card'), s = nextScale((i ? D.fs : lay(n.id).s) || 1, Number(d.fs)); if (i) { D.fs = s; $$('.card').forEach(c => scale(c, s)); } else { lay(n.id).s = s; scale(n, s); } keep(); }
  else if ('stow' in d) { const n = b.closest('.panel'); if (n.id === 'pGeo') $('#geoBtn').click(); else TB.toggle({ pEv: 'ev', pPl: 'pl', pFp: 'fp', pLk: 'lk' }[n.id]); } else if (d.tool) { if (TB.toggle(d.tool) && d.tool === 'find') q.focus(); } else if (d.lk) { S.lk = d.lk; drawPLink(); }
  else if (d.lay) { const i = S.geo.indexOf(d.lay); i < 0 ? S.geo.push(d.lay) : S.geo.splice(i, 1); drawGeo(); geo.apply(); writeHash(); } else if ('flow' in d) geo.flow();
  else if ('stop' in d) { stopWalk(); S.k = ''; S.o = ''; frame(true); all(); } else if ('cover' in d) cover(false, d.cover); else if ('tab' in d) tab(document.body.dataset.tab === d.tab ? '' : d.tab);
});
$('#gen').innerHTML = [['same', '同じ年'], ['prev', '前の世代'], ['next', '後の世代']].map(([k, t]) => `<button class="tgl" data-gen="${k}">${t}</button>`).join('');
$('#askMenu').innerHTML = `<p class="note" style="padding-top:9px">${data.strands.length} の問い。出来事を一つずつ辿ります</p>` + data.strands.map(t => `<button class="mi" data-strand="${t.id}"><b>${esc(t.q)}</b><small>${esc(t.t)}　${t.s.length}歩</small></button>`).join('');
$('#focusMenu').innerHTML = '<p class="note" style="padding-top:9px">一人の人や一つの主題を、深く見る画面です</p>' + FOCUSES.map(f => `<div class="mi two"><a href="${focusHref(f.href, root)}"><b>${esc(_(f.ja, f.en))} →</b><small>${esc(_(f.txJa, f.txEn))}</small></a>${f.p ? `<button class="b" data-main="${f.p}">この地球で見る</button>` : ''}</div>`).join('');
$('#nameBtn').onclick = () => { menus(); TB.names(); }; $('#allBtn').onclick = () => { if (!TB.all() && !$('#pGeo').hidden) $('#geoBtn').click(); }; $('#bareBtn').onclick = () => TB.bare(); const findIt = () => { if (TB.isBare) TB.bare(false); if (!small.matches) TB.open('find'); q.focus(); };
$('#resetBtn').onclick = () => { D.lay = {}; D.fs = 1; keep(); layout(); menus(); }; $('#home').href = '../' + (EN ? '?lang=en' : '');
{ const b = $('#langBtn'); b.textContent = EN ? '日本語' : 'EN'; b.hreflang = EN ? 'ja' : 'en'; b.onclick = e => { e.preventDefault(); location.href = location.pathname + (EN ? '' : '?lang=en') + location.hash; }; }
['ask', 'focus', 'more'].forEach(n => { $(`#${n}Btn`).onclick = () => { const o = $(`#${n}Menu`).hidden; menus(); $(`#${n}Menu`).hidden = !o; $(`#${n}Btn`).setAttribute('aria-expanded', o); }; });
$('#diceBtn').onclick = e => { e.stopPropagation(); menus(); const l = data.events.filter(x => x.w === 1 && x.y > -4000), x = l[Math.floor(Math.random() * l.length)]; stopWalk(); if (P() && !W.alive(P(), x.y)) { S.p = ''; SP = null; } go('e:' + x.id, { fly: 1 }); };
$('#rowsBtn').onclick = () => { S.rows = !S.rows; lastRows = ''; all(); globe.fit?.(); if (S.rows) TB.apply(); };
const rowsH = h => document.body.style.setProperty('--rowsMax', Math.max(120, Math.min(innerHeight - 330, h)) + 'px'); if (D.rh) rowsH(D.rh);
$('#tlGrip').addEventListener('pointerdown', e => { e.preventDefault(); const g = $('#tlGrip'), y0 = e.clientY, h0 = S.rows ? $('#rows').offsetHeight + 30 : 0; g.setPointerCapture(e.pointerId); // 上の縁を引いて、帯の高さを変える
  g.onpointermove = m => { const h = h0 + y0 - m.clientY; if (!S.rows && h > 40) { S.rows = true; lastRows = ''; all(); } else if (S.rows && h < 60) { S.rows = false; all(); } if (S.rows) { rowsH(h); D.rh = Math.max(120, h); } }; g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; keep(); globe.fit?.(); TB.apply(); }; });
const setWho = v => { S.who = v; all(); }; $('#who').onchange = e => setWho(e.target.value);
$('#pick').onchange = e => { if (S.mode === 'people') return setWho(e.target.value); S.pick = e.target.value; all(); };
$('#era').onchange = e => { const x = e.target.value; e.target.value = ''; if (x === 'me') { if (P()) { stopWalk(); if (status(P(), S.y) === 'no') S.y = yearOf(P()); frame(true); all(); } else toast('主軸の人がいません'); } else if (x) { const [a, z] = x.split(',').map(Number); if (S.y < a || S.y > z) S.y = clampY(v((u(a) + u(z)) / 2)); setWin(a, z, true); all(); } };
const nudge = d => { const n = tol(S.y) > 8 ? Math.max(1, Math.round(tol(S.y) / 4)) : 1, y = S.y + d * n; setYear(y === 0 || (S.y < 0) !== (y < 0) ? d : y); }; $('#prev').onclick = () => walk ? (play(false), step(-1)) : nudge(-1); $('#next').onclick = () => walk ? (play(false), step(1)) : nudge(1);
$('#play').onclick = () => walk ? play(!play.on) : S.p ? trip() : toast('主軸の人を選ぶと、その一生を自動でたどれます');
const zoom = (f, x = X(S.y)) => { if (PIN) { SPAN *= f; return pin(); } const c = u(Yx(x)), [a, z] = S.win.map(u); setWin(v(c - (c - a) * f), v(Math.min(u(END), c + (z - c) * f))); }; $('#zin').onclick = () => zoom(.6); $('#zout').onclick = () => zoom(1.7);

// 年代バーの引き方：線の近く＝年が動く／背景＝窓が動く／押すだけ＝その年へ。二本指で拡大
const pts = new Map(); let g0 = null, wx = 0; const px = e => e.clientX - tl.getBoundingClientRect().left;
function down(e, onRows) { if (e.button) return; if (e.isPrimary) pts.clear(); /* 一本目の指が触れた時は、離れた知らせを取りこぼした指を忘れる（残ると、一本で引いても拡大になる） */ pts.set(e.pointerId, px(e)); const x = px(e); g0 = { u: u(S.y), s: SPAN, yr: !onRows && Math.abs(x - X(S.y)) < (small.matches ? 24 : 14), w: S.win.map(u), p: [...pts.values()], x: e.clientX, y: e.clientY, moved: false, onRows, t: e.target.closest('[data-go]') }; dragged = false; if (play.on) play(false); }
tl.addEventListener('pointerdown', e => { tl.setPointerCapture(e.pointerId); down(e); }); $('#rows').addEventListener('pointerdown', e => down(e, true));
$('#tlBar').addEventListener('pointerdown', e => { if (e.target.closest('#tl,#rows,#tlGrip,button,select,input,a')) return; $('#tlBar').setPointerCapture(e.pointerId); down(e, true); }); // 年の数字のまわりも、同じように引ける

addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, px(e)); const p = [...pts.values()], k = (g0.w[1] - g0.w[0]) / (wide() - gut() - 16);
  if (p.length === 1) { if (!g0.moved && Math.abs(e.clientX - g0.x) < 4) return; g0.moved = true; if (g0.onRows) dragged = true; if (PIN) return setYear(v(g0.u - (p[0] - g0.p[0]) * k), true); if (g0.yr) return setYear(Math.max(S.win[0], Math.min(S.win[1], Yx(p[0])))); let s = (p[0] - g0.p[0]) * k; s = Math.min(Math.max(s, g0.w[1] - u(END)), g0.w[0] - u(FIRST)); setWin(v(g0.w[0] - s), v(g0.w[1] - s)); }
  else if (g0.p.length === 2) { g0.moved = true; const f = Math.abs(g0.p[0] - g0.p[1]) / Math.max(20, Math.abs(p[0] - p[1])); if (PIN) { SPAN = g0.s * f; return pin(); } const c = g0.w[0] + ((g0.p[0] + g0.p[1]) / 2 - gut()) * k; setWin(v(c - (c - g0.w[0]) * f), v(Math.min(u(END), c + (g0.w[1] - c) * f))); }
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (!pts.delete(e.pointerId)) return; if (pts.size) { Object.assign(g0, { u: u(S.y), s: SPAN, w: S.win.map(u), p: [...pts.values()], yr: false, moved: true }); return; } /* 片方の指を離したら、残った指の今の位置から数え直す（年が飛ばないように） */ if (PIN && g0.moved && !pts.size) pin(true); if (t === 'pointerup' && !g0.moved && !g0.onRows) { if (g0.t) go(g0.t.dataset.go); else setYear(Yx(px(e))); } setTimeout(() => { dragged = false; }, 0); }));
tl.addEventListener('click', e => e.stopPropagation());
tl.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }[e.key]; if (d) { e.preventDefault(); setYear(S.y + d || Math.sign(d)); } });
$('#tlBar').addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); const k = (u(S.win[1]) - u(S.win[0])) / wide() * e.deltaX, [a, z] = S.win.map(u); if (PIN) { wx = setYear.t0 && performance.now() - setYear.t0 < 300 ? wx + k : u(S.y) + k; setYear.t0 = performance.now(); return setYear(v(wx), true); } if (z + k <= u(END) && a + k >= u(FIRST)) setWin(v(a + k), v(z + k)); } else if (e.ctrlKey || !e.target.closest('#rows')) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.18 : .85, px(e)); } }, { passive: false });

// 探す：人は主軸に、出来事と国はカードに、数字は年に
const q = $('#q'); let hi = 0;
q.oninput = () => { const y = W.parseYear(q.value), l = W.search(q.value, 14); hi = 0; $('#hits').hidden = !q.value.trim(); $('#hits').innerHTML = (y ? `<button data-yr="${y}" class="on"><span>${_(`${yearText(y)}へ行く`, `Go to ${yearText(y)}`)}</span></button>` : '') + l.map((r, i) => `<button data-k="${r.k}" class="${!y && !i ? 'on' : ''}"><span>${esc(r.t)}</span><small>${{ e: _('出来事', 'event'), p: _('人物', 'person'), a: _('国・時代', 'state / era'), t: _('問い', 'question') }[r.k[0]]}${W.pe.get(r.k.slice(2)) && PROFILES[r.k.slice(2)]?.deep ? '・Focus' : ''}　${r.y != null ? yearText(r.y) : ''}</small></button>`).join('') || '<p>見つかりませんでした。別の言い方か、年で試してください。</p>'; };
q.onfocus = () => { if (!q.value.trim()) { $('#hits').innerHTML = `<p>${_(`${persons.length} 人から、名前で探せます。出来事・国・年でも探せます。`, `Search ${persons.length} people by name, or events, countries and years.`)}</p>` + ['x_ueshiba', 'x_manjiro', 'b0384', 'b0431', 'b0446', 'b0417'].map(id => W.pe.get(id)).filter(Boolean).map(p => `<button data-k="p:${p.id}"><span>${esc(p.ja)}${PROFILES[p.id]?.deep ? ' <em>Focus</em>' : ''}</span><small>${lifeText(p)}</small></button>`).join(''); hi = -1; } $('#hits').hidden = false; };
q.onkeydown = e => { const l = [...$('#hits').querySelectorAll('button')]; if (e.isComposing) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % (l.length || 1); l.forEach((n, i) => n.classList.toggle('on', i === hi)); l[hi]?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') l[hi]?.click(); else if (e.key === 'Escape') { q.blur(); $('#hits').hidden = true; } };
$('#hits').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; q.value = ''; q.blur(); $('#hits').hidden = true; $('#cover').hidden = true; const k = b.dataset.k; if (b.dataset.yr) { mark(); stopWalk(); S.y = clampY(+b.dataset.yr); S.k = ''; S.o = ''; [...cards.keys()].forEach(x => S.pins.includes(x) || closeCard(x)); if (P() && status(P(), S.y) === 'no') { S.p = ''; SP = null; } frame(true); all(); } else if (k[0] === 'p') setMain(k.slice(2)); else { stopWalk(); const x = obj(k); if (k[0] !== 't' && P() && (P().d?.[1] < x.y || P().b?.[0] > (x.z ?? x.y))) { S.p = ''; SP = null; } go(k, { fly: 1 }); } });
addEventListener('keydown', e => { if (!$('#zoom').hidden) { if (e.key === 'Escape') bigImage(''); return; } if (e.target.closest('input,textarea,select')) return; if (e.key === '/') { e.preventDefault(); findIt(); } else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && $('#desk').hidden && $('#cover').hidden) { if (e.shiftKey && !TB.isBare) $('#allBtn').click(); else TB.bare(); } else if (e.key === 'Escape') { if (!$('#desk').hidden) $('#dclose').click(); else if (!$('#cover').hidden) cover(false); else { const k = [...cards.keys()].filter(k => !S.pins.includes(k)).pop(); if (k && (!TB.isBare || document.body.classList.contains('peek'))) { closeCard(k); all(); } else if (TB.isBare) TB.bare(false); else menus(); } } else if (e.key === ' ' && walk && !e.target.closest('button')) { e.preventDefault(); play(!play.on); } });
addEventListener('popstate', () => { play(false); const p = S.p; readURL(); [...cards.keys()].forEach(k => { if (!S.pins.includes(k)) { cards.get(k).remove(); cards.delete(k); } }); if (S.k) openCard(S.k); else if (S.o) openCard('p:' + S.o); if (p !== S.p) SP = null; if (S.y < S.win[0] || S.y > S.win[1] || p !== S.p) frame(); if (walk) arrive(); else all(); if (p !== S.p && PROFILES[S.p]?.load) PROFILES[S.p].load().then(s => { SP = s; all(); }).catch(() => {}); });

// ── 表紙と出典 ──
function cover(on, what) {
  menus(); const c = $('#cover'); if (!on && what === 'open') on = true; if (!on) { c.hidden = true; if (what === 'ask') $('#askBtn').click(); if (what === 'find') findIt(); if (what === 'play') trip(); return; }
  if (what === 'open') what = '';
  c.innerHTML = what === 'src' ? `<p class="en">SOURCES</p><h2>出典と、確かさ</h2><p style="text-align:left"><b>人物</b>　${people.length} 人の生没年・場所・説明は Wikidata（CC0、2026-11-04 取得）です。だれを載せるかは、三つの AI が挙げた候補を突き合わせて選びました。画家 ${painters.length} 人は、北斎の前後の時代を中心に、あとから足しました。生没年は Wikidata などと照らし、説明と「画家として」の一行は AI が書きました。ほかに、各 Focus の主役 ${EXTRA.length} 人を加えています。</p><p style="text-align:left"><b>出来事</b>　${data.events.length} 件と、国と時代 ${data.ages.length}、つながり ${data.links.length} 本の文は、AI（Claude）が書きました。出来事の文は、別の AI 二つ（Codex・Gemini）の指摘を受けて直しています。つながりの理由と問いの文は、三つ（Codex・Gemini・GPT）の指摘を受けて直しました。</p><p style="text-align:left">${_(`このうち、絵の流れの ${data.events.filter(e => e.nu).length} 件と、そのつながり、三つの問い（絵の流れ・祈りと絵・国と絵）、画家の一行を見直したのは、別の AI 一つ（Codex）だけです。指摘を受けて直したあとの文は、もう一度の見直しを受けていません。`, `The ${data.events.filter(e => e.nu).length} events on the stream of painting, their links, three questions (The stream of painting, Prayer and painting, The state and painting) and the lines about painters were reviewed by only one other AI (Codex). Texts corrected after that review have not been reviewed again.`)}</p><p style="text-align:left"><b>年の確かめ</b>　Wikidata と年が合ったもの ${data.events.filter(e => e.chk?.s === 'ok').length} 件、違いを画面に出しているもの ${data.events.filter(e => ['near', 'note'].includes(e.chk?.s)).length} 件。残りは機械で照らせていません。</p><p style="text-align:left">${_(`<b>画像</b>　出来事に添えた ${Object.keys(eventImages).length} 点は、メトロポリタン美術館か Wikimedia Commons の頁で、自由に使える（CC0・パブリックドメイン）と示されているものです。画像を押すと、権利と、元の頁へのリンクが出ます。後の時代に描かれたものは、そう書いています。`, `<b>Images</b> The ${Object.keys(eventImages).length} images added to events are marked as free to use (CC0 or public domain) on the pages of the Metropolitan Museum of Art or Wikimedia Commons. Select an image to see its rights and a link to the original page. Images made in a later period say so.`)}</p><p style="text-align:left"><b>まだのこと</b>　専門家の監査はまだです。何を載せ、どう結ぶかには、作った側の見方が入っています。</p><p class="sm">地球：NASA Blue Marble: Next Generation（2004年の衛星画像。選んだ年の姿ではありません）　深さ・高さ：GEBCO Compilation Group　海流：OSCAR（ESR / NOAA）　風：NCEP/NCAR Reanalysis 1（NOAA PSL）　日本地図：国土地理院 地理院タイル　描画：globe.gl・MapLibre GL JS</p><div class="go"><button class="b" data-cover="">閉じる</button></div>`
    : `<p class="en">PERSON GLOBE</p><h2>この画面の見方</h2><p>日本史と世界史を分けずに、同じ年の上に置きました。<br>人物を選ぶと、その一生を軸に、同じ年に生きていた人と、世界で起きていたことが見えます。</p><p class="sm">年代バーを引くと年が動き、地球の国の名前と、人の顔ぶれが変わります。<br>橙は出来事、紫はつながり、水色は主軸の人、白は選んだ人です。</p><p class="sm">左の印の列が道具箱です。押すと欄が開き、もう一度押すとしまわれます。<br>H のキーで、地球だけにできます。もう一度押すと戻ります。</p><p class="sm">欄とカードは、見出しをつかむと動き、右下の角を引くと大きさが変わります。A＋ と A− で文字の大きさを変えられます。<br>${PIN ? '年代バーは、引くと年が動きます。真ん中の線が、いま見ている年です。' : '年代バーは、線の近くを引くと年が、背景を引くと年代が動きます。'}上の縁を引くと、人物の帯が広がります。</p><div class="go"><button class="b main" data-cover="">閉じて、地球を見る</button><button class="b" data-cover="find">人や年を探す</button><button class="b" data-cover="ask">問いから歩く</button><button class="b" data-cover="play" ${full(P()) ? '' : 'hidden'}>一生を自動でたどる</button></div><div class="foc"><span style="color:var(--sub)">深く見る</span>${FOCUSES.map(f => `<a href="${focusHref(f.href, root)}">${esc(_(f.ja, f.en))}</a>`).join('')}</div><p class="sm" style="margin-top:16px">個人製作のサイトです。出来事の文は AI が書いたもので、専門家の監査はまだです。</p>`;
  c.hidden = false; c.scrollTop = 0; if (what !== 'src') c.querySelector('.go .b')?.focus({ preventScroll: true });
}

// ── 机：留めたものを、動かし、比べ、書きとめる ──
const rels = () => { const E = S.pins, r = []; E.forEach((a, i) => E.slice(i + 1).forEach(b => { const x = a.slice(2), z = b.slice(2);
  if (a[0] === 'e' && b[0] === 'e') { const l = data.links.find(l => l.a === x && l.b === z || l.a === z && l.b === x); if (l) r.push([a, b, l.k, l.why]); else { const p = W.ev.get(x).p.filter(i => W.ev.get(z).p.includes(i)); if (p.length) r.push([a, b, W.pe.get(p[0]).ja, '同じ人がかかわる']); } }
  else if (a[0] === 'p' && b[0] === 'p') { const p = W.pe.get(x), q = W.pe.get(z); if (full(p) && full(q)) { const lo = Math.max(p.born, q.born), hi = Math.min(p.died, q.died); if (hi >= lo) r.push([a, b, `${gap(lo, hi)} 年、同じ時代`, `${yearText(lo)}〜${yearText(hi)}`]); } }
  else if (['ep', 'pe'].includes(a[0] + b[0])) { const e = W.ev.get(a[0] === 'e' ? x : z), p = a[0] === 'p' ? x : z; if (e.p.includes(p)) r.push([a, b, 'かかわった人', e.name]); } })); return r; };
function drawDesk() {
  const C = $('#dcards'); C.innerHTML = S.pins.length ? '' : '<p class="note" style="padding:40px 24px">まだ何も留めていません。人や出来事のカードで「机に留める」を押すと、ここに並びます。</p>';
  S.pins.forEach((k, i) => { const n = document.createElement('article'), cols = Math.max(1, Math.floor((innerWidth + 64) / 352)), o = obj(k); n.className = 'dk ' + (k[0] === 'p' ? 'pe' : ''); const r = D.rects[k] ||= { x: 24 + (i % cols) * 352, y: 24 + Math.floor(i / cols) * 344 + (cols > 1 ? i % cols % 2 * 72 : 0), w: 264, h: 264, z: i + 1 }; setTopZ(r.z); r.x = Math.min(r.x, Math.max(0, innerWidth - 120));
    n.innerHTML = `<div class="handle"><b>${esc(W.nameOf(k))}</b><button aria-label="机から外す">✕</button></div><div class="in"><p class="when">${k[0] === 'p' ? lifeText(o) : k[0] === 't' ? '' : spanText(o)}</p><p>${esc(o.text || o.desc || o.q || '')}</p><button class="b">開く</button></div><textarea placeholder="考えたことを書く" aria-label="${esc(W.nameOf(k))}についてのメモ">${esc(D.notes[k] || '')}</textarea><div class="grip"></div>`; C.append(n);
    makeMovable(n, r, () => { keep(); wires(); }); n.addEventListener('pointermove', () => n.classList.contains('moving') && wires()); n.querySelector('.handle button').onclick = () => { setPin(k); drawDesk(); }; n.querySelector('.b').onclick = e => { e.stopPropagation(); $('#desk').hidden = true; go(k); }; n.querySelector('textarea').oninput = e => { D.notes[k] = e.target.value; keep(); }; });
  C.onscroll = wires; wires();
}
function wires() { const c = $('#dcards'), at = k => { const r = D.rects[k]; return [r.x + r.w / 2 - c.scrollLeft, r.y + r.h / 2 - c.scrollTop]; }; $('#dlinks').innerHTML = rels().map(([a, b, t]) => { const A = at(a), B = at(b); return `<path d="M${A}L${B}"/><text x="${(A[0] + B[0]) / 2}" y="${(A[1] + B[1]) / 2 - 6}" text-anchor="middle">${esc(t)}</text>`; }).join(''); }
$('#deskBtn').onclick = () => { $('#desk').hidden = false; drawDesk(); }; $('#dclose').onclick = () => { $('#desk').hidden = true; }; $('#dtidy').onclick = () => { D.rects = {}; drawDesk(); keep(); };
$('#dmd').onclick = async () => { const m = `# History OS の机\n\n` + S.pins.map(k => { const o = k[0] === 'e' ? obj(k) : null; return `## ${W.nameOf(k)}${o ? `（${spanText(o)}）` : ''}\n${o ? o.text + '\n' : ''}${D.notes[k] ? '\n> ' + D.notes[k].replace(/\n/g, '\n> ') + '\n' : ''}`; }).join('\n') + `\n## つながり\n` + rels().map(([a, b, t, w]) => `- ${W.nameOf(a)} — ${W.nameOf(b)}：${t}。${w}`).join('\n') + '\n'; try { await navigator.clipboard.writeText(m); toast('机の中身を、文として写しました'); } catch { toast('写せませんでした'); } };

// ── 起動 ──
const door = location.hash.slice(1), plain = !location.hash && !/[?&](p|y|s|t)=/.test(location.search); if (!plain) readURL(); if (S.k[0] === 'e') S.lk = 'w'; layout();
if (walk && TB.isBare) D.box.bare = false; TB.apply();
measure(); frame(); if (S.k) openCard(S.k); else if (S.o) openCard('p:' + S.o); tab(''); if (walk) arrive(); else all(); $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
if (PROFILES[S.p]?.load) PROFILES[S.p].load().then(s => { SP = s; all(); }).catch(e => console.warn('特化データを読めません', e));
globe().then(() => { if (S.view === 'JAPAN') view('JAPAN'); });
new ResizeObserver(() => { measure(); if (PIN) pin(); drawTime(); tidy(); }).observe($('#tlBar'));
Object.assign(window, { __TB: TB, __S: S, __W: W, __go: go, __main: setMain, __walk: () => walk });
// 表紙の扉から：#ask＝問いの一覧、#src＝出典
if (door === 'ask') $('#askBtn').click(); else if (door === 'src') cover(true, 'src');
