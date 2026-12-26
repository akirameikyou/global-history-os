"""細かい地球の升目を作る。10度ごと（36×18枚・一枚600px）。
元：NASA Blue Marble: Next Generation 2004年10月（地形と海底の陰影つき）21600×10800
https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/
使い方：python tools/fine_earth/build.py C:/GitHub/_earth_source/world.topo.bathy.200410.3x21600x10800.jpg
"""
import hashlib, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

SHA = 'af9bea6c86e684923d72842e629be0a9401d0d4f0cb76411199c8519519114ce'
OUT = os.path.join(os.path.dirname(__file__), '../../assets/earth/bm200410')
Image.MAX_IMAGE_PIXELS = None
src = sys.argv[1]
assert hashlib.sha256(open(src, 'rb').read()).hexdigest() == SHA, '元の画像がちがう'
im = Image.open(src).convert('RGB'); assert im.size == (21600, 10800)
os.makedirs(OUT, exist_ok=True)


def cut(k):
    r, c = divmod(k, 36); p = f'{OUT}/{r:02d}_{c:02d}.webp'
    im.crop((c * 600, r * 600, c * 600 + 600, r * 600 + 600)).save(p, 'WEBP', quality=80, method=4); return os.path.getsize(p)


with ThreadPoolExecutor(6) as ex:
    s = sorted(ex.map(cut, range(36 * 18)))
print(f'{len(s)}枚　合計 {sum(s) / 1048576:.1f}MB　真ん中 {s[len(s) // 2] / 1024:.0f}KB　最大 {s[-1] / 1024:.0f}KB')
