/**
 * One-time Fundfy backfill for fund investor and daily cash-flow history.
 *
 * This script is intentionally not part of the daily workflow. After this
 * import, TEFAS remains the runtime source and preserves these fields.
 *
 * Usage:
 *   node scripts/backfill-fund-metrics.js
 *   node scripts/backfill-fund-metrics.js --codes AAL,AAK --concurrency 2
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'data.json');
const historyDir = path.join(root, 'data', 'fund-history');
const apiBase = 'https://api.fundfy.net/api/v1/fund/detail/graph/chart';
const days = 365;
const args = new Map(process.argv.slice(2).map((arg, index, values) => {
  const [key, value] = arg.split('=');
  return [key, value ?? values[index + 1]];
}));
const concurrency = Math.max(1, Math.min(3, Number(args.get('--concurrency') || 1)));
const requestDelayMs = Math.max(500, Number(args.get('--delay') || 1500));
const requestedCodes = args.get('--codes')
  ? new Set(String(args.get('--codes')).split(',').map(code => code.trim().toUpperCase()).filter(Boolean))
  : null;

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function dateRange() {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return `fromDate=${isoDate(start)}&toDate=${isoDate(end)}`;
}

async function fetchSeries(kind, code) {
  const url = `${apiBase}/${kind}/${encodeURIComponent(code)}?${dateRange()}`;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'bist-borsa-takip historical backfill' },
        signal: AbortSignal.timeout(30000)
      });
      if (response.status === 404) return [];
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after'));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 60000;
        await new Promise(resolve => setTimeout(resolve, waitMs));
        continue;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload)) throw new Error('Beklenmeyen Fundfy yanıtı');
      const result = payload
        .map(row => ({ date: String(row.date || '').slice(0, 10), value: Number(row.value) }))
        .filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(row.value));
      await new Promise(resolve => setTimeout(resolve, requestDelayMs));
      return result;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  return [];
}

async function backfillFund(fund) {
  const filePath = path.join(historyDir, `${fund.id}.json`);
  const saved = JSON.parse(await fs.readFile(filePath, 'utf8'));
  const history = Array.isArray(saved.history) ? saved.history : [];
  const [investorSeries, cashFlowSeries] = await Promise.all([
    fetchSeries('daily-investors', fund.code),
    fetchSeries('daily-cash-flow', fund.code)
  ]);
  const investors = new Map(investorSeries.map(row => [row.date, row.value]));
  const cashFlows = new Map(cashFlowSeries.map(row => [row.date, row.value]));
  let changed = 0;
  const nextHistory = history.map(row => {
    const investorCount = investors.get(row.date);
    const cashFlow = cashFlows.get(row.date);
    if (investorCount === undefined && cashFlow === undefined) return row;
    changed += 1;
    return {
      ...row,
      ...(investorCount !== undefined ? { investorCount: Math.round(investorCount) } : {}),
      ...(cashFlow !== undefined ? { cashFlow } : {})
    };
  });
  if (changed > 0) {
    await fs.writeFile(filePath, `${JSON.stringify({ ...saved, history: nextHistory }, null, 2)}\n`);
  }
  return { code: fund.code, changed, investorRows: investorSeries.length, cashFlowRows: cashFlowSeries.length };
}

async function main() {
  const data = JSON.parse(await fs.readFile(dataPath, 'utf8'));
  const funds = Object.values(data.funds || {}).filter(fund => !requestedCodes || requestedCodes.has(String(fund.code).toUpperCase()));
  if (funds.length === 0) throw new Error('Backfill için fon bulunamadı');
  let next = 0;
  let completed = 0;
  const worker = async () => {
    while (true) {
      const index = next++;
      if (index >= funds.length) return;
      const fund = funds[index];
      try {
        const result = await backfillFund(fund);
        completed += 1;
        console.log(`[${completed}/${funds.length}] ${result.code}: ${result.changed} tarih güncellendi`);
      } catch (error) {
        completed += 1;
        console.warn(`[${completed}/${funds.length}] ${fund.code}: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, funds.length) }, worker));
}

main().catch(error => {
  console.error(`Fundfy backfill başarısız: ${error.message}`);
  process.exitCode = 1;
});
