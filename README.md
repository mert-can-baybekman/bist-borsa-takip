# 📈 Borsa İstanbul (BIST) Canlı Finans Terminali & Portföy Analiz Portalı

[![CI Test Suite](https://github.com/mert-can-baybekman/bist-borsa-takip/actions/workflows/test.yml/badge.svg)](https://github.com/mert-can-baybekman/bist-borsa-takip/actions)
[![BIST Web Portalı](https://github.com/mert-can-baybekman/bist-borsa-takip/actions/workflows/deploy.yml/badge.svg)](https://github.com/mert-can-baybekman/bist-borsa-takip/actions)
[![Node.js Version](https://img.shields.io/badge/node.js-v22%2B-339933?logo=node.js)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Borsa İstanbul (**BIST 100, BIST 30, BIST Banka, BIST Sınai, BIST Bilişim**) endekslerini, 500'den fazla BIST adi payını, döviz kurlarını, kıymetli madenleri ve 3.000'den fazla TEFAS fonunu takip edip analiz etmeye yönelik statik veri mimarili web terminali ve CLI aracıdır. Veriler otomatik iş akışlarıyla yenilenir; fiyat ve geçmiş verilerinin güncelliği kaynakların yayımlama zamanına bağlıdır.

🌐 **Canlı Web Portalı:** [https://mert-can-baybekman.github.io/bist-borsa-takip/](https://mert-can-baybekman.github.io/bist-borsa-takip/)

---

## ✨ Öne Çıkan Özellikler

### 📊 1. Canlı Piyasa Terminali (`index.html`)
- ⚡ **Ayrıştırılmış Statik Veri Mimarisi (`data.json`, `data/history/`, `data/fund-history/`):** Güncel katalog ve özet metrikler `data.json` içinde tutulur; hisse ve fon fiyat geçmişleri ayrı JSON dosyalarından gerektiğinde yüklenir.
- 🏛️ **TEFAS Fon Kütüphanesi:** Yatırım, emeklilik, borsa yatırım, gayrimenkul ve girişim sermayesi fonları TEFAS'ın resmi toplu API'sinden keşfedilir. Fon geçmişleri bir yıla kadar tutulur; kısa ve uzun dönem getirileri ayrı pencerelerden hesaplanır. Getiri kıyaslamaları nitelikli yatırımcı fonlarını (GYF, GSYF ve serbest fonlar) hariç tutar.
- 🗓️ **Tarih ve Dönem Filtreleme:** ISO (`YYYY-MM-DD`), Türkçe (`DD.MM.YYYY`) ve Unix zaman damgası biçimleri UTC günlerine normalize edilir; yinelenen tarihler ayıklanır, kayıtlar eskiden yeniye sıralanır ve `1H`, `1A`, `3A`, `6A`, `1Y` seçimleri çizilen seriyle eşleştirilir.
- 🏆 **Fon Sıralama Sayfaları (`fon-siralama.html`):** En yüksek yıllık/aylık getirili ve en büyük fon kartları, arama ve sayfalama içeren kendi sıralama listelerine yönlendirir.
- 🧭 **Fon Temaları ve Kategorileri (`fon-temalar.html`):** Fonlar yatırım teması ve TEFAS kategorisine göre gruplanır; aylık/yıllık medyan getiri ile fon listeleri sunulur. Nitelikli yatırımcı fonları ve uç getiri verileri karşılaştırma özetlerine alınmaz.
- 📉 **TÜFE Karşılaştırması:** Tema/kategori performans grafikleri, resmi TÜİK TÜFE endeksiyle aynı dönem için kıyaslanır. `data/tuik-cpi.json` yayımlanan aylık gözlemler geldikçe otomatik güncellenir.
- 📈 **Fon Metrikleri:** Fon detayında yatırımcı sayısı ve günlük para giriş/çıkışı ayrı grafiklerde gösterilir. Manuel backfill yalnızca açıkça seçilen en fazla 25 fon için çalıştırılır (`node scripts/backfill-fund-metrics.js --codes AAL,AAK`); TEFAS güncellemeleri atlanan tarihleri son kayıt noktasından itibaren tamamlar ve deduplikasyonlu geçmişi sonraki çalıştırmalar için kaydeder.
- 📈 **Fon Risk Verileri:** Fon fiyatı/getirisi, büyüklük, yatırımcı sayısı ve ek risk ölçüleri günlük 300 fonluk döngüyle zenginleştirilir. Ölçüler tarihli önbellekte saklanır; API anahtarı yalnızca sunucu tarafındaki GitHub Actions adımında kullanılır.
- 📈 **Risk ve Teknik Metrikler:** Varlık detay pencereleri yıllıklandırılmış volatilite, maksimum düşüş ve Sharpe oranını gösterir. Risksiz getiri oranı kullanıcı tarafından ayarlanıp tarayıcıda saklanır (varsayılan %0). Hisselerde ayrıca SMA 20/50/200, Golden Cross/Death Cross sinyali ve 52 haftalık fiyat aralığı sunulur.
- 📈 **Tam BIST Hisse Evreni:** BIST'te işlem gören adi paylar otomatik keşfedilir ve hisse fiyat/geçmiş verileri güncel veri iş akışında yenilenir.
- ⏱️ **Canlı Seans & Geri Sayım Saati:** TSİ (UTC+3) çalışma saatlerini (Emir toplama, sürekli müzayede, kapanış seansı, hafta sonu) anlık izleyen ve seans açılış/kapanışına kalan süreyi hesaplayan akıllı motor.
- 🚥 **Kayan Piyasa Bandı (Ticker Marquee):** Endeksler, dövizler, altın, hisseler ve fonları kesintisiz kayan bantta canlı gösterim.
- 🎛️ **3 Farklı Görüntüleme Modu:**
  - **Kart Görünümü (Grid):** Mini sparkline SVG grafikleri, sayfalama (+36 Hisse yükleme), hacim rozetleri ve RSI sinyalleri.
  - **Finansal Tablo (Table):** Sembol, fiyat, 1 günlük / 1 haftalık / 1 aylık getiri, günün aralığı, RSI(14) ve hacim sıralaması.
  - **Piyasa Isı Haritası (Heatmap):** Sektör ağırlıklarına göre renk tonlamalı görsel getiri haritası.
- 🔍 **Arama & Sektör Filtreleri:** Hisse ve fon evreninde arama; BIST 30, Bankacılık, Havacılık, Holding, Sanayi, Enerji, Teknoloji, GYO, Temettü ve kişisel takip listesi filtreleri.
- ⚡ **Hızlı Önizleme Modalı:** Tıklanan hissenin 1H - 1Y geçmiş trend grafiği (on-demand lazy-load), 52 haftalık aralık çubuğu, RSI ve destek/direnç pivotları.

### 📈 2. Derinlemesine Hisse Analiz Sayfası (`hisse.html`)
- 📉 **Çok Zamanlı İnteraktif Grafik:** 1H, 1A, 3A, 6A, 1Y periyotlarında Chart.js ile dinamik kapanış çizgisi.
- 📐 **Teknik Gösterge Katmanları:** SMA 20, SMA 50 ve SMA 200 hareketli ortalama bindirmeleri.
- 📊 **Hacim ve RSI(14) İndikatör Alt Grafiği:** Aşırı alım (>70) ve aşırı satım (<30) bölgelerinin tespiti.
- 🎯 **Otomatik Pivot Seviyeleri:** Standart Floor Pivot, Direnç 1 (R1) ve Destek 1 (S1) hesaplaması.
- 🏢 **Sektör Akran Karşılaştırması:** Aynı sektörde işlem gören diğer hisselerin anlık performans özeti.

### 💼 3. Canlı Portföy & Takip Yöneticisi (`portfoy.html`)
- 🔒 **Gizlilik Odaklı Yerel Depolama (LocalStorage):** Portföy verileriniz tamamen tarayıcınızda saklanır.
- 💰 **Anlık Kâr / Zarar & Getiri Hesaplama:** Ortalama maliyet, güncel piyasa değeri ve günlük portföy değişimi.
- 🍩 **Varlık Dağılımı Donut Grafiği:** Hisselerinizin portföydeki yüzdesel ağırlıklarını görselleştirme.
- 💾 **Yedekleme & Dışa Aktarma:** Portföyü tek tıkla JSON olarak kaydetme.

### 🧮 4. Finansal Hesaplayıcı & Simülatör (`hesaplayici.html`)
- 📈 **Hisse Kâr / Zarar & Komisyon Hesaplayıcı:** Alış-satış fiyatı, lot adedi ve aracı kurum komisyonu kesintisi sonrası net kâr/zarar.
- 💱 **Canlı Döviz & Kıymetli Maden Çevirici:** TL, USD, EUR, GBP, Gram Altın (24K), Çeyrek Altın ve Gram Gümüş arasında anlık kur dönüşümü.
- 🌱 **Bileşik Getiri & Temettü Büyüme Simülatörü:** Düzenli aylık tasarruf ve bileşik faiz getiri projeksiyon grafiği.
- 🧾 **Geçmiş Yatırım Backtesti:** Herhangi bir BIST hissesi veya TEFAS fonunda tek seferlik ve aylık düzenli yatırımı 1A, 3A, 6A ya da 1Y için sınayın. Sonuçlarda yatırılan toplam, güncel değer, net kâr/zarar ve yüzde getiri; yeterli kur geçmişi varsa USD bazlı getiri de gösterilir. Komisyon, vergi, temettü ve fon alım valörü hesaba katılmaz.

### 📊 5. Varlık Karşılaştırma ve Model Portföyler
- 🔀 **Varlık Karşılaştırma (`karsilastirma.html`, `fon-detay.html`):** Karşılaştırma aracında üçe kadar hisse/fon seçin; fon detay grafiğine ise üç ek hisse/fon ekleyin. Her iki grafikte BIST 100, USD/TRY, Gram Altın ve aylık TÜFE endeksi de seçilebilir. TÜFE çizgisi seçilen dönemin başlangıcına göre kümülatif yüzde değişimi gösterir; aylık gözlemler yayımlandığı sonraki aya hizalanır ve kesikli çizgiyle sunulur. 1A, 3A, 6A ve 1Y aralıkları desteklenir.
- 🧺 **Model Portföyler (`model-portfoy.html`):** Korumacı, dengeli ve riskli örnek dağılımları geçmiş fon fiyatlarıyla test edilir. Uygun fonlar kategori ve portföy büyüklüğüne göre seçilir, kategori ağırlıkları eşit dağıtılır ve portföy ayda bir yeniden dengelenir. Komisyon, vergi, alış-satış farkı ve yönetim ücretleri modele dahil değildir; geçmişte hayatta kalan fonlarla test yapılması yanlılık oluşturabilir.

### ✉️ 6. Canlı Piyasa Bülteni (`send-newsletter.js` & `abone.html`)
- ☀️ **Hafta içi 12:00'de (TSİ):** Gönderim hafta sonları yapılmaz; Türkiye resmî tatilleri ayrıca takvim kontrolüyle atlanır. E-posta öncesinde güncel piyasa verileri alınır.

### 💻 7. Zengin Terminal CLI Arayüzü (`index.js`)
- Konsol üzerinden renkli ANSI tabloları, ASCII mini sparkline grafikleri ve anlık piyasa durumu.

```bash
# Terminal Dashboard'u başlat
node index.js

# Özel bir hissenin detaylı analizini konsolda görüntüle
node index.js THYAO
node index.js GARAN
node index.js ASELS
```

---

## 🛠️ Teknoloji Yığını

- **Frontend:** Vanilla HTML5, Modern ECMAScript (ESM), Tailwind CSS (JIT CDN), Chart.js v4
- **Backend / Veri Motoru:** Node.js v22+, Yerel Fetch API, Yahoo Finance API v8
- **Finansal Algoritmalar:** RSI(14) Wilder Smoothing, SMA(20/50), Floor Pivot Points, Compound Interest Math
- **E-Posta Servisi:** Resend API
- **Otomasyon & Dağıtım:** GitHub Actions, GitHub Pages CI/CD

---

## 🚀 Yerel Kurulum ve Çalıştırma

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/mert-can-baybekman/bist-borsa-takip.git
cd bist-borsa-takip
```

### 2. Bağımlılıkları Kurun
```bash
npm install
```

### 3. Testleri Çalıştırın
```bash
npm test
python -m pip install -r requirements.txt
python -m unittest discover -s test -p "test_*.py"
```

### 4. Güncel Verileri İndirin
```bash
npm run fetch

# Resmi aylık TÜFE serisini de yerel veri kümesine ekleyin
python -m pip install -r requirements.txt
python scripts/update_tuik_cpi.py
```

### 5. CLI Dashboard'u Başlatın
```bash
npm start
# veya belirli bir hisse için:
node index.js ASELS
```

### 6. Web Arayüzünü Tarayıcıda Açın
Herhangi bir statik sunucuyla (örn: VS Code Live Server veya `npx serve .`) `index.html` sayfasını açabilirsiniz.

---

## ⏰ GitHub Actions Otomasyonu

| İş Akışı | Zamanlama | Görev |
| :--- | :--- | :--- |
| **Piyasa Verisi, Fonlar & Dağıtım** | Hafta içi 09:30 (Piyasa öncesi fon güncellemesi) ve 10:00 - 19:00 (Her saat başı) | TÜİK TÜFE serisi gerektiğinde resmi Excel indirmesinden güncellenir; TEFAS fon geçmişindeki boşluklar tamamlanıp kaydedilir, 09:30 çalışmasında 300 fonluk risk/getiri dilimi yenilenir, borsa verileri derlenir ve site yayımlanır. |
| **Günlük Piyasa Bülteni** | Hafta içi 12:00 TSİ | Güncel verileri derleyip kayıtlı abonelere bülten e-postası iletir; Türkiye resmî tatillerinde gönderim atlanır. |
| **CI Test Suite** | Push / Pull Request | Node.js (`npm test`) ve Python (`unittest`) testlerini çalıştırır. |

Fon risk verisi yenilemesi için depo ayarlarında `Settings > Secrets and variables > Actions` bölümüne `FONOLOJI_API_KEY` adlı bir Actions secret ekleyin. Anahtar yalnızca hafta içi 09:30 iş akışında sunucu tarafında okunur; tarayıcıya veya yayımlanan dosyalara aktarılmaz. Secret tanımlı değilse yeni API isteği yapılmaz ve önceden kaydedilmiş metrikler kullanılmaya devam eder.

---

---

## 📚 Kaynakça & Teşekkürler

- **[Tefas-API](https://github.com/mertc/Tefas-API)**: Türkiye Elektronik Fon Alım Satım Platformu (TEFAS) veri modelleri, endpoint mimarisi ve fon entegrasyonu referansı için kaynak kütüphane olarak kullanılmıştır.
- **Yahoo Finance API (`yahoo-finance2`)**: BIST endeksleri ve hisseleri, döviz kurları ve emtia piyasa verileri sağlayıcısı.

---

## 📄 Yasal Uyarı

Bu sayfada ve terminal aracında sunulan borsa verileri, hisse fiyatları, yatırım fonu getirileri, teknik analiz göstergeleri ve hesaplamalar yalnızca bilgilendirme amaçlıdır. Sermaye Piyasası Kurulu (SPK) mevzuatı kapsamında yatırım danışmanlığı veya alım-satım tavsiyesi niteliği taşımaz.

---

## 👨‍💻 Geliştirici & Lisans

Geliştirici: **Mertcan Baybek**  
Lisans: [MIT](LICENSE)