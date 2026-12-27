// base/geo.js — 地球の層：深さ・高さ／海流／風／経緯度／いまの国境。
// 深さ・海流・風は、万次郎・陶磁器 Focus と同じ部品（assets/geobase）を使う。どれも「いま」か「変わらないもの」で、その年の状態ではないことを必ず書く。
import { EN, _ } from './lang.js';
const line = (pts, color, w = null) => ({ pts, color, col: color, w });
const seq = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => a + i * s);
const DIR = { 北: 'north', 北東: 'north-east', 東: 'east', 南東: 'south-east', 南: 'south', 南西: 'south-west', 西: 'west', 北西: 'north-west' };
export const LAYERS = { d: _('深さ・高さ', 'Depth'), c: _('海流', 'Currents'), w: _('風', 'Wind'), g: _('緯度・経度', 'Lat / Long'), b: _('いまの国境', 'Borders today') };
export function mountGeo(world, { on, credit, changed }) {
  let G = null, load = null, borders = null, month = new Date().getMonth() + 1, busy = '';
  const grid = [];
  for (const lo of seq(-180, 165, 15)) grid.push(line(seq(-85, 85, 5).map(la => [la, lo]), lo === 0 || lo === -180 ? 'rgba(190,225,245,.55)' : 'rgba(170,210,235,.2)'));
  for (const la of seq(-75, 75, 15)) grid.push(line(seq(-180, 180, 5).map(lo => [la, lo]), la ? 'rgba(170,210,235,.2)' : 'rgba(190,225,245,.7)'));
  for (const la of [23.44, -23.44, 66.56, -66.56]) grid.push(line(seq(-180, 180, 5).map(lo => [la, lo]), 'rgba(240,181,120,.45)'));
  const labels = []; for (const lo of [0, 90, 180, -90]) for (const la of [-60, -30, 30, 60]) labels.push({ lat: la, lng: lo, text: `${Math.abs(la)}${la > 0 ? 'N' : 'S'}` });
  for (const lo of seq(-150, 180, 30)) labels.push({ lat: 0, lng: lo, text: lo === 0 ? '0' : lo === 180 ? '180' : `${Math.abs(lo)}${lo > 0 ? 'E' : 'W'}` });
  world.pathsData([]).pathPoints('pts').pathPointLat(p => p[0]).pathPointLng(p => p[1]).pathColor(d => d.color).pathStroke(d => d.w).pathPointAlt(.0025).pathTransitionDuration(0).pathResolution(4)
    .labelLat('lat').labelLng('lng').labelText('text').labelColor(() => 'rgba(210,235,248,.8)').labelSize(1.1).labelDotRadius(0).labelAltitude(.004).labelResolution(1).labelsTransitionDuration(0);
  const lib = () => load ||= import('../assets/geobase/geobase_globe.js?v=20261125b').then(m => { G = m.mountGeoBase(world, { ui: false }); G.meta = m; return G; });
  const outline = () => borders ? Promise.resolve(borders) : fetch(new URL('../data/geo/borders_land.json?v=20261227b', import.meta.url)).then(r => r.json()).then(j => { // 陸の国境だけ。海岸は地球の写真に写っているので、なぞらない
    const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]]); return borders = [...j.line.map(a => line(pts(a), 'rgba(255,226,150,.8)')), ...j.dash.map(a => line(pts(a), 'rgba(255,226,150,.8)'))]; });
  async function apply() {
    const has = k => on.includes(k); busy = '';
    try {
      if ([...'dcw'].some(has) && !G) { busy = _('層を読み込んでいます', 'Loading the layer'); changed(); await lib(); }
      if (has('b') && !borders) await outline();
    } catch (e) { console.error(e); busy = _('層を読み込めませんでした', 'The layer could not be loaded'); load = null; return changed(); }
    busy = ''; world.pathsData([...(has('g') ? grid : []), ...(has('b') ? borders : [])]); world.labelsData(has('g') ? labels : []);
    if (G) { const s = G.state; s.month = month; s.ground = has('d') ? 'relief' : 'none'; s.flow = has('c') ? 'current' : null; s.wind = has('w'); G.apply(); }
    credit([_('NASA Blue Marble（2004年の衛星画像）', 'NASA Blue Marble (2004 satellite images)'), has('d') && 'GEBCO', has('c') && 'OSCAR (ESR / NOAA)', has('w') && 'NCEP/NCAR Reanalysis 1 (NOAA PSL)', has('b') && 'Natural Earth'].filter(Boolean).join(' / ')); changed();
  }
  const note = () => busy || [on.includes('d') && _('深さと高さは、年が変わっても同じ図です。青が濃いほど深い海です。', 'Depth and height are the same picture in every year. Darker blue is deeper sea.'), on.includes('c') && _('海流は2011〜2014年の平均です。', 'Currents are a 2011–2014 average.'), on.includes('w') && _(`風は1991〜2020年の${month}月の平均です。`, `Winds are the 1991–2020 average for month ${month}.`), (on.includes('c') || on.includes('w')) && _('選んだ年の海や風ではありません。', 'They are not the sea or wind of the chosen year.'),
    on.includes('g') && _('橙の線は、北回帰線・南回帰線と、北極圏・南極圏です。', 'The orange lines are the tropics and the polar circles.'), on.includes('b') && _('国境はいまのもので、選んだ年のものではありません。陸の国境だけを描いています。点線は、主張が分かれる境や停戦ラインなどです。どう描くかは資料によって違い、これは一つの描き方です。', 'Borders are today’s, not those of the chosen year. Only land borders are drawn. Dashed lines are disputed borders, ceasefire lines and the like. Sources differ; this is one way of drawing them.')].filter(Boolean).join(_('', ' '));
  function at(x, y) { // 指した所の緯度・経度と、出している流れの値
    const p = world.toGlobeCoords(x, y); if (!p) return ''; const { lat, lng } = p, out = [_(`${lat < 0 ? '南緯' : '北緯'}${Math.abs(lat).toFixed(1)}° ${lng < 0 ? '西経' : '東経'}${Math.abs(lng).toFixed(1)}°`, `${Math.abs(lat).toFixed(1)}°${lat < 0 ? 'S' : 'N'} ${Math.abs(lng).toFixed(1)}°${lng < 0 ? 'W' : 'E'}`)];
    const add = (n, v) => v && out.push(`${n} ${v.s.toFixed(1)} m/s ${EN ? 'to the ' + DIR[v.dir] : v.dir + 'へ'}`);
    if (G && on.includes('c')) add(LAYERS.c, G.currentAt(lat, lng)); if (G && on.includes('w')) add(LAYERS.w, G.windAt(lat, lng, month)); return out.join('　');
  }
  return { apply, note, at, get month() { return month; }, set month(m) { month = m; G?.setMonth(m); changed(); }, get running() { return !!G?.state.running; }, flow: () => { if (!G) return; const t = on.filter(k => 'cw'.includes(k)).pop(); G.state.running ? G.stopFlow() : t && G.startFlow(t === 'w' ? 'wind' : 'current'); changed(); } };
}
