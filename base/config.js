// base/config.js — 基本版の、人と Focus の登録。人物を足す・Focus を足すときは、ここに書く。
// 基本人物（data/base_persons.js）に入っていない、各 Focus の主役。場所は各 Focus のデータから
export const EXTRA = [
  { id: 'x_manjiro', ja: '中浜万次郎', en: 'John Manjiro', born: 1827, died: 1898, bp: 11, dp: 11, region: '日本', domain: ['行き来'], out: true, desc: '土佐の漁師。漂流してアメリカの捕鯨船に助けられ、帰国して外の世界を伝えた（1827-1898）', bpl: { name: '土佐・中ノ浜', lat: 32.783, lng: 132.955 }, dpl: null, events: ['manjiro', 'kanrinmaru'] },
  { id: 'x_ueshiba', ja: '植芝盛平', en: 'Morihei Ueshiba', born: 1883, died: 1969, bp: 11, dp: 11, region: '日本', domain: ['武道'], out: true, desc: '武道家。合氣道の開祖（1883-1969）', bpl: { name: '和歌山県田辺', lat: 33.748, lng: 135.3633 }, dpl: null, events: [] },
];
export const FOCUSES = [
  ['manjiro/', '中浜万次郎', '漂流から咸臨丸まで、航海を月ごとに'], ['hokusai/', '葛飾北斎', '富嶽三十六景の視点と、作品のいま'], ['aikido/', '合氣道', '植芝盛平の生涯と、世界への広がり'], ['bread/', '小麦とパン', '野生の麦から、世界のパンへ'], ['ceramics/', '陶磁器', '土と火の一万年'],
];
export const FOCUS_OF_EVENT = { hokusai: ['hokusai/', '北斎 Focus'], manjiro: ['manjiro/', '万次郎 Focus'], farming: ['bread/', '小麦とパン Focus'], aritaware: ['ceramics/', '陶磁器 Focus'], jomon: ['ceramics/', '陶磁器 Focus'] };
export const PORTRAIT = { b0384: 'assets/portraits/hokusai-portrait.png', x_manjiro: 'assets/portraits/john-manjiro-portrait.jpg', x_ueshiba: 'assets/portraits/morihei-ueshiba-portrait.jpg', b0431: 'assets/portraits/katsu-kaishu-portrait.jpg', b0446: 'assets/portraits/sakamoto-ryoma-portrait.jpg', b0417: 'assets/portraits/shimazu-nariakira-portrait.jpg' };
// 人ごとの特化：deep＝詳しい Focus、load＝その人だけのデータ（名乗り・年譜・P-LINK・同時代の画家）
export const PROFILES = {
  b0384: { deep: ['hokusai/', '北斎 Focus'], load: async () => { const m = await import('../data/hokusai_life.js'), BASE = { p_bakin: 'b0387', p_hiroshige: 'b0409' }; return { nameAt: y => m.nameAt(y)?.name, events: m.lifeEvents, links: m.personLinks.map(p => ({ name: p.name, birth: p.birth, death: p.death, rel: p.relationType, from: p.relationFrom, to: p.relationTo, cert: p.relationCertainty, note: p.note, base: BASE[p.id] })), world: m.worldArt }; } },
  x_manjiro: { deep: ['manjiro/', '万次郎 Focus'] }, x_ueshiba: { deep: ['aikido/', '合氣道 Focus'] },
};
