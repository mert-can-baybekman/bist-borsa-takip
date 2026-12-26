import test from 'node:test';
import assert from 'node:assert/strict';
import { getFundHistoryStartDate } from '../src/fetch-funds.js';

const END_DATE = new Date('2026-12-26T00:00:00.000Z');

test('catches up from the oldest saved fund history while retaining the one-year window', () => {
  const start = getFundHistoryStartDate({
    YAY: { history: [{ date: '2026-10-07', close: 1 }] },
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
