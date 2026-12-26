// base/config.js — 人物地球の、人と Focus の登録。人物を足す・Focus を足すときは、ここに書く。
import { EN, _ } from './lang.js';
// 基本人物（data/base_persons.js）に入っていない、各 Focus の主役。場所は各 Focus のデータから
export const EXTRA = [
  { id: 'x_manjiro', ja: '中浜万次郎', en: 'John Manjiro', born: 1827, died: 1898, bp: 11, dp: 11, region: '日本', domain: ['探検・交流'], out: true, desc: '土佐の漁師。漂流してアメリカの捕鯨船に助けられ、帰国して外の世界を伝えた（1827-1898）', descEn: 'Fisherman of Tosa; castaway rescued by an American whaler, who returned to tell Japan of the outside world (1827–1898)', bpl: { name: '土佐・中ノ浜', en: 'Nakanohama, Tosa', lat: 32.783, lng: 132.955 }, dpl: null, events: ['manjiro', 'kanrinmaru'] },
  { id: 'x_ueshiba', ja: '植芝盛平', en: 'Morihei Ueshiba', born: 1883, died: 1969, bp: 11, dp: 11, region: '日本', domain: ['その他'], out: true, desc: '武道家。合氣道の開祖（1883-1969）', descEn: 'Martial artist; the Founder of Aikido (1883–1969)', bpl: { name: '和歌山県田辺', en: 'Tanabe, Wakayama', lat: 33.748, lng: 135.3633 }, dpl: null, events: [] },
];
export const FOCUSES = [
  { href: 'manjiro/', p: 'x_manjiro', yrs: '1827 — 1898', color: '#66e0ff', ja: '中浜万次郎', en: 'John Manjiro', txJa: '漂流から咸臨丸まで、航海を月ごとに', txEn: 'From castaway to the Kanrin Maru, month by month (in Japanese)' },
  { href: 'hokusai/', p: 'b0384', yrs: '1760 — 1849', color: '#f0b578', ja: '葛飾北斎', en: 'Katsushika Hokusai', txJa: '富嶽三十六景の視点と、作品のいま', txEn: 'Viewpoints of Mount Fuji, and where the prints are today (in Japanese)' },
  { href: 'aikido/', p: 'x_ueshiba', yrs: '1883 — 1969', color: '#57c9c0', ja: '植芝盛平・合氣道', en: 'Morihei Ueshiba · Aikido', txJa: '開祖の生涯と、世界への広がり', txEn: 'The life of the Founder, and Aikido’s spread around the world', enLang: true },
  { href: 'bread/', yrs: '14,400年前 —', yrsEn: '14,400 years ago —', color: '#e8c27a', ja: '小麦とパン', en: 'Wheat and Bread', txJa: '野生の麦から、世界のパンへ', txEn: 'From wild wheat to the breads of the world (in Japanese)' },
  { href: 'ceramics/', yrs: '18,000年前 —', yrsEn: '18,000 years ago —', color: '#d9a77a', ja: '陶磁器', en: 'Ceramics', txJa: '土と火の器が、海を渡るまで', txEn: 'How vessels of earth and fire crossed the seas (in Japanese)' },
  { href: 'coffee/', yrs: 'エチオピアの森 —', yrsEn: 'A forest in Ethiopia —', color: '#e0a35a', ja: 'コーヒー', en: 'Coffee', txJa: '一本の木と、世界の朝', txEn: 'One tree, and the world’s morning', enLang: true },
  { href: 'soccer/', yrs: '1863 — 2026', color: '#5fe08a', ja: 'サッカー', en: 'Soccer', txJa: 'ひとつの約束と、211の灯り', txEn: 'One agreement, and 211 lights around the globe', enLang: true },
];
export const focusHref = (h, root) => new URL(h, root).href + (EN && FOCUSES.some(f => f.href === h && f.enLang) ? '?lang=en' : '');
export const FOCUS_OF_EVENT = { hokusai: ['hokusai/', '北斎 Focus', 'Hokusai Focus'], manjiro: ['manjiro/', '万次郎 Focus', 'Manjiro Focus'], farming: ['bread/', '小麦とパン Focus', 'Wheat & Bread Focus'], aritaware: ['ceramics/', '陶磁器 Focus', 'Ceramics Focus'], jomon: ['ceramics/', '陶磁器 Focus', 'Ceramics Focus'] };
export const PORTRAIT = { b0384: 'assets/portraits/hokusai-portrait.png', x_manjiro: 'assets/portraits/john-manjiro-portrait.jpg', x_ueshiba: 'assets/portraits/morihei-ueshiba-portrait.jpg', b0431: 'assets/portraits/katsu-kaishu-portrait.jpg', b0446: 'assets/portraits/sakamoto-ryoma-portrait.jpg', b0417: 'assets/portraits/shimazu-nariakira-portrait.jpg' };

// 人ごとの特化：deep＝詳しい Focus、load＝その人だけのデータ（名乗り・年譜・P-LINK・同時代の画家）。どれも各 Focus のデータを読むだけで、変えない
const words = async () => EN ? (await import('./i18n_en.js')).SPECIAL : null;
export const PROFILES = {
  b0384: { deep: ['hokusai/', '北斎 Focus', 'Hokusai Focus'], load: async () => {
    const m = await import('../data/hokusai_life.js'), T = await words(), BASE = { p_bakin: 'b0387', p_hiroshige: 'b0409', p_shunsho: 'a_shunsho', p_oi: 'a_oi' }, h = T?.hokusai;
    return { nameAt: y => { const n = m.nameAt(y)?.name; return h ? h.names[n] || n : n; }, events: m.lifeEvents.map(e => ({ year: e.year, title: h ? h.life[e.year] || e.title : e.title })),
      links: m.personLinks.map(p => ({ name: h ? h.links[p.id][0] : p.name, birth: p.birth, death: p.death, rel: h ? h.links[p.id][1] : p.relationType, from: p.relationFrom ?? p.birth, to: p.relationTo ?? p.death, cert: p.relationCertainty, note: h ? h.links[p.id][2] : p.note, base: BASE[p.id] })),
      world: m.worldArt.map(w => ({ ...w, note: h ? 'A comparison of the same era; no direct contact is claimed.' : w.note })) }; } },
  x_manjiro: { deep: ['manjiro/', '万次郎 Focus', 'Manjiro Focus'], load: async () => {
    const [{ events }, { personLinks }, T] = await Promise.all([import('../data/events.js'), import('../data/persons.js'), words()]), BASE = { katsu: 'b0431', ryoma: 'b0446', nariakira: 'b0417' }, m = T?.manjiro, NAME = { whitfield: 'ウィリアム・ホイットフィールド', perry: 'マシュー・ペリー', katsu: '勝海舟', ryoma: '坂本龍馬', yodo: '山内容堂', nariakira: '島津斉彬' };
    return { events: events.filter(e => e.type === 'person' && e.startYear).map(e => ({ year: e.startYear, title: m ? m.life[e.id] || e.placeName || '' : e.title, lat: e.lat, lng: e.lng })),
      links: personLinks.map(p => { const y = (p.connectionTrace || []).map(t => t.year); return { name: m ? m.links[p.id][0] : NAME[p.id] || p.fullName, birth: p.birthYear, death: p.deathYear, rel: '', from: Math.min(...y), to: Math.max(...y), cert: 'documented', note: m ? m.links[p.id][1] : p.relation, base: BASE[p.id] }; }) }; } },
  x_ueshiba: { deep: ['aikido/', '合氣道 Focus', 'Aikido Focus'], load: async () => {
    const [{ aikidoChronology }, { plinkPersons }, E] = await Promise.all([import('../data/ueshiba_person.js'), import('../data/ueshiba_plink.js'), EN ? import('../data/ueshiba_en.js') : null]);
    return { events: aikidoChronology.map(c => ({ year: c.year, title: E ? E.EN.chrono[c.year]?.text || c.text : c.text })),
      links: plinkPersons.map(p => ({ name: _(p.name.ja, p.name.en), birth: p.born, death: p.died, rel: _(p.rel.ja, p.rel.en), from: Math.min(...p.marks.map(x => x.year)), to: Math.max(...p.marks.map(x => x.year)), cert: 'documented', note: _(p.line.ja, p.line.en), base: p.baseId })) }; } },
};
