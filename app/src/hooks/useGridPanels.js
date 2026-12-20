import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_URL,
  STORAGE_LAYOUT,
  STORAGE_DIMS,
  STORAGE_AUTOHIDE,
  STORAGE_LANG,
  STORAGE_LANG_MANUAL,
  STORAGE_GAP,
  STORAGE_START_FULLSCREEN,
  STORAGE_REMEMBER,
  STORAGE_THEME,
  STORAGE_PANELS,
  STORAGE_STACK,
  STORAGE_DEFAULT_URL,
  STORAGE_FPS_MODE,
  STORAGE_MERGE,
  STORAGE_HEADERS_HIDDEN,
  loadJson,
  normalizeUrl,
  clampDim,
  panelCountFor,
  rowsColsFor,
  cellKey,
  reflowCells,
  initialCellsFor,
  planEnsurePanels,
  parseSavedPanels,
} from "../utils/helpers";

function guessSystemLang() {
  const n = (navigator.language || "").toLowerCase();
  if (n.startsWith("az")) return "az";
  if (n.startsWith("tr")) return "tr";
  if (n.startsWith("en")) return "en";
  return null;
}

function initLang() {
  const saved = loadJson(STORAGE_LANG, null);
  if (["tr", "en", "az"].includes(saved)) return saved;
  return guessSystemLang() || "tr";
}

export function useGridPanels() {
  const savedState = parseSavedPanels();

  const [layout, setLayout] = useState(() => {
    const l = loadJson(STORAGE_LAYOUT, "row");
    return ["grid", "row", "custom"].includes(l) ? l : "row";
  });

  const [customDims, setCustomDims] = useState(() => {
    const d = loadJson(STORAGE_DIMS, { rows: 1, cols: 3 });
    return { rows: clampDim(d && d.rows, 8), cols: clampDim(d && d.cols, 12) };
  });

  const [rememberSession, setRememberSession] = useState(
    () => loadJson(STORAGE_REMEMBER, true) !== false
  );

  // Hücre→panel eşlemesi: "row:col" → panel id. Boş hücrede kayıt yok.
  const [cells, setCells] = useState(() => {
    if (rememberSession && savedState) return savedState.cells;
    return initialCellsFor(layout, customDims);
  });
  const [urlsById, setUrlsById] = useState(() =>
    rememberSession && savedState ? savedState.urls : {}
  );
  const [titlesById, setTitlesById] = useState({});

  // Birleştirme (merge): "r:c" (alanın sol-üst hücresi) → { rs, cs }.
  // Kapsanan hücrelerdeki panel kayıtları cells'te korunur; yalnız render edilmez,
  // böylece birleşimi çözünce paneller eski yerlerine döner.
  const [spans, setSpans] = useState(() => {
    const raw = loadJson(STORAGE_MERGE, null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const rc = rowsColsFor(
      loadJson(STORAGE_LAYOUT, "row"),
      loadJson(STORAGE_DIMS, { rows: 1, cols: 3 })
    );
    const out = {};
    for (const [k, sp] of Object.entries(raw)) {
      const [r0, c0] = String(k).split(":").map(Number);
      if (!Number.isFinite(r0) || !Number.isFinite(c0)) continue;
      if (r0 < 0 || c0 < 0 || r0 >= rc.rows || c0 >= rc.cols) continue;
      const rs = Math.min(Math.max(1, Number(sp && sp.rs) || 1), rc.rows - r0);
      const cs = Math.min(Math.max(1, Number(sp && sp.cs) || 1), rc.cols - c0);
      if (rs * cs < 2) continue;
      out[cellKey(r0, c0)] = { rs, cs };
    }
    return out;
  });

  // Panel başlıkları (URL / ▶ / ✕) gizlenebilir: sitelere daha çok alan kalır.
  // Ayar kalıcıdır; swap/merge modlarında geçici olarak geri gösterilir.
  const [headersHidden, setHeadersHidden] = useState(
    () => loadJson(STORAGE_HEADERS_HIDDEN, false) === true
  );

  const [autoHide, setAutoHide] = useState(
    () => loadJson(STORAGE_AUTOHIDE, false) === true
  );
  const [barVisible, setBarVisible] = useState(true);

  const [lang, setLang] = useState(initLang);
  const langManualRef = useRef(localStorage.getItem(STORAGE_LANG_MANUAL) === "true");

  useEffect(() => {
    // Kullanıcı ayarlardan elle dil seçmemişse, kurulumda seçilen dili (registry) uygula
    if (langManualRef.current) return;
    let mounted = true;
    window.grid?.getInstallerLang?.().then((l) => {
      if (mounted && ["tr", "en", "az"].includes(l) && l !== lang) setLang(l);
    });
    return () => {
      mounted = false;
    };
  }, [lang]);

  // Ayarlar ekranının kullandığı seçici: elle seçim yapınca kurulum dili bir daha geçersiz kalır
  const setLangManual = (l) => {
    langManualRef.current = true;
    localStorage.setItem(STORAGE_LANG_MANUAL, "true");
    setLang(l);
  };

  const [gap, setGap] = useState(() => {
    const g = loadJson(STORAGE_GAP, 6);
    return Number.isFinite(g) ? Math.max(2, Math.min(20, g)) : 6;
  });

  const [startFullscreen, setStartFullscreen] = useState(
    () => loadJson(STORAGE_START_FULLSCREEN, false) === true
  );

  const [theme, setTheme] = useState(() => {
    const t = loadJson(STORAGE_THEME, "dark");
    return ["dark", "light"].includes(t) ? t : "dark";
  });

  // Boş hücreler / "Hepsini Yenile" için varsayılan açılış URL'si; başlangıçta her zaman gemini
  const [defaultUrl, setDefaultUrl] = useState(() => {
    const v = loadJson(STORAGE_DEFAULT_URL, null);
    return typeof v === "string" && v.trim() ? v.trim() : DEFAULT_URL;
  });

  const [stack, setStack] = useState(
    () => loadJson(STORAGE_STACK, false) === true
  );

  // Ultra FPS modu: ana süreçteki IPC'ye iletilir; paneller kademeli açılır,
  // arka plan işleri/animasyonlar kısılır. Ayar kalıcıdır.
  const [fpsMode, setFpsMode] = useState(
    () => loadJson(STORAGE_FPS_MODE, false) === true
  );

  const gridRef = useRef(null);
  const slotRefs = useRef({});
  const cellsRef = useRef(cells);
  useEffect(() => {
    cellsRef.current = cells;
  }, [cells]);

  // Ölçüm her render'da güncellenir; mount edilen listener'lar en güncel ölçümü çalıştırır.
  const measureRef = useRef(() => {});
  useEffect(() => {
    measureRef.current = measure;
  });

  // Açılan her yeni panel için benzersiz oturum id'si üret
  const idCounterRef = useRef(null);
  if (idCounterRef.current === null) {
    idCounterRef.current =
      Object.values(cells).reduce((a, b) => Math.max(a, b), -1) + 1;
  }

  const panelCount = panelCountFor(layout, customDims);
  const { rows, cols } = rowsColsFor(layout, customDims);

  // Kapsanan hücre → onu kaplayan birleşik alanın sol-üst hücresi.
  const coveredBy = {};
  for (const [k, sp] of Object.entries(spans)) {
    const [r0, c0] = String(k).split(":").map(Number);
    const rs = Math.max(1, Number(sp && sp.rs) || 1);
    const cs = Math.max(1, Number(sp && sp.cs) || 1);
    for (let r = r0; r < r0 + rs; r++) {
      for (let c = c0; c < c0 + cs; c++) {
        const kk = cellKey(r, c);
        if (kk !== k) coveredBy[kk] = k;
      }
    }
  }

  // aktif paneller: id + url listesi
  const activePanels = Object.entries(cells).map(([, id]) => ({
    id,
    url: urlsById[id] || defaultUrl,
  }));

  // Ctrl+Tab sırası: satır başı soldan sağa. Grid kaydırıldığında üst satır
  // ekrandan çıkar, bu yüzden sıra koordinattan değil hücre sırasından üretilir.
  const visualOrder = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = cells[`${r}:${c}`];
      if (id != null) visualOrder.push(id);
    }
  }

  // Layout düğmesine (2×2 / 1×4 / Custom) basınca sığmayan panelleri boş
  // hücrelere taşı (reflow). Boş hücreler boş bırakılır; kullanıcı ▶ ile açmadan
  // yeni WebContentsView oluşturulmaz (performans + tutarlı davranış).
  // Refresh atılmaz. İlk açılışta kayıtlı düzene dokunulmaz.
  const didInitRef = useRef(false);
  // Açılış ekranından gelen hazır düzen (applyLaunch) hücreleri ve birleşimleri
  // kendisi kurar; hemen ardından çalışan reflow onları silmesin.
  const skipReflowUntilRef = useRef(0);
  useEffect(() => {
    if (!didInitRef.current) {
      didInitRef.current = true;
      return;
    }
    if (Date.now() < skipReflowUntilRef.current) return;
    setCells((prev) => reflowCells(prev, rows, cols));
    // Düzen değişince hücre koordinatları kayar; birleşimler anlamsız kalır.
    setSpans({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  // Custom satır/sütun değişince yalnızca sığmayan panelleri boş hücrelere taşı;
  // doldurma/yenileme yapılmaz.
  const didInitCustomRef = useRef(false);
  useEffect(() => {
    if (!didInitCustomRef.current) {
      didInitCustomRef.current = true;
      return;
    }
    if (Date.now() < skipReflowUntilRef.current) return;
    setCells((prev) => reflowCells(prev, rows, cols));
    setSpans({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customDims]);

  useEffect(() => {
    if (rememberSession) {
      localStorage.setItem(
        STORAGE_PANELS,
        JSON.stringify({ v: 2, cells, urls: urlsById })
      );
    }
  }, [cells, urlsById, rememberSession]);

  const measure = () => {
    const api = window.grid;
    if (!api || !gridRef.current) return;
    // Görünümler native katmanda DOM'un üstüne çizilir; toolbar'ın (üst çubuğun)
    // üzerine taşmasını önlemek için her hücreyi main'in üst kenarına kırp.
    const clipTop = gridRef.current.getBoundingClientRect().top;
    const rects = activePanels.map(({ id }) => {
      const el = slotRefs.current[id];
      if (!el) return { id, x: 0, y: 0, width: 0, height: 0 };
      const r = el.getBoundingClientRect();
      let y = r.top;
      let height = r.height;
      if (y < clipTop) {
        const bottom = r.top + r.height;
        y = clipTop;
        height = Math.max(0, bottom - clipTop);
      }
      return { id, x: r.left, y, width: r.width, height };
    });
    api.setLayout(rects, visualOrder);
  };

  const syncPanels = () => {
    const api = window.grid;
    if (api?.syncPanels) {
      api.syncPanels(
        activePanels.map(({ id, url }) => ({ id, url: normalizeUrl(url) }))
      );
    }
    const raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    return () => cancelAnimationFrame(raf);
  };

  useEffect(() => {
    const cleanup = syncPanels();
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, layout, customDims, gap, stack]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const onResize = () => measureRef.current();
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    window.addEventListener("resize", onResize);
    el.addEventListener("scroll", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      el.removeEventListener("scroll", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const api = window.grid;
    if (!api?.onState) return;
    return api.onState((s) => {
      setTitlesById((prev) => ({ ...prev, [s.id]: s.title }));
      setUrlsById((prev) => {
        if (!s.url) return prev;
        // Kullanıcı o panelin adres kutusuna yazarken sayfa başlığı/adresi
        // değişirse yazdığı metni ezme.
        const el = document.activeElement;
        if (el && el.dataset && el.dataset.urlInput === String(s.id)) return prev;
        const next = { ...prev };
        next[s.id] = s.url;
        return next;
      });
    });
  }, []);

  // Ctrl+Tab hedef paneli: kaydırılmışsa ekrana getir, sonra odağı ver.
  useEffect(() => {
    const api = window.grid;
    if (!api?.onFocus) return;
    return api.onFocus(({ id }) => {
      const el = slotRefs.current[id];
      if (el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
      api.focusPanel?.(id);
    });
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barVisible, autoHide]);

  // Birleştirme/çözme yalnızca hücrelerin grid içindeki yerini değiştirir;
  // grid'in kendi boyutu (dolayısıyla ResizeObserver) değişmediği için native
  // WebContentsView'lar eski konumda kalıyordu ve ancak pencere/toolbar
  // değişince yerine oturuyordu. Span değişiminden sonra ölçümü elle çalıştır.
  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_LAYOUT, JSON.stringify(layout));
    localStorage.setItem(STORAGE_DIMS, JSON.stringify(customDims));
    localStorage.setItem(STORAGE_AUTOHIDE, JSON.stringify(autoHide));
    localStorage.setItem(STORAGE_LANG, JSON.stringify(lang));
    localStorage.setItem(STORAGE_GAP, JSON.stringify(gap));
    localStorage.setItem(STORAGE_START_FULLSCREEN, JSON.stringify(startFullscreen));
    localStorage.setItem(STORAGE_REMEMBER, JSON.stringify(rememberSession));
    localStorage.setItem(STORAGE_THEME, JSON.stringify(theme));
    localStorage.setItem(STORAGE_STACK, JSON.stringify(stack));
    localStorage.setItem(STORAGE_DEFAULT_URL, JSON.stringify(defaultUrl));
    localStorage.setItem(STORAGE_FPS_MODE, JSON.stringify(fpsMode));
    localStorage.setItem(STORAGE_MERGE, JSON.stringify(spans));
    localStorage.setItem(STORAGE_HEADERS_HIDDEN, JSON.stringify(headersHidden));
  }, [layout, customDims, autoHide, lang, gap, startFullscreen, rememberSession, theme, stack, defaultUrl, fpsMode, spans, headersHidden]);

  const go = (id) => {
    window.grid?.navigate(id, normalizeUrl(urlsById[id] || defaultUrl));
  };

  // Boş bir hücreye yeni panel açar (yeni oturum id'si + WebContentsView)
  const openPanel = (row, col, url) => {
    const key = cellKey(row, col);
    if (cellsRef.current[key] != null) return;
    const id = idCounterRef.current++;
    setUrlsById((prev) => ({ ...prev, [id]: normalizeUrl(url || defaultUrl) }));
    setCells((prev) => ({ ...prev, [key]: id }));
  };

  const updateUrl = (id, value) => {
    setUrlsById((prev) => ({ ...prev, [id]: value }));
  };

  const closePanel = (id) => {
    setCells((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v !== id) next[k] = v;
      }
      return next;
    });
    setUrlsById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  // Görsel sırada ilk "n" panelin açık olmasını sağlar; boş hücreleri
  // default siteyle açar. Toplu prompt dağıtımı bunu kullanır.
  // Görsel sıradaki ilk n panelin id listesini SENKRON döndürür; çağıran taraf
  // bu id'leri doğrudan main'e gönderebilir (setState asenkron olduğu için
  // "kaç panel açıldı" diye ayrıca okumaya gerek yoktur).
  // createIfMissing=false: yeni panel açmaz, yalnızca hâlihazırda açık
  // panellerin görsel sıradaki id'lerini döndürür (auto-advance modu).
  const ensurePanels = useCallback(
    (n, createIfMissing = true) => {
      const cap = rows * cols;
      const want = Math.max(1, Math.min(Math.floor(Number(n) || 1), cap));
      const plan = planEnsurePanels(cellsRef.current, rows, cols, want, idCounterRef.current);
      if (!createIfMissing) {
        const ids = [];
        for (let r = 0; r < rows && ids.length < want; r++) {
          for (let c = 0; c < cols && ids.length < want; c++) {
            const id = cellsRef.current[cellKey(r, c)];
            if (id != null) ids.push(id);
          }
        }
        return { ids, capacity: cap, short: ids.length < want };
      }
      if (plan.newIds.length) {
        idCounterRef.current = plan.nextId;
        const urls = {};
        for (const id of plan.newIds) urls[id] = normalizeUrl(defaultUrl);
        setUrlsById((prev) => ({ ...prev, ...urls }));
        setCells(plan.cells);
      }
      return { ids: plan.ids, capacity: cap, short: plan.short };
    },
    [rows, cols, defaultUrl]
  );

  // Açılış ekranının (launcher) seçimlerini uygular: satır × sütun, kaç panel,
  // hangi site, isteğe bağlı hazır çalışma alanı (birleşik hücrelerle) ve
  // görünüm anahtarları. Önce ana süreçteki tüm görünümler kapatılır; panel
  // id'leri 0'dan başlar ki her panel kendi kalıcı oturumuna (persist:gemini-N)
  // geri dönsün.
  const applyLaunch = useCallback(async (cfg) => {
    if (!cfg || typeof cfg !== "object") return;
    const r = clampDim(cfg.rows, 8);
    const c = clampDim(cfg.cols, 12);
    const baseUrl = String(cfg.url || "").trim() || defaultUrl;
    const next = {};
    const urls = {};
    const sp = {};
    let id = 0;
    if (Array.isArray(cfg.panels) && cfg.panels.length) {
      for (const p of cfg.panels) {
        const pr = Number(p && p.r);
        const pc = Number(p && p.c);
        if (!Number.isInteger(pr) || !Number.isInteger(pc)) continue;
        if (pr < 0 || pc < 0 || pr >= r || pc >= c) continue;
        const key = cellKey(pr, pc);
        if (next[key] != null) continue;
        next[key] = id;
        urls[id] = normalizeUrl(p.url || baseUrl);
        const rs = Math.min(Math.max(1, Number(p.rs) || 1), r - pr);
        const cs = Math.min(Math.max(1, Number(p.cs) || 1), c - pc);
        if (rs * cs > 1) sp[key] = { rs, cs };
        id++;
      }
    } else {
      const n = Math.max(1, Math.min(r * c, Math.floor(Number(cfg.count) || r * c)));
      for (let i = 0; i < n; i++) {
        next[cellKey(Math.floor(i / c), i % c)] = id;
        urls[id] = normalizeUrl(baseUrl);
        id++;
      }
    }
    try {
      await window.grid?.resetAll?.();
    } catch {
      /* köprü yoksa (tarayıcıda dev:ui) yoksay */
    }
    skipReflowUntilRef.current = Date.now() + 1500;
    idCounterRef.current = id;
    cellsRef.current = next;
    setLayout("custom");
    setCustomDims({ rows: r, cols: c });
    setUrlsById(urls);
    setCells(next);
    setSpans(sp);
    if (cfg.url) setDefaultUrl(String(cfg.url).trim());
    if (typeof cfg.fpsMode === "boolean") setFpsMode(cfg.fpsMode);
    if (typeof cfg.headersHidden === "boolean") setHeadersHidden(cfg.headersHidden);
    if (typeof cfg.autoHide === "boolean") setAutoHide(cfg.autoHide);
    if (typeof cfg.stack === "boolean") setStack(cfg.stack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultUrl]);

  // İki hücrenin panel içeriklerini takas eder; hedef boşsa olduğu yere taşır.
  const swapCells = (keyA, keyB) => {
    if (!keyA || !keyB || keyA === keyB) return;
    setCells((prev) => {
      const idA = prev[keyA];
      const idB = prev[keyB];
      if (idA == null && idB == null) return prev;
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k === keyA || k === keyB) continue;
        next[k] = v;
      }
      if (idA != null) next[keyB] = idA;
      if (idB != null) next[keyA] = idB;
      return next;
    });
  };

  // Seçilen hücreleri dikdörtgen bir alana birleştirir. Seçim dikdörtgen
  // değilse (ör. 1. sütunun tamamı + 2. sütunun ortası) sınırlayıcı dikdörtgene
  // genişletilir; böylece L-biçimli geçersiz alan oluşmaz.
  const mergeCells = useCallback(
    (keys) => {
      const list = (Array.isArray(keys) ? keys : [])
        .map((k) => String(k).split(":").map(Number))
        .filter(([r, c]) => Number.isFinite(r) && Number.isFinite(c))
        .filter(([r, c]) => r >= 0 && c >= 0 && r < rows && c < cols);
      if (list.length < 2) return { ok: false, reason: "few" };
      let r1 = Infinity;
      let r2 = -1;
      let c1 = Infinity;
      let c2 = -1;
      for (const [r, c] of list) {
        if (r < r1) r1 = r;
        if (r > r2) r2 = r;
        if (c < c1) c1 = c;
        if (c > c2) c2 = c;
      }
      const rs = r2 - r1 + 1;
      const cs = c2 - c1 + 1;
      if (rs * cs < 2) return { ok: false, reason: "few" };
      const anchor = cellKey(r1, c1);
      setSpans((prev) => {
        const next = {};
        for (const [k, sp] of Object.entries(prev)) {
          const [r0, c0] = String(k).split(":").map(Number);
          const h = Math.max(1, Number(sp && sp.rs) || 1);
          const w = Math.max(1, Number(sp && sp.cs) || 1);
          const overlaps = r0 <= r2 && r0 + h - 1 >= r1 && c0 <= c2 && c0 + w - 1 >= c1;
          if (!overlaps) next[k] = sp;
        }
        next[anchor] = { rs, cs };
        return next;
      });
      return { ok: true, anchor, rs, cs, expanded: rs * cs !== list.length };
    },
    [rows, cols]
  );

  // Birleşik alanı çözer: hücrenin kendisi ya da onu kaplayan alan verilebilir.
  // Kapsanan paneller cells'te durduğu için çözünce geri gelir.
  const unmergeCells = useCallback(
    (key) => {
      const anchor = spans[key] ? key : coveredBy[key];
      if (!anchor) return false;
      setSpans((prev) => {
        const next = { ...prev };
        delete next[anchor];
        return next;
      });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spans, coveredBy]
  );

  // Boş hücreleri varsayılan siteyle açar. Uykudaki paneller de geri getirilir;
  // açık panellere dokunulmaz (reload edilmez).
  const openClosedPanels = () => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = cellKey(r, c);
        if (cellsRef.current[key] == null) openPanel(r, c, defaultUrl);
      }
    }
    window.grid?.wakeAll?.();
  };

  // Yalnızca açık panelleri yeniler; boş hücre/open panellere dokunmaz.
  const reloadOpenPanels = () => {
    activePanels.forEach(({ id }) => window.grid?.reload(id));
  };

  // Eski davranış korunuyor: boş hücreleri aç + açık panelleri yenile.
  // Araç çubuğundaki ⟳ menüsünde 2 numaralı seçenek budur.
  const reloadAll = () => {
    openClosedPanels();
    reloadOpenPanels();
  };

  const toggleFullscreen = () => {
    window.grid?.fullscreen();
  };

  const setDim = (key, raw) => {
    const max = key === "rows" ? 8 : 12;
    setCustomDims((d) => ({ ...d, [key]: clampDim(raw, max) }));
  };

  const gridStyle =
    layout === "custom"
      ? {
          gridTemplateColumns: "repeat(" + customDims.cols + ", 1fr)",
          gridTemplateRows: stack
            ? "repeat(" + customDims.rows + ", minmax(calc(100vh - 48px), auto))"
            : "repeat(" + customDims.rows + ", 1fr)",
        }
      : layout === "grid"
        ? {
            gridTemplateColumns: "repeat(2, 1fr)",
            gridTemplateRows: stack
              ? "repeat(2, minmax(calc(100vh - 48px), auto))"
              : "repeat(2, 1fr)",
          }
        : {
            gridTemplateColumns: "repeat(4, 1fr)",
            gridTemplateRows: "repeat(1, 1fr)",
          };

  return {
    urls: urlsById,
    titles: titlesById,
    cells,
    // yarı otomatik toplama için görsel sıralı gerçek panel id'leri
    visualOrder,
    layout,
    setLayout,
    customDims,
    autoHide,
    setAutoHide,
    headersHidden,
    setHeadersHidden,
    // Panel başlıkları açılıp kapanınca hücre iç alanı değişir ama grid'in dış
    // boyutu değişmediğinden ResizeObserver tetiklenmez; çağıran taraf ölçümü
    // elle çalıştırabilsin diye dışa verilir.
    remeasure: measure,
    barVisible,
    setBarVisible,
    gridRef,
    slotRefs,
    panelCount,
    rows,
    cols,
    activeCount: Object.keys(cells).length,
    maxWindows: rows * cols,
    ensurePanels,
    applyLaunch,
    gridStyle,
    go,
    openPanel,
    closePanel,
    swapCells,
    spans,
    coveredBy,
    mergeCells,
    unmergeCells,
    reloadAll,
    reloadOpenPanels,
    openClosedPanels,
    toggleFullscreen,
    setDim,
    updateUrl,
    lang,
    setLang: setLangManual,
    gap,
    setGap,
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
    fpsMode,
    setFpsMode,
  };
}