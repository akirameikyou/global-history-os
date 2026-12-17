// data/ueshiba_plink.js — 合氣道Focus の P-LINK（人物関係）。2026-12-17 清水さんの依頼で3人。
// 盛平の側の事実は合気会の資料（沿革・歴代道主略歴）に限る（2026-12-01 合気会との約束）。
// 相手の側の生没は Wikidata（下の qid）、熊楠の田辺定住は南方熊楠顕彰館の「神社合祀反対運動」の頁による（2026-12-17 確認）。
// 年齢は年譜（aikidoChronology の age）と同じく「その年の誕生日を迎えた満年齢」＝ 年 − 生まれ年。
// 二人の関係は、出典にある以上を書かない。熊楠とは「会ったかどうかは不明」のまま。
// 肖像は利用条件を一枚ずつ確かめるまで出さない。

export const FOCUS_BIRTH = 1883; // 植芝盛平 1883年12月14日生（合気会 沿革）

export const plinkPersons = [
  {
    id: 'deguchi', qid: 'Q1182931', baseId: null,
    name: { ja: '出口王仁三郎', en: 'Onisaburō Deguchi' },
    born: 1871, died: 1948, bornT: 1871.65, diedT: 1948.05, bornNote: { ja: '1871年8月27日', en: '27 Aug 1871' }, diedNote: { ja: '1948年1月19日', en: '19 Jan 1948' },
    rel: { ja: '大本の師', en: 'TEACHER (ŌMOTO)' },
    line: { ja: '綾部で出会い、盛平は精神的修行に打ち込む。植芝塾はそのもとで開かれた。',
            en: 'Met at Ayabe; Morihei devoted himself to spiritual training, and opened the Ueshiba Juku there.' },
    marks: [
      { year: 1919, kind: 'meet', ja: '帰郷の途中、京都府綾部で大本教の出口王仁三郎に出会う。精神的修行に打ち込む。', en: 'On his way home, meets Onisaburō Deguchi of Ōmoto at Ayabe, Kyoto, and devotes himself to spiritual training.', src: 'aikikai' },
      { year: 1920, kind: 'mark', ja: '京都府綾部本宮山麓に修行道場、植芝塾を開設する。', en: 'Opens the Ueshiba Juku training hall at the foot of Mt. Hongū, Ayabe.', src: 'aikikai' },
    ],
  },
  {
    id: 'takeda', qid: 'Q503880', baseId: null,
    name: { ja: '武田惣角', en: 'Sōkaku Takeda' },
    born: 1859, died: 1943, bornT: 1859.77, diedT: 1943.31, bornNote: { ja: '1859年10月10日', en: '10 Oct 1859' }, diedNote: { ja: '1943年4月25日', en: '25 Apr 1943' },
    rel: { ja: '大東流柔術の師', en: 'TEACHER (DAITŌ-RYŪ)' },
    line: { ja: '北海道で出会い、大東流柔術の教えを請うた。',
            en: 'Met in Hokkaido; Morihei asked him to teach Daitō-ryū jūjutsu.' },
    marks: [
      { year: 1912, kind: 'meet', ja: '北海道紋別郡白滝原野に移住。遠軽の久田旅館で大東流柔術の武田惣角に会い、教えを請う。', en: 'Settles at Shirataki, Hokkaido. At the Hisada Inn in Engaru, meets Sōkaku Takeda of Daitō-ryū jūjutsu and asks to be taught.', src: 'aikikai',
        note: { ja: '合気会の沿革は1912年（明治45年）の項に記す。会った年月そのものは書かれていない。', en: 'The Aikikai history gives this under 1912; the exact date of the meeting is not stated.' } },
    ],
  },
  {
    id: 'minakata', qid: 'Q6862791', baseId: 'b0489',
    name: { ja: '南方熊楠', en: 'Kumagusu Minakata' },
    born: 1867, died: 1941, bornT: 1867.38, diedT: 1941.99, bornNote: { ja: '1867年5月18日（和歌山）', en: '18 May 1867 (Wakayama)' }, diedNote: { ja: '1941年12月29日（田辺）', en: '29 Dec 1941 (Tanabe)' },
    rel: { ja: '同時代・同郷（紀州）', en: 'CONTEMPORARY · KISHŪ' },
    line: { ja: '同じ紀州の人。熊楠は1904年から田辺に住み、田辺で没した。田辺は盛平の生まれた町。二人が会ったかどうかは、確かめられる資料が無く不明。',
            en: 'Both men of Kishū (Wakayama). Minakata lived in Tanabe — Morihei\'s birthplace — from 1904 until his death. Whether the two ever met is not known from the sources.' },
    stay: { from: 1904.75, to: 1941.99, ja: '熊楠が田辺に住む', en: 'Minakata lives in Tanabe' },
    marks: [
      { year: 1904, kind: 'mark', ja: '熊楠、那智での隠花植物の採集を終え、田辺にたどり着いて定住する（秋）。', en: 'Minakata ends his plant collecting at Nachi, reaches Tanabe and settles there (autumn).', src: 'minakata' },
      { year: 1912, kind: 'mark', ja: '盛平、北海道へ移住し田辺を離れる。', en: 'Morihei moves to Hokkaido, leaving Tanabe.', src: 'aikikai' },
    ],
    unknown: { ja: '会ったかどうかは不明', en: 'Not known whether they met' },
  },
];

export const plinkSources = {
  aikikai: { ja: '合気会「沿革」', en: 'Aikikai, History', url: 'https://aikikai.or.jp/aikido/history/' },
  minakata: { ja: '南方熊楠顕彰館「神社合祀反対運動」', en: 'Minakata Kumagusu Archives, "Opposition to the shrine merger"', url: 'https://www.minakata.org/minakatakumagusu/lifetime6/' },
  wikidata: { ja: 'Wikidata（生没年）', en: 'Wikidata (dates)', url: 'https://www.wikidata.org/wiki/' },
};

// その年の満年齢（年譜と同じ数え方）。生まれる前・没後は null。
export const ageIn = (born, died, y) => (y < born || y > died) ? null : y - born;
