import { useCallback, useEffect, useRef, useState } from "react";
import { useGridPanels } from "./hooks/useGridPanels";
import { useElectronBridge } from "./hooks/useElectronBridge";
import { useUpdateChecker } from "./hooks/useUpdateChecker";
import Toolbar from "./components/Toolbar/Toolbar";
import Panel, { EmptyCell } from "./components/Panel/Panel";
import UpdateBanner from "./components/UpdateBanner/UpdateBanner";
import Settings from "./components/Settings/Settings";
import { cellKey } from "./utils/helpers";
import { enabledExtensions } from "./extensions/registry";
import { t } from "./i18n";

export default function App() {
  const {
    urls,
    layout,
    setLayout,
    customDims,
    cells,
    autoHide,
    setAutoHide,
    headersHidden,
    setHeadersHidden,
    remeasure,
    barVisible,
    setBarVisible,
    gridRef,
    slotRefs,
    gridStyle,
    gap,
    setGap,
    lang,
    setLang,
    startFullscreen,
    setStartFullscreen,
    rememberSession,
    setRememberSession,
    theme,
    setTheme,
    stack,
    setStack,
    defaultUrl,
    setDefaultUrl,
    go,
    openPanel,
    closePanel,
    swapCells,
    spans,
    coveredBy,
    mergeCells,
    unmergeCells,
    applyLaunch,
    reloadAll,
    reloadOpenPanels,
    openClosedPanels,
    toggleFullscreen,
    setDim,
    updateUrl,
    rows,
    cols,
    activeCount,
    panelCount,
    visualOrder,
    fpsMode,
    setFpsMode,
  } = useGridPanels();

  const [swapMode, setSwapMode] = useState(false);
  const [swapSel, setSwapSel] = useState(null);
  // Birleştirme modu: birden çok hücre seçilir, Enter/Ctrl+M ile tek alana
  // birleştirilir. Onaydan sonra mod açık kalır, seçim sıfırlanır; böylece
  // art arda birleştirme için tekrar düğmeye basmak gerekmez.
  const [mergeMode, setMergeMode] = useState(false);
  const [mergeSel, setMergeSel] = useState([]);
  const mergeSelRef = useRef([]);
  mergeSelRef.current = mergeSel;

  // Gizli eklentiler (bkz. extensions/registry.js). Kapalıyken boş liste döner
  // ve arayüzde hiçbir düğme/şerit görünmez.
  const [extensions, setExtensions] = useState(() => enabledExtensions());
  const [extOpen, setExtOpen] = useState(null);
  const [extProgress, setExtProgress] = useState(null);
  useEffect(() => {
    window.grid?.getExtensionFlags?.().then((ids) => {
      if (Array.isArray(ids) && ids.length) setExtensions(enabledExtensions(ids));
    });
  }, []);
  const onExtProgress = useCallback((p) => setExtProgress(p), []);

  // Açılış ekranında seçilen düzen (satır × sütun, site, hazır çalışma alanı)
  // bir kez uygulanır. Ana süreç config'i yalnız istendiğinde verir.
  const appliedLaunchRef = useRef(false);
  useEffect(() => {
    if (appliedLaunchRef.current) return;
    appliedLaunchRef.current = true;
    window.grid?.getLaunchConfig?.().then((cfg) => {
      if (!cfg) return;
      applyLaunch(cfg);
      if (cfg.fullscreen) setTimeout(() => window.grid?.setFullscreen?.(true), 600);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!swapMode) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSwapMode(false);
        setSwapSel(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [swapMode]);

  // Panel başlıkları (URL / ▶ / ✕) gizlenebilir; swap ve merge modlarında
  // seçim/numaralar görünsün diye geçici olarak geri gelir.
  const hideHeaders = headersHidden && !swapMode && !mergeMode;

  // Başlık ya da üst şerit değişince hücrenin iç alanı değişir; grid'in dış
  // boyutu aynı kalabildiği için ölçümü elle çalıştır.
  const stripsKey = (extProgress ? "p" : "") + (mergeMode ? "m" : "");
  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(remeasure));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hideHeaders, stripsKey]);

  const toggleSwap = () => {
    setSwapMode((v) => {
      if (v) setSwapSel(null);
      return !v;
    });
    setMergeMode(false);
    setMergeSel([]);
  };

  const toggleMerge = () => {
    setMergeMode((v) => {
      if (v) setMergeSel([]);
      return !v;
    });
    setSwapMode(false);
    setSwapSel(null);
  };

  // Klavye kısayolları: Ctrl+Shift+S swap, Ctrl+Shift+M merge. Odak bir
  // panelin içindeyken tuş renderer'a gelmez; ana süreç yakalayıp
  // "grid:shortcut" ile iletir.
  const toggleSwapRef = useRef(null);
  const toggleMergeRef = useRef(null);
  toggleSwapRef.current = toggleSwap;
  toggleMergeRef.current = toggleMerge;

  useEffect(() => {
    const run = (action) => {
      if (action === "swap") toggleSwapRef.current?.();
      else if (action === "merge") toggleMergeRef.current?.();
    };
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || !e.shiftKey) return;
      const k = String(e.key || "").toLowerCase();
      if (k !== "s" && k !== "m") return;
      e.preventDefault();
      run(k === "s" ? "swap" : "merge");
    };
    window.addEventListener("keydown", onKey);
    const off = window.grid?.onShortcut?.((p) => run(p && p.action));
    return () => {
      window.removeEventListener("keydown", onKey);
      if (off) off();
    };
  }, []);

  // Ctrl+W: odaktaki paneli kapatır. Birleşik alanın altında kalan bir panel
  // hedeflenirse görünen (alanın sahibi) panel kapatılır.
  const closeReqRef = useRef(null);
  closeReqRef.current = { cells, coveredBy, closePanel };
  useEffect(() => {
    const off = window.grid?.onClosePanel?.((p) => {
      const id = Number(p && p.id);
      if (!Number.isFinite(id)) return;
      const cur = closeReqRef.current || {};
      const cellsNow = cur.cells || {};
      const cell = Object.keys(cellsNow).find((k) => cellsNow[k] === id);
      if (cell == null) return;
      const anchor = (cur.coveredBy || {})[cell];
      const targetId = anchor != null ? cellsNow[anchor] : id;
      if (targetId != null) cur.closePanel?.(targetId);
    });
    return () => {
      if (off) off();
    };
  }, []);

  const handleMergeClick = (key) => {
    if (!mergeMode) return;
    setMergeSel((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  // Tek seçim birleşik bir alansa çözer (split); iki ve daha fazla seçim
  // sınırlayıcı dikdörtgene genişletilerek birleştirilir (merge).
  const applyMerge = () => {
    const sel = mergeSelRef.current;
    if (!sel.length) return;
    if (sel.length === 1) {
      if (unmergeCells(sel[0])) setMergeSel([]);
      return;
    }
    const res = mergeCells(sel);
    if (!res || !res.ok) return;
    setMergeSel([]);
  };
  const applyMergeRef = useRef(null);
  applyMergeRef.current = applyMerge;

  useEffect(() => {
    if (!mergeMode) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMergeMode(false);
        setMergeSel([]);
        return;
      }
      const el = e.target;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "Enter" || ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "m")) {
        e.preventDefault();
        applyMergeRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mergeMode]);

  const openChromeLogin = () => {
    window.grid?.openChromeLogin?.().then((res) => {
      if (res && !res.ok) console.warn("open-chrome-login:", res.reason);
    });
  };

  const handleCellClick = (key) => {
    if (!swapMode) return;
    if (swapSel === null) {
      setSwapSel(key);
      return;
    }
    if (swapSel === key) {
      setSwapSel(null);
      return;
    }
    swapCells(swapSel, key);
    setSwapSel(null);
  };

  // Eklenti iş görürken (ör. 0/14 yapıştırılıyor) çubuk gizlenmesin.
  const { isFullscreen } = useElectronBridge(autoHide && !extProgress, setBarVisible);
  const { update, installUpdate, dismiss } = useUpdateChecker();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [version, setVersion] = useState("");
  const [chromeMode, setChromeMode] = useState(false);

  useEffect(() => {
    let mounted = true;
    window.grid?.getVersion?.().then((v) => {
      if (mounted) setVersion(v || "");
    });
    window.grid?.getChromeMode?.().then((v) => {
      if (mounted) setChromeMode(!!v);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // FPS modu ana süreçteki panel açılış/arka plan ayarlarını da değiştirir.
  useEffect(() => {
    document.documentElement.dataset.fpsMode = fpsMode ? "ultra" : "off";
    window.grid?.setFpsMode?.(fpsMode);
  }, [fpsMode]);

  // Ayarlar/eklenti penceresi açıkken native paneller onu örtmesin diye gizlenir.
  useEffect(() => {
    window.grid?.setSettingsOverlay?.(settingsOpen || !!extOpen);
  }, [settingsOpen, extOpen]);

  useEffect(() => {
    // "Tam Ekranla Başla" yalnız açılışta bir kez uygulanır.
    if (!startFullscreen) return;
    const tm = setTimeout(() => {
      if (!isFullscreen) window.grid?.fullscreen();
    }, 500);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wrapperClass = "h-full flex flex-col" + (autoHide && !barVisible ? " bar-hidden" : "");
  const gridClass = "flex-1 grid min-h-0 min-w-0 " + (stack && layout !== "row" ? "stacked-scroll " : "");
  const gridStyleFinal = { ...gridStyle, gap: gap + "px", padding: gap + "px" };

  const cellsGrid = [];
  const selectMode = swapMode || mergeMode;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = cellKey(r, c);
      // Birleşik alanın altında kalan hücreler çizilmez; alanın sahibi panel
      // birden çok satır/sütun kaplar. Kapsanan paneller cells'te korunur.
      if (coveredBy[key]) continue;
      const id = cells[key];
      const sp = spans[key];
      const cellStyle = sp
        ? { gridColumn: c + 1 + " / span " + sp.cs, gridRow: r + 1 + " / span " + sp.rs }
        : { gridColumn: c + 1, gridRow: r + 1 };
      const mergeIndex = mergeSel.indexOf(key);
      const commonSwap = {
        swapActive: selectMode,
        selected: swapMode ? swapSel === key : mergeIndex >= 0,
        badge: mergeMode ? mergeIndex + 1 : 1,
        onSwapClick: () => (swapMode ? handleCellClick(key) : handleMergeClick(key)),
      };
      if (id == null) {
        cellsGrid.push(
          <EmptyCell
            key={key}
            style={cellStyle}
            onOpen={(url) => openPanel(r, c, url)}
            defaultUrl={defaultUrl}
            lang={lang}
            {...commonSwap}
          />
        );
      } else {
        cellsGrid.push(
          <Panel
            key={key}
            id={id}
            style={cellStyle}
            url={urls[id] ?? defaultUrl}
            defaultUrl={defaultUrl}
            onNavigate={go}
            onChangeUrl={updateUrl}
            onClose={closePanel}
            slotRefs={slotRefs}
            lang={lang}
            hideHeader={hideHeaders}
            {...commonSwap}
          />
        );
      }
    }
  }

  return (
    <div className={wrapperClass}>
      <Toolbar
        layout={layout}
        setLayout={setLayout}
        customDims={customDims}
        setDim={setDim}
        activeCount={activeCount}
        panelCount={panelCount}
        reloadAll={reloadAll}
        reloadOpenPanels={reloadOpenPanels}
        openClosedPanels={openClosedPanels}
        autoHide={autoHide}
        setAutoHide={setAutoHide}
        headersHidden={headersHidden}
        onToggleHeaders={() => setHeadersHidden((v) => !v)}
        toggleFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
        lang={lang}
        version={version}
        stack={stack}
        setStack={setStack}
        swapMode={swapMode}
        onToggleSwap={toggleSwap}
        mergeMode={mergeMode}
        onToggleMerge={toggleMerge}
        chromeMode={chromeMode}
        onOpenChromeLogin={openChromeLogin}
        onOpenSettings={() => setSettingsOpen(true)}
        fpsMode={fpsMode}
        onToggleFps={() => setFpsMode((v) => !v)}
        extensions={extensions}
        onOpenExtension={(id) => setExtOpen(id)}
      />

      {/* Eklenti ilerleme şeridi (ör. "3/14 yapıştırılıyor"). Yalnız bir
          eklenti çalışırken görünür; paneller native katmanda çizildiği için
          şerit grid'in DIŞINDA durur. */}
      {extProgress ? (
        <div
          role="status"
          className="flex shrink-0 items-center gap-3 border-b border-[#2f6bff]/30 bg-[var(--c-elev)] px-4 py-1 text-[12px] text-[var(--c-text)]"
        >
          <span className="font-semibold whitespace-nowrap">
            {extProgress.done}/{extProgress.total} {t(lang, "broadcastProgress")}…
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--c-border)]">
            <div
              className="h-full bg-gradient-to-r from-[#2f6bff] to-[#7a4dff]"
              style={{ width: (100 * extProgress.done) / Math.max(1, extProgress.total) + "%" }}
            />
          </div>
        </div>
      ) : null}

      {mergeMode ? (
        <div className="shrink-0 border-b border-[#7a4dff]/30 bg-[#7a4dff]/10 px-4 py-1 text-[11px] text-[var(--c-text-dim)]">
          {t(lang, "mergeSelectHint")}
        </div>
      ) : null}

      <main className={gridClass} ref={gridRef} style={gridStyleFinal}>
        {cellsGrid}
      </main>

      <UpdateBanner update={update} onInstall={installUpdate} onDismiss={dismiss} lang={lang} />

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        setLang={setLang}
        gap={gap}
        setGap={setGap}
        startFullscreen={startFullscreen}
        setStartFullscreen={setStartFullscreen}
        rememberSession={rememberSession}
        setRememberSession={setRememberSession}
        theme={theme}
        setTheme={setTheme}
        defaultUrl={defaultUrl}
        setDefaultUrl={setDefaultUrl}
      />

      {extensions.map((ext) => {
        const ExtPanel = ext.Panel;
        return (
          <ExtPanel
            key={ext.id}
            open={extOpen === ext.id}
            onClose={() => setExtOpen(null)}
            lang={lang}
            panelIds={visualOrder}
            onProgress={onExtProgress}
          />
        );
      })}
    </div>
  );
}
