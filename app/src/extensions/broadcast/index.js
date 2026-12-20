import BroadcastPanel from "./BroadcastPanel";

// Örnek eklenti: aynı metni açık pencerelerin metin kutusuna yazar ve
// isteğe bağlı olarak hepsinde Enter'a basar. Ana süreç tarafı:
// electron/extensions/broadcast.js (grid:broadcast, grid:submit-all).
export default {
  id: "broadcast",
  titleKey: "broadcastTitle",
  icon: "✎",
  Panel: BroadcastPanel,
};
