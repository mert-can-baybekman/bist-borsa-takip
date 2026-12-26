import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchTefasFunds, getFundHistoryStartDate } from '../src/fetch-funds.js';
import { buildFundGroups } from '../src/fund-themes.js';

const END_DATE = new Date('2026-12-26T00:00:00.000Z');

test('catches up from the oldest saved fund history while retaining the one-year window', () => {
  const start = getFundHistoryStartDate({
    PTO: { history: [{ date: '2026-10-07', close: 1 }] },
    TGE: { history: [{ date: '2026-12-24', close: 1 }] }
  }, END_DATE);

  assert.equal(start.toISOString().slice(0, 10), '2026-10-08');
});

test('uses the normal seven-day incremental window when saved histories are current', () => {
  const start = getFundHistoryStartDate({
    YAY: { history: [{ date: '2026-12-25', close: 1 }] }
  }, END_DATE);

  assert.equal(start.toISOString().slice(0, 10), '2026-12-20');
});

test('starts with one year of history when no prior data exists', () => {
  const start = getFundHistoryStartDate({}, END_DATE);

  assert.equal(start.toISOString().slice(0, 10), '2025-12-27');
});

test('caps catch-up requests to the latest one-year chart window', () => {
  const start = getFundHistoryStartDate({
    YAY: { history: [{ date: '2024-01-01', close: 1 }] }
  }, END_DATE);

  assert.equal(start.toISOString().slice(0, 10), '2025-12-27');
});

test('PTO is fetched into the fund catalog and dividend theme', async () => {
  const originalFetch = globalThis.fetch;
  const latestDate = new Date().toISOString().slice(0, 10);
  const previousDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const fundsByType = {
    YAT: {
      fonKodu: 'PTO',
      fonUnvan: 'PARDUS PORTFÖY TEMETTÜ ÖDEYEN ŞİRKETLER HİSSE SENEDİ FONU',
      fiyat: 1.86
    },
    EMK: { fonKodu: 'EMK1', fonUnvan: 'ÖRNEK EMEKLİLİK FONU', fiyat: 1.1 },
    BYF: { fonKodu: 'BYF1', fonUnvan: 'ÖRNEK BORSA YATIRIM FONU', fiyat: 1.2 },
    GYF: { fonKodu: 'GYF1', fonUnvan: 'ÖRNEK GAYRİMENKUL FONU', fiyat: 1.3 },
    GSYF: { fonKodu: 'GSYF1', fonUnvan: 'ÖRNEK GİRİŞİM SERMAYESİ FONU', fiyat: 1.4 }
  };
  for (const fund of Object.values(fundsByType)) {
    fund.tarih = latestDate;
    fund.portfoyBuyukluk = 100000;
    fund.kisiSayisi = 100;
    fund.tedPaySayisi = 1000;
  }

  globalThis.fetch = async (_url, options) => {
    const { fonTipi } = JSON.parse(options.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({ resultList: [fundsByType[fonTipi]] })
    };
  };

  try {
    const result = await fetchTefasFunds({}, {
      previousHistories: {
        PTO: {
          kind: 'YAT',
          code: 'PTO',
          history: [{ date: previousDate, close: 1.85 }]
        }
      },
      includeFullHistory: false
    });

    assert.equal(result.funds.PTO?.name, fundsByType.YAT.fonUnvan);
    assert.equal(result.funds.PTO?.category, 'Hisse Senedi');
    assert.equal(result.fundHistories.PTO?.[0].close, 1.85);
    assert.equal(result.fundHistories.PTO?.at(-1).close, 1.86);
    assert.ok(buildFundGroups(Object.values(result.funds))
      .find(group => group.id === 'theme:dividend')
      .members.some(fund => fund.code === 'PTO'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
