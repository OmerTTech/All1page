"use strict";

// Açılış ekranı (launcher)
// ------------------------
// Ana pencere açılmadan önce küçük bir pencere gösterir: pencere sayısı
// (ya da Custom satır × sütun), site, oturum/hesap modu, hazır çalışma
// alanları ve birkaç görünüm anahtarı. "Uygulamayı aç" ile seçimler
// döndürülür; ana pencere bunları bir kez uygular.
//
// Tercihler: %APPDATA%\All1page\launcher.json (aynı klasördeki başka dosyalara
// dokunmamak için ayrı dosya).

const { BrowserWindow, ipcMain, app } = require("electron");
const fs = require("fs");
const path = require("path");
const chromeProfile = require("./chrome-import");
const { WORKSPACES } = require("./workspaces");

const DEFAULTS = {
  showLauncher: true,
  count: 4,
  custom: false,
  rows: 2,
  cols: 3,
  url: "https://gemini.google.com/app",
  workspace: "",
  sessionMode: "isolated",
  fpsMode: false,
  fullscreen: false,
  headersHidden: false,
  autoHide: false,
  stack: false,
};

function file() {
  return path.join(app.getPath("appData"), "All1page", "launcher.json");
}

function read() {
  const out = { ...DEFAULTS };
  try {
    const raw = JSON.parse(fs.readFileSync(file(), "utf8"));
    for (const k of Object.keys(DEFAULTS)) {
      if (typeof raw[k] === typeof DEFAULTS[k]) out[k] = raw[k];
    }
  } catch {
    /* ilk açılış */
  }
  out.sessionMode = chromeProfile.isEnabled() ? "chrome" : "isolated";
  return out;
}

function write(next) {
  try {
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    fs.writeFileSync(file(), JSON.stringify({ ...read(), ...next }, null, 2), "utf8");
  } catch {
    /* yazılamadıysa oturumluk kalır */
  }
}

function setShowLauncher(on) {
  write({ showLauncher: !!on });
}

let handlersReady = false;
let current = null;

function registerHandlers(ctx) {
  if (handlersReady) return;
  handlersReady = true;
  ipcMain.handle("launcher:init", () => ({
    prefs: read(),
    workspaces: WORKSPACES,
    version: app.getVersion(),
    lang: ctx.lang ? ctx.lang() : "",
  }));
  ipcMain.handle("launcher:accounts", async (_e, force) => {
    try {
      const ga = require("./google-accounts");
      return { ok: true, accounts: await ga.discover(!!force) };
    } catch (e) {
      return { ok: false, accounts: [], error: String((e && e.message) || e) };
    }
  });
  ipcMain.handle("launcher:add-account", () => {
    try {
      const chromeLogin = require("./chrome-login");
      const res = chromeLogin.openLoginChrome(null, { keepChild: true });
      return { ok: !!res.ok, reason: res.reason || null };
    } catch (e) {
      return { ok: false, reason: String((e && e.message) || e) };
    }
  });
  ipcMain.handle("launcher:open", (_e, cfg) => {
    if (!current) return { ok: false };
    const done = current.resolve;
    const w = current.win;
    current = null;
    done(normalize(cfg));
    if (w && !w.isDestroyed()) w.close();
    return { ok: true };
  });
}

const clampInt = (v, lo, hi, d) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

// Pencere sayısından satır × sütun: 4'e kadar tek satır (1×N), sonrası
// kareye yakın bir ızgara.
function dimsForCount(n) {
  if (n <= 4) return { rows: 1, cols: n };
  const cols = Math.min(12, Math.ceil(Math.sqrt(n)));
  return { rows: Math.min(8, Math.ceil(n / cols)), cols };
}

function normalize(cfg) {
  const c = cfg || {};
  const out = {
    url: String(c.url || DEFAULTS.url).trim(),
    fpsMode: !!c.fpsMode,
    fullscreen: !!c.fullscreen,
    headersHidden: !!c.headersHidden,
    autoHide: !!c.autoHide,
    stack: !!c.stack,
    sessionMode: c.sessionMode === "chrome" ? "chrome" : "isolated",
  };
  const ws = WORKSPACES.find((w) => w.id === c.workspace);
  if (ws) {
    Object.assign(out, { rows: ws.rows, cols: ws.cols, panels: ws.panels, workspace: ws.id });
  } else if (c.custom) {
    out.rows = clampInt(c.rows, 1, 8, 2);
    out.cols = clampInt(c.cols, 1, 12, 3);
    out.count = out.rows * out.cols;
  } else {
    out.count = clampInt(c.count, 1, 96, 4);
    Object.assign(out, dimsForCount(out.count));
  }
  write({
    showLauncher: c.showLauncher !== false,
    count: clampInt(c.count, 1, 96, 4),
    custom: !!c.custom,
    rows: clampInt(c.rows, 1, 8, 2),
    cols: clampInt(c.cols, 1, 12, 3),
    url: out.url,
    workspace: ws ? ws.id : "",
    sessionMode: out.sessionMode,
    fpsMode: out.fpsMode,
    fullscreen: out.fullscreen,
    headersHidden: out.headersHidden,
    autoHide: out.autoHide,
    stack: out.stack,
  });
  chromeProfile.setEnabled(out.sessionMode === "chrome");
  return out;
}

/**
 * Açılış ekranını gösterir. Kullanıcı "Uygulamayı aç"a basınca config ile,
 * pencereyi kapatırsa null ile çözülür.
 */
function show(ctx = {}) {
  registerHandlers(ctx);
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      width: 760,
      height: 820,
      minWidth: 640,
      minHeight: 560,
      title: "All1page",
      backgroundColor: "#0d1117",
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, "launcher-preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    current = { win, resolve };
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.once("ready-to-show", () => win.show());
    win.on("closed", () => {
      if (current && current.win === win) {
        current = null;
        resolve(null);
      }
    });
    win.loadFile(path.join(__dirname, "launcher.html"));
  });
}

module.exports = { show, read, setShowLauncher, normalize };
