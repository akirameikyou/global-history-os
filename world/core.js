// world/core.js — 考えるための部品。画面（app.js）と、手元の道具（ask.mjs）の両方がここを使う。
export const LANES = { jp: '日本', ea: '東アジア', sa: '南・東南アジア', wa: '西・中央アジア', eu: 'ヨーロッパ', af: 'アフリカ', am: 'アメリカ', oc: 'オセアニア' };
export const THEMES = { 国: '国と政治', 争: '戦い', 民: '暮らしと権利', 知: '学びと科学', 技: '技術', 信: '信仰', 美: '芸術と文学', 交: '行き来と交易', 命: '病・災害・環境' };
export const THIS_YEAR = 2026, FIRST = -70000;
let EN = false; export const setEnglish = () => { EN = true; }; // 英語版（base/i18n_en.js が呼ぶ）
export const yearText = y => EN ? (y < 0 ? `${-y} BC` : `${y}`) : y < 0 ? `前${-y}年` : `${y}年`;
export const spanText = x => EN ? (x.ab ? 'c. ' : '') + (x.y === x.z ? yearText(x.y) : `${yearText(x.y)} – ${x.z >= THIS_YEAR ? '' : yearText(x.z)}`) : (x.y === x.z ? yearText(x.y) : `${yearText(x.y)}〜${x.z >= THIS_YEAR ? '' : yearText(x.z)}`) + (x.ab ? 'ごろ' : '');
// 一度に見る幅。古い時代ほど、同じ「ころ」が広い
export const tol = (y, k = 1) => Math.max(0, Math.round((1 + (THIS_YEAR - y) * .01) * k));

export function makeWorld(data, persons, lifeEvents = {}) {
  const ev = new Map(data.events.map(e => [e.id, e])), ag = new Map(data.ages.map(a => [a.id, a])), st = new Map(data.strands.map(t => [t.id, t]));
  const pe = new Map(persons.map(p => [p.id, p])), into = new Map(), out = new Map(), pev = new Map();
  const push = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
  data.links.forEach(l => { push(into, l.b, l); push(out, l.a, l); });
  data.events.forEach(e => e.p.forEach(p => push(pev, p, e)));
  const W = { data, ev, ag, st, pe, persons, events: data.events, ages: data.ages, strands: data.strands };
  W.before = id => (into.get(id) || []).slice().sort((a, b) => ev.get(b.a).y - ev.get(a.a).y);
  W.after = id => (out.get(id) || []).slice().sort((a, b) => ev.get(a.b).y - ev.get(b.b).y);
  W.eventsOf = pid => pev.get(pid) || [];
  W.strandsOf = id => data.strands.filter(t => t.s.some(s => s[0] === id));
  const dist = (e, y) => y < e.y ? e.y - y : y > e.z ? y - e.z : 0;
  W.dist = dist;
  // その年のころの出来事。長く続くものは、始まりに近いほど前に出す
  W.around = (y, k = 1) => data.events.filter(e => dist(e, y) <= tol(y, k)).sort((a, b) => dist(a, y) - dist(b, y) || a.w - b.w || Math.abs(a.y - y) - Math.abs(b.y - y));
  W.agesAt = y => data.ages.filter(a => a.y <= y && y <= a.z);
  W.alive = (p, y) => p.born != null && p.died != null && p.born <= y && y <= p.died;
  W.aliveAt = y => persons.filter(p => W.alive(p, y));
  // 生没年が十年・世紀の単位でしか分からない人は、年齢を言わない
  W.exact = p => p.born != null && (p.bp ?? 9) >= 9;
  W.age = (p, y) => !W.exact(p) || !W.alive(p, y) ? null : y - p.born - (p.born < 0 && y > 0 ? 1 : 0);
  // 同じころ、別の地域で
  W.meanwhile = (e, n = 5) => {
    const seen = new Set([e.lane]), res = [], mid = e.y;
    const c = data.events.filter(x => x.id !== e.id && x.lane !== e.lane).map(x => [x, Math.abs(x.y - mid) / (tol(mid) + 1) + (x.w - 1) * .5]).filter(x => Math.abs(x[0].y - mid) <= tol(mid, 5) + 2).sort((a, b) => a[1] - b[1]);
    for (const [x] of c) { if (res.length >= n) break; if (seen.has(x.lane) && c.length > n) continue; seen.add(x.lane); res.push(x); }
    for (const [x] of c) { if (res.length >= n) break; if (!res.includes(x)) res.push(x); }
    return res.sort((a, b) => a.y - b.y);
  };
  W.lifeOf = pid => {
    const p = pe.get(pid), l = W.eventsOf(pid).map(e => ({ y: Math.max(e.y, Math.min(p.born ?? e.y, e.z)), t: e.name, e: e.id }));
    (lifeEvents[pid] || []).forEach(x => { if (!l.some(q => q.y === x.y && (q.t.includes(x.ja) || String(x.ja).includes(q.t)))) l.push({ y: x.y, t: x.ja || x.en, k: x.k }); });
    return l.sort((a, b) => a.y - b.y);
  };
  // その人が生きた間の、世界の大きな出来事
  W.worldOf = (p, n = 12) => {
    const l = data.events.filter(e => e.y >= p.born && e.y <= p.died && e.w === 1 && !e.p.includes(p.id));
    if (l.length <= n) return l; const step = l.length / n; return Array.from({ length: n }, (_, i) => l[Math.floor(i * step)]);
  };
  // 二つの出来事・人物を、つながりをたどって結ぶ。人物を通る道は少し遠いとみなす
  W.path = (from, to) => {
    const D = new Map([[from, 0]]), P = new Map(), Q = [from], done = new Set();
    const nb = k => k[0] === 'p' ? W.eventsOf(k.slice(2)).map(e => ['e:' + e.id, 1.4, { k: EN ? 'person' : '人物', why: pe.get(k.slice(2)).ja + (EN ? ' took part in this event' : 'がかかわる出来事です') }])
      : [...W.before(k.slice(2)).map(l => ['e:' + l.a, 1, { ...l, back: true }]), ...W.after(k.slice(2)).map(l => ['e:' + l.b, 1, l]), ...ev.get(k.slice(2)).p.map(p => ['p:' + p, 1.4, { k: EN ? 'person' : '人物', why: pe.get(p).ja + (EN ? ' took part in this event' : 'がかかわる出来事です') }])];
    while (Q.length) {
      Q.sort((a, b) => D.get(a) - D.get(b)); const c = Q.shift(); if (done.has(c)) continue; done.add(c); if (c === to) break;
      nb(c).forEach(([n, w, l]) => { const d = D.get(c) + w; if (d < (D.get(n) ?? 1e9)) { D.set(n, d); P.set(n, [c, l]); Q.push(n); } });
    }
    if (!D.has(to)) return null; const r = []; let k = to; while (k !== from) { const [c, l] = P.get(k); r.unshift([k, l]); k = c; } return [[from, null], ...r];
  };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC').replace(/[\s・＝=ー\-「」『』]/g, '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const idx = [...data.events.map(e => ({ k: 'e:' + e.id, t: e.name, y: e.y, s: norm(e.name) + (e.alt ? ' ' + norm(e.alt) : ''), x: norm(e.text + (e.pl || '')) })), ...persons.map(p => ({ k: 'p:' + p.id, t: p.ja || p.en, y: p.born, s: norm(p.ja) + ' ' + norm(p.alt || p.en), x: norm(p.desc) })),
    ...data.strands.map(t => ({ k: 't:' + t.id, t: t.t, s: norm(t.t) + norm(t.alt), x: norm(t.q + t.d) })), ...data.ages.map(a => ({ k: 'a:' + a.id, t: a.name, y: a.y, s: norm(a.name) + ' ' + norm(a.short) + norm(a.alt), x: '' }))];
  W.search = (q, n = 12) => { const s = norm(q); if (!s) return []; return idx.map(i => [i, i.s === s ? 0 : i.s.startsWith(s) ? 1 : i.s.includes(s) ? 2 : i.x.includes(s) ? 3 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || (a[0].y ?? 0) - (b[0].y ?? 0)).slice(0, n).map(x => x[0]); };
  W.parseYear = q => { const s = String(q).normalize('NFKC').replace(/\s/g, ''), m = s.match(/^(紀元前|前|bc|-)?(\d{1,5})年?$/i); if (!m) return null; const y = m[1] ? -Number(m[2]) : Number(m[2]); return y >= FIRST && y <= THIS_YEAR && y !== 0 ? y : null; };
  W.nameOf = k => ({ e: ev, p: pe, a: ag, t: st })[k[0]]?.get(k.slice(2)) && (o => o.name || o.ja || o.en || o.t)(({ e: ev, p: pe, a: ag, t: st })[k[0]].get(k.slice(2)));
  return W;
}
