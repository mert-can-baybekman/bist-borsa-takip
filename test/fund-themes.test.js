import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFundGroups,
  isComparableFund,
  isPlausibleFundReturn,
  summarizeFundGroup
} from '../src/fund-themes.js';

test('theme grouping normalizes Turkish text and excludes qualified-investor funds', () => {
  const groups = buildFundGroups([
    { id: 'ai-fund', code: 'AI1', name: 'Yapay Zeka ve Çip Teknolojileri', category: 'Değişken & Karma', yearlyReturn: 24 },
    { id: 'gold-fund', code: 'ALT', name: 'Altın Fonu', category: 'Kıymetli Madenler', yearlyReturn: 12 },
    { id: 'venture', code: 'GSY', name: 'Teknoloji Girişim Sermayesi', category: 'Girişim Sermayesi Fonları', tefasFundType: 'GSYF', yearlyReturn: 99 },
    { id: 'free', code: 'SER', name: 'Serbest Teknoloji Fonu', category: 'Değişken & Karma', yearlyReturn: 20 }
  ]);

  assert.deepEqual(groups.find(group => group.id === 'theme:ai')?.members.map(fund => fund.code), ['AI1']);
  assert.deepEqual(groups.find(group => group.id === 'theme:gold')?.members.map(fund => fund.code), ['ALT']);
  assert.equal(groups.some(group => group.members.some(fund => ['GSY', 'SER'].includes(fund.code))), false);
  assert.equal(isComparableFund({ tefasFundType: 'GYF' }), false);
});

test('expanded theme directory retains themes with no matching funds', () => {
  const groups = buildFundGroups([]);
  assert.ok(groups.some(group => group.id === 'theme:technology'));
  assert.ok(groups.some(group => group.id === 'theme:eur-issued' && group.members.length === 0));
});

test('theme summaries use medians and ignore implausible or missing returns', () => {
  const summary = summarizeFundGroup({
    members: [
      { yearlyReturn: 10, totalValue: 100 },
      { yearlyReturn: 20, totalValue: 200 },
      { yearlyReturn: 10000, totalValue: 300 },
      { yearlyReturn: null, totalValue: 400 },
      { yearlyReturn: -101, totalValue: 500 }
    ]
  });

  assert.equal(summary.fundCount, 5);
  assert.equal(summary.measuredCount, 2);
  assert.equal(summary.medianReturn, 15);
  assert.deepEqual(summary.leaders.map(fund => fund.yearlyReturn), [20, 10]);
  assert.equal(summary.totalAssets, 1500);
  assert.equal(isPlausibleFundReturn(10000), false);
  assert.equal(isPlausibleFundReturn(-101), false);
});
