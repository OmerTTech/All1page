import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n";

const REFRESH_MENU_W = 540;

const isTypingTarget = (el) =>
  !!el &&
  (el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.isContentEditable === true);

function EyeIcon({ hidden }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {hidden ? (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      ) : (
        <>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

// Panel başlığı (URL / ▶ / ✕) aç-kapa simgesi: çerçeve + üstteki başlık
// şeridi. Gizliyken şerit kaybolur ve içerik yukarı taşınır (yukarı ok).
function PanelHeaderIcon({ hidden }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      {hidden ? (
        <>
          <path d="M3 8.5h18" opacity="0.28" />
          <path d="M9 17.5l3-3 3 3" />
        </>
      ) : (
        <path d="M3 8.5h18" />
      )}
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </svg>
  );
}

// Birleştirme simgesi: iki ayrı panelden çıkıp tek yönde birleşen yol.
// Eski "⇉" oku ne yaptığını anlatmıyordu; bu çatal-ok her boyutta
// "iki şey tek şeye birleşiyor" olarak okunuyor.
function MergeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 4.5 11 12l-7.5 7.5" />
      <path d="M11 12h7" />
      <path d="M15.5 9 19.5 12l-4 3" />
    </svg>
  );
}

export default function Toolbar({
  layout,
  setLayout,
  customDims,
  setDim,
  activeCount,
  panelCount,
  reloadAll,
  reloadOpenPanels,
  openClosedPanels,
  autoHide,
  setAutoHide,
  headersHidden,
  onToggleHeaders,
  toggleFullscreen,
  isFullscreen,
  lang,
  version,
  stack,
  setStack,
  swapMode,
  onToggleSwap,
  mergeMode,
  onToggleMerge,
  chromeMode,
  onOpenChromeLogin,
  onOpenSettings,
  fpsMode,
  onToggleFps,
  extensions = [],
  onOpenExtension,
}) {
  // ⟳ düğmesi artık doğrudan işlem yapmaz; 3 seçenekli küçük bir panel açar.
  // Panel toolbar'ın overflow-x-auto alanı tarafından kırpılmaması için fixed
  // konumlandırılır ve düğmenin ekran koordinatına göre yerleştirilir.
  const [refreshOpen, setRefreshOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ left: 0, top: 0 });
  const refreshRef = useRef(null);
  const handlersRef = useRef({ reloadOpenPanels, reloadAll, openClosedPanels });
  handlersRef.current = { reloadOpenPanels, reloadAll, openClosedPanels };

  useEffect(() => {
    if (!refreshOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setRefreshOpen(false);
        return;
      }
      if (isTypingTarget(e.target)) return;
      const run = {
        "1": handlersRef.current.reloadOpenPanels,
        "2": handlersRef.current.reloadAll,
        "3": handlersRef.current.openClosedPanels,
      }[e.key];
      if (!run) return;
      e.preventDefault();
      run();
      setRefreshOpen(false);
    };
    const onDown = (e) => {
      if (refreshRef.current && !refreshRef.current.contains(e.target)) {
        setRefreshOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [refreshOpen]);

  const toggleRefresh = (e) => {
    if (refreshOpen) {
      setRefreshOpen(false);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    setMenuPos({
      left: Math.min(
        Math.max(8, r.left + r.width / 2 - REFRESH_MENU_W / 2),
        Math.max(8, window.innerWidth - REFRESH_MENU_W - 8)
      ),
      top: r.bottom + 8,
    });
    setRefreshOpen(true);
  };

  const refreshOptions = [
    {
      key: "1",
      label: t(lang, "refreshOnly"),
      hint: t(lang, "refreshOnlyHint"),
      run: reloadOpenPanels,
    },
    {
      key: "2",
      label: t(lang, "refreshAndOpen"),
      hint: t(lang, "refreshAndOpenHint"),
      run: reloadAll,
    },
    {
      key: "3",
      label: t(lang, "openClosed"),
      hint: t(lang, "openClosedHint"),
      run: openClosedPanels,
    },
  ];

  return (
    <header
      data-toolbar
      className="flex flex-nowrap items-center gap-2 px-4 py-1.5 shrink-0 overflow-x-auto bg-[var(--c-toolbar)] border-b border-[var(--c-border-soft)]"
    >
      <div className="flex items-center gap-2 mr-1.5">
        <h1 className="text-[15px] font-bold whitespace-nowrap bg-gradient-to-r from-[#7ab3ff] to-[#b08cff] bg-clip-text text-transparent">
          {t(lang, "appName")}
        </h1>
        {version && (
          <span className="hidden md:inline text-[10px] font-medium text-[var(--c-text-mute)] select-none">
            v{version}
          </span>
        )}
              </div>

      <div
        className="flex border border-[var(--c-border)] rounded-xl overflow-hidden shadow-sm"
        role="group"
        aria-label={t(lang, "layout")}
      >
        {[
          { k: "row", label: "1×4" },
          { k: "grid", label: "2×2" },
          { k: "custom", label: "Custom" },
        ].map(({ k, label }) => (
          <button
            key={k}
            className={
              "seg-btn transition-colors" +
              (layout === k
                ? " bg-gradient-to-br from-[#2f6bff] to-[#7a4dff] text-white"
                : " bg-[var(--c-chip)] text-[var(--c-text-dim)] hover:bg-[var(--c-border-soft)] hover:text-[var(--c-text)]")
            }
            onClick={() => setLayout(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {layout === "custom" && (
        <div className="flex items-center gap-2 text-xs text-[var(--c-text-faint)]">
          <label className="flex items-center gap-1.5">
            {t(lang, "rows")}
            <input
              type="number"
              min="1"
              max="8"
              value={customDims.rows}
              onChange={(e) => setDim("rows", e.target.value)}
              className="w-[52px] bg-[var(--c-elev)] border border-[var(--c-border)] rounded-md px-1.5 py-0.5 text-[var(--c-text)] outline-none focus:border-[#4a7dfc]"
            />
          </label>
          <label className="flex items-center gap-1.5">
            {t(lang, "cols")}
            <input
              type="number"
              min="1"
              max="12"
              value={customDims.cols}
              onChange={(e) => setDim("cols", e.target.value)}
              className="w-[52px] bg-[var(--c-elev)] border border-[var(--c-border)] rounded-md px-1.5 py-0.5 text-[var(--c-text)] outline-none focus:border-[#4a7dfc]"
            />
          </label>
          <span className="text-[11px] text-[var(--c-text-mute)]">
            {activeCount}/{panelCount}
          </span>
        </div>
      )}

      {layout !== "row" && (
        <label
          className="flex items-center gap-1.5 text-xs text-[var(--c-text-faint)] cursor-pointer select-none whitespace-nowrap"
          title={t(lang, "stackModeHint")}
        >
          <button
            role="switch"
            aria-checked={stack}
            onClick={() => setStack((v) => !v)}
            className={`relative h-[18px] w-[34px] shrink-0 rounded-full transition-colors ${
              stack ? "bg-[#4a7dfc]" : "bg-[var(--c-border)]"
            }`}
          >
            <span
              className={`absolute top-[3px] h-[12px] w-[12px] rounded-full bg-white shadow transition-all ${
                stack ? "left-[19px]" : "left-[3px]"
              }`}
            ></span>
          </button>
          {t(lang, "stackMode")}
        </label>
      )}


      <div className="flex items-center gap-1.5">
        <div className="relative" ref={refreshRef}>
          <button
            className={
              "btn-icon" +
              (refreshOpen
                ? " border-[#7ab3ff] text-[#b9d4ff] bg-[#2f6bff]/15 ring-2 ring-[#2f6bff]/50"
                : "")
            }
            onClick={toggleRefresh}
            title={t(lang, "refreshMenuTitle")}
            aria-label={t(lang, "refreshMenuTitle")}
            aria-expanded={refreshOpen}
          >
            ⟳
          </button>
          {refreshOpen && (
            <div
              role="dialog"
              aria-label={t(lang, "refreshMenuTitle")}
              style={{ left: menuPos.left, top: menuPos.top, width: REFRESH_MENU_W }}
              className="fixed z-[300] rounded-xl border border-[var(--c-border)] bg-[var(--c-modal)] p-2.5 shadow-2xl backdrop-blur-sm"
            >
              <div className="mb-1.5 px-1 text-[10px] font-bold text-[var(--c-text-mute)]">
                {t(lang, "refreshMenuTitle")}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {refreshOptions.map((o) => (
                  <button
                    key={o.key}
                    onClick={() => {
                      o.run();
                      setRefreshOpen(false);
                    }}
                    className="flex flex-col items-start gap-1 rounded-lg border border-[var(--c-border)] bg-[var(--c-chip)] px-2.5 py-2 text-left cursor-pointer hover:border-[#4a7dfc] hover:bg-[#2f6bff]/10"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--c-text)]">
                      <span className="inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded bg-[#2f6bff] text-[10px] font-bold text-white">
                        {o.key}
                      </span>
                      {o.label}
                    </span>
                    <span className="text-[10px] leading-snug text-[var(--c-text-mute)]">
                      {o.hint}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-2 text-center text-[10px] text-[var(--c-text-faint)]">
                {t(lang, "refreshMenuKeys")}
              </div>
            </div>
          )}
        </div>
        <button
          className={
            "btn-icon" +
            (swapMode
              ? " border-[#4a7dfc] text-[#9ec1ff] bg-[#4a7dfc]/15 ring-2 ring-[#4a7dfc]/60"
              : "")
          }
          onClick={onToggleSwap}
          title={t(lang, "swapHint") + " (Ctrl+Shift+S)"}
        >
          ⇄
        </button>
        <button
          className={
            "btn-icon" +
            (mergeMode
              ? " border-[#7a4dff] text-[#cbb6ff] bg-[#7a4dff]/15 ring-2 ring-[#7a4dff]/60"
              : "")
          }
          onClick={onToggleMerge}
          title={t(lang, "mergeHint") + " (Ctrl+Shift+M)"}
          aria-label={t(lang, "mergeHint")}
          aria-pressed={mergeMode}
        >
          <MergeIcon />
        </button>
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        {/* Gizli eklenti düğmeleri: yalnız açık eklentiler için çizilir
            (bkz. app/src/extensions/registry.js). Varsayılan: hiçbiri. */}
        {extensions.map((ext) => (
          <button
            key={ext.id}
            className="btn-icon"
            onClick={() => onOpenExtension?.(ext.id)}
            title={t(lang, ext.titleKey)}
            aria-label={t(lang, ext.titleKey)}
          >
            {ext.icon}
          </button>
        ))}
        {chromeMode && (
          <button
            className="btn-icon"
            onClick={onOpenChromeLogin}
            title={t(lang, "addAccount")}
            aria-label={t(lang, "addAccount")}
          >
            <AccountIcon />
          </button>
        )}
        <button
          className={
            "btn-icon" +
            (headersHidden
              ? " border-[#7a4dff] text-[#cbb6ff] bg-[#7a4dff]/15 ring-2 ring-[#7a4dff]/60"
              : "")
          }
          onClick={onToggleHeaders}
          title={t(lang, headersHidden ? "headersShow" : "headersHide")}
          aria-label={t(lang, "headersHide")}
          aria-pressed={!!headersHidden}
        >
          <PanelHeaderIcon hidden={headersHidden} />
        </button>
        <button
          className={
            "btn-icon" +
            (autoHide
              ? " border-[#4a7dfc] text-[#9ec1ff] bg-[#4a7dfc]/15 ring-2 ring-[#4a7dfc]/60"
              : "")
          }
          onClick={() => setAutoHide((v) => !v)}
          title={t(lang, autoHide ? "autoHideOnHint" : "autoHideOffHint")}
          aria-label={t(lang, "autoHideOffHint")}
          aria-pressed={!!autoHide}
        >
          <EyeIcon hidden={autoHide} />
        </button>
        <button
          className="btn-icon"
          onClick={toggleFullscreen}
          title={isFullscreen ? t(lang, "exitFullscreen") : t(lang, "fullscreen")}
        >
          {isFullscreen ? "⤢" : "⛶"}
        </button>
        <button
          className={
            "btn-icon" +
            (fpsMode
              ? " border-[#ffb27a] text-[#ffd7a8] bg-[#ffb27a]/15 ring-2 ring-[#ffb27a]/50"
              : "")
          }
          onClick={onToggleFps}
          title={t(lang, fpsMode ? "fpsModeOn" : "fpsModeOff")}
          aria-pressed={fpsMode}
          aria-label={t(lang, fpsMode ? "fpsModeOn" : "fpsModeOff")}
        >
          ⚡
        </button>
        <button className="btn-icon" onClick={onOpenSettings} title={t(lang, "settingsTitle")}>
          ⚙️
        </button>
      </div>
    </header>
  );
}