import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { syncFundRiskMetrics } from '../scripts/sync-fund-risk-metrics.js';

function createWorkspace(funds, cache = null) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fund-risk-metrics-'));
  fs.mkdirSync(path.join(rootDir, '.github'), { recursive: true });
  fs.writeFileSync(path.join(rootDir, 'data.json'), JSON.stringify({ funds }, null, 2));
  if (cache) {
    fs.writeFileSync(path.join(rootDir, '.github', 'fund-risk-cache.json'), JSON.stringify(cache, null, 2));
  }
  return rootDir;
}

function readWorkspaceJson(rootDir, relativePath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relativePath), 'utf8'));
}

function cleanup(rootDir) {
  fs.rmSync(rootDir, { recursive: true, force: true });
}

function apiResponse(code) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      fund: {
        code,
        current_date: '2026-10-07',
        current_price: 12.3456789,
        return_1d: 0.025,
        return_1w: 0.04,
        return_1m: 0.08,
        return_3m: 0.12,
        return_6m: 0.18,
        return_1y: 0.25,
        risk_score: 6,
        volatility_90: 0.205798,
        sharpe_90: 1.2345,
        max_drawdown_1y: -0.132727,
        real_return_1y: 0.05,
        aum: 123456789,
        investor_count: 19300
      }
    })
  };
}

test('rotates through supported fund types and applies normalized API metrics', async () => {
  const rootDir = createWorkspace({
    A: { id: 'A', code: 'A', tefasFundType: 'YAT', updatedDate: '2026-10-06' },
    B: { id: 'B', code: 'B', tefasFundType: 'YAT', updatedDate: '2026-10-06' },
    E: { id: 'E', code: 'E', tefasFundType: 'EMK', updatedDate: '2026-10-06' },
    ETF: { id: 'ETF', code: 'ETF', tefasFundType: 'BYF', updatedDate: '2026-10-06' },
    G: { id: 'G', code: 'G', tefasFundType: 'GYF', updatedDate: '2026-10-06' }
  });
  const requested = [];
  const logger = { info() {}, warn() {} };
  const options = {
    rootDir,
    apiKey: 'test-secret',
    batchSize: 1,
    requestIntervalMs: 0,
    sleep: async () => {},
    now: () => new Date('2026-10-08T06:30:00.000Z'),
    logger,
    request: async (url, init) => {
      requested.push({ url, init });
      return apiResponse(decodeURIComponent(url.split('/').pop()));
    }
  };

  try {
    await syncFundRiskMetrics(options);
    await syncFundRiskMetrics(options);

    assert.deepEqual(requested.map(item => item.url.split('/').pop()), ['A', 'B']);
    assert.equal(requested[0].init.headers['X-API-Key'], 'test-secret');

    const result = readWorkspaceJson(rootDir, 'data.json');
    assert.equal(result.funds.A.price, 12.345679);
    assert.equal(result.funds.A.dailyReturn, 2.5);
    assert.equal(result.funds.A.yearlyReturn, 25);
    assert.equal(result.funds.A.totalValue, 123456789);
    assert.equal(result.funds.A.investorCount, 19300);
    assert.equal(result.funds.A.riskLevel, 6);
    assert.deepEqual(result.funds.A.riskMetrics, {
      asOfDate: '2026-10-07',
      riskScore: 6,
      volatility90: 20.58,
      sharpe90: 1.2345,
      maxDrawdown1y: -13.27,
      realReturn1y: 5
    });
    assert.equal(result.funds.G.riskMetrics, undefined);
    assert.equal(readWorkspaceJson(rootDir, '.github/fund-risk-cache.json').nextIndex, 2);
  } finally {
    cleanup(rootDir);
  }
});

test('applies cached risk metrics without replacing newer TEFAS values when the key is absent', async () => {
  const rootDir = createWorkspace({
    A: {
      id: 'A',
      code: 'A',
      tefasFundType: 'YAT',
      updatedDate: '2026-10-08',
      price: 99,
      dailyReturn: 1
    }
  }, {
    version: 1,
    nextIndex: 0,
    items: {
      A: {
        currentDate: '2026-10-07',
        price: 12,
        dailyReturn: 3,
        riskMetrics: { asOfDate: '2026-10-07', volatility90: 20 }
      }
    }
  });
  const logger = { info() {}, warn() {} };

  try {
    const result = await syncFundRiskMetrics({
      rootDir,
      apiKey: '',
      logger,
      request: async () => {
        throw new Error('A missing key must not make an API request.');
      }
    });

    assert.equal(result.fetched, 0);
    assert.equal(readWorkspaceJson(rootDir, 'data.json').funds.A.price, 99);
    assert.equal(readWorkspaceJson(rootDir, 'data.json').funds.A.dailyReturn, 1);
    assert.deepEqual(readWorkspaceJson(rootDir, 'data.json').funds.A.riskMetrics, {
      asOfDate: '2026-10-07',
      volatility90: 20
    });
  } finally {
    cleanup(rootDir);
  }
});
