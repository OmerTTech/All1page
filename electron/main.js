"use strict";

const {
  app,
  BrowserWindow,
  WebContentsView,
  ipcMain,
  shell,
  session,
  screen,
  webContents,
  desktopCapturer,
} = require("electron");
const path = require("path");
const { execFileSync } = require("child_process");
const updater = require("./updater");
const chromeProfile = require("./chrome-import");
const chromeSession = require("./chrome-session");
const fs = require("fs");
const launcher = require("./launcher");
const { findWorkspace } = require("./workspaces");
const broadcastExt = require("./extensions/broadcast");

// Chrome profili oturum köprüsü (CDP):
// Electron, kopya profilin çerez DB'sine DOKUNMAZ. Açılışta kopya profili
// gerçek Chrome'da (headless) açar, Network.getAllCookies ile çözülmüş
// çerezleri alır ve session.cookies.set ile kendi oturumuna yazar. Böylece
// Chrome 136+ App-Bound engeli de, v10/Local State şifre çözme sorunu da
// tamamen atlanır; Electron kendi userData'sında kendi anahtarıyla saklar.
if (chromeProfile.isEnabled()) {
  const res = chromeProfile.ensureCopyForImport();
  console.log(
    res.ok
      ? "[chrome-profile] kopya hazir: " + chromeProfile.destDir()
      : "[chrome-profile] kopya hazirlanamadi: " + res.reason
  );
}

// Google, accounts.google.com'a "otomasyon/embedded" sinyallerini taşıyan
// tarayıcılardan girişi engeller ("This browser or app may not be secure").
// AutomationControlled'ı kapatmak navigator.webdriver=false yapar ve
// tarayıcının "test/embedded" olarak etiketlenmesini önler. Temiz bir Chromium
// olduğu için güvenlik açısından gerçek tarayıcı davranışından sapma yaratmaz.
if (process.platform !== "android") {
  app.commandLine.appendSwitch("disable-blink-features", "AutomationControlled");
}

const DEFAULT_URL = "https://gemini.google.com/app";
const MAX_VIEWS = 96; // satır(8) × sütun(12) üst sınırı

const INSTALLER_LANG_REG = "Software\\All1page";
const INSTALLER_LANG_VALUE = "InstallerLang";

// NSIS'teki yerel dil kimlikleri → uygulama dil kodu
const LCID_TO_LANG = { 1033: "en", 1055: "tr", 2092: "az" };

function readRegString(root, subkey, name) {
  try {
    const out = execFileSync(
      "reg",
      ["query", root + "\\" + subkey, "/v", name],
      { encoding: "utf8", windowsHide: true, timeout: 5000 }
    );
    const m = /REG_SZ\s+([^\r\n]+)/.exec(out);
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}

// Kurulumda seçilen dil → "tr" / "en" / "az". Kayıt yoksa sistem diline bakar.
function installerLang() {
  const idText =
    readRegString("HKCU", INSTALLER_LANG_REG, INSTALLER_LANG_VALUE) ||
    readRegString("HKLM", INSTALLER_LANG_REG, INSTALLER_LANG_VALUE);
  if (idText && LCID_TO_LANG[idText]) return LCID_TO_LANG[idText];
  const loc = app.getLocale().toLowerCase();
  if (loc.startsWith("az")) return "az";
  if (loc.startsWith("tr")) return "tr";
  if (loc.startsWith("en")) return "en";
  return "tr";
}

// Google servisleri "Electron/…" kullanıcı ajanına kısıtlanmış içerik dönebiliyor;
// gerçek Chromium sürümünü taşıyan temiz bir Chrome UA kullan.
{
  const match = /Chrome\/([\d.]+)/.exec(app.userAgentFallback);
  const chromeVer = match ? match[1] : "142.0.0.0";
  const platform =
    process.platform === "darwin"
      ? "Macintosh; Intel Mac OS X 10_15_7"
      : process.platform === "linux"
        ? "X11; Linux x86_64"
        : "Windows NT 10.0; Win64; x64";
  app.userAgentFallback =
    "Mozilla/5.0 (" + platform + ") AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + chromeVer + " Safari/537.36";
}

/** @type {BrowserWindow | null} */
let win = null;
/** @type {Record<number, { id: number, view: WebContentsView }>} */
const views = {};
/** @type {Record<number, {x:number,y:number,width:number,height:number}>} */
const lastBounds = {};
/** @type {Set<number>} */
const sleeping = new Set();
/** @type {number[]} panel sırası (ekrandaki konumdan; Ctrl+Tab bu sırayı izler) */
let panelOrder = [];
/** @type {number|null} klavye/fare odağının olduğu panel */
let focusedPanelId = null;
let appZoom = 0; // panellerin ortak yakınlaştırma seviyesi (0 = %100)
let autoHideOn = false; // çubuk otomatik gizleniyor mu
let barRevealed = true; // çubuğun son bilinen görünürlüğü
let cursorTimer = null; // fare konumu poll'u
let settingsHidden = false; // ayarlar açıkken paneller gizli mi

// Gizle/göster eşikleri (piksel, pencere üst kenarına göre):
// fare en üstteki 6px'e gelirse çubuk görünür; 90px'in altına inerse gizlenir.
// Aradaki bant (histerezis) çırpınmayı önler.
const REVEAL_ZONE = 6;
const HIDE_THRESHOLD = 90;

// Açılış ekranında seçilen düzen; ana pencere bir kez okur.
let launchConfig = null;
let launching = false;

// Ultra FPS modu: 20-40 panel aynı anda oluşturulup yüklendiğinde ana süreç
// kilitlenebiliyor. Bu modda paneller küçük gruplarla açılır; arka plandaki
// panellerin timer/animasyonları kısılır, sesleri kapatılır ve sayfalara
// hafif bir performans CSS'i enjekte edilir.
let fpsMode = false;
const FPS_BATCH = 2;
const FPS_INTERVAL_MS = 300;
const FPS_CSS = [
  "*, *::before, *::after {",
  "  animation-duration: 0.001ms !important;",
  "  animation-iteration-count: 1 !important;",
  "  transition-duration: 0.001ms !important;",
  "  scroll-behavior: auto !important;",
  "  will-change: auto !important;",
  "}",
].join("\n");
/** @type {Map<number, string>} fps modunda açılmayı bekleyen paneller (id → url) */
const pendingViews = new Map();
let createTimer = null;
/** @type {Map<number, string>} webContents.id → eklenen CSS anahtarı */
const fpsCssKeys = new Map();

function injectFpsCss(wc) {
  if (!wc || wc.isDestroyed()) return;
  const old = fpsCssKeys.get(wc.id);
  const apply = () => {
    if (!wc.isDestroyed()) {
      wc.insertCSS(FPS_CSS)
        .then((key) => fpsCssKeys.set(wc.id, key))
        .catch(() => {});
    }
  };
  if (old) {
    fpsCssKeys.delete(wc.id);
    wc.removeInsertedCSS(old).then(apply).catch(apply);
  } else {
    apply();
  }
}

function applyFpsToView(wc, on = fpsMode) {
  if (!wc || wc.isDestroyed()) return;
  try {
    wc.setBackgroundThrottling(on);
  } catch {
    /* desteklenmeyen sürüm */
  }
  try {
    wc.setAudioMuted(on);
  } catch {
    /* desteklenmeyen sürüm */
  }
  if (on) injectFpsCss(wc);
  else {
    const key = fpsCssKeys.get(wc.id);
    if (key) {
      fpsCssKeys.delete(wc.id);
      wc.removeInsertedCSS(key).catch(() => {});
    }
  }
}

// Mod değişince açık panellere de uygulanır; kapanırken bekleyen açılışlar
// hemen tamamlanır.
function setFpsMode(on) {
  fpsMode = !!on;
  for (const id of Object.keys(views)) {
    const wc = views[id] && views[id].view && views[id].view.webContents;
    applyFpsToView(wc, fpsMode);
  }
  if (!fpsMode) flushPendingViews();
}

// Bekleyen panelleri azar azar oluşturur. Normal modda hepsi tek seferde.
function flushPendingViews() {
  if (!win || win.isDestroyed()) return;
  let budget = fpsMode ? FPS_BATCH : pendingViews.size;
  while (budget-- > 0 && pendingViews.size) {
    const [id, url] = pendingViews.entries().next().value;
    pendingViews.delete(id);
    if (views[id]) continue;
    const view = createView(id);
    win.contentView.addChildView(view);
    views[id] = { id, view };
    view.webContents.loadURL(sanitizeUrl(url) || DEFAULT_URL);
    applyFpsToView(view.webContents);
    const b = lastBounds[id];
    if (b) {
      view.setBounds(b);
      if (!settingsHidden && !sleeping.has(Number(id))) view.setVisible(b.width > 4 && b.height > 4);
    }
  }
  if (pendingViews.size) {
    if (!createTimer) createTimer = setInterval(flushPendingViews, FPS_INTERVAL_MS);
  } else if (createTimer) {
    clearInterval(createTimer);
    createTimer = null;
  }
}

function pollCursor() {
  if (!win || win.isDestroyed() || !autoHideOn) return;
  const cursor = screen.getCursorScreenPoint();
  const b = win.getBounds();
  const relX = cursor.x - b.x;
  const relY = cursor.y - b.y;
  const inWindow = relX >= 0 && relX <= b.width;
  let want = barRevealed;
  if (inWindow && relY <= REVEAL_ZONE) want = true;
  else if (!inWindow || relY >= HIDE_THRESHOLD) want = false;
  if (want !== barRevealed) {
    barRevealed = want;
    if (!win.isDestroyed()) win.webContents.send("grid:toolbar-state", want);
  }
}

function setAutoHide(on) {
  autoHideOn = !!on;
  if (cursorTimer) {
    clearInterval(cursorTimer);
    cursorTimer = null;
  }
  if (autoHideOn) {
    barRevealed = false;
    if (win && !win.isDestroyed()) win.webContents.send("grid:toolbar-state", false);
    cursorTimer = setInterval(pollCursor, 90);
  } else {
    barRevealed = true;
    if (win && !win.isDestroyed()) win.webContents.send("grid:toolbar-state", true);
  }
}

// Ctrl+= / Ctrl++ / Ctrl+- / Ctrl+0 ile tüm panelleri birlikte yakınlaştır
function zoomViews(delta) {
  appZoom = Math.max(-4, Math.min(8, appZoom + delta));
  for (const id of Object.keys(views)) views[id].view.webContents.setZoomLevel(appZoom);
}

function resetViewsZoom() {
  appZoom = 0;
  for (const id of Object.keys(views)) views[id].view.webContents.setZoomLevel(0);
}

function wireZoom(wc) {
  wc.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || !input.control || input.alt || input.meta) return;
    const k = input.key;
    if (k === "=" || k === "+") {
      zoomViews(0.5);
      event.preventDefault();
    } else if (k === "-") {
      zoomViews(-0.5);
      event.preventDefault();
    } else if (k === "0") {
      resetViewsZoom();
      event.preventDefault();
    }
  });
}

// Chrome'daki sekme geçişi gibi: Ctrl+Tab sonraki panele, Ctrl+Shift+Tab önceki
// panele. Böylece 4+ panelle aynı prompt'u Ctrl+V → Ctrl+Tab → Ctrl+V ile
// yapıştırmak için fareye gerek kalmaz.
function currentPanelIndex(ids) {
  if (focusedPanelId != null) {
    const i = ids.indexOf(Number(focusedPanelId));
    if (i !== -1) return i;
  }
  const f = webContents.getFocusedWebContents();
  if (f && !f.isDestroyed()) {
    const i = ids.findIndex((id) => views[id].view.webContents.id === f.id);
    if (i !== -1) return i;
  }
  return -1;
}

function focusPanelTo(id) {
  const v = views[id];
  if (!v) return false;
  focusedPanelId = id;
  // Panel kaydırılmışsa önce ekrana getirilir: görünmeyen bir görünüme Windows
  // odak vermez (odak eski panelde kalır). Renderer kaydırmayı yapıp geri
  // çağırınca odak tekrarlanır.
  win.webContents.send("grid:focus", { id });
  v.view.webContents.focus();
  return true;
}

function focusPanelBy(delta) {
  if (!win || win.isDestroyed() || settingsHidden) return false;
  const ids = panelOrder.filter((id) => views[id] && !sleeping.has(Number(id)));
  if (!ids.length) return false;
  const cur = currentPanelIndex(ids);
  if (cur === -1) return focusPanelTo(ids[0]); // hiçbir panel odakta değil
  if (ids.length < 2) return false;
  return focusPanelTo(ids[(cur + delta + ids.length) % ids.length]);
}

// Ctrl+Tab sırası = ekrandaki sıra: satır başı soldan sağa, sonra alt satıra.
// 2×4 düzende 1→2→3→4→5→6→7→8, tek satırda 1→2→3→4.
function updatePanelOrder(rects) {
  const live = [];
  for (const r of rects) {
    const id = Number(r && r.id);
    if (!views[id] || sleeping.has(id)) continue;
    if (!(r.width > 4) || !(r.height > 4)) continue; // gizli/uykudaki panel
    live.push({ id, y: Math.round(r.y), x: Math.round(r.x) });
  }
  if (!live.length) return;
  live.sort((a, b) => a.y - b.y || a.x - b.x);
  // aynı satırdakiler x'e göre (y'de 1-2px titreme olabilir)
  const order = [];
  let row = [live[0]];
  for (let i = 1; i < live.length; i++) {
    if (Math.abs(live[i].y - row[0].y) <= 2) row.push(live[i]);
    else {
      order.push(row);
      row = [live[i]];
    }
  }
  order.push(row);
  panelOrder = order.flat().map((p) => p.id);
}

// Farenin altındaki panel (Ctrl+W hedefi için yedek).
function panelIdAtCursor() {
  if (!win || win.isDestroyed()) return null;
  let p;
  let cb;
  try {
    p = screen.getCursorScreenPoint();
    cb = win.getContentBounds();
  } catch {
    return null;
  }
  let best = null;
  let bestArea = Infinity;
  for (const [k, b] of Object.entries(lastBounds)) {
    const id = Number(k);
    if (!b || b.width <= 4 || b.height <= 4) continue;
    if (!views[id] || sleeping.has(id)) continue;
    const x = cb.x + b.x;
    const y = cb.y + b.y;
    if (p.x >= x && p.x <= x + b.width && p.y >= y && p.y <= y + b.height) {
      const area = b.width * b.height;
      if (area < bestArea) {
        bestArea = area;
        best = id;
      }
    }
  }
  return best;
}

// Ctrl+W hedefi: odaktaki panel → farenin altındaki panel → son odak → ilk panel.
function closeTargetForShortcut() {
  const f = webContents.getFocusedWebContents();
  if (f && !f.isDestroyed()) {
    for (const [k, v] of Object.entries(views)) {
      if (v && !v.view.webContents.isDestroyed() && v.view.webContents.id === f.id) return Number(k);
    }
  }
  const atCursor = panelIdAtCursor();
  if (atCursor != null) return atCursor;
  if (focusedPanelId != null && views[focusedPanelId] && !sleeping.has(Number(focusedPanelId))) {
    return Number(focusedPanelId);
  }
  const first = panelOrder.find((id) => views[id] && !sleeping.has(Number(id)));
  return first != null ? Number(first) : null;
}

function wirePanelSwitch(wc) {
  wc.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || !input.control || input.alt || input.meta) return;
    // Ctrl+W: odaktaki paneli kapatır (hücre boşalır). Türkçe klavyede "w"
    // tuşu "ü" üretebildiği için Ctrl+ü de kabul edilir.
    const key = String(input.key || "").toLowerCase();
    if ((key === "w" || key === "ü") && !input.shift) {
      const id = closeTargetForShortcut();
      if (id != null && win && !win.isDestroyed()) win.webContents.send("grid:close-panel", { id });
      event.preventDefault();
      return;
    }
    // Ctrl+Shift+S / Ctrl+Shift+M: swap ve merge modları. Odak bir sitenin
    // içindeyken tuş renderer'a ulaşmadığı için burada yakalanıp iletilir.
    if (input.shift && (key === "s" || key === "m")) {
      if (win && !win.isDestroyed()) {
        win.webContents.send("grid:shortcut", { action: key === "s" ? "swap" : "merge" });
      }
      event.preventDefault();
      return;
    }
    if (input.key !== "Tab") return;
    if (focusPanelBy(input.shift ? -1 : 1)) event.preventDefault();
  });
}

function partitionFor(i) {
  // Chrome profili modunda tüm paneller aynı oturumu (Chrome'un kopyası) paylaşır
  if (chromeProfile.isEnabled()) return undefined;
  return "persist:gemini-" + i;
}

function sessionFor(i) {
  const p = partitionFor(i);
  return p ? session.fromPartition(p) : session.defaultSession;
}

function sanitizeUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.href;
  } catch {
    return null;
  }
}

// Bir panelin giriş (OAuth) akisini tespit eder. Google gomulu pencerede
// (Electron) giris yapilmasini "kuki ayarlarinizla bagli problem" hatasiyla
// reddediyor; kullanici ajani duzeltilse bile. Bu yuzden bu turden adresler
// uygulamanin KOPYA PROFILINDE gercek Chrome'da yaptirilir.
function isAuthFlowUrl(u) {
  const h = u.hostname.toLowerCase();
  if (h === "accounts.google.com") return true;
  if (/^(auth|login|accounts|identity|oauth)\./.test(h)) return true;
  if (/\.(auth|login|oauth)\./.test(h)) return true;
  const p = (u.pathname + u.search).toLowerCase();
  return /\/(oauth|oauth2|authorize|signin|sign-in|login|log-in|auth|callback|consent)(\/|\?|&|$)/.test(p);
}

function panelHostOf(wc) {
  try {
    return new URL(wc.getURL() || "about:blank").hostname.toLowerCase();
  } catch {
    return "";
  }
}

// Giris akisini kopyada gercek Chrome'da yaptir, Chrome kapaninca kopyadan
// okunan cerezleri oturuma yaz ve paneli tazele. Kullanicinin kendi Chrome'u
// hic acilmaz.
function startChromeAuth(url, wc) {
  console.log("[popup] giris akisi kopyadaki gercek Chrome'a:", url);
  const chromeLogin = require("./chrome-login");
  const res = chromeLogin.openLoginChrome(url, { keepChild: true });
  if (!res.ok) {
    console.warn("[chrome-login] acilamadi:", res.reason);
    shell.openExternal(url);
    return;
  }
  (res.child || {}).on("exit", async () => {
    try {
      const cookies = await chromeSession.readCookiesFromCopy(chromeProfile.destDir());
      await chromeSession.injectCookies(session.defaultSession, cookies);
      if (wc && !wc.isDestroyed()) wc.reload();
    } catch (e) {
      console.warn("[chrome-session] cerez yenileme basarisiz:", e.message);
    }
  });
}

function wireView(view, id) {
  const wc = view.webContents;
  wireZoom(wc);
  wirePanelSwitch(wc);

  // Google QR/doğrulama popup'ları gerçek bir pencerede açılsın; giriş akışları
  // aynı panelde kalır. Popup oturum kapsamını (session) devralır, böylece
  // çerezler panele aynı şekilde yazılır.
  wc.setWindowOpenHandler(({ url, disposition }) => {
    try {
      console.log("[popup] dest=" + disposition + " url=" + url);
      const u = new URL(url);
      const isGoogle =
        u.hostname === "accounts.google.com" ||
        u.hostname === "gemini.google.com" ||
        u.hostname.endsWith(".google.com");

      // Panelin kendi Google akisi (hesap degistirme) gomulu kalsin; sadece
      // Google OLMAYAN bir panelin acirdigi giris/OAuth akisi gercek Chrome'a
      // (kopya profil) gonderilir. Ornek: ChatGPT'da "Google ile giris yap".
      // Panel bos/uygulama sayfasi ise bilerek Google sayilir: o durumda
      // eski davranis (panel ici) korunur.
      const panelHost = panelHostOf(wc);
      const panelIsGoogle = panelHost ? /(^|\.)google\.[a-z.]+$/.test(panelHost) : true;
      if (!panelIsGoogle && isAuthFlowUrl(u)) {
        startChromeAuth(u.href, wc);
        return { action: "deny" };
      }

      // Yeni sekme + Google (hesap değiştirme durumu): URL'yi AYNI panelde yükler.
      // authuser parametresi HANGİ hesabın açılacağını belirler (0=ilk, 1=ikinci)
      // — ona dokunmayız. Yalnızca boş "pageId" parametresi kaldırılır (kara
      // ekran/ERR_INVALID_RESPONSE'un nedeni). Path (/u/N/) olduğu gibi bırakılır.
      if (isGoogle && (disposition === "foreground-tab" || disposition === "background-tab")) {
        let target = url;
        if (u.hostname === "gemini.google.com") {
          u.searchParams.delete("pageId");
          target = u.toString().replace(/&?pageId=$/, "");
        }
        console.log("[popup] yuklenen:", target);
        wc.loadURL(target);
        return { action: "deny" };
      }

      // Gerçek popup (QR / doğrulama akışı): küçük ayrı pencere
      if (isGoogle) {
        return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true } };
      }
    } catch (e) {
      console.error("[popup] hatali url:", url, e.message);
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  const sendState = () => {
    if (!win || win.isDestroyed()) return;
    win.webContents.send("grid:state", {
      id,
      url: wc.getURL(),
      title: wc.getTitle(),
      canGoBack: wc.navigationHistory.canGoBack(),
      canGoForward: wc.navigationHistory.canGoForward(),
    });
  };

  // Odak hangi panelde (fare tıklaması, Ctrl+Tab veya sayfa yüklenirken)
  wc.on("focus", () => {
    focusedPanelId = id;
  });

  wc.on("did-navigate", sendState);
  wc.on("did-navigate-in-page", sendState);
  wc.on("page-title-updated", sendState);
  wc.on("render-process-gone", (_e, details) => {
    if (details.reason === "clean-exit") return;
    setTimeout(() => {
      if (!wc.isDestroyed()) wc.reload();
    }, 1500);
  });
}

// Tek bir görünüm oluşturur (kendi kalıcı oturumuna sahip)
function createView(id) {
  const view = new WebContentsView({
    webPreferences: {
      partition: partitionFor(id),
      contextIsolation: true,
      sandbox: true,
    },
  });
  view.setBackgroundColor("#0d1117");
  view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
  view.setVisible(false);
  wireView(view, id);

  // Mikrofon (sesli giriş), pano ve bildirim izinleri
  sessionFor(id).setPermissionRequestHandler((_wc, permission, callback) => {
    callback(
      ["media", "clipboard-read", "clipboard-sanitized-write", "notifications", "fullscreen"].includes(permission)
    );
  });

  return view;
}

// Görünümü yok eder (RAM boşalır; oturum persist: partition'da kalır, tekrar oluşturulunca gelir)
function destroyView(id) {
  const entry = views[id];
  if (!entry) return;
  delete views[id];
  delete lastBounds[id];
  sleeping.delete(id);
  try {
    win.contentView.removeChildView(entry.view);
  } catch {
    /* zaten kaldırılmış */
  }
  try {
    entry.view.webContents.close();
  } catch {
    try {
      entry.view.webContents.destroy();
    } catch {
      /* yoksay */
    }
  }
}

function createWindow() {
  // Ekranın çalışma alanına otur; açılışta gerçek (OS) maximize uygulanır.
  // "maximized:true" tek başına DPI küçültmesi olan ekranlarda pencerenin
  // normal-kelepçelenmiş durumda kalmasına yol açabiliyordu.
  const wa = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    width: wa.width,
    height: wa.height,
    minWidth: 900,
    minHeight: 560,
    title: "All1page",
    backgroundColor: "#0d1117",
    autoHideMenuBar: true,
    maximized: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Ana pencere yalnızca kendi içeriğine gidebilir
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL;
    const ok = (devUrl && url.startsWith(devUrl)) || url.startsWith("file:");
    if (!ok) e.preventDefault();
  });
  wireZoom(win.webContents);

  win.on("enter-full-screen", () => {
    if (!win.isDestroyed()) win.webContents.send("grid:fullscreen-state", true);
  });
  win.on("leave-full-screen", () => {
    if (!win.isDestroyed()) win.webContents.send("grid:fullscreen-state", false);
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  // Ctrl+Tab araç çubuğunda/URL alanındayken de çalışsın
  wirePanelSwitch(win.webContents);

  // İlk boyanmadan önce maximize + göster → çerçevesiz değil, Windows'un
  // Win+Up ile yaptığı gibi gerçek kenarlıklı maximize durumunda açılır.
  win.once("ready-to-show", () => {
    if (!win || win.isDestroyed()) return;
    win.maximize();
    win.show();
  });

  win.on("closed", () => {
    if (cursorTimer) {
      clearInterval(cursorTimer);
      cursorTimer = null;
    }
    win = null;
  });
}

ipcMain.on("grid:set-autohide", (_event, on) => {
  setAutoHide(!!on);
});

ipcMain.handle("grid:get-version", () => app.getVersion());

ipcMain.handle("grid:get-chrome-mode", () => chromeProfile.isEnabled());

// Chrome modunda hesap ekleme: kopya profili gerçek Chrome'da (App-Bound kapalı)
// açarak hesap girişi/eklemesi yapılır. Tarayıcı kapatılınca çerezler kopyada
// kalır ve uygulama CDP köprüsü ile onları yeniden okur; paneller YENİLENMEZ —
// aynı anda toplu reload Google'ı bot sanıp recaptcha gösteriyor. Kullanıcı
// paneli kendisi yeniler ya da uygulamayı yeniden başlatınca yeni hesap görünür.
ipcMain.handle("grid:open-chrome-login", () => {
  const chromeLogin = require("./chrome-login");
  const res = chromeLogin.openLoginChrome(null, { keepChild: true });
  if (!res.ok) return { ok: false, reason: res.reason || null };

  (res.child || {}).on("exit", async () => {
    try {
      const cookies = await chromeSession.readCookiesFromCopy(chromeProfile.destDir());
      await chromeSession.injectCookies(session.defaultSession, cookies);
    } catch (e) {
      console.warn("[chrome-session] çerez yenileme başarısız:", e.message);
    }
  });

  return { ok: true };
});

ipcMain.handle("grid:get-installer-lang", () => installerLang());

// Ayarlar penceresi renderer içinde açılınca panellerin onu kapatmaması için
// görünümler gizlenir; kapanınca son konumlarıyla geri gösterilir.
ipcMain.on("grid:set-settings-overlay", (_event, open) => {
  settingsHidden = !!open;
  for (const id of Object.keys(views)) {
    const v = views[id].view;
    if (settingsHidden) {
      v.setVisible(false);
    } else {
      const b = lastBounds[id];
      if (!sleeping.has(Number(id)) && b) {
        v.setBounds(b);
        v.setVisible(b.width > 4 && b.height > 4);
      }
    }
  }
});

/* ------------------------- IPC ------------------------- */

ipcMain.on("grid:fullscreen", () => {
  if (!win) return;
  win.setFullScreen(!win.isFullScreen());
});

// Panel listesi tek kaynaktır: listede olmayan görünümler yok edilir,
// listede olup da oluşturulmamış olanlar URL'leriyle birlikte açılır.
ipcMain.on("grid:sync-panels", (_event, panels) => {
  if (!win || !Array.isArray(panels)) return;
  if (panels.length > MAX_VIEWS) panels = panels.slice(0, MAX_VIEWS);
  const active = new Set();
  // Ctrl+Tab sırası: renderer'ın gönderdiği sıra
  panelOrder = [];
  for (const p of panels) {
    const id = Number(p && p.id);
    if (!Number.isFinite(id) || id < 0) continue;
    active.add(id);
    panelOrder.push(id);
    if (!views[id] && !pendingViews.has(id)) pendingViews.set(id, p.url);
  }
  for (const id of [...pendingViews.keys()]) {
    if (!active.has(id)) pendingViews.delete(id);
  }
  for (const id of Object.keys(views)) {
    if (!active.has(Number(id))) destroyView(Number(id));
  }
  flushPendingViews();
});

ipcMain.on("grid:set-layout", (_event, rects, order) => {
  if (!Array.isArray(rects) || !win) return;
  for (const r of rects) {
    const v = views[r.id];
    if (!v) continue;
    const b = {
      x: Math.round(r.x),
      y: Math.round(r.y),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
    lastBounds[r.id] = b;
    if (sleeping.has(r.id)) continue; // uykudaki panel gizli kalır
    if (settingsHidden) {
      v.view.setVisible(false); // ayarlar açıkken panel üste çıkmaz
      continue;
    }
    v.view.setBounds(b);
    v.view.setVisible(b.width > 4 && b.height > 4);
  }
  // Yerleşimde artık olmayan görünümleri gizle (güvenlik ağı)
  for (const id of Object.keys(views)) {
    if (!rects.some((r) => r.id === Number(id))) {
      const v = views[id];
      if (v && !sleeping.has(Number(id))) v.view.setVisible(false);
    }
  }
  if (Array.isArray(order) && order.length) {
    // Renderer hücre sırasını (satır başı soldan sağa) gönderdi; kaydırma
    // durumunda da eksiksizdir.
    panelOrder = order.map((id) => Number(id)).filter((id) => views[id]);
  } else {
    updatePanelOrder(rects);
  }
});

// Renderer hedef paneli kaydırdı; şimdi odak kesin oraya.
ipcMain.on("grid:focus-panel", (_event, id) => {
  const n = Number(id);
  const v = views[n];
  if (v && focusedPanelId === n) v.view.webContents.focus();
});


ipcMain.on("grid:navigate", (_event, { id, url }) => {
  const v = views[id];
  const u = sanitizeUrl(url);
  if (v && u) v.view.webContents.loadURL(u);
});

ipcMain.on("grid:reload", (_event, id) => {
  const v = views[id];
  if (v) v.view.webContents.reload();
});

ipcMain.on("grid:back", (_event, id) => {
  const v = views[id];
  if (v && v.view.webContents.navigationHistory.canGoBack()) v.view.webContents.navigationHistory.goBack();
});

ipcMain.on("grid:forward", (_event, id) => {
  const v = views[id];
  if (v && v.view.webContents.navigationHistory.canGoForward()) v.view.webContents.navigationHistory.goForward();
});

ipcMain.on("grid:sleep", (_event, id) => {
  const v = views[id];
  if (!v) return;
  if (sleeping.has(id)) {
    sleeping.delete(id);
    if (lastBounds[id]) {
      v.view.setBounds(lastBounds[id]);
      v.view.setVisible(true);
    }
  } else {
    sleeping.add(id);
    v.view.setVisible(false);
    v.view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
  }
});

// "Kapalıları aç": uykudaki panelleri konumlarıyla geri getirir.
ipcMain.on("grid:wake-all", () => {
  for (const id of [...sleeping]) {
    const v = views[id];
    sleeping.delete(id);
    if (!v || v.view.webContents.isDestroyed()) continue;
    if (lastBounds[id]) {
      v.view.setBounds(lastBounds[id]);
      v.view.setVisible(true);
    }
  }
});

// Açılış ekranı yeni bir düzen kurmadan önce tüm görünümleri kapatır.
ipcMain.handle("grid:reset-all", () => {
  for (const id of Object.keys(views)) destroyView(Number(id));
  pendingViews.clear();
  panelOrder = [];
  focusedPanelId = null;
  return { ok: true };
});

ipcMain.on("grid:set-fps-mode", (_event, on) => setFpsMode(!!on));

ipcMain.on("grid:set-fullscreen", (_event, on) => {
  if (win && !win.isDestroyed()) win.setFullScreen(!!on);
});

// Açılış ekranının config'i yalnız bir kez verilir (yeniden yüklemede tekrar
// uygulanıp kullanıcının değiştirdiği düzeni ezmesin).
ipcMain.handle("grid:get-launch-config", () => {
  const cfg = launchConfig;
  launchConfig = null;
  return cfg;
});

ipcMain.handle("grid:get-show-launcher", () => launcher.read().showLauncher);
ipcMain.on("grid:set-show-launcher", (_event, on) => launcher.setShowLauncher(!!on));

// Gizli eklentiler: ALL1PAGE_EXTENSIONS=broadcast,... ile açılır.
ipcMain.handle("grid:get-extension-flags", () =>
  String(process.env.ALL1PAGE_EXTENSIONS || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
);

broadcastExt.register(ipcMain, {
  webContentsFor: (id) => (views[id] ? views[id].view.webContents : null),
  allWebContents: () =>
    panelOrder.filter((id) => views[id] && !sleeping.has(Number(id))).map((id) => views[id].view.webContents),
});

/* ------------------------- Demo / ekran görüntüsü ------------------------- */

// --demo: açılış ekranı atlanır, "Araştırma masası" hazır alanı başlıksız,
// gizli araç çubuğu ve tam ekranla kurulur (LinkedIn/README görselleri için).
// --shot: ek olarak 35, 55 ve 80. saniyede tüm ekranın görüntüsü
// Masaüstü\All1page-screenshots klasörüne PNG olarak kaydedilir.
const DEMO = process.argv.includes("--demo") || process.env.ALL1PAGE_DEMO === "1";
const SHOT = process.argv.includes("--shot");

function demoWorkspaceId() {
  const arg = process.argv.find((a) => a.startsWith("--workspace="));
  return arg ? arg.split("=")[1] : "research";
}

async function captureScreen(tag) {
  try {
    const d = screen.getPrimaryDisplay();
    const size = {
      width: Math.round(d.size.width * d.scaleFactor),
      height: Math.round(d.size.height * d.scaleFactor),
    };
    const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: size });
    if (!sources.length) return;
    const dir = path.join(app.getPath("desktop"), "All1page-screenshots");
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, "all1page-" + demoWorkspaceId() + "-" + tag + ".png");
    fs.writeFileSync(out, sources[0].thumbnail.toPNG());
    console.log("[demo] ekran görüntüsü:", out);
  } catch (e) {
    console.warn("[demo] ekran görüntüsü alınamadı:", e.message);
  }
}

/* ------------------------- Yaşam döngüsü ------------------------- */

app.whenReady().then(async () => {
  if (DEMO) {
    const ws = findWorkspace(demoWorkspaceId()) || findWorkspace("research");
    launchConfig = {
      rows: ws.rows,
      cols: ws.cols,
      panels: ws.panels,
      fpsMode: false,
      headersHidden: true,
      autoHide: true,
      stack: false,
      fullscreen: true,
    };
  } else {
    const prefs = launcher.read();
    if (prefs.showLauncher) {
      launching = true;
      launchConfig = await launcher.show();
      if (!launchConfig) {
        app.quit();
        return;
      }
    }
  }

  // Chrome oturum köprüsü: kopyadan çözülmüş çerezleri bu session'a aktar.
  // Pencere/paneller bu adımdan SONRA açılır ki Google hesapları girişli gelsin.
  if (chromeProfile.isEnabled()) {
    try {
      const cookies = await chromeSession.readCookiesFromCopy(chromeProfile.destDir());
      const g = cookies.filter((c) => String(c.domain || "").includes("google"));
      console.log(`[chrome-session] kopyadan ${cookies.length} çerez okundu (${g.length} google)`);
      await chromeSession.injectCookies(session.defaultSession, cookies);
    } catch (e) {
      console.warn("[chrome-session] CDP köprüsü başarısız:", e.message);
      console.warn("[chrome-session] Çare: önce 'npm run login:chrome' ile kopya profilde giriş yap.");
    }
  }

  createWindow();
  launching = false;
  if (DEMO && SHOT) {
    for (const [sec, tag] of [
      [35, "1"],
      [55, "2"],
      [80, "3"],
    ]) {
      setTimeout(() => captureScreen(tag), sec * 1000);
    }
  }
  // Demo çekiminde güncelleme bandı görüntüye girmesin.
  if (!DEMO) {
    updater.initUpdater(() => win);
    updater.checkForUpdatesSoon(() => win);
  }
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  // Açılış ekranı kapanıp ana pencere henüz açılmamışken çıkma.
  if (launching) return;
  if (process.platform !== "darwin") app.quit();
});