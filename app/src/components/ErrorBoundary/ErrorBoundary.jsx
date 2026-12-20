import { Component } from "react";

// Bir bileşen çizilirken hata olursa React ağacı boşaltır ve ekranda hiçbir şey
// kalmaz (sadece konsolda hata görünür). Bu sınır hatayı yakalar, mesajı ve
// yığın izini ekranda gösterir; böylece "boş ekran" yerine ne olduğu anlaşılır.
const btn = {
  cursor: "pointer",
  font: "inherit",
  fontSize: 12,
  fontWeight: 600,
  color: "#e6e9f0",
  background: "#1f2735",
  border: "1px solid #39445a",
  borderRadius: 8,
  padding: "7px 14px",
};

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(
      "[All1page] render hatasi:",
      error,
      (info && info.componentStack) || ""
    );
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const details = [String(error.message || error), error.stack]
      .filter(Boolean)
      .join("\n\n");

    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 2147483647,
          overflow: "auto",
          padding: "24px 28px",
          background: "#14100f",
          color: "#f2dede",
          font: "13px/1.6 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 700, color: "#ff9c9c", marginBottom: 6 }}>
          Uygulama hatası — ekran çizilemedi
        </div>
        <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 12, maxWidth: 820 }}>
          Aşağıdaki ayrıntıyı geliştiriciye ilet. &quot;Yeniden dene&quot; çoğu zaman
          yeterlidir; olmazsa pencereyi kapatıp yeniden aç.
        </div>
        <pre
          style={{
            margin: 0,
            padding: "12px 14px",
            background: "#1d1513",
            border: "1px solid #532b28",
            borderRadius: 10,
            font: "12px/1.55 ui-monospace, Consolas, monospace",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            direction: "ltr",
            textAlign: "left",
          }}
        >
          {details}
        </pre>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button style={btn} onClick={() => this.setState({ error: null })}>
            Yeniden dene
          </button>
          <button style={btn} onClick={() => window.location.reload()}>
            Sayfayı yenile
          </button>
        </div>
      </div>
    );
  }
}
