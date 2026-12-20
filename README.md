<div align="center">

[![English](https://img.shields.io/badge/English-4D5ECD?style=for-the-badge)](https://github.com/OmerTTech/All1page#english)
[![Türkçe](https://img.shields.io/badge/T%C3%BCrk%C3%A7e-BC4D3C?style=for-the-badge)](https://github.com/OmerTTech/All1page#t%C3%BCrk%C3%A7e)
[![Azərbaycanca](https://img.shields.io/badge/Az%C9%99rbaycanca-079A09?style=for-the-badge)](https://github.com/OmerTTech/All1page#az%C9%99rbaycanca)

</div>
<p align="center">
  Unlimited Tabs in One Window — Tek pencerede sınırsız sekme — Bir pəncərədə limitsiz tablar
</p>

---

<div align="center">

# All1page

### Unlimited Tabs in One Window — Desktop App

[![GitHub Release](https://img.shields.io/github/v/release/OmerTTech/All1page?style=flat-square&color=blue)](https://github.com/OmerTTech/All1page/releases/latest)
[![GitHub Downloads](https://img.shields.io/github/downloads/OmerTTech/All1page/total?style=flat-square&color=green)](https://github.com/OmerTTech/All1page/releases/latest)
[![Electron](https://img.shields.io/badge/Electron-44-47848F?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Platform](https://img.shields.io/badge/Platform-Windows-0078D4?style=flat-square&logo=windows&logoColor=white)]()

<br/>

**[⬇ DOWNLOAD (WINDOWS)](https://github.com/OmerTTech/All1page/releases/latest)**

<br/>

</div>

---

<br/>

## English

<div align="center">

**All1page** is an Electron desktop app that runs many websites at once in a grid, where each panel keeps its own login session. Gemini or any other site — open them all in one window.

**[⬇ Download (Windows)](https://github.com/OmerTTech/All1page/releases/latest)**

</div>

<p align="center"><img src="docs/launcher.png" alt="All1page launcher" width="420"/></p>

### Features

- **Grid layouts:** 1×4 (default), 2×2, or custom (e.g. 1×8, 2×3, 8×4) — panels resize automatically
- **Launcher (v1.5):** a small start screen before the app opens: window count (or *Custom* rows × columns), site, session mode (separate session per panel or your Google accounts), ready workspaces and view options — then one **Open app** button
- **Ready workspaces:** *Research desk* (4×5 with merged panels), *AI side by side* (6 assistants), *Developer desk* — one click builds the whole layout
- **Merge & split:** select cells and merge them into one bigger panel (`Ctrl + Shift + M`, then `Enter`); select a merged panel alone to split it again
- **Swap:** click two panels to exchange their places (`Ctrl + Shift + S`)
- **Ultra FPS mode (⚡):** panels open in stages, background tabs are throttled and page animations are disabled, so 20–40 windows stay smooth
- **Hide panel headers:** hides the URL / ▶ / ✕ strip so sites use the whole cell; together with auto-hide toolbar and fullscreen you get a clean, borderless wall of websites
- **Refresh menu (⟳):** reload open panels, reload + open empty cells, or only open empty cells (keys `1` / `2` / `3`)
- **Close focused panel:** `Ctrl + W`
- **Built to be extended:** hidden extension points (toolbar buttons, pop-up panels, progress strip) let you turn All1page into a purpose-built private tool — see [docs/EXTENSIONS.md](docs/EXTENSIONS.md)
- **Stack mode:** In 2×2 and custom grids, rows are never compressed; each row keeps screen height and the app scrolls down to reach the rest
- **Multi-account:** Each panel keeps its own persistent session — run multiple Google accounts at the same time. Optionally sign in once in Chrome: the toolbar account button opens the account list, and the app picks up the open accounts automatically
- **URL bar:** Open any site/URL per panel, not just Gemini
- **Settings:** Interface language (English / Türkçe / Azərbaycanca), dark & light theme, grid gap, start fullscreen, remember session
- **Zoom:** `Ctrl + =` / `Ctrl + -` / `Ctrl + 0` — all panels zoom together
- **Fullscreen:** Toggle via the ⛶ button
- **Auto-hide toolbar:** Hides the top bar; hover the top edge to reveal
- **Auto-update:** Checks GitHub Releases on launch; updates install automatically

### Installation

1. Download the latest `.exe` setup from **[Releases](https://github.com/OmerTTech/All1page/releases/latest)**.
2. Run the installer — it creates a desktop shortcut.
3. On first launch, sign in with your Google account on each panel. Sessions are persistent.

> The repo's main page shows source code. The executable lives in the **Releases** section.

### Development

Requires Node.js 18+.

```bash
npm install                # install dependencies
npm run dev                # Vite + Electron hot reload
npm run dev:ui             # UI only in the browser
npm run start              # build + run (no packaging)
npm run demo               # showcase: Research desk, fullscreen, no headers
npm run demo:shot          # same + screenshots to Desktop\All1page-screenshots
npm run dir                # fast unpacked .exe (testing)
npm run dist               # build NSIS Setup (release/)
npm run dist:portable      # portable .exe (no installation)
npm run dist:publish       # build + Setup + latest.yml → publish to GitHub Release
```

### Releasing a New Version

```bash
npm version 1.2.1          # set the version
npm run dist:publish       # build + upload Setup + latest.yml to GitHub Release
git push && git push --tags # push code and the tag
```

Set `GH_TOKEN` once (persistent on Windows):

```bash
setx GH_TOKEN "github_pat_..."
```

### Version History

- **v1.5.0** — Launcher with window count / Custom rows × columns, site and session choice; ready workspaces; merge & split panels; swap shortcut; Ultra FPS mode; hide panel headers; refresh menu; `Ctrl + W`; error boundary; hidden extension points; `npm run demo` showcase mode
- **v1.4.5** — Chrome-like panel switching: `Ctrl+Tab` goes to the next panel, `Ctrl+Shift+Tab` to the previous one, in row-major order (in 2×4: 1→2→3→4→5→6→7→8), so the same prompt can be pasted into every panel with `Ctrl+V` → `Ctrl+Tab` → `Ctrl+V` and no mouse. Works with 8 or more panels and while the toolbar has focus. A panel that sits outside the visible area is scrolled into view just enough to take focus
- **v1.4.4** — The app now uses its own empty Google profile instead of copying your personal Chrome profile, so "Add account" only shows the accounts you added to the app. Those accounts persist across restarts. Google does not allow signing in inside an embedded window, so "Sign in with Google" on a site like ChatGPT now runs in real Chrome on the app's own profile: close Chrome and the panel refreshes, already signed in. Your personal Chrome is never opened
- **v1.4.3** — Reverted, use v1.4.4
- **v1.4.2** — Accounts now show up without re-login, re-install or moving data: instead of always reading `Default`, the app reads **every** profile folder in the copied profile that actually holds a cookie DB (`Default` first, then legacy `Profile N` folders left behind by older versions, merged and de-duplicated). A machine whose Chrome copy wrote its cookies to `Profile 2` now gets its accounts picked up on the next start — nothing to uninstall, nothing to sign in again
- **v1.4.1** — Fix for "accounts don't show up": the login Chrome now opens the copied profile with `--profile-directory=Default` instead of following the profile's "last used" setting, so the cookies written on login are the same ones the app reads (previously a machine whose last-used profile was e.g. "Profile 2" wrote cookies to `Profile 2` while the app read `Default`); `__Host-` prefixed cookies (`__Host-GSID`, `__Host-3PSID`, …) are now written without a `domain` attribute, as the prefix rules require, so they are no longer rejected by Chromium (46/46 cookies loaded, 0 errors, was 42/46). After updating, use "Add account" once and sign in — cookies then land in `Default`
- **v1.4.0** — Stack mode now also works in the 2×2 layout (was custom-only); layout buttons reordered to 1×4, 2×2, Custom with 1×4 as the default; removed the "test v1" / "CHROME" badges; prompt-template toolbar button is disabled with a localized "coming soon" tooltip; Chrome account login polished (account-chooser flow; after closing Chrome cookies are refreshed silently, no more mass panel reload that triggered Google reCAPTCHA); fixed the duplicated `isEnabled` so the persistent `chrome-mode` setting is actually honored; removed leftover login experiment scripts
- **v1.3.1** — Reflow fix: panel order is preserved in row-major order when switching layouts (an empty cell left behind by a closed panel is filled by the same row's next panel, not the row below); layout buttons no longer auto-fill empty cells with the default site (start them with ▶ to keep performance); `reflowCells` is now immutable
- **v1.3.0** — Cell-based grid (panels stay put when the grid changes); Swap mode (two-click panel exchange); default URL setting; "Reload All" fills empty cells with the default site; layout buttons fill empty cells; stack-mode toolbar clipping fix; storage keys renamed to `all1page-*`; compact icon-only toolbar
- **v1.2.0** — Azerbaijani installer language; the app follows the installer language; Settings panel opens above the panels; real OS-level maximize on startup; fullscreen exit-loop fix; pre-built icon (no converter needed)
- **v1.1.0** — Settings menu, themes, stack mode, design refresh
- **v1.0.0** — Initial release

---

## Türkçe

<div align="center">

**All1page**, her panelin kendi oturumunu tuttuğu, ızgarada birden fazla web sitesini aynı anda çalıştıran Electron masaüstü uygulamasıdır. Gemini olsun, herhangi bir site olsun — hepsini tek pencerede aç.

**[⬇ İndir (Windows)](https://github.com/OmerTTech/All1page/releases/latest)**

</div>

### Kurulum (2 Adım)

**1. İndir**

GitHub Releases sayfasından güncel `.exe` kurulum dosyasını indir:

> **[https://github.com/OmerTTech/All1page/releases/latest](https://github.com/OmerTTech/All1page/releases/latest)**

> Repo ana sayfasındaki dosyalar kaynak kodlarıdır — çalıştırılabilir exe **Releases** bölümündedir.

**2. Kur ve Kullan**

- `All1page Setup X.X.X.exe` → çift tıkla, sihirbazı takip et (masaüstü kısayolu oluşturur).
- İlk açılışta her panelde Google hesabınla giriş yap — oturumlar kalıcıdır.

Otomatik güncelleme açılırken kontrol eder; yeni sürüm varsa sağ altta "Yeniden Başlat" butonu belirir.

### Özellikler

| Özellik | Açıklama |
|---|---|
| **Panel Izgarası** | 1×4 (varsayılan), 2×2 veya Custom (ör. 1×8, 2×3, 8×4) — panel sayısı ızgaraya göre otomatik değişir |
| **Açılış Ekranı (v1.5)** | Uygulama açılmadan önce küçük bir ekran: pencere sayısı (ya da *Custom* satır × sütun), site, oturum modu (her panel ayrı oturum ya da Google hesaplarım), hazır çalışma alanları ve görünüm seçenekleri — sonra tek bir **Uygulamayı aç** düğmesi |
| **Hazır Çalışma Alanları** | *Araştırma masası* (birleşik panelli 4×5), *Yapay zekâ karşılaştırma* (6 asistan), *Geliştirici masası* — tek tıkla tüm düzen kurulur |
| **Birleştir & Ayır** | Hücreleri seçip tek büyük panelde birleştir (`Ctrl + Shift + M`, sonra `Enter`); birleşik paneli tek seçip yeniden ayır |
| **Yer Değiştir** | İki panele tıklayıp yerlerini değiştir (`Ctrl + Shift + S`) |
| **Ultra FPS Modu (⚡)** | Paneller kademeli açılır, arka plan sekmeleri kısılır, animasyonlar kapanır; 20–40 pencere akıcı kalır |
| **Panel Başlıklarını Gizle** | URL / ▶ / ✕ şeridi gizlenir, site hücrenin tamamını kullanır; otomatik gizlenen çubuk ve tam ekranla çerçevesiz bir site duvarı elde edersin |
| **Yenileme Menüsü (⟳)** | Açıkları yenile, yenile + boşları aç ya da yalnız boşları aç (`1` / `2` / `3`) |
| **Odaktaki Paneli Kapat** | `Ctrl + W` |
| **Genişletilebilir** | Gizli eklenti noktaları (araç çubuğu düğmesi, açılır pencere, ilerleme şeridi) ile All1page belirli bir iş için özel bir araca dönüştürülebilir — bkz. [docs/EXTENSIONS.md](docs/EXTENSIONS.md) |
| **Yığın Modu** | 2×2 ve Custom ızgarada satırlar sıkıştırılmaz; her satır ekran yüksekliğinde kalır, alt panellere uygulama kaydırılarak ulaşılır |
| **Çoklu Hesap** | Her panel kendi kalıcı oturumuyla çalışır — 4 farklı Google hesabı, 4 ayrı sohbet. Sağ üstteki hesap düğmesiyle Chrome'daki hesap listesi açılır, açık hesaplar uygulamaya devralınır |
| **URL Çubuğu** | Her panelde URL girilebilir; sadece Gemini değil her site açılır |
| **Ayarlar** | Arayüz dili (Türkçe/English/Azərbaycanca), açık & koyu tema, ızgara boşluğu, tam ekran başlangıcı, oturumu hatırlama |
| **Yakınlaştırma** | `Ctrl + =` / `Ctrl + -` / `Ctrl + 0` — tüm paneller birlikte zoomlanır |
| **Tam Ekran** | Sağ üstteki ⛶ düğmesiyle pencere tam ekran olur |
| **Otomatik Gizle** | Üst çubuk gizlenir; fareyi üst kenara getirince görünür, uzaklaşınca kaybolur |
| **Otomatik Güncelleme** | GitHub Releases üzerinden otomatik sürüm kontrolü ve kurulum |

### Geliştirme

#### Gereksinimler

- [Node.js 18+](https://nodejs.org)

#### Komutlar

```bash
npm install                # bağımlılıkları kur
npm run dev                # Vite + Electron canlı yenileme
npm run dev:ui             # sadece tarayıcıda UI testi
npm run start              # derle + paketlemeden aç
npm run demo               # vitrin: Araştırma masası, tam ekran, başlıksız
npm run demo:shot          # aynısı + Masaüstü\All1page-screenshots'a ekran görüntüsü
npm run dir                # hızlı unpacked exe (test için)
npm run dist               # NSIS Setup üret (release/ klasörüne)
npm run dist:portable      # kurulumsuz portable exe
npm run dist:publish       # build + Setup + latest.yml → GitHub Release'e yükle
```

#### Proje Yapısı

```
electron/
  main.js          ← Ana süreç: pencere, WebContentsView, IPC, FPS modu, kısayollar
  launcher.html    ← Açılış ekranı (launcher.js + launcher-preload.js)
  workspaces.js    ← Hazır çalışma alanları (birleşik hücreli düzenler)
  extensions/      ← Gizli eklentilerin ana süreç tarafı
  preload.js       ← contextBridge: window.grid API
  updater.js       ← Otomatik güncelleme (GitHub Releases)
  publish.js       ← Yayın sonrası draft-onay script'i
app/
  src/
    App.jsx              ← Ana bileşen
    extensions/          ← Gizli eklenti kaydı (varsayılan kapalı)
    i18n.js              ← TR/EN/AZ çeviriler
    components/
      Panel/Panel.jsx          ← Tek panel
      Toolbar/Toolbar.jsx
      Settings/Settings.jsx    ← Dil, tema, ızgara ayarları
      UpdateBanner/UpdateBanner.jsx
    hooks/
      useGridPanels.js       ← Izgara mantığı + ayarlar
      useElectronBridge.js   ← Ana süreç iletişimi
      useUpdateChecker.js    ← Güncelleme kontrolü
build/
  icon.ico         ← Uygulama ikonu (hazır dosya)
```

#### Yeni Sürüm Yayınlama

```bash
npm version 1.2.1          # sürümü belirle
npm run dist:publish       # build + Setup + latest.yml → GitHub Release'e yükle
git push && git push --tags # kodu ve etiketi GitHub'a gönder
```

Yayın öncesi bir kez `GH_TOKEN` tanımla (Windows kalıcı):

```bash
setx GH_TOKEN "github_pat_..."
```

### Neden Web Sitesi Değil?

`gemini.google.com` iframe içinde açılmıyor (`X-Frame-Options: DENY`).
Ayrıca bir sayfadaki 4 iframe aynı çerezi paylaşacağı için 4 farklı Google hesabı
kullanmak zaten imkânsız.

Bu yüzden All1page, her panelin kendi kalıcı çerez deposuna sahip olduğu **gerçek bir
tarayıcı görünümü** (Electron `WebContentsView` + `persist:` session partition) kullanır.

### Sorun Giderme

| Sorun | Çözüm |
|---|---|
| Panel boş kaldı | Başlığındaki ⟳ düğmesine bas |
| "Bir şeyler ters gitti" | URL çubuğuna `gemini.google.com/app` yazıp ▶ ile git |
| 1×4'te düğmeler gizli | 2×2'ye geç — hepsi görünür |
| npm `allow-scripts` uyarısı | `node node_modules/electron/install.js` çalıştır |

### Teknik Detaylar

- **Electron:** v44, `WebContentsView` tabanlı çoklu panel sistemi
- **Frontend:** React 18 + Vite + Tailwind CSS v4
- **Oturum:** Chrome profili modunda paneller aynı oturumu paylaşır (Chrome'daki açık hesaplar CDP köprüsüyle devralınır); mod kapalıysa `persist:gemini-0..n` partition — her panel bağımsız çerez deposu
- **Güncelleme:** `electron-updater` + GitHub Releases (`latest.yml`)

### Sürüm Geçmişi

- **v1.5.0** — Açılış ekranı (pencere sayısı / Custom satır × sütun, site ve oturum seçimi); hazır çalışma alanları; panel birleştirme ve ayırma; yer değiştirme kısayolu; Ultra FPS modu; panel başlıklarını gizleme; yenileme menüsü; `Ctrl + W`; hata sınırı; gizli eklenti noktaları; `npm run demo` vitrin modu
- **v1.4.5** — Chrome tarzı panel geçişi: `Ctrl+Tab` bir sonraki panele, `Ctrl+Shift+Tab` öncekine gidiyor ve sıra satır başı soldan sağa (2×4'te 1→2→3→4→5→6→7→8). Aynı prompt'u her panele `Ctrl+V` → `Ctrl+Tab` → `Ctrl+V` ile, fare kullanmadan yapıştırabilirsin. 8 ve daha fazla panelde de çalışıyor, araç çubuğundayken de. Görünmeyen panel odak alabilsin diye gerektiği kadar kaydırılıyor
- **v1.4.4** — Uygulama artık senin kişisel Chrome profilini kopyalamıyor, kendi boş profilini kullanıyor; "Hesap ekle"de sadece uygulamaya eklediğin hesaplar görünüyor ve bu hesaplar her açılışta kalıcı. Google gömülü pencerede girişe izin vermediği için "Google ile giriş yap" artık uygulamanın kendi profilinde gerçek Chrome'da yapılıyor; Chrome'u kapatınca panel girişli halde tazeleniyor. Senin Chrome'un hiç açılmıyor
- **v1.4.3** — Geri alındı, yerine v1.4.4
- **v1.4.2** — Hesaplar artık yeniden giriş yapmadan, kaldırmadan ve veri taşımadan görünüyor: uygulama `Default`'ı okumakla kalmayıp kopya profilde **gerçekten çerez dosyası bulunan tüm profil klasörlerini** okuyor (önce `Default`, sonra eski sürümlerden kalan `Profile N` klasörleri; çerezler birleştirilip tekrarlar ayıklanıyor). Çerezlerini `Profile 2`'ye yazmış bir bilgisayar da uygulamayı bir sonraki açılışta hesapları görür — ne kurulum silmeye ne tekrar girişe gerek var
- **v1.4.1** — "Hesaplarım görünmüyor" düzeltmesi: hesap ekleme penceresi artık kopya profili `--profile-directory=Default` ile açıyor, yani profilin "son kullanılan profil" ayarına uymuyor; böylece girişte yazılan çerezlerle uygulamanın okuduğu çerezler aynı profil oluyor (daha önce son kullanılan profil "Profile 2" gibi olan bilgisayarlarda çerezler `Profile 2`'ye yazılıyor, uygulama ise `Default`'ı okuyordu); `__Host-` önekli çerezler (`__Host-GSID`, `__Host-3PSID` vb.) kural gereği `domain` olmadan yazılıyor, Chromium'un reddettiği bu çerezler kaybolmuyor (46/46 çerez yüklendi, 0 hata; önceden 42/46). Güncellemeden sonra bir kez "Hesap ekle" ile giriş yapmak yeterli — çerezler `Default` profiline yazılır
- **v1.4.0** — Yığın modu artık 2×2 düzende de çalışıyor (önceden sadece Custom); layout düğmeleri 1×4, 2×2, Custom sırasına getirildi ve varsayılan 1×4 oldu; "test v1" / "CHROME" rozetleri kaldırıldı; şablon düğmesi disabled yapıldı ve fareyi üzerine getirince "Otomatik Prompt şablonları - yakın gelecekte.." (dile göre) ipucu gösteriyor; Chrome hesap girişi parlatıldı (hesap seçici akışı; Chrome kapanınca çerezler sessizce yenileniyor, artık tüm panelleri aynı anda yenileyerek Google reCAPTCHA tetikleyen davranış yok); `isEnabled` kopyası düzeltilerek kalıcı `chrome-mode` ayarının gerçekten çalışması sağlandı; giriş denemelerinden kalan ölü scriptler temizlendi
- **v1.3.1** — Reflow onarımı: layout değişince panel sırası korunur (kapatılan hücrenin boşluğu alttaki değil aynı satırdaki sonraki panelle dolar); layout düğmeleri boş hücreleri varsayılan siteyle otomatik doldurmaz (performans için ▶ ile başlatılır); `reflowCells` artık immutable
- **v1.3.0** — Hücre tabanlı ızgara (ızgara değişince paneller yerinde kalır); Yer Değiştir modu (iki tıklamayla panel takası); varsayılan URL ayarı; "Hepsini Yenile" boş hücreleri varsayılan siteyle doldurur; layout düğmeleri boş hücreleri doldurur; yığın modunda araç çubuğu kırpma düzeltmesi; depolama anahtarları `all1page-*`; kompakt ikon araç çubuğu
- **v1.2.0** — Azərbaycanca kurulumcu dili; uygulama kurulum dilinde açılır; Ayarlar panellerin üstünde; açılışta gerçek OS düzeyinde ekranı kapla; tam ekran çıkışı tekrar döngüsü düzeltmesi; hazır ikon (dönüştürücü gerekmez)
- **v1.1.0** — Ayarlar menüsü, temalar, yığın modu, tasarım yenilemesi
- **v1.0.0** — İlk sürüm

---

## Azərbaycanca

<div align="center">

**All1page** hər paneli öz sessiyasını saxlayan, şəbəkədə birdən çox vebsaytı eyni anda işə salan Electron masaüstü tətbiqidir. Gemini olsun, istənilən sayt olsun — hamısını bir pəncərədə açın.

**[⬇ Yüklə (Windows)](https://github.com/OmerTTech/All1page/releases/latest)**

</div>

### Quraşdırma

1. **[Buradan](https://github.com/OmerTTech/All1page/releases/latest)** ən son `.exe` quraşdırma faylını yükləyin.
2. Quraşdırıcını işə salın — masaüstü qısayol yaradılır.
3. İlk açılışda hər paneldə Google hesabınızla daxil olun — sessiyalar qalıcıdır.

> Repo əsas səhifəsi mənbə kodlarını göstərir. İcra olunan fayl **Releases** bölməsindədir.

### Xüsusiyyətlər

- **Başlanğıc ekranı (v1.5):** tətbiq açılmadan əvvəl pəncərə sayı (və ya *Custom* sətir × sütun), sayt, sessiya rejimi, hazır iş sahələri və görünüş seçimləri — sonra tək **Tətbiqi aç** düyməsi
- **Hazır iş sahələri:** *Araşdırma masası* (birləşmiş panelli 4×5), *Süni intellekt müqayisəsi*, *Developer masası*
- **Birləşdir və ayır:** xanaları seçib bir böyük paneldə birləşdir (`Ctrl + Shift + M`, sonra `Enter`)
- **Yer dəyiş:** iki panelin yerini dəyiş (`Ctrl + Shift + S`)
- **Ultra FPS rejimi (⚡):** 20–40 pəncərə axıcı qalır
- **Panel başlıqlarını gizlə**, **yeniləmə menyusu (⟳)**, **`Ctrl + W` ilə paneli bağla**
- **Genişləndirilə bilən:** gizli əlavə nöqtələri — bax [docs/EXTENSIONS.md](docs/EXTENSIONS.md)
- **Şəbəkə növləri:** 1×4 (susmaya görə), 2×2 və ya xüsusi (məs. 1×8, 2×3, 8×4)
- **Yığın rejimi:** 2×2 və xüsusi şəbəkədə sətirlər sıxılmır; hər sətir ekran hündürlüyündə qalır, qalan panellər üçün tətbiq aşağı sürüşdürülür
- **Çoxlu hesab:** Hər panel öz qalıcı sessiyasını saxlayır — eyni anda bir neçə Google hesabı istifadə edin. Sağ yuxarıdakı hesab düyməsi ilə Chrome-dakı hesab siyahısı açılır, açıq hesaplar tətbiqə avtomatik götürülür
- **URL çubuğu:** Hər paneldə istənilən saytı/URL-i açın, təkcə Gemini yox
- **Ayarlar:** İnterfeys dili (English / Türkçe / Azərbaycanca), qaranlıq & işıqlı mövzu, şəbəkə boşluğu, tam ekran başlanğıcı, sessiyanı xatırlama
- **Yaxınlaşma:** `Ctrl + =` / `Ctrl + -` / `Ctrl + 0`
- **Tam ekran:** ⛶ düyməsi ilə keçin
- **Avtomatik gizləmə:** Üst çubuğu gizləyin; yuxarı kənara gətirdikdə görünür
- **Avtomatik yeniləmə:** Açılışda GitHub Releases-ə baxır; yeniliklər avtomatik quraşdırılır

### İnkişaf

Node.js 18+ lazımdır.

```bash
npm install                # asılılıqları qurun
npm run dev                # Vite + Electron canlı yeniləmə
npm run dev:ui             # yalnız brauzerdə UI testi
npm run start              # qur + paketləmədən açın
npm run dir                # sürətli unpacked exe (test üçün)
npm run dist               # NSIS Setup hazırlayın (release/ qovluğuna)
npm run dist:portable      # quraşdırmasız portable exe
npm run dist:publish       # build + Setup + latest.yml → GitHub Release-ə yüklə
```

### Yeni Versiya Yayımlama

```bash
npm version 1.2.1          # versiyanı təyin edin
npm run dist:publish       # build + Setup + latest.yml → GitHub Release-ə yüklə
git push && git push --tags # kodu və teqi GitHub-a göndərin
```

`GH_TOKEN` bir dəfə təyin edin (Windows davamlı):

```bash
setx GH_TOKEN "github_pat_..."
```

### Versiya tarixçəsi

- **v1.5.0** — Başlanğıc ekranı, hazır iş sahələri, panel birləşdirmə və ayırma, Ultra FPS rejimi, panel başlıqlarını gizlətmə, yeniləmə menyusu, `Ctrl + W`, gizli əlavə nöqtələri
- **v1.4.5** — Chrome üslü panel keçidi: `Ctrl+Tab` növbəti panellə keçir, `Ctrl+Shift+Tab` əvvəlki panelə, sıra isə sətır başından sağa (2×4-də 1→2→3→4→5→6→7→8). Eyni promptu hər panelyə `Ctrl+V` → `Ctrl+Tab` → `Ctrl+V` ilə, siçan istifadə etmədən yapışdıra bilərsən. 8 və daha çox paneldə də, alətlər zolağı fokusdayken də işləyir. Görünməyən panel fokus ala bilsin deyə lazım qədər sürüşdürülür
- **v1.4.4** — Tətbiq artıq sənin şəxsi Chrome profilini kopyalamır, öz boş profilini istifadə edir; "Hesab əlavə et"də yalnız tətbiqə əlavə etdiyin hesablar görünür və bu hesablar hər açılışda qalıcıdır. Google gömülü pəncərədə girişə icazə vermədiyi üçün "Google ilə giriş et" indi tətbiqin öz profilində real Chrome-da aparılır; Chrome-u bağlayanda panel girişli yenilənir. Sənin Chrome-un heç açılmır
- **v1.4.3** — Geri alındı, yerinə v1.4.4
- **v1.4.2** — Hesablar indi təkrar daxil olmadan, quraşdırmanı silmədən və məlumatı köçürmədən görünür: tətbiq sadəcə `Default`-ı oxumur, kopya profildə **həqiqətən çerez faylı olan bütün profil qovluqlarını** oxuyur (əvvəlcə `Default`, sonra köhnə versiyalardan qalan `Profile N` qovluqları; çerezlər birləşdirilir və təkrar olanlar atılır). Çerezlərini `Profile 2`-yə yazmış kompüter də tətbiqi növbəti açanda hesablarını görür — nə quraşdırmanı silmək, nə də təkrar daxil olmaq lazım deyil
- **v1.4.1** — "Hesablarım görünmür" düzeltməsi: hesab əlavə etmə pəncərəsi indi kopya profili `--profile-directory=Default` ilə açır, yəni profilin "son istifadə olunan profil" parametrinə uymur; beləliklə girişdə yazılan çerezlərlə tətbiqin oxuduğu çerezlər eyni profildə olur (əvvəllər son istifadə olunan profil "Profile 2" olan kompüterlərdə çerezlər `Profile 2`-yə yazılırdı, tətbiq isə `Default`-ı oxuyurdu); `__Host-` prefiksli çerezlər (`__Host-GSID`, `__Host-3PSID` və s.) qayda uyğun olaraq `domain` olmadan yazılır, Chromium-un rədd etdiyi bu çerezlər itmir (46/46 çerez yükləndi, 0 xəta; əvvəl 42/46). Yeniləmədən sonra bir dəfə "Hesab əlavə et" ilə daxil olmaq kifayətdir — çerezlər `Default` profilinə yazılır
- **v1.4.0** — Yığın rejimi artıq 2×2 düzənində də işləyir (əvvəlcə yalnız Xüsusi); layout düymələri 1×4, 2×2, Xüsusi sırasına gətirildi və susmaya görə 1×4 oldu; "test v1" / "CHROME" rozetləri çıxarıldı; şablon düyməsi deaktiv edildi və üzərinə gələndə "Avtomatik Prompt şablonları - yaxın gələcəkdə.." (dilə görə) ipucu göstərir; Chrome hesab girişi təkmilləşdirildi (hesab seçici axını; Chrome bağlananda çerezlər sakitcə yenilənir, artıq bütün panelləri eyni anda yeniləyib Google reCAPTCHA tetikleyən davranış yoxdur); `isEnabled` dublikatı düzəldilərək davamlı `chrome-mode` parametrinin həqiqətən işləməsi təmin edildi; giriş sınaqlarından qalan ölü skriptlər təmizləndi
- **v1.3.1** — Reflow təmiratı: layout dəyişəndə panel sırası qorunur (bağlanan xananın boşluğu aşağıdakı deyil, eyni sətirdəki sonrakı panellə dolar); layout düymələri boş xanaları defolt saytla avtomatik doldurmur (performans üçün ▶ ilə başladılır); `reflowCells` artıq immutable
- **v1.3.0** — Hücrə əsaslı qrid (qrid dəyişəndə panellər yerində qalır); Yer Dəyişdir rejimi (iki kliklə panel mübadiləsi); defolt URL parametri; "Hamısını Yenilə" boş xanaları defolt saytla doldurur; layout düymələri boş xanaları doldurur; yığın rejimində alətlər paneli kırpma düzəlişi; depolama açarları `all1page-*`; yığcam ikon alətlər paneli
- **v1.2.0** — Azərbaycanca quraşdırıcı dili; tətbiq quraşdırıcı dilində açılır; Ayarlar panellərin üstündə; açılışda real OS səviyyəli tam ekran; tam ekrandan çıxanda təkrarlanma döngüsü düzəlişi; hazır ikon (çevirici tələb olunmur)
- **v1.1.0** — Ayarlar menyusu, mövzular, yığın rejimi, dizayn yeniləməsi
- **v1.0.0** — İlk buraxılış
