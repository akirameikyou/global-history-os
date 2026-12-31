"""人の名簿とリスト。  python tools/people/build.py [--check]
people.txt＝基本人物（data/base_persons.js）に足した人の事実。lists/*.txt＝リストに入る人と、その立場での一行。ledger.txt＝候補・採用・見送りの台帳。
人は一度だけ書き、リストには番号だけを書く。--check は、書き出さずに検査だけする（data/ が原稿と同じかも見る）。"""
import collections, json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; DATA = HERE.parents[1] / 'data'
bad = []
def lines(p): return [(i, [c.strip() for c in l.split('|')]) for i, l in enumerate(p.read_text('utf8').splitlines(), 1) if l.strip() and l[0] not in '#@']
def year(s): return tuple(map(int, s.split(':'))) if s else (None, None)
def place(s):
    if not s: return None
    n, e, c = s.split('/'); a, b = map(float, c.split(',')); return dict(name=n, en=e, lat=a, lng=b)

people = []
for i, c in lines(HERE / 'people.txt'):
    if len(c) != 12: bad.append(f'people.txt {i}行: 欄が {len(c)}（12 のはず）'); continue
    (b, bp), (d, dp) = year(c[4]), year(c[5])
    people.append(dict(id=c[0], ja=c[1], en=c[2], qid=c[3], born=b, died=d, bp=bp, dp=dp, region=c[6], domain=c[7].split(','), notHuman=False, desc=c[10], descEn=c[11], bpl=place(c[8]), dpl=place(c[9])))
base = [json.loads(l.strip().rstrip(',')) for l in (DATA / 'base_persons.js').read_text('utf8').splitlines() if l.strip().startswith('{"id"')]
every = base + people; by = {p['id']: p for p in every}
for k in ('id', 'qid'):
    bad += [f'{k} の重なり: {v}' for v, n in collections.Counter(p[k] for p in every).items() if n > 1]
for p in people:
    if not re.fullmatch(r'Q\d+', p['qid']): bad.append(f"{p['id']}: Wikidata の番号が無い")
    if p['born'] and p['died'] and p['born'] > p['died']: bad.append(f"{p['id']}: 生年が没年より後")
    if p['region'] not in {q['region'] for q in base}: bad.append(f"{p['id']}: 知らない地域 {p['region']}")
    if set(p['domain']) - {d for q in base for d in q['domain']}: bad.append(f"{p['id']}: 知らない分野 {p['domain']}")
    if not (p['desc'] and p['descEn']): bad.append(f"{p['id']}: 説明が無い")

def read(name):
    out = {}
    for i, c in lines(HERE / 'lists' / f'{name}.txt'):
        if len(c) != 3 or not all(c): bad.append(f'{name}.txt {i}行: 番号・日・英の三つがそろっていない'); continue
        if c[0] not in by: bad.append(f'{name}: 名簿に居ない番号 {c[0]}')
        if c[0] in out: bad.append(f'{name}: 二度書いた番号 {c[0]}')
        out[c[0]] = c[1:]
    return out
lists = {f.stem: read(f.stem) for f in sorted((HERE / 'lists').glob('*.txt'))}

STATE = ('候補', '採用', '保留', '見送り'); ledger = lines(HERE / 'ledger.txt'); used = {p['qid']: p['id'] for p in every}; seen = set()
for i, c in ledger:
    if len(c) != 6: bad.append(f'ledger.txt {i}行: 欄が {len(c)}（6 のはず）'); continue
    q, n, l, s, day, why = c
    if s not in STATE: bad.append(f'ledger.txt {i}行: 知らない状態 {s}')
    if (q, l) in seen: bad.append(f'ledger.txt {i}行: 同じ人の二度書き {n}')
    seen.add((q, l))
    if s == '採用' and q not in used: bad.append(f'台帳では採用、名簿に居ない: {n}')
    if s != '採用' and used.get(q) in lists.get(l, {}): bad.append(f'台帳では{s}、リストに居る: {n}')
adopted = {c[0] for _, c in ledger if len(c) == 6 and c[3] == '採用'}
bad += [f"名簿に足したのに、台帳に無い: {p['ja']}" for p in people if p['qid'] not in adopted]

J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
# 画面（base/app.js）が読む形はこれまでと同じ：painters＝基本人物に足した人、STANCE＝画家のリスト
out = '// data/painters.js — 足した人と、画家のリスト。自動生成：tools/people/build.py（原稿は people.txt と lists/painters.txt）。\n// painters＝基本人物に足した画家。STANCE＝「画家」の篩に入れる人と、その立場（だれのために、だれの支えで描いたか）の一行［日, 英］。\nexport const painters = [\n' + ',\n'.join(map(J, people)) + '\n];\nexport const STANCE = {\n' + ',\n'.join(f'{J(k)}:{J(v)}' for k, v in lists['painters'].items()) + '\n};\n'
f = DATA / 'painters.js'
if '--check' in sys.argv:
    if f.read_text('utf8') != out: bad.append('data/painters.js が原稿と違う（build.py を動かす）')
elif not bad: f.write_text(out, 'utf8', newline='\n')

print(f'名簿 {len(every)}人（基本 {len(base)}＋足した {len(people)}）')
era = lambda y: '不明' if y is None else '〜500' if y < 500 else '〜1500' if y < 1500 else '〜1800' if y < 1800 else '〜1900' if y < 1900 else '1900〜'
regions = list(dict.fromkeys(p['region'] for p in base))
for n, m in lists.items():
    s = [by[k] for k in m if k in by]; R = collections.Counter(p['region'] for p in s); Y = collections.Counter(era(p['born']) for p in s)
    print(f'リスト {n} {len(s)}人', ' '.join(f'{r}{R[r]}' for r in regions), '／生まれ', ' '.join(f'{k}:{Y[k]}' for k in ('〜500', '〜1500', '〜1800', '〜1900', '1900〜', '不明')))
print('台帳', dict(collections.Counter(c[3] for _, c in ledger)))
for b in bad: print('NG', b)
print('検査', 'NG %d件' % len(bad) if bad else 'よし'); sys.exit(bool(bad))
