import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFundGroupPerformance, buildInflationPerformance } from '../src/fund-theme-history.js';

function makeHistory(startDate, endDate, initialPrice, totalReturn) {
  const history = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const cursor = new Date(start);
  let index = 0;
  while (cursor <= end) {
    const elapsedDays = Math.round((cursor.getTime() - start.getTime()) / 86400000);
    const date = cursor.toISOString().slice(0, 10);
    const [year, month, day] = date.split('-');
    history.push({
      date: index % 2 === 0 ? date : `${day}.${month}.${year}`,
      close: initialPrice * (1 + (totalReturn * elapsedDays / totalDays) / 100)
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    index += 1;
  }
  return history;
}

test('group performance aggregates normalized fund returns by median over a year', () => {
  const result = buildFundGroupPerformance([
    { id: 'a', history: makeHistory('2025-01-01', '2026-01-01', 100, 20) },
    { id: 'b', history: makeHistory('2025-01-01', '2026-01-01', 50, 10) }
  ]);

  assert.equal(result.fundCount, 2);
  assert.equal(result.startDate, '2025-01-01');
  assert.equal(result.endDate, '2026-01-01');
  assert.equal(result.points[0].value, 0);
  assert.ok(Math.abs(result.points.at(-1).value - 15) < 1e-9);
  assert.ok(result.points.length > 200);
});

test('group performance uses shorter histories for short windows and rejects stale series', () => {
  const shortHistory = makeHistory('2025-10-01', '2026-01-01', 100, 6);
  const fullHistory = makeHistory('2024-12-30', '2026-01-01', 100, 20);
  const shortWindow = buildFundGroupPerformance([
    { id: 'short', history: shortHistory },
    { id: 'full', history: fullHistory }
  ], 30);
  const yearWindow = buildFundGroupPerformance([
    { id: 'short', history: shortHistory },
    { id: 'full', history: fullHistory }
  ], 365);

  assert.equal(shortWindow.fundCount, 2);
  assert.equal(yearWindow.fundCount, 1);

  const stale = buildFundGroupPerformance([
    { id: 'current', history: fullHistory },
    { id: 'stale', history: makeHistory('2024-01-01', '2025-10-01', 100, 20) }
  ], 30);
  assert.equal(stale.fundCount, 1);
});

test('inflation performance normalizes monthly CPI observations to the chart window', () => {
  const result = buildInflationPerformance([
    { date: '2025-01-01', index: 100 },
    { date: '01.02.2025', index: 102 },
    { date: '2025-03-01', index: 103 },
    { date: '2025-04-01', index: 105 },
    { date: '2025-05-01', index: 0 }
  ], '2025-01-15', '2025-04-15');

  assert.deepEqual(result.points.map(point => point.date), [
    '2025-01-15',
    '2025-02-01',
    '2025-03-01',
    '2025-04-01'
  ]);
  assert.equal(result.points[0].value, 0);
  assert.ok(Math.abs(result.points[1].value - 2) < 1e-9);
  assert.ok(Math.abs(result.points.at(-1).value - 5) < 1e-9);
  assert.deepEqual(buildInflationPerformance([], '2025-01-01', '2025-04-01'), { points: [] });
});
