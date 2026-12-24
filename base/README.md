# History OS 基本版（historyos.org の入口）

- 画面：`index.html`（ルート）＋ `base/app.js`・`base/style.css`・`base/config.js`・`base/move.js`
- 中身：`world/data/world.json`（出来事・国と時代・つながり・問い。自動生成。元の文と作る道具は制作用の枝 experiment/hos-production にある）、`world/core.js`、`data/base_persons.js`、`data/base_events.js`
- 人の特化・Focus・基本人物の外の主役を足すとき：`base/config.js`

## 画面の文法（北斎・万次郎・合氣道 Focus と同じ）
上中央の題／左 WORLD EVENTS・W-LINK／右 FOCUS PERSON・P-LINK／中央下の年代バー／最下部の凡例。
色：水色＝主軸の人、白＝選んだ人、橙＝出来事、紫＝つながり。
年を動かしても地球は回らない。回るのは「地点を見る」・主軸を替えたとき・歩いているときだけ。

## 住所
`/#p=人&y=年&o=選んだ人&s=e:出来事|a:国&t=問い&n=歩&from=&to=&b=people|flow&v=jp`。人物地球の `?p=b0384&y=1831` も読む。
