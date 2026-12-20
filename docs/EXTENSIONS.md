# All1page eklentileri (extensions)

All1page genel amaçlı bir araçtır: tek pencerede çok sayıda site, her panel kendi oturumuyla. Belirli bir iş için (ör. aynı metni birçok yapay zekâ penceresine dağıtmak, sonuçları toplamak) özel bir sürüm üretmek istediğinde bu iskeleti kullanırsın. Eklentiler **varsayılan olarak kapalıdır** ve kapalıyken arayüzde hiçbir iz bırakmaz.

## Neler hazır

| Parça | Nerede | Ne işe yarar |
|---|---|---|
| Kayıt | `app/src/extensions/registry.js` | Hangi eklentilerin açık olduğunu belirler |
| Araç çubuğu düğmesi | `Toolbar.jsx` → `extensions` prop'u | Açık her eklenti için bir düğme çizer |
| Açılır pencere | eklentinin `Panel` bileşeni | Düğmeye basınca açılır; açıkken native paneller gizlenir |
| İlerleme şeridi | `App.jsx` → `extProgress` | Üstte "3/14 yapıştırılıyor…" şeridi; iş sürerken çubuk gizlenmez |
| Ana süreç köprüsü | `electron/extensions/*.js` + `preload.js` | Panellere metin yazma, Enter gönderme vb. |

## Örnek: `broadcast`

Aynı metni görsel sıradaki tüm açık panellerin metin kutusuna yazar ve isteğe bağlı olarak hepsinde Enter'a basar.

Açmak için ikisinden biri:

```bash
# 1) Ortam değişkeni (Windows PowerShell)
$env:ALL1PAGE_EXTENSIONS="broadcast"; npm run dev

# 2) Uygulama içindeyken geliştirici konsolu (Ctrl+Shift+I)
localStorage.setItem("all1page-extensions-v1", JSON.stringify(["broadcast"]))
```

## Yeni eklenti eklemek

1. `app/src/extensions/<ad>/index.js` oluştur:

   ```js
   import MyPanel from "./MyPanel";
   export default { id: "<ad>", titleKey: "<i18n anahtarı>", icon: "★", Panel: MyPanel };
   ```

2. `registry.js` içindeki `EXTENSIONS` listesine ekle.
3. Ana süreçte iş gerekiyorsa `electron/extensions/<ad>.js` yaz, `main.js` içinde `register(ipcMain, ctx)` ile bağla ve `preload.js`'e köprü fonksiyonunu ekle.
4. `Panel` bileşeni şu prop'ları alır: `open`, `onClose`, `lang`, `panelIds` (görsel sıradaki panel id'leri), `onProgress({ done, total } | null)`.

Bu yapı sayesinde All1page'in çekirdeğine dokunmadan, yapay zekâ yardımıyla da kolayca belirli bir soruna odaklı özel bir uygulama türetilebilir.
