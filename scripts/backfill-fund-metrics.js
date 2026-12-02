/**
 * Manually backfill a small, explicitly selected set of fund metrics.
 *
 * This script is intentionally not part of any scheduled workflow. It uses
 * the provider's published retry timing and stops rather than bypassing limits.
 *
 * Usage:
 *   node scripts/backfill-fund-metrics.js --codes AAL,AAK
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'data.json');
const historyDir = path.join(root, 'data', 'fund-history');
const apiBase = 'https://api.fundfy.net/api/v1/fund/detail/graph/chart';
const maxFundsPerRun = 25;
const requestDelayMs = 3000;
const maxRetries = 3;

function parseArgs(argv) {
  const parsed = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const [key, inlineValue] = argv[index].split('=', 2);
    if (inlineValue !== undefined) parsed.set(key, inlineValue);
    else if (argv[index + 1] && !argv[index + 1].startsWith('--')) parsed.set(key, argv[++index]);
    else parsed.set(key, true);
  }
  return parsed;
}

function retryAfterMilliseconds(value) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function deriveCashFlow(history) {
  let derived = 0;
  for (let index = 0; index < history.length; index += 1) {
    const current = history[index];
    if (Number.isFinite(current.cashFlow) || index === 0) continue;
    const previous = history[index - 1];
    if (![current.totalValue, previous.totalValue, current.close, previous.close].every(Number.isFinite)
      || previous.close <= 0) continue;
    current.cashFlow = current.totalValue - (previous.totalValue * (current.close / previous.close));
    derived += 1;
  }
  return derived;
}

async function fetchSeries(kind, code) {
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 364);
  const range = `fromDate=${startDate.toISOString().slice(0, 10)}&toDate=${endDate.toISOString().slice(0, 10)}`;
  const url = `${apiBase}/${kind}/${encodeURIComponent(code)}?${range}`;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    let response;
    try {
      response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'bist-borsa-takip historical data importer',
          Referer: 'https://app.fundfy.net/'
        },
        signal: AbortSignal.timeout(30000)
      });
    } catch (error) {
      if (attempt === maxRetries) throw error;
      await wait(requestDelayMs * (2 ** attempt));
      continue;
    }

    if (response.status === 404) return [];
    if (response.status === 429) {
      const waitMs = retryAfterMilliseconds(response.headers.get('retry-after'));
      if (waitMs === null) {
        throw new Error(`${kind}/${code}: 429 yanıtında Retry-After başlığı yok; istekler durduruldu`);
      }
      if (attempt === maxRetries) throw new Error(`${kind}/${code}: Retry-After sonrası da 429 alındı`);
      console.warn(`${kind}/${code}: 429; Retry-After süresince (${Math.ceil(waitMs / 1000)} sn) bekleniyor`);
      await wait(waitMs);
      continue;
    }
    if (response.status >= 500 && response.status <= 599) {
      if (attempt === maxRetries) throw new Error(`${kind}/${code}: HTTP ${response.status}`);
      const retryAfter = retryAfterMilliseconds(response.headers.get('retry-after'));
      await wait(retryAfter ?? requestDelayMs * (2 ** attempt));
      continue;
    }
    if (!response.ok) throw new Error(`${kind}/${code}: HTTP ${response.status}`);

    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error(`${kind}/${code}: Beklenmeyen API yanıtı`);
    await wait(requestDelayMs);
    return payload
      .map(row => ({ date: String(row.date || '').slice(0, 10), value: Number(row.value) }))
      .filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(row.value));
  }
  throw new Error(`${kind}/${code}: istek denemeleri tükendi`);
}

async function backfillFund(fund) {
  const filePath = path.join(historyDir, `${fund.id}.json`);
  const saved = JSON.parse(await fs.readFile(filePath, 'utf8'));
  const history = Array.isArray(saved.history) ? saved.history : [];
  const investorSeries = await fetchSeries('daily-investors', fund.code);
  const cashFlowSeries = await fetchSeries('daily-cash-flow', fund.code);
  const investors = new Map(investorSeries.map(row => [row.date, row.value]));
  const cashFlows = new Map(cashFlowSeries.map(row => [row.date, row.value]));

  let changed = 0;
  const nextHistory = history.map(row => {
    const investorCount = investors.get(row.date);
    const cashFlow = cashFlows.get(row.date);
    if (investorCount === undefined && cashFlow === undefined) return { ...row };
    changed += 1;
    return {
      ...row,
      ...(investorCount !== undefined ? { investorCount: Math.round(investorCount) } : {}),
      ...(cashFlow !== undefined ? { cashFlow } : {})
    };
  });
  changed += deriveCashFlow(nextHistory);

  if (changed > 0) {
    const temporaryPath = `${filePath}.tmp`;
    await fs.writeFile(temporaryPath, `${JSON.stringify({ ...saved, history: nextHistory }, null, 2)}\n`);
    await fs.rename(temporaryPath, filePath);
  }
  return { code: fund.code, changed, investorRows: investorSeries.length, cashFlowRows: cashFlowSeries.length };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const requestedCodes = args.get('--codes');
  if (typeof requestedCodes !== 'string') {
    throw new Error('--codes ile en fazla 25 fon kodunu açıkça belirtin; geniş veya zamanlanmış backfill desteklenmiyor');
  }
  const codes = [...new Set(requestedCodes.split(',').map(code => code.trim().toUpperCase()).filter(Boolean))];
  if (codes.length === 0 || codes.length > maxFundsPerRun) {
    throw new Error(`Her çalıştırmada 1-${maxFundsPerRun} arası benzersiz fon kodu belirtin`);
  }

  const data = JSON.parse(await fs.readFile(dataPath, 'utf8'));
  const fundsByCode = new Map(Object.values(data.funds || {}).map(fund => [String(fund.code).toUpperCase(), fund]));
  for (let index = 0; index < codes.length; index += 1) {
    const code = codes[index];
    const fund = fundsByCode.get(code);
    if (!fund) throw new Error(`${code}: TEFAS katalogunda bulunamadı`);
    const result = await backfillFund(fund);
    console.log(`[${index + 1}/${codes.length}] ${result.code}: ${result.changed} tarih güncellendi`);
  }
}

main().catch(error => {
  console.error(`Fon metriği backfill durduruldu: ${error.message}`);
  process.exitCode = 1;
});
