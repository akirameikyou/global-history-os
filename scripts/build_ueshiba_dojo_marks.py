#!/usr/bin/env python3
"""合氣道Focus：道場リスト（dojos_japan.csv / dojos_world.csv）から地図の印のデータを作る。

出力 data/ueshiba_dojo_marks.js（公開してよい形だけ）
  - 印：座標だけ（名前・住所・メール・備考は入れない）。同じ座標は1つにまとめる。
  - 詳細：掲載の希望が確かめられた行だけ
          （detail_level == 'detail' かつ link_permission_status == '許可'）。
          道場名・住所・公式サイト・出典だけ。メールは入れない。
  詳細が1件も無ければ、画面の印は押しても何も起きない（公開時の約束）。
  創立年（任意の列 founded_year・founded_year_source）：掲載の希望がある道場だけ詳細に入れる。
          画面では創立年から印が出る（年代バーと同期）。年が無い・読めない時は年を持たない（いつでも出る）。
  同じ座標に「詳細のある道場」と「印だけの道場」があれば、印だけの点も別に残す
          （詳細のある道場が創立前で消える年でも、ほかの道場の印は残る）。

元のCSV（メール入り）は公開リポジトリに入れない。このスクリプトはパスを引数で受け取るだけ。

掲載のお申し出（--requests、既定 data/ueshiba_dojo_requests.csv）：道場から直接いただいた掲載の希望と内容。
  公開してよい内容だけを書く（メールは書かない）。replaces_id に名簿の id があれば、名簿のその行の代わりに使う
  （場所が変わった道場の古い印を残さないため）。scope は jp か world。
  列：id,replaces_id,scope,name,name_en,place,place_en,place_url,address,schedule,schedule_en,url,lat,lng,
      founded_year,founded_month,founded_year_source,source,schedule_url（道場の時間割へのリンク。道場が載せてよいと言ったものだけ）,
      social_url（道場の SNS。道場が載せてほしいと言ったものだけ）,
      founded_text・founded_text_en（「n年創立」では正しく言えない時だけ、創立の欄に出す文。年の founded_year は印が出る年に使う）,
      more_marks（同じ道場のほかの稽古場所の印。「lat,lng;lat,lng」。道場が複数の印を望んだ時だけ。lat・lng の列が主な場所）
  replaces_id は、同じ道場が名簿に2行ある時は「;」で並べる（古い印を残さないため）。

「道場を探す」の場所（2026-12-20 清水さん）：dojoPlaces＝[国, 都市, lat, lng, 道場の数, 広がり（度）]。
  印のある道場を国・都市でまとめたもの。道場名は入れない（掲載の了承が無い道場の名前は出さない約束）。
  都市は --places（maru さんのリスト dojo_list_*.csv：country, city, dojo_name, …, aikikai_roster_number）を id で引き、
  無ければ名簿の city。日本は都道府県でまとめる。都市が分からない道場は都市を空にして国にまとめる。
  詳細（dojoDetails）には国（country）も入れる（一覧で国ごとに並べるため）。

使い方:
  python scripts/build_ueshiba_dojo_marks.py <dojos_japan.csv> <dojos_world.csv> [--requests data/ueshiba_dojo_requests.csv] [--places dojo_list.csv] [--out data/ueshiba_dojo_marks.js]
"""
import argparse
import csv
import json
import sys
import unicodedata
from datetime import date

DETAIL_OK = ('detail', '許可')
ROUND = 5  # 小数5桁 ≒ 1m。元の座標より細かくはしない
FOUNDED_MIN = 1920  # 合氣道の道場として考えられる最も早い年（皇武館は1931年）。これより前は読み違いとみなす


def num(s):
    try:
        v = float(str(s).strip())
    except ValueError:
        return None
    return v


def read(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def coord(r, bbox=None):
    lat, lng = num(r.get('lat', '')), num(r.get('lng', ''))
    if lat is None or lng is None:
        return None
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    if bbox and not (bbox[0] <= lat <= bbox[1] and bbox[2] <= lng <= bbox[3]):
        return None
    return (round(lat, ROUND), round(lng, ROUND))


def founded(r, warn):
    s = str(r.get('founded_year', '') or '').strip()
    if not s:
        return None
    try:
        y = int(s)
    except ValueError:
        warn.append(f"{r.get('id')}: 創立年が数字でない（{s}）→ 年なしで扱う")
        return None
    if not (FOUNDED_MIN <= y <= date.today().year):
        warn.append(f"{r.get('id')}: 創立年が範囲外（{y}）→ 年なしで扱う")
        return None
    return y


def is_detail(r):
    return (r.get('detail_level', '').strip(), r.get('link_permission_status', '').strip()) == DETAIL_OK


EXTRA = (('name_en', 'nameEn'), ('place', 'place'), ('place_en', 'placeEn'), ('place_url', 'placeUrl'),
         ('schedule', 'schedule'), ('schedule_en', 'scheduleEn'), ('schedule_url', 'scheduleUrl'), ('social_url', 'socialUrl'),
         ('founded_text', 'foundedText'), ('founded_text_en', 'foundedTextEn'))


def replaced(q):
    return [x.strip() for x in (q.get('replaces_id') or '').split(';') if x.strip()]


def merge_requests(jp_rows, w_rows, reqs):
    """掲載のお申し出を名簿に重ねる。replaces_id の行は外し、お申し出の行を detail・許可として足す。"""
    gone = {x for r in reqs for x in replaced(r)}
    found = {r['id'].strip() for r in jp_rows + w_rows} & gone
    if gone - found:
        sys.exit(f'止めました：replaces_id が名簿に見つかりません {sorted(gone - found)}')
    country_of = {r['id'].strip(): r.get('country', '').strip() for r in w_rows}
    jp = [r for r in jp_rows if r['id'].strip() not in gone]
    w = [r for r in w_rows if r['id'].strip() not in gone]
    for q in reqs:
        world = q.get('scope', '').strip() == 'world'
        r = dict(q, detail_level='detail', link_permission_status='許可', website_url=q.get('url', ''),
                 address_source_url=q.get('source', ''), source_url=q.get('source', ''),
                 organization_or_dojo_name=q.get('name', ''),
                 country=((q.get('country') or '').strip() or country_of.get((replaced(q) or [''])[0], '')) if world else 'Japan')  # 名簿に無い道場は REQ の country 列（任意の列）で国を決める
        if world and r['country'] == 'Japan':
            sys.exit(f"止めました：海外のお申し出 {q.get('id')} の国が Japan になっています")
        (w if q.get('scope', '').strip() == 'world' else jp).append(r)
    return jp, w


def build(jp_rows, w_rows):
    JP_BBOX = (20.0, 46.0, 122.0, 154.0)  # 日本の範囲（沖ノ鳥島〜宗谷・与那国〜南鳥島）
    stats = {'jp_rows': len(jp_rows), 'world_rows': len(w_rows), 'skipped_out_of_range': 0}
    marks = {'jp': {}, 'world': {}}  # 座標 → {'plain': 印だけの道場の数, 'ids': 詳細のある道場}
    details = {}
    warn = []

    def add(scope, r, c, name, address, url, src):
        if c is None:
            return
        d = marks[scope].setdefault(c, {'plain': 0, 'ids': []})
        rid = r['id'].strip()
        if is_detail(r):
            item = {'name': name.strip(), 'address': address.strip(), 'url': url.strip(), 'source': src.strip(),
                    'country': 'Japan' if scope == 'jp' else r.get('country', '').strip()}
            y = founded(r, warn)
            if y is not None:
                item['founded'] = y
                item['foundedSource'] = str(r.get('founded_year_source', '') or '').strip()
                m = str(r.get('founded_month', '') or '').strip()
                if m.isdigit() and 1 <= int(m) <= 12:
                    item['foundedMonth'] = int(m)
            for k, js_k in EXTRA:
                v = str(r.get(k, '') or '').strip()
                if v:
                    item[js_k] = v
            details[rid] = item
            d['ids'].append(rid)
            more = [x for x in str(r.get('more_marks', '') or '').split(';') if x.strip()]
            if more:
                item['at'] = list(c)  # 主な場所（探した時に飛ぶ先）
            for x in more:
                p = x.split(',')
                c2 = coord({'lat': p[0], 'lng': p[1]}) if len(p) == 2 else None
                if c2 is None:
                    sys.exit(f'止めました：{rid} の more_marks が読めません（{x}）')
                marks[scope].setdefault(c2, {'plain': 0, 'ids': []})['ids'].append(rid)
        else:
            d['plain'] += 1

    for r in jp_rows:
        c = coord(r, JP_BBOX)
        if c is None and coord(r) is not None:
            stats['skipped_out_of_range'] += 1
        add('jp', r, c, r.get('name', ''), r.get('address', ''), r.get('website_url', ''), r.get('address_source_url', ''))
    for r in w_rows:
        if r.get('country', '').strip() == 'Japan':  # 日本は dojos_japan.csv の方を使う
            continue
        add('world', r, coord(r), r.get('organization_or_dojo_name', ''), r.get('address', ''), r.get('website_url', ''), r.get('source_url', ''))

    def pack(d):
        out = []
        for (lat, lng), v in sorted(d.items()):
            if v['plain'] or not v['ids']:
                out.append([lat, lng])
            if v['ids']:
                out.append([lat, lng, v['ids']])
        return out

    out = {'jp': pack(marks['jp']), 'world': pack(marks['world'])}
    stats.update({'jp_marks': len(out['jp']), 'world_marks': len(out['world']), 'details': len(details),
                  'details_with_founded': sum(1 for v in details.values() if 'founded' in v)})
    stats['warnings'] = warn
    return out, details, stats


# 都市の欄に、都市名ではなく道場の名前が入っている行の直し（id → 都市名）。
# AR-0045：名簿・maru さんのリストとも city が「Aikikai Coronel Suárez」。都市は Coronel Suárez（2026-12-21 に見つけて直した）
# US-0055・US-0119・US-0345・US-0389：オレゴン州とメイン州の Portland が一つにまとまり、どちらでもない場所へ飛んでいた（2026-12-28。オレゴンの道場から「メイン州にも Portland がある」との声）
CITY_FIX = {'AR-0045': 'Coronel Suárez', 'US-0055': 'Portland, Oregon', 'US-0389': 'Portland, Oregon',
            'US-0119': 'Portland, Maine', 'US-0345': 'Portland, Maine',
            # ロンドンの2件が「Londra - London」で別の項目になっていた（2026-12-28 maru さん）
            'GB-0012': 'London', 'GB-0013': 'London',
            # 州や県の違う同じ名前の町（2026-12-28。Portland と同じ直し）
            'US-0156': 'Glendale, California', 'US-0445': 'Glendale, Arizona',
            'US-0196': 'Woodstock, Vermont', 'US-0385': 'Woodstock, New York',
            'US-0294': 'New Castle, Delaware', 'US-0393': 'New Castle, Pennsylvania',
            'US-0326': 'Springfield, Illinois', 'US-0350': 'Springfield, Missouri',
            'US-0354': 'Hillsborough, North Carolina', 'US-0359': 'Hillsborough, New Jersey',
            'FR-0769': 'Saint-Denis (Réunion)', 'FR-1177': 'Saint-Denis (Réunion)', 'FR-0833': 'BELLEGARDE (01)', 'FR-1051': 'BELLEGARDE (30)'}


# 国の欄が、道場のある国ではなく所属する会の国になっている行の直し（住所・座標とも別の国。2026-12-28）
COUNTRY_FIX = {'AT-0021': 'Germany', 'CZ-0003': 'Serbia', 'BO-0008': 'Argentina'}
# ギリシャの町は「ローマ字 (ギリシャ文字)」にそろえる。Athens と Αθήνα が別の項目になっていた（2026-12-29 アテネの道場からの声）。どちらの文字でも探せる
GREEK_CITY = {'Αθήνα': 'Athens (Αθήνα)', 'Athens': 'Athens (Αθήνα)', 'Athen': 'Athens (Αθήνα)', 'Atena': 'Athens (Αθήνα)',
              'Καλαμάτα': 'Kalamata (Καλαμάτα)', 'Kalamata': 'Kalamata (Καλαμάτα)', 'Θεσσαλονίκη': 'Thessaloniki (Θεσσαλονίκη)', 'Thessaloniki': 'Thessaloniki (Θεσσαλονίκη)',
              'Καισαριανή': 'Kaisariani (Καισαριανή)', 'Γέρακας': 'Gerakas (Γέρακας)', 'Δάσος Χαϊδαρίου': 'Chaidari (Δάσος Χαϊδαρίου)', 'Ζωγράφου': 'Zografou (Ζωγράφου)',
              'Πειραιάς': 'Piraeus (Πειραιάς)', 'Ερμούπολη, Σύρος': 'Ermoupoli, Syros (Ερμούπολη, Σύρος)', 'Ελληνικό': 'Elliniko (Ελληνικό)', 'ΕΛΛΗΝΙΚΟ': 'Elliniko (Ελληνικό)',
              'Ίλιον': 'Ilion (Ίλιον)', 'Ταύρος': 'Tavros (Ταύρος)', 'Κηφισιά': 'Kifisia (Κηφισιά)', 'Ξάνθη': 'Xanthi (Ξάνθη)', 'Ηράκλειο': 'Heraklion (Ηράκλειο)',
              'Κατερίνη': 'Katerini (Κατερίνη)', 'Λάρισα': 'Larissa (Λάρισα)', 'Κερατέα': 'Keratea (Κερατέα)', 'Λιβαδειά': 'Livadeia (Λιβαδειά)',
              'ΑΙΓΑΛΕΩ': 'Aigaleo (Αιγάλεω)', 'ΑΓ. ΔΗΜΗΤΡΙΟΣ': 'Agios Dimitrios (Άγιος Δημήτριος)', 'ΠΕΡΙΣΤΕΡΙ': 'Peristeri (Περιστέρι)'}
COUNTRY_ALIAS = {'United States': 'U.S.A.'}  # 同じ国が二つに分かれないように

# 名簿の住所が古く、公式サイトで今の稽古場所を確かめた行（id → 都市, lat, lng）。名簿が直ったら外してよい
# US-0353：旧 206 Sugar Creek Rd., Weaverville → 今 370 N Louisiana Ave. Unit H4, Asheville（https://www.aikidonc.org/contact-us/ 2026-12-28 確認。座標は maru さん）
PLACE_FIX = {'US-0353': ('Asheville', '35.5903662', '-82.5936308'),
             # 公式サイトの今の稽古場所 315 G St SE（名簿は前の場所 201 4th St SE）。座標は U.S. Census Bureau Geocoder
             'US-0293': ('Washington', '38.881214', '-77.001781')}


def fix_country(rows):
    for r in rows:
        if r['id'].strip() in PLACE_FIX:
            r['city'], r['lat'], r['lng'] = PLACE_FIX[r['id'].strip()]
        c = (r.get('country') or '').strip()
        r['country'] = COUNTRY_FIX.get(r['id'].strip()) or COUNTRY_ALIAS.get(c, c)
    return rows


def fold_city(s):
    return ''.join(ch for ch in unicodedata.normalize('NFD', s).casefold() if ch.isalnum())


def merge_spellings(g):
    """大文字・アクセント・記号だけが違う同じ町（PARIS と Paris など）を一つにまとめる。離れた町（0.3度より遠い）は分けたまま。"""
    mid = lambda cs: (sum(c[0] for c in cs) / len(cs), sum(c[1] for c in cs) / len(cs))
    # 残す表記：全部大文字・小文字始まりでないもの → アクセントのあるもの → 道場の多いもの
    better = lambda kv: (kv[0][1].isupper() or kv[0][1][:1].islower(), kv[0][1].isascii(), -len(kv[1]), kv[0][1])
    out = {}
    for (country, city), cs in sorted(g.items(), key=better):
        m = mid(cs)
        same = next((k for k, v in out.items() if city and k[0] == country and country != 'Japan' and fold_city(k[1]) == fold_city(city)
                     and max(abs(mid(v)[0] - m[0]), abs(mid(v)[1] - m[1])) <= 0.3), None)
        out.setdefault(same or (country, city), []).extend(cs)
    return out


def places(jp_rows, w_rows, city_by_id):
    """国・都市ごとの道場の数と中心（「道場を探す」用）。名簿の行（お申し出で置き換える前）から作る。"""
    JP_BBOX = (20.0, 46.0, 122.0, 154.0)
    g = {}
    for r in jp_rows:
        c = coord(r, JP_BBOX)
        if c:
            g.setdefault(('Japan', r.get('prefecture', '').strip()), []).append(c)
    for r in w_rows:
        country = r.get('country', '').strip()
        c = coord(r)
        if not c or not country or country == 'Japan':
            continue
        city = (CITY_FIX.get(r['id'].strip()) or city_by_id.get(r['id'].strip()) or r.get('city', '') or '').strip()
        if country == 'Greece':
            city = GREEK_CITY.get(city, city)
        g.setdefault((country, city), []).append(c)
    g = merge_spellings(g)
    out = []
    for (country, city), cs in sorted(g.items()):
        lat = sum(c[0] for c in cs) / len(cs)
        lng = sum(c[1] for c in cs) / len(cs)
        span = max(max(abs(c[0] - lat), abs(c[1] - lng)) for c in cs)
        out.append([country, city, round(lat, 4), round(lng, 4), len(cs), round(span, 3)])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('japan_csv')
    ap.add_argument('world_csv')
    ap.add_argument('--requests', default='data/ueshiba_dojo_requests.csv')
    ap.add_argument('--places', default='')
    ap.add_argument('--skip-status', default='', help='organization_status がこの値の行は印にしない（掲載の了承が出るまで）')
    ap.add_argument('--out', default='data/ueshiba_dojo_marks.js')
    a = ap.parse_args()
    jp_rows, w_rows = read(a.japan_csv), fix_country(read(a.world_csv))
    skipped = 0
    if a.skip_status:  # 印にしないだけ。名簿の行は残す（replaces_id で引けるように座標だけ空にする）
        for r in w_rows:
            if (r.get('organization_status') or '').strip() == a.skip_status and coord(r):
                r['lat'] = r['lng'] = ''
                skipped += 1
    city_by_id = {r.get('aikikai_roster_number', '').strip(): r.get('city', '').strip() for r in read(a.places)} if a.places else {}
    place_list = places(jp_rows, w_rows, city_by_id)
    if a.requests:
        jp_rows, w_rows = merge_requests(jp_rows, w_rows, read(a.requests))
    marks, details, stats = build(jp_rows, w_rows)
    # 公開してよい形だけか、最後にもう一度確かめる（メールらしい文字が入っていたら止める）
    blob = json.dumps({'m': marks, 'd': details, 'p': place_list}, ensure_ascii=False)
    if '@' in blob:
        sys.exit('止めました：出力に @ が入っています（メールが混ざった恐れ）')
    js = (
        '// data/ueshiba_dojo_marks.js — 合氣道Focus の道場の印（scripts/build_ueshiba_dojo_marks.py で生成。手で直さない）\n'
        '// 印＝座標だけ（同じ座標は1つ）。[lat, lng] または詳細のある所だけ [lat, lng, [id...]]。\n'
        '// 詳細＝掲載の希望が確かめられた道場だけ（道場名・住所・公式サイト・出典・創立年とその出典）。メールは入れない。\n'
        '// 同じ座標に印だけの道場もあれば [lat, lng] も別に入る。\n'
        f'export const DOJO_MARKS_BUILT = {json.dumps(date.today().isoformat())};\n'
        f'export const DOJO_MARK_STATS = {json.dumps({k: stats[k] for k in ("jp_marks", "world_marks", "details", "details_with_founded")})};\n'
        f'export const dojoMarksJP = {json.dumps(marks["jp"], separators=(",", ":"))};\n'
        f'export const dojoMarksWorld = {json.dumps(marks["world"], separators=(",", ":"))};\n'
        f'export const dojoDetails = {json.dumps(details, ensure_ascii=False, indent=1)};\n'
        '// 「道場を探す」：[国, 都市（日本は都道府県）, lat, lng, 道場の数, 広がり（度）]。道場名は入れない。\n'
        f'export const dojoPlaces = {json.dumps(place_list, ensure_ascii=False, separators=(",", ":"))};\n'
    )
    with open(a.out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js)
    stats['places'] = len(place_list)
    stats['skipped_status'] = skipped
    stats['countries'] = len({p[0] for p in place_list})
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == '__main__':
    main()
