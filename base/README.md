# History OS：全体の表紙と、人物地球

- `/`（ルートの `index.html`）＝全体の表紙。一つのファイルで完結。古い住所（`/#p=…`、`/?p=…`）で来たら `/globe/` へ送る
- `/globe/`（`globe/index.html`）＝人物地球。画面は `base/` の部品でできている

## base/
- `app.js`：画面の本体　`style.css`：見た目　`cards.js`：欄とカードの移動・大きさ・文字　`geo.js`：地球の層（深さ・海流・風・緯度経度・いまの国境）　`move.js`：指と車輪
- `config.js`：Focus の一覧、基本人物の外の主役（中浜万次郎・植芝盛平）、人ごとの特化。Focus や主役を足すときはここ（表紙の Focus 一覧は `index.html` にも書く）
- `lang.js`・`i18n_en.js`：英語（`?lang=en`）。画面の文言は `i18n_en.js`、出来事などの英文は `world/data/world_en.json`、人物の説明は `persons_en.json`

## 中身
- `world/data/world.json`：`world/src/` から `python -X utf8 world/build.py`
- `world/data/world_en.json`：`tools/world_en/*.txt` から `python -X utf8 tools/world_en/check.py`（日本語が変わって抜けた訳は、ここで名前が出る）
- `base/persons_en.json`：`tools/person_focus/fetch_desc_en.py`（Wikidata、CC0）
- `world/core.js`、`data/base_persons.js`、`data/base_events.js`

## 画面の文法
左 SAME YEAR・CONTEMPORARIES／右 FOCUS PERSON・P-LINK と W-LINK／下いっぱいの年代バー。
色：水色＝主軸の人、白＝選んだ人、橙＝出来事、紫＝つながり。
年を動かしても地球は回らない。回るのは「地点を見る」・主軸を替えたとき・歩いているときだけ。国境は「いまの国境」で、選んだ年のものではない。

## 住所
`/globe/#p=人&y=年&o=選んだ人&s=e:出来事|a:国&t=問い&n=歩&from=&to=&b=people|flow&v=jp&g=層（d c w g b）`、`/globe/#ask`（問いの一覧）、`/globe/#src`（出典）。`?p=b0384&y=1831` も読む。
