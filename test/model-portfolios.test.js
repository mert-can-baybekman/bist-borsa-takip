import test from 'node:test';
import assert from 'node:assert/strict';
import {
  backtestModelPortfolio,
  getModelCandidateFunds,
  MODEL_PORTFOLIOS,
  selectModelAssets
} from '../src/model-portfolios.js';

function makeHistory(startDate, endDate = '2026-01-01', priceAtDay = elapsedDays => 100 + elapsedDays / 10) {
  const history = [];
  const current = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  while (current <= end) {
    const elapsedDays = Math.round((current.getTime() - new Date(`${startDate}T00:00:00Z`).getTime()) / 86400000);
    history.push({
      date: current.toISOString().slice(0, 10),
      close: priceAtDay(elapsedDays)
    });
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return history;
}

test('model allocations total 100 percent', () => {
  for (const model of MODEL_PORTFOLIOS) {
    const total = Object.values(model.allocations).reduce((sum, weight) => sum + weight, 0);
    assert.equal(total, 100, `${model.name} allocation total`);
  }
});

test('model candidates exclude implausible and non-comparable funds', () => {
  const candidates = getModelCandidateFunds([
    { id: 'good', category: 'Para Piyasası', yearlyReturn: 20, totalValue: 100 },
    { id: 'outlier', category: 'Para Piyasası', yearlyReturn: 1001, totalValue: 1000 },
    { id: 'private', category: 'Para Piyasası', name: 'SERBEST Fon', yearlyReturn: 20, totalValue: 2000 },
    { id: 'wrong-category', category: 'Other', yearlyReturn: 20, totalValue: 3000 }
  ]);
  assert.deepEqual(candidates.map(fund => fund.id), ['good']);
});

test('asset selection ranks eligible funds and distributes category weights equally', () => {
  const model = MODEL_PORTFOLIOS.find(item => item.id === 'balanced');
  const funds = [];
  const histories = {};
  for (const category of Object.keys(model.allocations)) {
    for (let rank = 1; rank <= 4; rank += 1) {
      const id = `${category}-${rank}`;
      funds.push({
        id,
        code: id,
        name: id,
        category,
        yearlyReturn: 12,
        totalValue: 500 - rank
      });
      histories[id] = makeHistory('2025-01-01');
    }
  }

  const selected = selectModelAssets(model, funds, histories);
  assert.equal(selected.complete, true);
  assert.equal(selected.assets.length, 12);
  assert.ok(Math.abs(selected.totalWeight - 1) < 1e-9);
  for (const [category, categoryWeight] of Object.entries(model.allocations)) {
    const assets = selected.assets.filter(asset => asset.category === category);
    assert.equal(assets.length, 3);
    assert.ok(assets.every(asset => Math.abs(asset.weight - categoryWeight / 300) < 1e-12));
    assert.ok(assets.every(asset => !asset.id.endsWith('-4')));
  }
});

test('backtest starts when the last asset becomes available within the year tolerance', () => {
  const assets = [
    { id: 'early', weight: 0.5, history: makeHistory('2025-01-01') },
    { id: 'later', weight: 0.5, history: makeHistory('2025-01-05') }
  ];
  const result = backtestModelPortfolio(assets, 10000);

  assert.ok(result);
  assert.equal(result.startDate, '2025-01-05');
  assert.equal(result.endDate, '2026-01-01');
  assert.ok(result.returns[30] > 0);
  assert.ok(result.currentValue > 10000);
  assert.equal(result.maximumDrawdown, 0);
});

test('backtest rejects invalid investment, incomplete weights, and short histories', () => {
  const validHistory = makeHistory('2025-01-01');
  assert.equal(backtestModelPortfolio([{ weight: 1, history: validHistory }], 0), null);
  assert.equal(backtestModelPortfolio([
    { weight: 0.6, history: validHistory },
    { weight: 0.3, history: validHistory }
  ]), null);
  assert.equal(backtestModelPortfolio([
    { weight: 1, history: [{ date: '2025-12-01', close: 100 }] }
  ]), null);
});

test('drawdown metrics use the selected period rather than all available history', () => {
  const history = makeHistory('2025-01-01', '2026-01-01', day => day >= 100 && day <= 120 ? 80 : 100);
  const result = backtestModelPortfolio([{ weight: 1, history }]);

  assert.ok(result);
  assert.equal(result.drawdowns[30], 0);
  assert.ok(Math.abs(result.drawdowns[365] + 20) < 1e-9);
  assert.equal(result.maximumDrawdown, result.drawdowns[365]);
});
