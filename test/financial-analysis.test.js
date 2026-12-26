import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInflationComparisonHistory,
  buildNormalizedComparisonSeries,
  calculateDcaBacktest,
  calculateRiskMetrics,
  calculateTechnicalSnapshot
} from '../src/financial-analysis.js';

function dailyHistory(closes, start = '2025-01-01') {
  const date = new Date(`${start}T00:00:00Z`);
  return closes.map(close => {
    const item = { date: date.toISOString().slice(0, 10), close };
    date.setUTCDate(date.getUTCDate() + 1);
    return item;
  });
}

test('risk metrics calculate annualized volatility and maximum drawdown safely', () => {
  const metrics = calculateRiskMetrics(dailyHistory([100, 110, 99, 108.9]), 0);
  assert.ok(metrics.annualizedVolatility > 0);
  assert.ok(Math.abs(metrics.maximumDrawdown + 10) < 1e-10);
  assert.ok(Number.isFinite(metrics.sharpeRatio));
  assert.equal(calculateRiskMetrics(dailyHistory([100, 100, 100])).sharpeRatio, null);
  assert.equal(calculateRiskMetrics([{ date: 'invalid', close: 10 }]).annualizedVolatility, null);
});

test('technical snapshot reports SMA and 52-week range without division by zero', () => {
  const history = dailyHistory(Array.from({ length: 205 }, (_, index) => 100 + index));
  const snapshot = calculateTechnicalSnapshot(history, 305);
  assert.equal(snapshot.sma20, 294.5);
  assert.equal(snapshot.sma50, 279.5);
  assert.equal(snapshot.sma200, 204.5);
  assert.equal(snapshot.rangePositionPercent, 100);
  assert.equal(snapshot.distanceFromHighPercent, 0);
  assert.equal(calculateTechnicalSnapshot(dailyHistory([12, 12]), 12).rangePositionPercent, 100);
});

test('technical snapshot detects 50/200-day golden and death crosses', () => {
  const baseline = Array(200).fill(100);
  assert.equal(calculateTechnicalSnapshot(dailyHistory([...baseline, 200])).crossSignal, 'Golden Cross');
  assert.equal(calculateTechnicalSnapshot(dailyHistory([...baseline, 50])).crossSignal, 'Death Cross');
});

test('DCA backtest invests at the first available date and monthly points', () => {
  const history = [
    { date: '2025-01-01', close: 10 },
    { date: '2025-01-31', close: 10 },
    { date: '2025-02-01', close: 20 },
    { date: '2025-03-01', close: 20 }
  ];
  const result = calculateDcaBacktest(history, { days: 365, initialAmount: 100, monthlyContribution: 100 });
  assert.equal(result.contributionCount, 3);
  assert.equal(result.totalInvested, 300);
  assert.equal(result.currentValue, 400);
  assert.equal(result.netProfit, 100);
  assert.ok(Math.abs(result.returnPercent - (100 / 3)) < 1e-10);
  assert.equal(calculateDcaBacktest(history, { days: 30, initialAmount: 0, monthlyContribution: 0 }), null);
});

test('DCA USD comparison adjusts contributions using each date USD/TRY rate', () => {
  const assetHistory = [
    { date: '2025-01-01', close: 10 },
    { date: '2025-02-01', close: 20 },
    { date: '2025-03-01', close: 20 }
  ];
  const usdHistory = [
    { date: '2025-01-01', close: 10 },
    { date: '2025-02-01', close: 20 },
    { date: '2025-03-01', close: 20 }
  ];
  const result = calculateDcaBacktest(assetHistory, {
    days: 365, initialAmount: 100, monthlyContribution: 100, usdHistory
  });
  assert.equal(result.usdInvested, 20);
  assert.equal(result.usdCurrentValue, 20);
  assert.ok(Math.abs(result.usdProfit) < 1e-10);
  assert.equal(calculateDcaBacktest(assetHistory, {
    days: 365, initialAmount: 100, monthlyContribution: 100
  }).usdProfit, null);
});

test('comparison series normalizes each asset to a zero-percent baseline', () => {
  const result = buildNormalizedComparisonSeries([
    { label: 'A', history: dailyHistory([100, 110]) },
    { label: 'B', history: dailyHistory([50, 45]) }
  ], 30);
  assert.equal(result.labels.length, 2);
  assert.deepEqual(result.datasets.map(dataset => dataset.data.map(value => Number(value.toFixed(8)))), [[0, 10], [0, -10]]);
});

test('inflation comparison cumulatively applies monthly CPI observations in the following month', () => {
  const referenceHistory = dailyHistory(Array.from({ length: 60 }, (_, index) => 100 + index), '2026-01-15');
  const inflationHistory = [
    { date: '2025-12-01', index: 100 },
    { date: '2026-01-01', index: 102 },
    { date: '2026-02-01', index: 103 },
    { date: '2026-03-01', index: 104 }
  ];
  const cpiHistory = buildInflationComparisonHistory(inflationHistory, referenceHistory, 90);
  const comparison = buildNormalizedComparisonSeries([
    { label: 'Enflasyon (TÜFE)', history: cpiHistory }
  ], 90);

  assert.deepEqual(cpiHistory.map(item => item.date), [
    '2026-01-15', '2026-02-01', '2026-03-01', '2026-03-15'
  ]);
  assert.deepEqual(comparison.datasets[0].data.map(value => Number(value.toFixed(8))), [0, 2, 3, 3]);
  assert.deepEqual(buildInflationComparisonHistory(inflationHistory, referenceHistory, 0), []);
});
