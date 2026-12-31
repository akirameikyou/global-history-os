// base/i18n_en.js — 英語（?lang=en のときだけ読む）
// english()：データの名前と文を英語に差し替える。元の日本語は .alt に残し、日本語でも検索できる。
// そのあとの画面の文言は、書き出された文字を T（そのまま）と R（数や年が入るもの）で置き換える。データの訳は tools/world_en/ の原稿を check.py でまとめたもの。
import { setEnglish } from '../world/core.js';
const REGION = { '西アジア・中央アジア・北アフリカ': 'West & Central Asia, North Africa', ヨーロッパ: 'Europe', 南アジア: 'South Asia', 東アジア: 'East Asia', 日本: 'Japan', 中南米: 'Latin America', サハラ以南のアフリカ: 'Sub-Saharan Africa', 東南アジア: 'Southeast Asia', 北アメリカ: 'North America', 'オセアニア・太平洋': 'Oceania & Pacific' };
const DOMAIN = { '科学・技術': 'Science & technology', 医学: 'Medicine', 宗教: 'Religion', 文学: 'Literature', 政治: 'Politics', 軍事: 'Military', '学問・思想': 'Thought', 教育: 'Education', '探検・交流': 'Exploration & exchange', 社会運動: 'Social movements', 美術: 'Art', '経済・交易': 'Economy & trade', 建築: 'Architecture', 芸能: 'Performing arts', '音楽・芸能': 'Music & performance', 工芸: 'Crafts', その他: 'Other' };
const LANE = { jp: 'Japan', ea: 'East Asia', sa: 'South & Southeast Asia', wa: 'West & Central Asia', eu: 'Europe', af: 'Africa', am: 'The Americas', oc: 'Oceania' };
const THEME = { 国: 'States & politics', 争: 'War', 民: 'Life & rights', 知: 'Learning & science', 技: 'Technology', 信: 'Faith', 美: 'Art & literature', 交: 'Travel & trade', 命: 'Disease, disaster, environment' };
const LINK = { 土台: 'ground', 原因: 'cause', 伝播: 'spread', 反発: 'reaction' };
const WORK = { 後醍醐天皇宸翰御置文: 'Testament in Emperor Go-Daigo’s own hand', '後醍醐天皇宸翰天長印信（蠟牋）': 'Tencho Inshin copied by Emperor Go-Daigo', 桐一葉: 'Kiri Hitoha (A Paulownia Leaf)', 新曲浦島: 'Shinkyoku Urashima', 役の行者: 'En no Gyoja', 哀愁波止場: 'Aishu Hatoba' };
const WHY = { 'フォンテーヌブロー条約（ナポレオンの退位）': 'In the year Hokusai published the first Hokusai Manga, gathering ordinary people and craftsmen, the emperor who had redrawn Europe abdicated.', 'ビーグル号の2回目の航海に出る': 'Around the time Hokusai published Thirty-Six Views of Mount Fuji (1831 in the Hokusai Focus), Darwin, aged 22, set sail on the Beagle.', 'ファラデーが電磁誘導を発見': 'As Hokusai looked again at one mountain from many places, Faraday found how an unseen force makes electricity.', 'ゴヤ『マドリード、1808年5月3日』': 'In the year Hokusai drew people full of life, Goya painted human beings in war in a single picture.', 'ユゴー『ノートルダム・ド・パリ』刊行': 'As Hokusai drew Fuji in a series, Hugo put the cathedral of Paris at the centre of a story. Mountain and cathedral: each drew one place and outlived its age.', '南京条約（清とイギリス）': 'In the year Hokusai headed for Obuse, a treaty that changed the order of East Asia was signed across the sea in China.', 'ドップラーの論文（ドップラー効果）': 'In the year Hokusai, who never stopped drawing waves, headed for Obuse, Doppler published the idea that waves from a moving thing arrive differently depending on where you stand.', 'ディケンズ『アメリカ紀行』刊行': 'In the year Hokusai left Edo for Obuse, Dickens too crossed the sea and wrote of a foreign land. Both worked by moving and seeing.', 'ショパンが亡くなる': 'Hokusai, who drew until almost 90, and Chopin, who died at 39: two lives in art closed in the same year.', 'ポーが亡くなる': 'Hokusai, whose last poem speaks of going as a spirit, and Poe, poet of fantasy and death, left the world in the same year.' };

export async function english(root, data, persons, extra, events, LANES, THEMES) {
  const get = f => fetch(new URL(f, root)).then(r => r.json()), [w, d] = await Promise.all([get('world/data/world_en.json'), get('base/persons_en.json')]);
  setEnglish(); document.documentElement.lang = 'en'; document.title = 'Person Globe — History OS'; document.querySelector('[name=description]').content = 'Choose a person and see, on one globe, who else was alive that year and what was happening in the world.'; Object.assign(LANES, LANE); Object.assign(THEMES, THEME);
  data.events.forEach(e => { const t = w.e[e.id]; if (t) { e.alt = e.name; [e.name, e.text] = t; } if (e.pl) e.pl = w.p[e.pl] || e.pl; });
  data.ages.forEach(a => { const t = w.a[a.id]; if (t) { a.alt = a.name + a.short; [a.name, a.short] = t; } });
  data.links.forEach(l => { l.why = w.l[l.a + '>' + l.b] || l.why; l.k = LINK[l.k] || l.k; });
  data.strands.forEach(s => { const t = w.s[s.id]; if (t) { s.alt = s.t; [s.t, s.q, s.d] = t; t[3].forEach((n, i) => { s.s[i][1] = n; }); } });
  [...persons, ...extra].forEach(p => { p.alt = p.ja; p.ja = p.en; p.desc = p.descEn || d[p.qid] || ''; p.region = REGION[p.region] || p.region; p.domain = (p.domain || []).map(x => DOMAIN[x] || x); [p.bpl, p.dpl].forEach(x => { if (x) x.name = x.en || x.name; }); });
  Object.values(events).flat().forEach(e => { if (e.why) e.why = WHY[e.ja] || ''; e.ja = WORK[e.ja] || e.en || e.ja; if (e.who) e.who.ja = e.who.en || e.who.ja; if (e.pl) e.pl.name = e.pl.en || e.pl.name; });
  walk(document.body); new MutationObserver(l => l.forEach(m => m.type === 'attributes' ? attr(m.target) : m.type === 'characterData' ? text(m.target) : m.addedNodes.forEach(walk))).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT });
}

const T = {
  地球を読み込んでいます: 'Loading the globe', '人物・出来事・国・年を探す': 'Search people, events, countries, years', 'History OS の表紙へ': 'To the History OS cover', 表示の切り替え: 'View', 地球: 'Globe', 日本: 'Japan', 地球の層: 'Layers', 問いから歩く: 'Questions', 探す: 'Search', この年の出来事: 'Events of this year', 同時代の人: 'Contemporaries', 主軸の人: 'Focus person', 年代バー: 'Timeline', 地球だけ: 'Globe only', 道具箱: 'Toolbox', 道具箱にしまう: 'Put away', 欄を出す: 'Show the panels', 年代バーを出す: 'Show the timeline', 道具の名前: 'Names of the tools', '印の横に、名前を出したままにします': 'Keep the names beside the icons', '左の印の列が道具箱です。押すと欄が開き、もう一度押すとしまわれます。': 'The column of icons on the left is the toolbox. Press an icon to open its panel, and again to put it away.', 'H のキーで、地球だけにできます。もう一度押すと戻ります。': 'Press H to see only the globe, and again to come back.', 問いから歩く: 'Walk a question', 机: 'Desk', そのほか: 'More',
  どこかの年へ跳ぶ: 'Jump to some year', 思いがけない出来事を開きます: 'Opens an event you did not expect', カードの配置を戻す: 'Reset the cards', '動かした欄と、文字の大きさを元に戻します': 'Puts panels and text size back', この画面の見方: 'How to use this page', '出典と、確かさ': 'Sources and certainty',
  人: 'people', 出来事: 'events', '年代バー': 'Timeline', '上へ引くと、帯が広がります': 'Drag up to open the bands', 前の年へ: 'Previous year', 次の年へ: 'Next year', '交点の旅 ▶': 'Journey ▶', '続ける ▶': 'Continue ▶', '止める ❚❚': 'Pause ❚❚', 交点の旅: 'Journey', 年代を縮小: 'Zoom out', 年代を拡大: 'Zoom in', 見る時代: 'Period', 時代を選ぶ: 'Period', この人の一生: 'This person’s life', 全体: 'Everything', 古代: 'Ancient', 中世: 'Medieval', 近世: 'Early modern', 近代から: 'Modern on',
  '帯で並べる ▲': 'Bands ▲', '帯を閉じる ▼': 'Close bands ▼', 人物の帯: 'People', 出来事の流れ: 'Flow of events', しぼりこむ: 'Filter', 年: 'Year', 主軸の人: 'Focus person', 選んだ人: 'Selected', つながり: 'Links', 'この年に生きていた人（関係は意味しません）': 'Alive this year (no relation implied)', この年: 'This year', 同時代: 'Alive', 人物: 'Person', 主軸: 'Focus', 世界: 'World',
  '留めたものを並べて、比べて、書きとめる場所です。見出しをつかむと動きます': 'A place to lay out, compare and note what you have pinned. Drag a heading to move it.', 書いたものを写す: 'Copy as text', 並べ直す: 'Tidy', 閉じる: 'Close', 見る年の幅をせまく: 'Narrow the span of years', 見る年の幅をひろく: 'Widen the span of years',
  'この幅に入る出来事は、まだ書いていません。いちばん近いのは': 'No event is written for this span yet. The nearest:', ここへ来るまで: 'What led here', ここから先へ: 'What followed', '前後のつながりは、まだ書いていません。': 'No links are written yet.', '同じころ、別の場所で（つながりは意味しません）': 'Meanwhile, elsewhere (no link implied)', この人がかかわった出来事: 'Events this person took part in', 'その前と、その先': 'Before and after', 'この人がかかわる出来事は、まだ書いていません。出来事を選ぶと、その前後のつながりがここに出ます。': 'No event with this person is written yet. Choose an event to see what led to it and what followed.', '出来事を選ぶと、そこへ来るまでと、その先が、理由と一緒にここに出ます。': 'Choose an event to see here what led to it and what followed, with reasons.',
  '主軸の人はいません。「同時代の人」から選んで「主軸にする」と、その一生を中心に、地球と年代バーが並び直します。': 'No focus person. Choose someone from Contemporaries and press “Make focus”: the globe and timeline rearrange around that life.', この年にあった国と時代: 'States and eras of this year', 生: 'Born', 没: 'Died', 生まれた所: 'born here', 亡くなった所: 'died here', '：記録なし': ': no record', 地域: 'Region', 分野: 'Field', 机から外す: 'Unpin', 机に留める: 'Pin to desk', 辿る: 'Follow this life', 主軸を外す: 'Clear focus', '主軸の人を外して、年だけで見る': 'Look by year only', 'LIFE　この人の年表': 'LIFE', '（本人が知っていたとは限りません）': '(not necessarily known to them)', 'この人が生きた世界（本人が知っていたとは限りません）': 'The world in this lifetime (not necessarily known to them)',
  '生没年・場所・説明は Wikidata から。': 'Dates, places and description from Wikidata.', '生没年・場所・説明は History OS の各 Focus から。': 'Dates, places and description from the History OS Focus pages.',
  同じ年: 'Same year', 前の世代: 'Before', 後の世代: 'After', '20〜50年 前に生まれた人': 'Born 20–50 years earlier', '20〜50年 後に生まれた人': 'Born 20–50 years later', 'WORLD ART　この年に生きていた海外の画家': 'WORLD ART　Painters alive elsewhere this year',
  '関係の記録は、まだ入っていません。同じ時代の人は、左の欄にいます。': 'No recorded relations yet. People of the same time are on the left.', '主軸の人を選ぶと、関係の記録がある人がここに出ます。': 'Choose a focus person to see recorded relations here.', 文字を小さく: 'Smaller text', 文字を大きく: 'Larger text', '畳む・開く': 'Fold / open',
  地点を見る: 'Show the place', ここから辿る: 'Follow from here', かかわった人: 'People involved', この出来事を通る問い: 'Questions through this event', 'P-LINK　関係の記録がある人': 'P-LINK　Recorded relation', 'P-LINK　同じ時代の人': 'P-LINK　Same time', 主軸にする: 'Make focus', ともにかかわった出来事: 'Events in common', この人の出来事: 'Events of this person', 国と時代: 'STATE / ERA', 'まだ書いていません。': 'Not written yet.', 'まだ書いていないつながりがあり、道が見つかりませんでした': 'No path found; some links are not written yet',
  'この History OS に書いたつながりを、いちばん短く辿った道です。ほかの道もあります。': 'This is the shortest path through the links written in this History OS. There are others.', '生没年が分からない人は、たどれません': 'This life cannot be followed: dates unknown', 開く: 'Open', '‹ 前へ': '‹ Back', '次へ ›': 'Next ›', 止める: 'Pause', 自動で進む: 'Auto', 詳しく: 'Details', 道のり: 'Steps', 終わる: 'End', '地球を読み込めませんでした。年代バーと左右の欄は、そのまま使えます': 'The globe could not be loaded. The timeline and panels still work.', '日本地図を読み込めませんでした': 'The map of Japan could not be loaded', 地理院タイル: 'GSI Tiles', '地図：': 'Map: ', '（ランドサット・全国最新写真）': '(Landsat, seamless photo)', すべての人: 'Everyone', すべての主題: 'All themes', 風の月: 'Month of wind',
  '机に留めました。カードは画面に残ります': 'Pinned. The card stays on screen', 机から外しました: 'Unpinned', '行き先を書く（例：月、源氏物語）': 'Where to? (e.g. Moon, Genji)', '一人の人や一つの主題を、深く見る画面です': 'Pages that look deeply at one person or theme', この地球で見る: 'On this globe', '主軸の人がいません': 'No focus person', '主軸の人を選ぶと、その一生を自動でたどれます': 'Choose a focus person to follow a life automatically', '見つかりませんでした。別の言い方か、年で試してください。': 'Nothing found. Try another word, or a year.',
  '日本史と世界史を分けずに、同じ年の上に置きました。': 'Japanese and world history stand on the same years, undivided.', '人物を選ぶと、その一生を軸に、同じ年に生きていた人と、世界で起きていたことが見えます。': 'Choose a person, and around that life you see who else was alive and what was happening in the world.', '年代バーを引くと年が動き、地球の国の名前と、人の顔ぶれが変わります。': 'Drag the timeline to change the year; country names on the globe and the people change with it.', '橙は出来事、紫はつながり、水色は主軸の人、白は選んだ人です。': 'Orange is events, violet links, light blue the focus person, white the person you selected.', '欄とカードは、見出しをつかむと動き、右下の角を引くと大きさが変わります。A＋ と A− で文字の大きさを変えられます。': 'Drag a panel or card by its heading to move it, or by its lower right corner to resize it. A＋ and A− change the text size.', '年代バーは、引くと年が動きます。真ん中の線が、いま見ている年です。上の縁を引くと、人物の帯が広がります。': 'Drag the timeline to change the year. The line in the centre marks the year you are looking at. Drag the top edge to open the bands of people.', '年代バーは、線の近くを引くと年が、背景を引くと年代が動きます。上の縁を引くと、人物の帯が広がります。': 'On the timeline, drag near the line to change the year, or the background to move along. Drag the top edge to open the bands of people.', '閉じて、地球を見る': 'Close and see the globe', 人や年を探す: 'Search', 一生を自動でたどる: 'Follow this life', 深く見る: 'Look deeper', '個人製作のサイトです。出来事の文は AI が書いたもので、専門家の監査はまだです。': 'This is a personal site. The texts were written, and translated into English, by AI and have not been reviewed by specialists.',
  同じ人がかかわる: 'the same person took part', '人や出来事のカードで「机に留める」を押すと、ここに並びます。': '', 'まだ何も留めていません。人や出来事のカードで「机に留める」を押すと、ここに並びます。': 'Nothing pinned yet. Press “Pin to desk” on a card and it will appear here.', 考えたことを書く: 'Write your thoughts', '机の中身を、文として写しました': 'Copied the desk as text', '写せませんでした': 'Could not copy',
  '始まりと終わりの年は、よく使われる見方の一つです。国境は描いていません。': 'The start and end years are one commonly used view. No borders are drawn.', '同じ時代に生きていたことは、関係を意味しません。': 'Living at the same time does not imply a relation.', '紫は、選んだ出来事とつながるもの': 'Violet marks what is linked to the chosen event', 年の確かめ: 'Checking years', まだのこと: 'Not done yet',
  '同じ年に生きていたことは、関係を意味しません。同じ分野の人を先に出しています。': 'Being alive in the same year implies no relation. People of the same field come first.', '同じ年に生きていたことは、関係を意味しません。': 'Being alive in the same year implies no relation.', '世代の近さで並べたもので、関係を意味しません。': 'Listed by nearness of generation; no relation is implied.', '世代の近さで並べたもので、関係を意味しません。同じ分野の人を先に出しています。': 'Listed by nearness of generation; no relation is implied. People of the same field come first.',
  '専門家の監査はまだです。何を載せ、どう結ぶかには、作った側の見方が入っています。': 'No specialist has reviewed this. What is included and how it is linked reflect the makers’ view.', '　専門家の監査はまだです。何を載せ、どう結ぶかには、作った側の見方が入っています。': '　No specialist has reviewed this. What is included and how it is linked reflect the makers’ view.',
  '地球：NASA Blue Marble: Next Generation（2004年の衛星画像。選んだ年の姿ではありません）　深さ・高さ：GEBCO Compilation Group　海流：OSCAR（ESR / NOAA）　風：NCEP/NCAR Reanalysis 1（NOAA PSL）　日本地図：国土地理院 地理院タイル　描画：globe.gl・MapLibre GL JS': 'Globe: NASA Blue Marble: Next Generation (2004 satellite images, not the chosen year)　Depth and height: GEBCO Compilation Group　Currents: OSCAR (ESR / NOAA)　Wind: NCEP/NCAR Reanalysis 1 (NOAA PSL)　Borders: Natural Earth　Map of Japan: GSI Tiles　Drawing: globe.gl, MapLibre GL JS',
};
const CHK = [['同じ時代に生きていたことは、関係を意味しません。', 'Living at the same time does not imply a relation. '], ['年は、Wikidata にある年と合っています。', 'The year matches Wikidata. '], ['この年は、外の記録と機械で照らせていません。', 'This year has not been machine-checked against an outside record. '], ['文は AI が書き、別の AI 二つの指摘で直しました。専門家の監査はまだです。確かめる入口：', 'The original text was written by AI, corrected after comments from two other AIs, and translated by AI. No specialist has reviewed it. To check: ']];
const R = [
  [/^没後(\d+)年$/, '$1 yrs after death'], [/^日本は(.+?)(?: ／ (.+))?$/, (_, a, b) => 'Japan: ' + a + (b ? ' / ' + b : '')], [/^重なる年 (\d+) 年$/, '$1 years in common'], [/^(.+)　同じ時代を生きた人の出来事や作品 (\d+)$/, '$1　$2 events and works of contemporaries'],
  [/^(.+)と同じ時代を生きた (\d+) 人。紫は同じ出来事にかかわった人、橙の印は本人の出来事(.*)$/, '$2 people lived at the same time as $1. Violet: took part in the same event. Orange marks: their own events'], [/^(.+)に生きていた (\d+) 人(.*)$/, '$2 people alive in $1'], [/^入りきらない (\d+) 件は、拡大すると出ます$/, 'Zoom in to see $1 more'], [/^紫は、選んだ出来事とつながるもの(?:。入りきらない (\d+) 件は、拡大すると出ます)?$/, (_, n) => 'Violet marks what is linked to the chosen event' + (n ? `. Zoom in to see ${n} more` : '')],
  [/^この年に生きていた基本人物は (\d+) 人です。$/, '$1 of the listed people were alive this year.'], [/^関係の記録がある人　(\d+)人$/, 'Recorded relations　$1'], [/^生没年が粗く、判定できない人　(\d+)$/, 'Dates too rough to tell　$1'], [/^(.+)の肖像$/, 'Portrait of $1'], [/^(\d+) の問い。出来事を一つずつ辿ります$/, '$1 questions, each followed event by event'], [/^(.+)　(\d+)歩$/, '$1　$2 steps'], [/^(\d+) 年、同じ時代$/, '$1 years in common'], [/^(.+)についてのメモ$/, 'Notes on $1'], [/^(\d+)歳$/, 'age $1'], [/^(.+)　亡くなった所$/, '$1 (died here)'],
  [/^　([\d,]+) 人の生没年・場所・説明は Wikidata.*主役 (\d+) 人を加えています。$/, '　Dates, places and descriptions of $1 people come from Wikidata (CC0, retrieved 2026-11-04; English descriptions 2026-12-24). Who to include was chosen by comparing candidates named by three AIs. Painters were added later, mostly from the age around Hokusai; their dates were checked against Wikidata and other references, and the lines “As a painter” were written by AI. $2 people who lead the Focus pages were added.'], [/^　(\d+) 件と、国と時代 (\d+)、つながり (\d+) 本の文は.*$/, '　The texts of $1 events, $2 states and eras and $3 links were written by AI (Claude). Event texts were corrected after comments from two other AIs (Codex and Gemini). Reasons for links and the questions were corrected after comments from three (Codex, Gemini and GPT). The English translation has not been checked by others yet.'], [/^　Wikidata と年が合ったもの (\d+) 件、違いを画面に出しているもの (\d+) 件。残りは機械で照らせていません。$/, '　$1 events match Wikidata; $2 differ, and the difference is shown. The rest could not be checked by machine.'],
];
const J = /[ぁ-んァ-ヶ一-龠々]/, AT = ['title', 'aria-label', 'placeholder', 'alt'];
function tr(s) {
  if (!J.test(s)) return s; const k = s.trim(); if (k in T) return s.replace(k, () => T[k]); for (const [r, to] of R) { if (r.test(s)) return s.replace(r, to); if (r.test(k)) return k.replace(r, to); }
  for (const [a, b] of CHK) s = s.replace(a, b); return s.replace('History OS の各 Focus から。', 'the History OS Focus pages.').replace('確かめる入口：', 'To check: ').replace('生没年・場所・説明は', 'Dates, places and description from').replace(/ から。$/, '.');
}
const text = n => { if (n.parentElement?.closest('[lang=ja],textarea,script,style')) return; const t = tr(n.data); if (t !== n.data) n.data = t; };
const attr = n => AT.forEach(a => { const v = n.getAttribute(a); if (v && J.test(v)) { const t = tr(v); if (t !== v) n.setAttribute(a, t); } });
function walk(n) { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; attr(n); const w = document.createTreeWalker(n, 5); while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : attr(w.currentNode); }

// 主軸の人だけのデータの英語
export const SPECIAL = {
  hokusai: {
    names: { '時太郎／のち鉄蔵': 'Tokitaro, later Tetsuzo', 勝川春朗: 'Katsukawa Shunro', 宗理: 'Sori', 北斎辰政: 'Hokusai Tokimasa', '葛飾北斎／戴斗': 'Katsushika Hokusai / Taito', 為一: 'Iitsu', '卍（画狂老人卍）': 'Manji (Gakyo Rojin Manji)' },
    life: { 1760: 'Born (Honjo Warigesui, Edo)', 1778: 'Becomes a pupil of Katsukawa Shunsho', 1794: 'Takes the name Sori', 1814: 'Hokusai Manga, first volume', 1820: 'Takes the name Iitsu', 1831: 'Thirty-Six Views of Mount Fuji published', 1834: 'One Hundred Views of Mount Fuji; “Gakyo Rojin Manji”', 1842: 'To Obuse (Takai Kozan)', 1849: 'Dies (aged 90 by the traditional count)' },
    links: { p_shunsho: ['Katsukawa Shunsho', 'teacher', 'Hokusai’s teacher. Hokusai joined his studio around 1778 and began work under the name Katsukawa Shunro.'], p_bakin: ['Kyokutei Bakin', 'worked together', 'They worked together on illustrated novels. It is said that they later fell out. The dates are approximate.'], p_bokusen: ['Maki Bokusen', 'exchange', 'A pupil in Nagoya, connected with the making of Hokusai Manga. The dates are approximate.'], p_oi: ['Katsushika Oi', 'daughter, painter', 'Hokusai’s daughter, a painter, thought to have supported his late work. Her dates are uncertain.'], p_kozan: ['Takai Kozan', 'Obuse', 'A wealthy merchant and man of letters in Obuse who invited Hokusai in his last years and supported his work there.'], p_hiroshige: ['Utagawa Hiroshige', 'compared', 'Often named beside Hokusai for landscape prints. Not a direct teacher and pupil; placed here as a contemporary.'] },
  },
  manjiro: {
    links: { whitfield: ['William H. Whitfield', 'American whaling captain who rescued Manjiro and the others at Torishima in 1841.'], perry: ['Matthew C. Perry', 'U.S. naval officer who led the “black ships” to Uraga in 1853.'], katsu: ['Katsu Kaishu', 'Official of the shogunate who promoted a navy and modern navigation.'], ryoma: ['Sakamoto Ryoma', 'A man from Tosa active in the alliance of Satsuma and Choshu and in the Kaientai.'], yodo: ['Yamauchi Yodo', 'The 15th lord of Tosa, who valued what Manjiro knew of the world overseas.'], nariakira: ['Shimazu Nariakira', 'The 11th lord of Satsuma, who heard about foreign lands directly from Manjiro.'] },
    life: Object.fromEntries(`birth|Nakahama Manjiro is born
usa_departure|Sets out from Usa harbour
shipwreck|Adrift; Torishima
torishima_rescue|Rescued by the John Howland
howland_honolulu_arrival|Arrives in Honolulu
honolulu_decision|Manjiro alone stays with the ship
guam_first|Calls at Apra, Guam
torishima_revisit|Nears the waters of Torishima again
honolulu_wind_failure|Cannot enter Honolulu
samoa|Calls at Samoa
tahiti|Calls at Tahiti
guam_second|Calls at Guam again
howland_cape_horn|Rounds Cape Horn
america|Arrives in Fairhaven
cherry_street_akin|First night on Cherry Street, and the Akin family
stone_school|Learns English at the Stone School
sconticut_farm|To the farm on Sconticut Neck
church_pew|A church pew and the Unitarian church (tradition)
bartlett_academy|Learns navigation at Bartlett’s academy
whitfield_sails_1844|The captain sails; the household left behind
cooper_apprentice|Apprenticed to a cooper
franklin|Whaling voyage on the Franklin
franklin_1847_guam|The Franklin calls at Guam
franklin_bonin_1847|Calls at Port Lloyd, Bonin Islands
franklin_1848_guam|The Franklin calls at Guam again
franklin_manila_1848|Calls at Manila
franklin_honolulu_1848|The Franklin enters Honolulu again
franklin_return_1849|The Franklin heads home
fairhaven_return|Returns from the whaling voyage
goldrush_departure|Sails for the Gold Rush
cape_horn|Rounds Cape Horn
valparaiso|Calls at Valparaíso
sanfrancisco_arrival|Arrives in San Francisco
sacramento_steamship|To Sacramento by steamship
wagon_route|Up the mountain road by wagon
goldfield|In the California goldfields
sanfrancisco_return|Returns to San Francisco
elysia|From San Francisco to Honolulu
honolulu_return_prepare|Prepares in Honolulu to go home
sarah_boyd_departure|Sails on the Sarah Boyd
ryukyu_offshore|Nears the coast of Ryukyu
adventure_launch|Lowers the boat Adventure
return_ryukyu|Lands at Odohama, Ryukyu
satsuma|Enters Kagoshima
nagasaki|Questioned by the Nagasaki magistrate
tosa_departure|Leaves Nagasaki for Tosa
kochi_interrogation|Questioned in Kochi
usa_return|Returns to Usa
mother_reunion|Meets his mother, Shio, again
opening_departure|Summoned to Edo
edo|Taken into the shogunate’s service
treaty_support|Assists during the opening negotiations
kanrin_departure|The Kanrin Maru leaves Shinagawa and Uraga
kanrin|To America again on the Kanrin Maru
damon_reunion|Meets the Reverend Damon again
ogasawara|Survey of the Ogasawara Islands
ogasawara_whaling|Whaling on the Ichiban Maru
whitfield_letter_1862|A letter from Whitfield
horton_incident|The Horton Incident
satsuma_kaiseijo|Teaches at Satsuma’s Kaiseijo
tosa_kaiseikan|Teaches at Tosa’s Kaiseikan
tosa_recalled_1868|Called back into the service of Tosa
sunamura_residence|Moves to Sunamura
kaisei_professor_1869|Professor at the Kaisei School
europe_outbound_1870|To Europe: across the Pacific and North America
ny_departure_1870|Sails from New York
liverpool_1870|Arrives in Liverpool
second_america|Arrives in London
fairhaven_revisit|Visits Fairhaven again
suez|Heads home by way of the Suez Canal
return_japan_1871|Returns to Japan (Kobe, Yokohama)
stroke_1871|A slight stroke
mother_visit_1873|Visits his aged mother
mother_visit_1875|Visits his aged mother
death|Dies
burial_zoshigaya|Buried at Zoshigaya`.split('\n').map(l => { const [k, v] = l.split('|'); return ['manjiro_' + k, v]; })),
  },
};
