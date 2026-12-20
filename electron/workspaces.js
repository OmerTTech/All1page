"use strict";

// Hazır çalışma alanları (workspace presets)
// ------------------------------------------
// Açılış ekranında tek tıkla kurulan, birleşik (merge) hücreler içeren
// düzenler. Her panel: r/c = sol-üst hücre, rs/cs = kapladığı satır/sütun.
// Yeni bir hazır düzen eklemek için bu listeye bir nesne eklemek yeterli.

const WORKSPACES = [
  {
    id: "research",
    name: { tr: "Araştırma masası", en: "Research desk", az: "Araşdırma masası" },
    desc: {
      tr: "Makale, veri grafikleri, canlı haritalar, video, akademik arama ve not tahtası tek ekranda",
      en: "Article, data charts, live maps, video, scholarly search and a whiteboard on one screen",
      az: "Məqalə, data qrafikləri, canlı xəritələr, video, akademik axtarış və qeyd lövhəsi bir ekranda",
    },
    rows: 4,
    cols: 5,
    panels: [
      { r: 0, c: 0, rs: 4, cs: 1, url: "https://en.wikipedia.org/wiki/Renewable_energy" },
      { r: 0, c: 1, rs: 1, cs: 2, url: "https://ourworldindata.org/grapher/share-electricity-renewables?tab=map" },
      { r: 0, c: 3, rs: 1, cs: 2, url: "https://earth.nullschool.net/#current/wind/surface/level/orthographic=20.00,30.00,420" },
      { r: 1, c: 1, url: "https://www.youtube.com/results?search_query=renewable+energy+explained" },
      { r: 1, c: 2, url: "https://scholar.google.com/scholar?q=renewable+energy+transition" },
      { r: 1, c: 3, url: "https://gemini.google.com/app" },
      { r: 1, c: 4, url: "https://www.google.com/maps/@40.3953,49.8822,11z/data=!3m1!1e3" },
      { r: 2, c: 1, rs: 2, cs: 2, url: "https://www.windy.com/?40.4,49.9,4" },
      { r: 2, c: 3, url: "https://excalidraw.com/" },
      { r: 3, c: 3, url: "https://coolors.co/palettes/trending" },
      { r: 2, c: 4, rs: 2, cs: 1, url: "https://www.tradingview.com/chart/?symbol=AMEX%3AICLN" },
    ],
  },
  {
    id: "ai",
    name: { tr: "Yapay zekâ karşılaştırma", en: "AI side by side", az: "Süni intellekt müqayisəsi" },
    desc: {
      tr: "Aynı soruyu altı asistana aynı anda sor, cevapları yan yana karşılaştır",
      en: "Ask six assistants the same question and compare the answers side by side",
      az: "Eyni sualı altı köməkçiyə eyni anda ver, cavabları yan-yana müqayisə et",
    },
    rows: 2,
    cols: 3,
    panels: [
      { r: 0, c: 0, url: "https://chatgpt.com/" },
      { r: 0, c: 1, url: "https://gemini.google.com/app" },
      { r: 0, c: 2, url: "https://claude.ai/new" },
      { r: 1, c: 0, url: "https://www.perplexity.ai/" },
      { r: 1, c: 1, url: "https://copilot.microsoft.com/" },
      { r: 1, c: 2, url: "https://chat.deepseek.com/" },
    ],
  },
  {
    id: "dev",
    name: { tr: "Geliştirici masası", en: "Developer desk", az: "Developer masası" },
    desc: {
      tr: "GitHub, dokümanlar, paket arama, regex ve yapay zekâ yardımcısı",
      en: "GitHub, docs, package search, regex and an AI helper",
      az: "GitHub, sənədlər, paket axtarışı, regex və AI köməkçi",
    },
    rows: 3,
    cols: 4,
    panels: [
      { r: 0, c: 0, rs: 2, cs: 2, url: "https://github.com/trending" },
      { r: 0, c: 2, url: "https://developer.mozilla.org/en-US/" },
      { r: 0, c: 3, url: "https://stackoverflow.com/questions" },
      { r: 1, c: 2, url: "https://www.npmjs.com/" },
      { r: 1, c: 3, url: "https://caniuse.com/" },
      { r: 2, c: 0, url: "https://regex101.com/" },
      { r: 2, c: 1, url: "https://excalidraw.com/" },
      { r: 2, c: 2, rs: 1, cs: 2, url: "https://chatgpt.com/" },
    ],
  },
];

function findWorkspace(id) {
  return WORKSPACES.find((w) => w.id === id) || null;
}

module.exports = { WORKSPACES, findWorkspace };
