"""「いまの国境」の線を作る。海岸はなぞらず、陸の国境だけ。
元：Natural Earth 1:50m Admin 0 Boundary Lines（公有） https://www.naturalearthdata.com/about/terms-of-use/
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/117488dc884bad03366ff727eca013e434615127/geojson/ne_50m_admin_0_boundary_lines_land.geojson
使い方：python tools/borders/build.py C:/GitHub/_earth_source/natural_earth/ne_50m_admin_0_boundary_lines_land.geojson
出る形：{"line": [[緯度,経度,緯度,経度,…],…], "dash": [同じ形]}　dash＝主張が分かれる境・停戦ライン・はっきりしない境（点線に切ってある）
"""
import hashlib, json, math, sys
from pathlib import Path

SHA = '2faac4f6b34386f3d21b6e018cf151f241f00e5c936d44dd17d7d9bfb147fa48'
raw = Path(sys.argv[1]).read_bytes(); assert hashlib.sha256(raw).hexdigest() == SHA, '元のデータがちがう'
SEA = {1746708827, 1746708837}  # 海の上だけを通る線（根室海峡・ケルチ海峡）。陸の国境だけという決まりに合わせて外す
EPS, ON, OFF = .008, .3, .22  # 度。細かい地球の1点は 0.017 度


def thin(p):  # まっすぐに近い所の点を減らす
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; n = math.hypot(x1 - x0, y1 - y0)
    d = [abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / n if n else math.hypot(x - x0, y - y0) for x, y in p[1:-1]]; m = max(d)
    if m < EPS: return [p[0], p[-1]]
    i = d.index(m) + 1; return thin(p[:i + 1])[:-1] + thin(p[i:])


def dashes(p):
    out, cur, on, left = [], [p[0]], True, ON
    for a, b in zip(p, p[1:]):
        while (s := math.hypot((b[0] - a[0]) * math.cos(math.radians(a[1])), b[1] - a[1])) > left:
            a = [a[0] + (b[0] - a[0]) * left / s, a[1] + (b[1] - a[1]) * left / s]
            if on: out.append(cur + [a])
            on = not on; left = ON if on else OFF; cur = [a]
        left -= s
        if on: cur.append(b)
    if on and len(cur) > 1: out.append(cur)
    return out


flat = lambda p: [round(v, 3) for x, y in p for v in (y, x)]
L, D, n = [], [], 0
for f in json.loads(raw)['features']:
    g = f['geometry']
    if f['properties']['NE_ID'] in SEA: continue
    for p in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        p = thin([c[:2] for c in p])
        if f['properties']['FEATURECLA'].startswith('International'): L.append(flat(p))
        else: n += 1; D += [flat(q) for q in dashes(p)]
out = Path(__file__).resolve().parents[2] / 'data/geo/borders_land.json'
out.write_text(json.dumps({'line': L, 'dash': D}, separators=(',', ':')), 'utf8', newline='\n')
print(f'実線 {len(L)}本　点線 {n}本（{len(D)}片）　点 {sum(map(len, L + D)) // 2}　{out.stat().st_size / 1024:.0f}KB')
