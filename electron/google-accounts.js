"use strict";

// Kopya Chrome profilinde oturumu açık olan GOOGLE HESAPLARINI algılar.
// accounts.google.com/AccountChooser sayfasını headless Chrome'da açıp
// hesap kutularının data-email alanını okur. Böylece kullanıcı e-postaları
// elle yazmak zorunda kalmaz — tıpkı eski sürümlerdeki "Hesap ekle" ekranı
// gibi kendi Google hesapları listede görünür.

const http = require("http");
const { spawn } = require("child_process");
const chromeProfile = require("./chrome-import");

const CDP_PORT = 9336;
const TTL_MS = 10 * 60 * 1000; // 10 dakika: her panel açılışında Chrome başlatma

let cache = { at: 0, accounts: [] };
let inFlight = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => {
          try {
            resolve(JSON.parse(d));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on("error", reject);
  });
}

function chromeExe() {
  if (process.platform === "win32") {
    const cands = [
      process.env.ProgramFiles && require("path").join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe"),
      process.env["ProgramFiles(x86)"] &&
        require("path").join(process.env["ProgramFiles(x86)"], "Google", "Chrome", "Application", "chrome.exe"),
    ];
    return cands.find((c) => c && require("fs").existsSync(c)) || null;
  }
  if (process.platform === "darwin") return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  return "/usr/bin/google-chrome";
}

const SCRAPE = `(() => {
  const out = [];
  const seen = new Set();
  const nodes = Array.from(document.querySelectorAll('[data-email], [data-identifier]'));
  for (const e of nodes) {
    const mail = String(e.getAttribute('data-email') || e.getAttribute('data-identifier') || '').trim();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(mail) || seen.has(mail.toLowerCase())) continue;
    seen.add(mail.toLowerCase());
    const li = e.closest('li');
    const full = String((li && li.innerText) || e.innerText || '').replace(/\\s+/g, ' ').trim();
    out.push({ email: mail, name: full.replace(mail, '').trim() || mail.split('@')[0] });
  }
  return JSON.stringify({ url: location.href, accounts: out });
})()`;

async function scan() {
  const exe = chromeExe();
  if (!exe) return [];
  const dir = chromeProfile.destDir();
  const child = spawn(
    exe,
    [
      "--headless=new",
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${dir}`,
      "--profile-directory=Default",
      "--disable-features=AppBoundEncryption",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "https://accounts.google.com/AccountChooser",
    ],
    { stdio: "ignore", detached: true }
  );

  let ws = null;
  try {
    let page = null;
    const deadline = Date.now() + 14000;
    while (Date.now() < deadline) {
      try {
        const list = await httpGet(`http://127.0.0.1:${CDP_PORT}/json/list`);
        page =
          list.find((t) => t.type === "page" && /accounts\.google/.test(t.url || "")) ||
          list.find((t) => t.type === "page");
        if (page) break;
      } catch {
        /* Chrome henüz açılmadı */
      }
      await sleep(400);
    }
    if (!page) return [];

    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });

    let id = 0;
    const call = (method, params) =>
      new Promise((resolve) => {
        const n = ++id;
        const handler = (event) => {
          const msg = JSON.parse(event.data);
          if (msg.id === n) {
            ws.removeEventListener("message", handler);
            resolve(msg.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: n, method, params }));
      });

    // Google hesap kutularının JS ile çizilmesi için bekle.
    let found = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      await sleep(700);
      const r = await call("Runtime.evaluate", { expression: SCRAPE, returnByValue: true });
      try {
        const parsed = JSON.parse((r && r.result && r.result.value) || "{}");
        found = Array.isArray(parsed.accounts) ? parsed.accounts : [];
      } catch {
        found = [];
      }
      if (found.length) break;
    }
    return found;
  } catch (e) {
    console.warn("[google-accounts] algılama başarısız:", String((e && e.message) || e));
    return [];
  } finally {
    try {
      ws && ws.close();
    } catch {
      /* yoksay */
    }
    try {
      child.kill();
    } catch {
      /* yoksay */
    }
  }
}

/** Google hesaplarını döndürür (10 dk önbellek). force=true yeniden tarar. */
async function discover(force) {
  if (!force && Date.now() - cache.at < TTL_MS && cache.accounts.length) return cache.accounts;
  if (inFlight) return inFlight;
  inFlight = scan()
    .then((accounts) => {
      cache = { at: Date.now(), accounts };
      if (accounts.length) {
        console.log(`[google-accounts] ${accounts.length} Google hesabı algılandı:`, accounts.map((a) => a.email).join(", "));
      }
      return accounts;
    })
    .catch(() => cache.accounts)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

function cached() {
  return cache.accounts;
}

module.exports = { discover, cached, CDP_PORT };
