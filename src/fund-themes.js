export const MAX_DISPLAYED_FUND_RETURN = 1000;

export const FUND_THEMES = [
  {
    id: 'ai',
    name: 'Yapay zeka ve çip teknolojileri',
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
    id: 'gold',
    name: 'Altın ve kıymetli madenler',
    description: 'Altın, gümüş ve diğer kıymetli madenlere odaklanan fonlar.',
    keywords: ['ALTIN', 'GUMUS', 'KIYMETLI MADEN', 'KIYMETLI METAL']
  },
  {
    id: 'dividend',
    name: 'Temettü',
    description: 'Temettü ve düzenli gelir yaklaşımına odaklanan fonlar.',
    keywords: ['TEMETTU', 'KAR PAYI', 'DUZENLI GELIR']
  },
  {
    id: 'energy',
    name: 'Enerji ve iklim',
    description: 'Enerji, yenilenebilir kaynaklar ve iklim temalı fonlar.',
    keywords: ['ENERJI', 'YENILENEBILIR', 'IKLIM', 'TEMIZ ENERJI']
  },
  {
    id: 'health',
    name: 'Sağlık ve biyoteknoloji',
    description: 'Sağlık, genetik ve biyoteknoloji şirketlerine yatırım yapan fonlar.',
    keywords: ['SAGLIK', 'GENETIK', 'BIYOTEKNOLOJI', 'ILAC', 'BIYO TEKNOLOJI']
  },
  {
    id: 'banking',
    name: 'Bankacılık ve finans',
    description: 'Bankalar, finansal hizmetler ve ödeme sistemleri temalı fonlar.',
    keywords: ['BANKA', 'BANKACILIK', 'FINANSAL TEKNOLOJI', 'ODEME SISTEM']
  },
  {
    id: 'agriculture',
    name: 'Tarım ve gıda',
    description: 'Tarım, gıda üretimi ve tarımsal emtia temalı fonlar.',
    keywords: ['TARIM', 'GIDA', 'AGRO', 'HAYVANCILIK']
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
  }).filter(group => group.members.length > 0);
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
