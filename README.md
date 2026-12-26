# 📈 Borsa İstanbul (BIST) Canlı Finans Terminali & Portföy Analiz Portalı

[![CI Test Suite](https://github.com/marijuannaa/bist-borsa-takip/actions/workflows/test.yml/badge.svg)](https://github.com/marijuannaa/bist-borsa-takip/actions)
[![BIST Web Portalı](https://github.com/marijuannaa/bist-borsa-takip/actions/workflows/deploy.yml/badge.svg)](https://github.com/marijuannaa/bist-borsa-takip/actions)
[![Node.js Version](https://img.shields.io/badge/node.js-v22%2B-339933?logo=node.js)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Borsa İstanbul (**BIST 100, BIST 30, BIST Banka, BIST Sınai, BIST Bilişim**) endekslerini, 45+ lider hisse senedini, döviz kurlarını ve kıymetli madenleri (Gram Altın, Çeyrek Altın, Gümüş) anlık, gecikmesiz ve derinlemesine teknik göstergelerle takip etmenizi sağlayan yüksek performanslı finansal web terminali ve CLI aracıdır.

🌐 **Canlı Web Portalı:** [https://marijuannaa.github.io/bist-borsa-takip/](https://marijuannaa.github.io/bist-borsa-takip/)

---

## ✨ Öne Çıkan Özellikler

### 📊 1. Canlı Piyasa Terminali (`index.html`)
- ⚡ **Ayrıştırılmış Hafif CDN Mimarisi (`data/history/`, `data/fund-history/`):** BIST adi paylarının ve tüm TEFAS fon türlerinin fiyat geçmişleri ayrı dosyalarda saklanır; grafik verileri gerektiğinde yüklenir.
- 🏛️ **TEFAS Fon Kütüphanesi:** Yatırım, emeklilik, borsa yatırım, gayrimenkul ve girişim sermayesi fonları TEFAS'ın resmi toplu API'sinden keşfedilir; fon geçmiş grafikleri 1 yıla kadar gösterilir. Getiri kıyaslamaları nitelikli yatırımcı fonlarını (GYF, GSYF ve serbest fonlar) hariç tutar.
- 🏆 **Fon Sıralama Sayfaları (`fon-siralama.html`):** En yüksek yıllık/aylık getirili ve en büyük fon kartları, arama ve sayfalama içeren kendi sıralama listelerine yönlendirir.
- 🧭 **Fon Temaları ve Kategorileri (`fon-temalar.html`):** Fonlar yatırım teması ve TEFAS kategorisine göre gruplanır; aylık/yıllık medyan getiri ile fon listeleri sunulur. Nitelikli yatırımcı fonları ve uç getiri verileri karşılaştırma özetlerine alınmaz.
- 📉 **TÜFE Karşılaştırması:** Tema/kategori performans grafikleri, resmi TÜİK TÜFE endeksiyle aynı dönem için kıyaslanır. `data/tuik-cpi.json` yayımlanan aylık gözlemler geldikçe otomatik güncellenir.
- 📈 **Fon Metrikleri:** Fon detayında yatırımcı sayısı ve günlük para giriş/çıkışı ayrı grafiklerde gösterilir. Manuel backfill yalnızca açıkça seçilen en fazla 25 fon için çalıştırılır (`node scripts/backfill-fund-metrics.js --codes AAL,AAK`); TEFAS güncellemeleri atlanan tarihleri son kayıt noktasından itibaren tamamlar ve deduplikasyonlu geçmişi sonraki çalıştırmalar için kaydeder.
- 📈 **Tam BIST Hisse Evreni:** BIST'te işlem gören adi paylar otomatik keşfedilir ve hisse fiyat/geçmiş verileri piyasa veri sağlayıcısından güncellenir.
- ⏱️ **Canlı Seans & Geri Sayım Saati:** TSİ (UTC+3) çalışma saatlerini (Emir toplama, sürekli müzayede, kapanış seansı, hafta sonu) anlık izleyen ve seans açılış/kapanışına kalan süreyi hesaplayan akıllı motor.
- 🚥 **Kayan Piyasa Bandı (Ticker Marquee):** Endeksler, dövizler, altın, hisseler ve fonları kesintisiz kayan bantta canlı gösterim.
- 🎛️ **3 Farklı Görüntüleme Modu:**
  - **Kart Görünümü (Grid):** Mini sparkline SVG grafikleri, sayfalama (+36 Hisse yükleme), hacim rozetleri ve RSI sinyalleri.
  - **Finansal Tablo (Table):** Sembol, fiyat, 1 günlük / 1 haftalık / 1 aylık getiri, günün aralığı, RSI(14) ve hacim sıralaması.
  - **Piyasa Isı Haritası (Heatmap):** Sektör ağırlıklarına göre renk tonlamalı görsel getiri haritası.
- 🔍 **Canlı Arama & Sektör Filtreleri:** 100+ hisse ve fon için anlık çift yönlü arama, BIST 30, Bankacılık, Havacılık, Holding, Sanayi, Enerji, Teknoloji, GYO, Temettü ve Kişisel Takip Listesi sekmeleri.
- ⚡ **Hızlı Önizleme Modalı:** Tıklanan hissenin 1H - 1Y geçmiş trend grafiği (on-demand lazy-load), 52 haftalık aralık çubuğu, RSI ve destek/direnç pivotları.

### 📈 2. Derinlemesine Hisse Analiz Sayfası (`hisse.html`)
- 📉 **Çok Zamanlı İnteraktif Grafik:** 1H, 1A, 3A, 6A, 1Y periyotlarında Chart.js ile dinamik kapanış çizgisi.
- 📐 **Teknik Gösterge Katmanları:** SMA (20 Günlük) ve SMA (50 Günlük) hareketli ortalama bindirmeleri.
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

### ✉️ 5. Canlı Piyasa Bülteni (`send-newsletter.js` & `abone.html`)
- ☀️ **İş Günleri 12:00'de (TSİ):** Hafta sonları ve Türkiye resmî tatillerinde gönderim yapılmaz; gönderimden önce güncel piyasa verileri alınır.

### 💻 6. Zengin Terminal CLI Arayüzü (`index.js`)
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
git clone https://github.com/marijuannaa/bist-borsa-takip.git
cd bist-borsa-takip
```

### 2. Bağımlılıkları Kurun
```bash
npm install
```

### 3. Testleri Çalıştırın
```bash
npm test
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
| **Piyasa Verisi, Fonlar & Dağıtım** | Hafta içi 09:30 (Piyasa öncesi fon güncellemesi) ve 10:00 - 19:00 (Her saat başı) | TÜİK TÜFE serisi gerektiğinde resmi Excel indirmesinden güncellenir; TEFAS fon geçmişindeki boşluklar tamamlanıp kaydedilir, borsa verileri derlenir ve site yayımlanır. |
| **Günlük Piyasa Bülteni** | Her gün 12:00 TSİ | Güncel verileri derleyip kayıtlı abonelere bülten e-postası iletir. |
| **CI Test Suite** | Push / Pull Request | Tüm birim testleri (`npm test`) otomatik çalıştırır. |

---

---

## 📚 Kaynakça & Teşekkürler

- **[Tefas-API](https://github.com/mertc/Tefas-API)**: Türkiye Elektronik Fon Alım Satım Platformu (TEFAS) veri modelleri, endpoint mimarisi ve fon entegrasyonu referansı için kaynak kütüphane olarak kullanılmıştır.
- **Yahoo Finance API (`yahoo-finance2`)**: BIST endeksleri, 100+ hisse senedi, döviz kurları ve emtia piyasa verileri sağlayıcısı.

---

## 📄 Yasal Uyarı

Bu sayfada ve terminal aracında sunulan borsa verileri, hisse fiyatları, yatırım fonu getirileri, teknik analiz göstergeleri ve hesaplamalar yalnızca bilgilendirme amaçlıdır. Sermaye Piyasası Kurulu (SPK) mevzuatı kapsamında yatırım danışmanlığı veya alım-satım tavsiyesi niteliği taşımaz.

---

## 👨‍💻 Geliştirici & Lisans

Geliştirici: **Mertcan Baybek**  
Lisans: [MIT](LICENSE)