"use strict";

// Gizli "broadcast" eklentisinin ana süreç tarafı. Renderer'daki
// app/src/extensions/broadcast eklentisi açık değilse bu kanallar hiç
// çağrılmaz. Genel amaçlıdır: sayfadaki görünür ilk metin kutusunu
// (textarea / contenteditable) bulur ve metni gerçek klavye girişi gibi yazar.

const focusScript = (select) => `(() => {
  const SELECT = ${select ? "true" : "false"};
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const list = [
    ...document.querySelectorAll('textarea:not([readonly]):not([disabled])'),
    ...document.querySelectorAll('[contenteditable="true"]'),
    ...document.querySelectorAll('input[type="text"], input[type="search"], input:not([type])'),
  ].filter(visible);
  const el = list[0];
  if (!el) return false;
  el.focus();
  if (!SELECT) return true;
  if (el.isContentEditable) {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  } else if (typeof el.select === "function") {
    el.select();
  }
  return true;
})()`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function register(ipcMain, ctx) {
  ipcMain.handle("grid:broadcast", async (event, payload) => {
    const text = String((payload && payload.text) || "");
    const ids = (Array.isArray(payload && payload.ids) ? payload.ids : []).map(Number);
    const total = ids.length;
    let done = 0;
    const report = () => {
      if (!event.sender.isDestroyed()) event.sender.send("grid:broadcast-progress", { done, total });
    };
    report();
    for (const id of ids) {
      const wc = ctx.webContentsFor(id);
      if (!wc || wc.isDestroyed()) continue;
      try {
        const ok = await wc.executeJavaScript(focusScript(true), true);
        if (ok) {
          wc.insertText(text);
          done++;
        }
      } catch {
        /* sayfa hazır değil: atla */
      }
      report();
      await sleep(120);
    }
    return { ok: done === total, done, total };
  });

  ipcMain.handle("grid:submit-all", async () => {
    const list = ctx.allWebContents();
    let done = 0;
    for (const wc of list) {
      if (!wc || wc.isDestroyed()) continue;
      try {
        const ok = await wc.executeJavaScript(focusScript(false), true);
        if (!ok) continue;
        wc.sendInputEvent({ type: "keyDown", keyCode: "Enter" });
        wc.sendInputEvent({ type: "char", keyCode: "\r" });
        wc.sendInputEvent({ type: "keyUp", keyCode: "Enter" });
        done++;
      } catch {
        /* yoksay */
      }
    }
    return { ok: done === list.length, done, total: list.length };
  });
}

module.exports = { register };
