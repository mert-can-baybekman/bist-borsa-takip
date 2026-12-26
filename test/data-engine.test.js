import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { FUNDS_CONFIG } from '../src/funds-config.js';
import { calculateFundPeriodReturn, deriveFundCashFlow, isQualifiedInvestorFund } from '../src/fetch-funds.js';
import { filterFundHistoryByDays, normalizeFundHistory, parseTurkishOrIsoDate } from '../src/fund-history.js';

test('deriveFundCashFlow removes the price-return effect from portfolio growth', () => {
  assert.equal(
    deriveFundCashFlow({ totalValue: 1200, close: 12 }, { totalValue: 1000, close: 10 }),
    0
  );
  assert.equal(
    deriveFundCashFlow({ totalValue: 1300, close: 12 }, { totalValue: 1000, close: 10 }),
    100
  );
  assert.equal(
    deriveFundCashFlow({ totalValue: 1300, close: 12 }, { totalValue: 1000, close: 0 }),
    null
  );
  assert.equal(
    deriveFundCashFlow({ totalValue: null, close: 12 }, { totalValue: 1000, close: 10 }),
    null
  );
});

test('fund period returns require the requested history window', () => {
  const recent = [
    { date: '2026-12-01', close: 100 },
    { date: '2026-12-26', close: 110 }
  ];

  assert.equal(calculateFundPeriodReturn(recent, 30), 10);
  assert.equal(calculateFundPeriodReturn(recent, 365), null);
  assert.equal(calculateFundPeriodReturn([{ date: '2026-12-26', close: 100 }], 7), null);
});

test('mixed ISO and Turkish fund dates retain the full selected calendar range', () => {
  const tradingDates = [];
  const cursor = new Date(Date.UTC(2026, 11, 2));
  while (tradingDates.length < 256) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) tradingDates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const source = tradingDates.map((isoDate, index) => {
    const [year, month, day] = isoDate.split('-');
    const date = index % 2 === 0 ? isoDate : `${day}.${month}.${year}`;
    return { date, close: 1 + index / 100 };
  });
  const history = normalizeFundHistory(source);

  assert.equal(parseTurkishOrIsoDate('02.12.2026').toISOString(), '2026-12-02T00:00:00.000Z');
  assert.equal(parseTurkishOrIsoDate('2026-12-02').toISOString(), '2026-12-02T00:00:00.000Z');
  assert.equal(parseTurkishOrIsoDate('31.02.2026'), null);
  assert.equal(history.length, 256);
  assert.ok(history.every((item, index) => index === 0 || history[index - 1].timestamp < item.timestamp));
  assert.ok(filterFundHistoryByDays(history, 7).length >= 5);
  assert.ok(filterFundHistoryByDays(history, 30).length >= 20);
  assert.ok(filterFundHistoryByDays(history, 30).length <= 22);
  assert.ok(filterFundHistoryByDays(history, 90).length >= 60);
  assert.ok(filterFundHistoryByDays(history, 90).length <= 65);
  assert.ok(filterFundHistoryByDays(history, 180).length >= 125);
  assert.equal(filterFundHistoryByDays(history, 365).length, 256);
});

test('GitHub Pages artifact includes the fund analysis pages and modules', () => {
  const workflow = fs.readFileSync('.github/workflows/deploy.yml', 'utf-8');
  assert.match(workflow, /src\/fund-themes\.js src\/fund-theme-history\.js src\/model-portfolios\.js _site\/src\//);
  assert.match(workflow, /python scripts\/update_tuik_cpi\.py/);
  assert.match(workflow, /git add data\/tuik-cpi\.json/);
  assert.match(workflow, /test -s _site\/src\/fund-theme-history\.js/);
  assert.match(workflow, /test -s _site\/src\/financial-analysis\.js/);
  assert.match(workflow, /karsilastirma\.html/);
  assert.match(workflow, /model-portfoy\.html/);
  assert.match(workflow, /src\/model-portfolios\.js _site\/src\//);
  assert.match(workflow, /fon-detay\.html/);
  assert.match(workflow, /fon-temalar\.html/);
  assert.ok(fs.existsSync('fon-detay.html'), 'Fund detail page must exist');
  assert.ok(fs.existsSync('fon-temalar.html'), 'Fund themes page must exist');
  assert.ok(fs.existsSync('model-portfoy.html'), 'Model portfolios page must exist');
});

test('data.json exists and adheres to the production schema', () => {
  assert.ok(fs.existsSync('./data.json'), 'data.json must exist');
  
  const raw = fs.readFileSync('./data.json', 'utf-8');
  const data = JSON.parse(raw);

  // Root fields
  assert.ok(data.updatedAt, 'updatedAt must be present');
  assert.ok(data.updatedAtFormatted, 'updatedAtFormatted must be present');
  assert.ok(data.marketSession, 'marketSession must be present');
  assert.ok(data.indices, 'indices must be present');
  assert.ok(data.stocks, 'stocks must be present');
  assert.ok(data.currencies, 'currencies must be present');
  assert.ok(data.sectorStats, 'sectorStats must be present');
  assert.ok(Array.isArray(data.topGainers), 'topGainers must be an array');
  assert.ok(Array.isArray(data.topLosers), 'topLosers must be an array');
  assert.ok(Array.isArray(data.mostActive), 'mostActive must be an array');

  // Validate XU100
  const xu100 = data.indices.XU100;
  assert.ok(xu100, 'XU100 index must exist');
  assert.ok(typeof xu100.price === 'number' && xu100.price > 0, 'XU100 price must be a positive number');
  assert.ok(typeof xu100.changePercent === 'number', 'XU100 changePercent must be numeric');
  assert.ok(Array.isArray(xu100.history) && xu100.history.length > 0, 'XU100 history must have items');

  // Validate Gram Altın
  const altin = data.indices.ALTIN;
  assert.ok(altin, 'ALTIN must exist');
  assert.ok(typeof altin.price === 'number' && altin.price > 0, 'ALTIN price must be positive');

  // Validate the complete BIST common-share universe
  const stockKeys = Object.keys(data.stocks);
  assert.ok(stockKeys.length >= 500, `Expected at least 500 BIST shares, found ${stockKeys.length}`);

  // Test individual stock schema (lightweight architecture)
  const thyao = data.stocks.THYAO;
  assert.ok(thyao, 'THYAO must exist');
  assert.ok(typeof thyao.price === 'number' && thyao.price > 0, 'THYAO price must be valid');
  assert.ok(thyao.name, 'THYAO name must exist');
  assert.ok(thyao.sector, 'THYAO sector must exist');
  assert.ok(typeof thyao.rsi14 === 'number' || thyao.rsi14 === null, 'rsi14 must be numeric or null');
  assert.ok(typeof thyao.sma20 === 'number' || thyao.sma20 === null, 'sma20 must be numeric or null');
  assert.ok(thyao.pivots, 'pivots must exist');
  assert.ok(thyao.returns, 'returns object must exist');
  assert.ok(Array.isArray(thyao.sparkline) && thyao.sparkline.length > 5, 'sparkline must exist on lightweight stock');

  // Validate history separation architecture
  const thyaoHistoryFile = path.join(process.cwd(), 'data', 'history', 'THYAO.json');
  assert.ok(fs.existsSync(thyaoHistoryFile), 'data/history/THYAO.json must exist');
  const thyaoHistData = JSON.parse(fs.readFileSync(thyaoHistoryFile, 'utf-8'));
  assert.ok(Array.isArray(thyaoHistData.history) && thyaoHistData.history.length > 5, 'THYAO history must be populated in history file');

  // Validate TEFAS Mutual Funds
  assert.ok(data.funds, 'data.funds must exist');
  assert.ok(data.fundStats, 'data.fundStats must exist');
  const requiredFunds = ['TGE', 'IPJ', 'AFA', 'TCD'];
  for (const fCode of requiredFunds) {
    const fund = data.funds[fCode];
    assert.ok(fund, `Fund ${fCode} must exist in data.funds`);
    assert.ok(typeof fund.price === 'number' && fund.price > 0, `${fCode} price must be positive`);
    assert.ok(typeof fund.dailyReturn === 'number', `${fCode} dailyReturn must be numeric`);
    assert.ok(typeof fund.monthlyReturn === 'number' || fund.monthlyReturn === null, `${fCode} monthlyReturn must be numeric or null`);
    assert.ok(typeof fund.yearlyReturn === 'number' || fund.yearlyReturn === null, `${fCode} yearlyReturn must be numeric or null`);
    assert.ok(fund.category, `${fCode} category must be defined`);
  }

  const pto = data.funds.PTO;
  assert.ok(pto, 'PTO must exist in the static fund catalog');
  assert.equal(pto.isin, 'TRYA1PY00537');
  assert.equal(pto.category, 'Hisse Senedi');
  assert.equal(data.fundStats.totalFundsCount, Object.keys(data.funds).length);

  const removedFunds = ['THF', 'TP2'];
  for (const code of removedFunds) {
    const yatFund = Object.values(data.funds).find(fund => fund.code === code && fund.tefasFundType === 'YAT');
    assert.equal(yatFund, undefined, `${code} must be removed from the investment-fund catalog`);
    assert.equal(fs.existsSync(path.join(process.cwd(), 'data', 'fund-history', `${code}.json`)), false, `${code} history must be removed`);
  }
  assert.ok(Object.keys(data.funds).length >= 3000, 'Fund data must contain all five TEFAS fund classes');
  assert.equal(new Set(Object.values(data.funds).map(fund => fund.id)).size, Object.keys(data.funds).length, 'TEFAS fund IDs must be unique across fund types');
  for (const kind of ['YAT', 'EMK', 'BYF', 'GYF', 'GSYF']) {
    assert.ok(Object.values(data.funds).some(fund => fund.tefasFundType === kind), `TEFAS fund class ${kind} must be included`);
  }
  for (const comparison of [...data.fundStats.topMonthlyGainers, ...data.fundStats.topYearlyGainers]) {
    const fund = Object.values(data.funds).find(item => item.code === comparison.code && item.name === comparison.name);
    assert.ok(fund, `${comparison.code} comparison entry must exist in the fund catalog`);
    assert.equal(isQualifiedInvestorFund(fund), false, `${comparison.code} qualified-investor fund must not appear in return comparisons`);
  }
  assert.equal(isQualifiedInvestorFund({ tefasFundType: 'GYF' }), true, 'GYF funds are qualified-investor funds');
  assert.equal(isQualifiedInvestorFund({ tefasFundType: 'GSYF' }), true, 'GSYF funds are qualified-investor funds');
  assert.equal(isQualifiedInvestorFund({ tefasFundType: 'YAT', name: 'ÖRNEK SERBEST FON' }), true, 'Serbest funds are qualified-investor funds');
  assert.ok(FUNDS_CONFIG.every(config => data.funds[config.code]), 'Configured investment funds must remain in the TEFAS catalog');

  const fundHistoryPath = path.join(process.cwd(), 'data', 'fund-history', 'TGE.json');
  assert.ok(fs.existsSync(fundHistoryPath), 'data/fund-history/TGE.json must exist');
  const fundHistory = JSON.parse(fs.readFileSync(fundHistoryPath, 'utf-8'));
  assert.equal(fundHistory.source, 'TEFAS', 'Fund history must come from TEFAS');
  assert.ok(Array.isArray(fundHistory.history) && fundHistory.history.length > 5, 'TGE TEFAS history must contain historical prices');
  assert.ok(fundHistory.history.every(item =>
    typeof item.date === 'string' && typeof item.close === 'number' && item.close > 0
  ), 'Fund history points must contain a date and a positive price');
});

test('PTO TEFAS history is retained so the next refresh can catch up its recent prices', () => {
  const ptoHistoryPath = path.join(process.cwd(), 'data', 'fund-history', 'PTO.json');
  assert.ok(fs.existsSync(ptoHistoryPath), 'PTO history is required for incremental TEFAS catch-up');
  const ptoHistory = JSON.parse(fs.readFileSync(ptoHistoryPath, 'utf-8'));

  assert.equal(ptoHistory.source, 'TEFAS');
  assert.ok(Array.isArray(ptoHistory.history) && ptoHistory.history.length > 200);
  assert.ok(ptoHistory.history.every(item =>
    typeof item.date === 'string' && typeof item.close === 'number' && item.close > 0
  ));
});

test('local CPI dataset contains ordered monthly TUIK observations for the comparison chart', () => {
  const cpiPath = path.join(process.cwd(), 'data', 'tuik-cpi.json');
  assert.ok(fs.existsSync(cpiPath), 'TUIK CPI history must be committed with the site data');
  const cpi = JSON.parse(fs.readFileSync(cpiPath, 'utf-8'));

  assert.equal(cpi.source, 'TÜİK');
  assert.equal(cpi.series, 'TÜFE (2025=100)');
  assert.ok(Array.isArray(cpi.history) && cpi.history.length >= 12);
  assert.ok(cpi.history.every((point, index) =>
    /^\d{4}-\d{2}-01$/.test(point.date)
      && typeof point.index === 'number'
      && point.index > 0
      && (index === 0 || cpi.history[index - 1].date < point.date)
  ), 'CPI observations must be valid, positive, and chronologically unique');
});
