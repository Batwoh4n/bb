# B&B — Telefona kurulum

B&B, 7 mantık oyununu (Yıldızlar, Denge, Patika, Sudoku, Bölmece, Birleş, Oklar) tek bir uygulamada toplar.
Toplam boyutu yaklaşık 135 KB'tır ve kurulduktan sonra internetsiz çalışır.

## 1. GitHub'da yeni depo aç (bilgisayarda)
1. Chrome'da **github.com/new** adresine git.
2. **Repository name** kutusuna `bb` yaz (küçük harflerle).
3. **Public** seçili olsun.
4. En alttaki yeşil **Create repository** düğmesine bas.

## 2. Dosyaları yükle
1. Açılan sayfada mavi **uploading an existing file** yazısına tıkla.
2. `bb` klasöründeki dosyaları seç (Ctrl + A) ve sayfaya sürükle:
   `index.html`, `engines.js`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`
   (Bu KURULUM.md dosyasını yüklemen gerekmez, yüklersen de sorun olmaz.)
3. Yeşil **Commit changes** düğmesine bas.

## 3. Yayını aç
1. Depoda **Settings → Pages** bölümüne git.
2. **Branch** kısmında **None** yerine **main** seç, **/ (root)** kalsın, **Save** de.
3. 1–2 dakika sonra oyun şu adreste açılır: **https://batwoh4n.github.io/bb/**

## 4. Telefona kur
1. Telefonda internet açıkken Chrome'u (ya da Opera'yı) aç, `batwoh4n.github.io/bb` adresine git.
2. Ana ekran açılınca 10 saniye bekle (dosyalar telefona kaydediliyor).
3. **⋮ menü → Ana ekrana ekle** (ya da **Uygulamayı yükle**) → **Yükle / Ekle**.
4. Uçak modunda B&B ikonuna dokunarak internetsiz çalıştığını dene.

## Yeni fikirler / güncelleme
1. Fikrini Claude'a söyle. Claude dosyaları günceller ve sürüm numarasını artırır
   (`index.html` içindeki `VERSION` ve `sw.js` içindeki `bb-v1` → `bb-v2` birlikte).
2. GitHub'da `bb` deposunu aç → **Add file → Upload files** → değişen dosyaları sürükle
   → **Commit changes**. Aynı isimli dosyalar otomatik olarak yenisiyle değişir.
3. 1–2 dakika bekle. Telefonda B&B'yi internet açıkken bir kez aç: yeni sürüm arka planda
   iner, ana ekrandayken uygulama kendini yeniler (gerekirse kapatıp tekrar aç).
4. Ayarlar penceresinin en altındaki "sürüm" numarasından güncellemenin geldiğini görebilirsin.

Serin, rekorların ve kayıtlı oyunların güncellemede **silinmez**.

## Notlar
- Sudoku uygulaman ile B&B birbirinden ayrıdır; kayıtları ve ayarları karışmaz.
- Seri (🔥) her gün en az bir bulmaca çözünce artar. Bir gün atlarsan sıfırlanır.
- Kayıtlar telefonun içinde tutulur. Uygulamayı silersen ya da tarayıcının
  site verilerini temizlersen seri ve rekorlar da silinir.
