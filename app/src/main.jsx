import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary.jsx";
import "./App.css";

// Render dışında kalan hatalar da (olay dinleyicileri, promise'ler) sessiz
// kalmasın: konsolda görünen hata ekranın altında kırmızı bir şeritte gösterilir.
// Davranış değişmez, yalnızca görünürlük artar. Şeridi kapatmak için çift tıkla.
function showUncaught(text) {
  const el = document.createElement("div");
  el.style.cssText = [
    "position:fixed",
    "left:0",
    "right:0",
    "bottom:0",
    "z-index:2147483646",
    "max-height:45vh",
    "overflow:auto",
    "padding:10px 12px",
    "background:#2a0d10",
    "color:#ffb4b4",
    "border-top:1px solid #7f1d1d",
    "font:12px/1.5 ui-monospace,Consolas,monospace",
    "white-space:pre-wrap",
    "word-break:break-word",
    "direction:ltr",
    "text-align:left",
  ].join(";");
  el.textContent = "Yakalanmayan hata (kapatmak için çift tık):\n\n" + text;
  el.addEventListener("dblclick", () => el.remove());
  document.body.appendChild(el);
}

window.addEventListener("error", (e) => {
  const err = e.error;
  showUncaught((err && (err.stack || err.message)) || e.message || "Bilinmeyen hata");
});

window.addEventListener("unhandledrejection", (e) => {
  const r = e.reason;
  showUncaught((r && (r.stack || r.message)) || String(r));
});

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
