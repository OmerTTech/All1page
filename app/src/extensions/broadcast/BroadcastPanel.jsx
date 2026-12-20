import { useEffect, useState } from "react";
import { t } from "../../i18n";

const STORAGE_TEXT = "all1page-ext-broadcast-text-v1";

// Eklenti açılır penceresi. onProgress üst şeritteki "3/14 yapıştırılıyor"
// göstergesini besler; pencere iş sırasında kapanır ki paneller görünsün.
export default function BroadcastPanel({ open, onClose, lang, panelIds, onProgress }) {
  const [text, setText] = useState(() => localStorage.getItem(STORAGE_TEXT) || "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_TEXT, text);
  }, [text]);

  useEffect(() => {
    const off = window.grid?.onBroadcastProgress?.((p) => onProgress?.(p));
    return () => {
      if (off) off();
    };
  }, [onProgress]);

  if (!open) return null;

  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setResult("");
    onClose();
    try {
      const res = await window.grid?.broadcast?.({ ids: panelIds, text });
      setResult(res ? res.done + "/" + res.total : "");
    } finally {
      setBusy(false);
      onProgress?.(null);
    }
  };

  const enterAll = async () => {
    const res = await window.grid?.submitAll?.();
    setResult(res ? res.done + "/" + res.total + " ↵" : "");
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/50" onMouseDown={onClose}>
      <div
        className="w-[560px] max-w-[92vw] rounded-2xl border border-[var(--c-border)] bg-[var(--c-modal)] p-5 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--c-text)]">{t(lang, "broadcastTitle")}</h2>
          <button className="cursor-pointer text-[var(--c-text-mute)] hover:text-[var(--c-text)]" onClick={onClose}>
            ✕
          </button>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          placeholder={t(lang, "broadcastPlaceholder")}
          className="w-full resize-y rounded-lg border border-[var(--c-border)] bg-[var(--c-elev)] px-3 py-2 text-xs text-[var(--c-text)] outline-none focus:border-[#4a7dfc]"
        />
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[11px] text-[var(--c-text-mute)]">
            {panelIds.length} panel {result ? "· " + result : ""}
          </span>
          <button className="btn-icon ml-auto px-3" onClick={enterAll} disabled={busy}>
            {t(lang, "broadcastEnter")}
          </button>
          <button
            className="rounded-lg bg-gradient-to-br from-[#2f6bff] to-[#7a4dff] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            onClick={send}
            disabled={busy || !text.trim()}
          >
            {t(lang, "broadcastSend")}
          </button>
        </div>
      </div>
    </div>
  );
}
