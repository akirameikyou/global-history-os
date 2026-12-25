"""合氣道 Focus：検索で見つけてもらうための静的ページ（2026-12-21 清水さん、SEO 対策の第一歩）。

きっかけ：Stockholm Aikikai から「aikido と都市名で探す人が多い。サイトが検索で見つからない」。
地球儀の印はページ（URL）を持たないので、「Aikido in Stockholm」の受け皿になるページを作る。

作るもの（すべて data/ueshiba_dojo_marks.js の dojoDetails と dojoPlaces から。印のデータを作り直したら、続けてこれも回す）：
  aikido/dojos/index.html                 掲載の道場の一覧（国・都市ごと）と、国ごとの道場の場所の数
  aikido/dojos/<国>/<都市>/index.html      掲載の道場がある都市だけ（例 /dojos/sweden/stockholm/）
  aikido/sitemap.xml                       表紙（日本語・英語）と上のページ

守ること（掲載の方針）：
  - 道場の名前と内容は、掲載の了承をいただいた道場（dojoDetails）だけ。カードに出ている項目しか使わない。
  - 了承の無い道場は、国ごとの「場所の数」だけ（名前・都市名は出さない）。都市のページも、掲載の道場がある都市だけ作る
    （中身の薄いページを大量に作らない）。
  - メールアドレス・人名は出さない（データに無い。念のため、サイトの連絡先以外のメールアドレスの形が出力にあれば止める）。

使い方：python scripts/build_ueshiba_dojo_pages.py
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKS = ROOT / 'data' / 'ueshiba_dojo_marks.js'
OUT = ROOT / 'aikido' / 'dojos'
SITEMAP = ROOT / 'aikido' / 'sitemap.xml'
BASE = 'https://historyos.org/aikido/'

# 検索で使われる都市名が placeEn の先頭と違うものだけ（placeEn は「都市, 国」の形が基本）
CITY_OVERRIDE = {
    'REQ-0001': 'Tosashimizu',  # 場所は「旧清水中学校格技館」。住所は高知県土佐清水市
    'REQ-0002': 'Melbourne',    # 場所は「Glen Huntly, Melbourne」
    'REQ-0026': 'Siggiewi',     # 場所は「Malta」（道場の書き方）。住所は Siggiewi
}
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
          'October', 'November', 'December']


def load(name, src):
    m = re.search(r'export const %s = (.*?);\n' % name, src, re.S)
    if not m:
        sys.exit(f'止めました：{name} が {MARKS} にありません')
    return json.loads(m.group(1))


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def e(s):
    return html.escape(str(s), quote=True)


def city_of(rid, d):
    if rid in CITY_OVERRIDE:
        return CITY_OVERRIDE[rid]
    first = (d.get('placeEn') or '').split(',')[0].split(' — ')[0].strip()
    return first or d.get('country', '')


def en_source(s):
    return s.split(' / ', 1)[1] if ' / ' in s else s


STYLE = """
:root{--bg:#050c16;--ink:#edf3f6;--sub:#9db4c8;--pink:#fbd0da;--rule:rgba(237,243,246,.14);
--sans:-apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);line-height:1.7}
main{max-width:760px;margin:0 auto;padding:28px 20px 60px}a{color:#9becff}
.crumb{font-size:12px;color:var(--sub);letter-spacing:.04em}.crumb a{color:var(--sub)}
h1{font-size:26px;line-height:1.3;margin:10px 0 6px}h2{font-size:19px;margin:30px 0 8px}
.lead{color:var(--sub)}.ja{color:var(--sub);font-size:13px}
.card{border:1px solid var(--rule);border-left:3px solid var(--pink);border-radius:10px;padding:14px 16px;margin:16px 0;background:rgba(7,14,24,.6)}
.card h3{margin:0 0 6px;font-size:18px}.card dl{margin:0;display:grid;grid-template-columns:8.5em 1fr;gap:4px 12px;font-size:14px}
.card dt{color:var(--sub)}.card dd{margin:0;white-space:pre-line}.src{font-size:12px;color:var(--sub);margin-top:8px}
ul.list{padding-left:1.2em}ul.list li{margin:4px 0}.cnt{color:var(--sub);font-size:13px}
.go{display:inline-block;margin:10px 0;padding:8px 14px;border:1px solid rgba(251,208,218,.45);border-radius:999px;color:var(--pink);text-decoration:none}
footer{margin-top:40px;font-size:12px;color:var(--sub);border-top:1px solid var(--rule);padding-top:12px}
table{border-collapse:collapse;font-size:14px}td{padding:2px 14px 2px 0}
"""

FOOT = ('<footer>Aikido Focus is a personal fan site about Morihei Ueshiba, the founder of Aikido. '
        'It is not the official website of the Aikikai Foundation. Dojo locations are compiled from Aikikai public '
        'information; names and details are shown only for dojos that agreed to be listed. '
        'To request a listing, a correction or removal: aikido.focus' + '&#64;gmail.com'
        '<br><span class="ja">合氣道と開祖を慕う個人製作のファンサイトです。公益財団法人合気会の公式サイトではありません。</span></footer>')


def page(title, desc, canonical, body, jsonld):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(canonical)}">
<meta property="og:site_name" content="Aikido Focus">
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
<style>{STYLE}</style>
</head>
<body><main>
{body}
{FOOT}
</main></body>
</html>
"""


def card(rid, d, city):
    rows = []
    if d.get('founded'):
        f = d['founded']
        m = d.get('foundedMonth')
        if d.get('foundedTextEn'):
            rows.append(('History', d['foundedTextEn']))
        else:
            rows.append(('Founded', f'{MONTHS[m - 1]} {f}' if m else str(f)))
    if d.get('scheduleEn'):
        rows.append(('Practice days', d['scheduleEn'] + '\n(Times may change. Please check the dojo\'s official website.)'))
    if d.get('scheduleUrl'):
        rows.append(('Timetable', f'<a href="{e(d["scheduleUrl"])}" rel="noopener">{e(d["scheduleUrl"])}</a>'))
    place = d.get('placeEn') or ''
    if d.get('address'):
        place = (place + '\n' if place else '') + d['address']
    if place:
        rows.append(('Practice place', place))
    if d.get('url'):
        rows.append(('Official website', f'<a href="{e(d["url"])}" rel="noopener">{e(d["url"])}</a>'))
    if d.get('socialUrl'):
        rows.append(('Social media', f'<a href="{e(d["socialUrl"])}" rel="noopener">{e(d["socialUrl"])}</a>'))
    dl = ''.join(f'<dt>{e(k)}</dt><dd>{v if k in ("Official website", "Timetable", "Social media") else e(v)}</dd>' for k, v in rows)
    ja = f'<div class="ja">{e(d["place"])}</div>' if d.get('place') and d.get('place') != d.get('placeEn') else ''
    return (f'<section class="card" id="{e(slug(d.get("nameEn") or d["name"]))}"><h3>{e(d.get("nameEn") or d["name"])}</h3>{ja}'
            f'<dl>{dl}</dl><div class="src">Source: {e(en_source(d.get("source", "")))}</div></section>')


def jsonld_dojo(d, city, url):
    o = {'@type': 'SportsActivityLocation', 'name': d.get('nameEn') or d['name'], 'sport': 'Aikido',
         'address': {'@type': 'PostalAddress', 'addressLocality': city, 'addressCountry': d.get('country', '')}}
    if d.get('address'):
        o['address']['streetAddress'] = d['address']
    if d.get('url'):
        o['sameAs'] = d['url']
    if d.get('founded') and not d.get('foundedTextEn'):  # 「1965年ごろ」などは創立の日付として出さない
        o['foundingDate'] = (f"{d['founded']}-{d['foundedMonth']:02d}" if d.get('foundedMonth') else str(d['founded']))
    o['url'] = url + '#' + slug(d.get('nameEn') or d['name'])
    return o


def main():
    src = MARKS.read_text(encoding='utf-8')
    details, places = load('dojoDetails', src), load('dojoPlaces', src)
    per_country = {}
    for p in places:
        per_country[p[0]] = per_country.get(p[0], 0) + p[4]

    groups = {}  # (country, city) -> [(rid, d)]
    for rid, d in sorted(details.items()):
        country = d.get('country') or ''
        if not country:
            sys.exit(f'止めました：{rid} に国がありません')
        groups.setdefault((country, city_of(rid, d)), []).append((rid, d))

    if OUT.exists():
        for f in sorted(OUT.rglob('*'), reverse=True):
            f.unlink() if f.is_file() else f.rmdir()
    written, urls = [], [BASE, BASE + '?lang=en', BASE + 'dojos/']

    for (country, city), items in sorted(groups.items()):
        rel = f'{slug(country)}/{slug(city)}/'
        globe = f'../../../focusShell.html?lang=en&amp;d={items[0][0]}'  # 状態URL：その道場のカードを開いた地球儀（2026-12-22）
        url = BASE + 'dojos/' + rel
        names = ', '.join(d.get('nameEn') or d['name'] for _, d in items)
        title = f'Aikido in {city}, {country} — {names} | Aikido Focus'
        n = per_country.get(country, 0)
        desc = (f'Aikido dojo in {city}, {country}: {names}. Practice place, official website'
                f'{" and founding year" if any(d.get("founded") for _, d in items) else ""}, as listed with the dojo\'s permission. '
                f'Part of Aikido Focus, a map of Aikikai dojos around the world and the life of Morihei Ueshiba.')
        crumbs = [('Aikido Focus', BASE + '?lang=en'), ('Dojos', BASE + 'dojos/'), (f'{city}, {country}', url)]
        body = (f'<div class="crumb"><a href="../../../?lang=en">Aikido Focus</a> › <a href="../../">Dojos</a> › {e(city)}, {e(country)}</div>'
                f'<h1>Aikido in {e(city)}, {e(country)}</h1>'
                f'<p class="lead">Aikikai dojo{"s" if len(items) > 1 else ""} in {e(city)} listed on Aikido Focus with the dojo\'s permission.</p>'
                + ''.join(card(rid, d, city) for rid, d in items)
                + (f'<h2>Other dojos in {e(country)}</h2><p>Aikikai public information lists {n} dojo location{"s" if n != 1 else ""} in {e(country)}. '
                   'They appear as dots on the globe; names and details are shown only for dojos that agreed to be listed.</p>' if n else '')
                + f'<a class="go" href="{globe}">See the dojos on the globe →</a> '
                  f'<a class="go" href="../../">All listed dojos →</a>')
        ld = {'@context': 'https://schema.org', '@graph': [jsonld_dojo(d, city, url) for _, d in items] + [
            {'@type': 'BreadcrumbList', 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'name': nm, 'item': u} for i, (nm, u) in enumerate(crumbs)]}]}
        written.append((OUT / rel / 'index.html', page(title, desc, url, body, ld)))
        urls.append(url)

    # 一覧
    by_country = {}
    for (country, city), items in sorted(groups.items()):
        by_country.setdefault(country, []).append((city, items))
    lis = ''.join(
        f'<h2>{e(c)}</h2><ul class="list">' + ''.join(
            f'<li><a href="{slug(c)}/{slug(city)}/">Aikido in {e(city)}</a> — '
            + ', '.join(e(d.get('nameEn') or d['name']) for _, d in items) + '</li>' for city, items in cities) + '</ul>'
        for c, cities in by_country.items())
    rows = ''.join(f'<tr><td>{e(c)}</td><td class="cnt">{n}</td></tr>' for c, n in sorted(per_country.items()))
    total = sum(per_country.values())
    body = (f'<div class="crumb"><a href="../?lang=en">Aikido Focus</a> › Dojos</div>'
            '<h1>Aikido dojos around the world</h1>'
            f'<p class="lead">Aikido Focus maps {total:,} Aikikai dojo locations in {len(per_country)} countries and regions, '
            'compiled from Aikikai public information, together with the life of Morihei Ueshiba (1883–1969), the founder of Aikido. '
            'On the globe you can find a dojo by country, city or name.</p>'
            '<p class="ja">合気会の公開情報から作った道場の場所と、開祖・植芝盛平の生涯を、地球の上でたどる個人のファンサイトです。</p>'
            '<a class="go" href="../focusShell.html?lang=en&amp;dojo=1">Open the globe →</a>'
            '<h2 style="margin-top:34px">Listed dojos</h2><p class="lead">Dojos that agreed to be listed, with their details.</p>'
            + lis +
            '<h2>Dojo locations by country</h2><p class="lead">Number of dojo locations from Aikikai public information '
            '(shown as dots on the globe; no names or details unless the dojo agreed to be listed).</p>'
            f'<table>{rows}</table>')
    ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': 'Aikido dojos around the world — Aikido Focus',
          'url': BASE + 'dojos/', 'isPartOf': {'@type': 'WebSite', 'name': 'Aikido Focus', 'url': BASE}}
    written.append((OUT / 'index.html', page(
        'Aikido dojos around the world — find a dojo by country and city | Aikido Focus',
        f'Find an Aikido dojo: {total:,} Aikikai dojo locations in {len(per_country)} countries, and listed dojos with their practice '
        'place, official website and founding year. Aikido Focus also follows the life of Morihei Ueshiba, the founder of Aikido.',
        BASE + 'dojos/', body, ld)))

    for path, text in written:
        if re.search(r'[\w.+-]+(@|&#64;)[\w-]+\.[\w.]+', text.replace('aikido.focus&#64;gmail.com', '')):
            sys.exit(f'止めました：{path} に @ があります（メールアドレスは出さない）')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8', newline='\n')
    sm = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + ''.join(f'  <url><loc>{html.escape(u)}</loc></url>\n' for u in urls) + '</urlset>\n')
    SITEMAP.write_text(sm, encoding='utf-8', newline='\n')
    print(json.dumps({'pages': len(written), 'cities': len(groups), 'sitemap_urls': len(urls),
                      'listed': len(details), 'countries': len(per_country), 'locations': total}))


if __name__ == '__main__':
    main()
