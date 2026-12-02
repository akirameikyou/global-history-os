// data/ueshiba_config.js — 合氣道Focus の設定値（1か所にまとめる）。
// 行事は「植芝盛平フォーカス／合氣道」の行事カレンダー（aikido-history-os）と同じデータ（data/events.json）を読む。
// 行事を入れるのはカレンダー側の1か所だけ。Focus は読むだけ（書き換えない）ので、入れた行事は両方のサイトに出る。
//
// 場所は「サイトの根からの道」で書く。公開でも手元でも同じ形で届くように：
//   公開：https://akirameikyou.github.io/aikido-history-os/…   と   https://akirameikyou.github.io/global-history-os/ueshiba/…
//   手元：C:\GitHub を根にして配る（launch.json「history-os-both」）と /aikido-history-os/… と /_worktrees/ueshiba-focus/ueshiba/…
// 公開の場所が変わったら、ここ（AIKIDO_SITE）だけを書き換える。
export const AIKIDO_SITE = '/aikido-history-os/';
export const EVENTS_URL = AIKIDO_SITE + 'data/events.json';       // 行事（告知資料）
export const CALENDAR_URL = AIKIDO_SITE + 'ja/calendar/';         // カレンダーで確認（?ym=YYYY-MM でその月）
export const ICS_DIR = AIKIDO_SITE + 'calendar/evt/';              // 行事ごとの .ics（<id>.ics）
// NOW で出す期間：今日の何日前から、何か月先まで
export const NOW_WINDOW = { pastDays: 31, aheadMonths: 13 };

// ---- 2026-12-02 NOW は合気会「行事予定」に載っている行事だけ（合気会の了承による） ----
// 出すのは行事予定の頁の内容だけ：日付・行事名・会場と、その頁へのリンク。開始時刻・主催者は出さない。
// NOW を開いた時に合気会の行事予定（JSON、CORS 可）を読む。写しは持たない（いつも合気会の頁と同じ内容にするため）。
export const AIKIKAI_EVENTS_API = 'https://aikikai.or.jp/js/load_events.php?kind=ann&sort=desc'; // + &lang=jp|en&year=YYYY
export const AIKIKAI_EVENT_PAGE = { ja: 'https://www.aikikai.or.jp/event/', en: 'https://www.aikikai.or.jp/eng/event/' };
// 会場名 → 地球の上の点（会場の名前は合気会の頁のまま出す。点を置けない会場は一覧にだけ出る）
export const AIKIKAI_VENUES = {
  '本部道場': [35.6991, 139.7144], 'Hombu Dojo': [35.6991, 139.7144],        // 新宿区若松町17-18（国土地理院）
  '日本武道館': [35.6933, 139.7497], 'Nippon Budokan': [35.6933, 139.7497],  // 千代田区北の丸公園（OSM）
  '東京武道館': [35.7624, 139.8252], 'Tokyo Budokan': [35.7624, 139.8252],    // 足立区綾瀬3-20-1（OSM）
  '合気神社': [36.2942, 140.2813], 'Aiki Shrine': [36.2942, 140.2813],        // 笠間市吉岡（OSM）
  '田辺市': [33.7286, 135.3778], 'Tanabe City': [33.7286, 135.3778],          // 田辺市役所（OSM）
};
