export const MAX_DISPLAYED_FUND_RETURN = 1000;

export const FUND_THEMES = [
  {
    id: 'ai',
    name: 'Yapay Zeka Teknolojileri',
    description: 'Yapay zeka, robotik ve yarı iletken odaklı fonlar.',
    keywords: ['YAPAY ZEKA', 'ROBOT', 'YARI ILETKEN', 'SEMICONDUCTOR', 'CIP TEKNOLOJ']
  },
  {
    id: 'technology',
    name: 'Teknoloji',
    description: 'Teknoloji, yazılım, bilişim ve dijital dönüşüm fonları.',
    keywords: ['TEKNOLOJ', 'YAZILIM', 'BILISIM', 'SIBER', 'DIJITAL', 'BLOCKCHAIN', 'BLOKZINCIR', 'TELEKOM']
  },
  {
    id: 'metaverse',
    name: 'Metaverse ve Dijital Oyun',
    description: 'Metaverse, video oyunu ve dijital eğlence temalı fonlar.',
    keywords: ['METAVERSE', 'DIJITAL OYUN', 'VIDEO OYUN', 'OYUN TEKNOLOJ']
  },
  {
    id: 'blockchain',
    name: 'Blockchain',
    description: 'Blokzincir teknolojisi ve dijital varlık altyapılarına odaklanan fonlar.',
    keywords: ['BLOCKCHAIN', 'BLOKZINCIR']
  },
  {
    id: 'electric-vehicles',
    name: 'Elektrikli Araçlar',
    description: 'Elektrikli araç, batarya ve yeni nesil mobilite temalı fonlar.',
    keywords: ['ELEKTRIKLI ARAC', 'ELEKTRIKLI MOBILITE', 'E-MOBILITY', 'BATARYA TEKNOLOJ']
  },
  {
    id: 'health',
    name: 'Sağlık',
    description: 'Sağlık, genetik, ilaç ve biyoteknoloji odaklı fonlar.',
    keywords: ['SAGLIK', 'GENETIK', 'BIYOTEKNOLOJI', 'ILAC', 'BIYO TEKNOLOJI']
  },
  {
    id: 'energy',
    name: 'Enerji',
    description: 'Enerji üretimi, verimliliği ve iklim dönüşümü temalı fonlar.',
    keywords: ['ENERJI', 'YENILENEBILIR', 'IKLIM', 'TEMIZ ENERJI']
  },
  {
    id: 'banking',
    name: 'Bankacılık',
    description: 'Bankacılık, finansal hizmetler ve ödeme sistemleri temalı fonlar.',
    keywords: ['BANKA', 'BANKACILIK', 'FINANSAL TEKNOLOJI', 'ODEME SISTEM']
  },
  {
    id: 'tourism',
    name: 'Turizm ve Seyahat',
    description: 'Turizm, konaklama, havacılık ve seyahat sektörlerine odaklanan fonlar.',
    keywords: ['TURIZM', 'SEYAHAT', 'OTELCILIK', 'KONAKLAMA', 'HAVACILIK']
  },
  {
    id: 'agriculture',
    name: 'Tarım ve Gıda',
    description: 'Tarım, gıda üretimi ve tarımsal emtia temalı fonlar.',
    keywords: ['TARIM', 'GIDA', 'AGRO', 'HAYVANCILIK']
  },
  {
    id: 'exporters',
    name: 'İhracatçı Şirketler',
    description: 'İhracat ve yurt dışı gelirleri odağında sınıflandırılmış fonlar.',
    keywords: ['IHRACATCI', 'IHRACAT', 'EXPORT']
  },
  {
    id: 'foreign-equity',
    name: 'Yabancı Hisse',
    description: 'Yabancı şirket hisse senetlerine yatırım yapan fonlar.',
    keywords: ['YABANCI HISSE', 'YURT DISI HISSE', 'GLOBAL HISSE', 'ULUSLARARASI HISSE']
  },
  {
    id: 'bist-index',
    name: 'BIST30 - BIST100 Endeks',
    description: 'BIST 30 ve BIST 100 endekslerini izleyen fonlar.',
    keywords: ['BIST 30', 'BIST30', 'BIST 100', 'BIST100', 'XU030', 'XU100', 'ENDEKS FONU']
  },
  {
    id: 'gold',
    name: 'Altın',
    description: 'Altın ve altın bazlı yatırım araçlarına odaklanan fonlar.',
    keywords: ['ALTIN', 'KIYMETLI MADEN', 'KIYMETLI METAL']
  },
  {
    id: 'silver',
    name: 'Gümüş',
    description: 'Gümüş ve gümüş bazlı yatırım araçlarına odaklanan fonlar.',
    keywords: ['GUMUS', 'SILVER']
  },
  {
    id: 'commodities',
    name: 'Emtia',
    description: 'Enerji, tarım ve metal emtialarına yatırım yapan fonlar.',
    keywords: ['EMTIA', 'COMMODITY', 'COMMODITIES']
  },
  {
    id: 'fx',
    name: 'Döviz',
    description: 'Döviz ve yabancı para cinsi varlıklara odaklanan fonlar.',
    keywords: ['DOVIZ', 'DOLAR CINSI', 'EURO CINSI', 'DOVIZ CINSINDEN', 'USD/TRY']
  },
  {
    id: 'eurobond',
    name: 'Eurobond',
    description: 'Yurt dışı borçlanma araçlarına yatırım yapan fonlar.',
    keywords: ['EUROBOND', 'EURO BOND']
  },
  {
    id: 'usd-issued',
    name: 'Döviz Cinsinden İhraç (Dolar)',
    description: 'Dolar cinsinden ihraç edilen yatırım araçlarına odaklanan fonlar.',
    keywords: ['DOLAR CINSINDEN IHRAC', 'USD CINSINDEN IHRAC', 'DOLAR CINSI IHRAC']
  },
  {
    id: 'eur-issued',
    name: 'Döviz Cinsinden İhraç (Euro)',
    description: 'Euro cinsinden ihraç edilen yatırım araçlarına odaklanan fonlar.',
    keywords: ['EURO CINSINDEN IHRAC', 'EUR CINSINDEN IHRAC', 'EURO CINSI IHRAC']
  },
  {
    id: 'money-market',
    name: 'Para Piyasası / Nakit',
    description: 'Para piyasası ve kısa vadeli nakit yönetimi fonları.',
    keywords: ['PARA PIYASASI', 'NAKIT YONETIMI', 'LIKIT FON']
  },
  {
    id: 'dividend',
    name: 'Temettü Ödeyen Şirketler',
    description: 'Temettü ve kâr payı yaklaşımına odaklanan fonlar.',
    keywords: ['TEMETTU', 'KAR PAYI', 'DIVIDEND']
  },
  {
    id: 'tax-advantaged',
    name: 'Stopaj Avantajlı (%0)',
    description: 'Adında sıfır stopaj avantajı belirtilen fonlar.',
    keywords: ['STOPAJ AVANTAJLI', 'STOPAJ %0', 'STOPAJI SIFIR', 'SIFIR STOPAJ']
  },
  {
    id: 'bonds',
    name: 'Tahvil ve Bono',
    description: 'Tahvil, bono ve diğer borçlanma araçlarına odaklanan fonlar.',
    keywords: ['TAHVIL', 'BONO', 'BORCLANMA ARACLARI']
  },
  {
    id: 'sustainability',
    name: 'Sürdürülebilirlik',
    description: 'Çevresel, sosyal ve yönetişim kriterleri temalı fonlar.',
    keywords: ['SURDURULEBILIR', 'SUSTAINABLE', 'ESG', 'YESIL DONUSUM']
  },
  {
    id: 'participation',
    name: 'Katılım Fonları',
    description: 'Katılım esaslarına uygun yatırım yapan fonlar.',
    keywords: ['KATILIM', 'FAIZSIZ']
  },
  {
    id: 'algorithmic',
    name: 'Algoritmik Strateji',
    description: 'Algoritmik ve sistematik yatırım stratejileri kullanan fonlar.',
    keywords: ['ALGORITMIK', 'ALGORITHMIC', 'SISTEMATIK STRATEJI']
  },
  {
    id: 'statistical-arbitrage',
    name: 'İstatistiksel Arbitraj',
    description: 'İstatistiksel arbitraj stratejisi belirten fonlar.',
    keywords: ['ISTATISTIKSEL ARBITRAJ', 'ISTATIKSEL ARBITRAGE']
  },
  {
    id: 'absolute-return',
    name: 'Mutlak Getiri',
    description: 'Mutlak getiri hedefi belirten fonlar.',
    keywords: ['MUTLAK GETIRI', 'ABSOLUTE RETURN']
  },
  {
    id: 'balanced-variable',
    name: 'Dengeli Değişken',
    description: 'Dengeli değişken stratejili fonlar.',
    keywords: ['DENGELI DEGISKEN']
  },
  {
    id: 'multi-asset',
    name: 'Çoklu Varlık',
    description: 'Birden fazla varlık sınıfına yatırım yapan fonlar.',
    keywords: ['COKLU VARLIK', 'MULTI ASSET', 'MULTI-ASSET']
  },
  {
    id: 'foreign-fund-basket',
    name: 'Yabancı Fon Sepeti',
    description: 'Yabancı yatırım fonlarından oluşan fon sepetleri.',
    keywords: ['YABANCI FON SEPETI', 'YABANCI FONLAR SEPETI']
  }
];

export function isComparableFund(fund) {
  const searchableText = `${fund?.category || ''} ${fund?.name || ''}`.toLocaleUpperCase('tr-TR');
  return fund?.tefasFundType !== 'GYF'
    && fund?.tefasFundType !== 'GSYF'
    && !searchableText.includes('SERBEST');
}

export function isPlausibleFundReturn(value) {
  const parsed = Number(value);
  return value !== null && value !== undefined && value !== ''
    && Number.isFinite(parsed)
    && parsed >= -100
    && parsed <= MAX_DISPLAYED_FUND_RETURN;
}

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleUpperCase('tr-TR');
}

export function buildFundGroups(funds) {
  const comparableFunds = (Array.isArray(funds) ? funds : []).filter(isComparableFund);
  const groups = new Map();

  for (const fund of comparableFunds) {
    const category = String(fund.category || 'Diğer Fonlar').trim();
    if (!groups.has(`category:${category}`)) {
      groups.set(`category:${category}`, {
        id: `category:${category}`,
        kind: 'category',
        name: category,
        description: `${category} kategorisindeki TEFAS fonları.`
      });
    }
  }

  for (const theme of FUND_THEMES) {
    groups.set(`theme:${theme.id}`, {
      id: `theme:${theme.id}`,
      kind: 'theme',
      name: theme.name,
      description: theme.description,
      keywords: theme.keywords
    });
  }

  return [...groups.values()].map(group => {
    const members = comparableFunds.filter(fund => {
      if (group.kind === 'category') return (fund.category || 'Diğer Fonlar') === group.name;
      const search = normalizeText(`${fund.name || ''} ${fund.category || ''}`);
      return group.keywords.some(keyword => search.includes(normalizeText(keyword)));
    });
    return { ...group, members };
  }).filter(group => group.kind === 'theme' || group.members.length > 0);
}

export function summarizeFundGroup(group, returnField = 'yearlyReturn') {
  const measured = group.members
    .map(fund => fund[returnField])
    .filter(isPlausibleFundReturn);
  const leaders = group.members
    .filter(fund => isPlausibleFundReturn(fund[returnField]))
    .sort((a, b) => Number(b[returnField]) - Number(a[returnField]));
  const totalAssets = group.members.reduce((sum, fund) => {
    const value = Number(fund.totalValue);
    return sum + (Number.isFinite(value) && value > 0 ? value : 0);
  }, 0);

  return {
    fundCount: group.members.length,
    measuredCount: measured.length,
    medianReturn: median(measured.map(Number)),
    totalAssets,
    leaders
  };
}
