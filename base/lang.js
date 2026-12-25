// base/lang.js — 言語（?lang=en で英語）。データの英語は world/data/world_en.json と base/persons_en.json、画面の文言は base/i18n_en.js
export const EN = new URLSearchParams(location.search).get('lang') === 'en';
export const _ = (ja, en) => EN ? en : ja;
