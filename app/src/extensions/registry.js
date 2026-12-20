// All1page eklenti (extension) noktaları
// ----------------------------------------
// All1page genel amaçlı bir çoklu-oturum ızgarasıdır. Belirli bir iş için
// (ör. aynı metni birçok yapay zekâ penceresine dağıtmak) özel bir sürüm
// üretmek istendiğinde araç çubuğu düğmesi, açılır pencere ve üst ilerleme
// şeridi buradan eklenir. Eklentiler VARSAYILAN OLARAK KAPALIDIR; kapalıyken
// arayüzde hiçbir iz bırakmazlar.
//
// Açmak için (ikisinden biri yeterli):
//   1) Geliştirici konsolunda:
//        localStorage.setItem("all1page-extensions-v1", JSON.stringify(["broadcast"]))
//      ve uygulamayı yeniden başlat.
//   2) Ortam değişkeni: ALL1PAGE_EXTENSIONS=broadcast npm run dev
//
// Yeni eklenti eklemek için docs/EXTENSIONS.md dosyasına bak.

import broadcast from "./broadcast";

export const STORAGE_EXTENSIONS = "all1page-extensions-v1";

/** Uygulamaya gömülü (ama kapalı) eklentiler. */
export const EXTENSIONS = [broadcast];

function storedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_EXTENSIONS) || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Açık eklentileri döndürür. envIds ana süreçten (ALL1PAGE_EXTENSIONS) gelir.
 * @param {string[]} [envIds]
 */
export function enabledExtensions(envIds = []) {
  const on = new Set([...storedIds(), ...(envIds || []).map(String)]);
  return EXTENSIONS.filter((ext) => on.has(ext.id));
}
