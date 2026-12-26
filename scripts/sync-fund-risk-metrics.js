import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API_BASE_URL = 'https://fonoloji.com/v1';
const CACHE_RELATIVE_PATH = path.join('.github', 'fund-risk-cache.json');
const SUPPORTED_FUND_TYPES = new Set(['YAT', 'EMK', 'BYF']);
const DEFAULT_BATCH_SIZE = 300;
const DEFAULT_REQUEST_INTERVAL_MS = 2100;
const MAX_RETRIES = 2;

function readJson(filePath, missingValue = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return missingValue;
    throw error;
  }
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function asPercent(value) {
  const number = finiteNumber(value);
  return number === null ? null : Number((number * 100).toFixed(2));
}

function validDate(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function validateCache(cache) {
  if (cache === null) return { version: 1, nextIndex: 0, items: {} };
  if (cache.version !== 1 || !Number.isInteger(cache.nextIndex) || cache.nextIndex < 0
    || !cache.items || typeof cache.items !== 'object' || Array.isArray(cache.items)) {
    throw new Error('Fon risk önbelleği beklenen biçimde değil.');
  }
  return cache;
}

function eligibleCodes(funds) {
  return [...new Set(Object.values(funds || {})
    .filter(fund => SUPPORTED_FUND_TYPES.has(fund?.tefasFundType))
    .map(fund => String(fund?.code || '').trim().toUpperCase())
    .filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
}

function normalizeProfile(profile, expectedCode, fetchedAt) {
  if (!profile || typeof profile !== 'object'
    || String(profile.code || '').toUpperCase() !== expectedCode) {
    throw new Error(`Fon API yanıtı ${expectedCode} koduyla eşleşmiyor.`);
  }
  if (!validDate(profile.current_date)) {
    throw new Error(`${expectedCode} fonu için geçerli fiyat tarihi dönmedi.`);
  }

  const price = finiteNumber(profile.current_price);
  if (price === null || price <= 0) {
    throw new Error(`${expectedCode} fonu için geçerli fiyat dönmedi.`);
  }

  const riskScore = finiteNumber(profile.risk_score);
  const aum = finiteNumber(profile.aum);
  const investorCount = finiteNumber(profile.investor_count);
  const metrics = {
    asOfDate: profile.current_date,
    riskScore: riskScore !== null && riskScore >= 1 && riskScore <= 7
      ? Math.round(riskScore)
      : null,
    volatility90: asPercent(profile.volatility_90),
    sharpe90: finiteNumber(profile.sharpe_90),
    maxDrawdown1y: asPercent(profile.max_drawdown_1y),
    realReturn1y: asPercent(profile.real_return_1y)
  };

  return {
    currentDate: profile.current_date,
    fetchedAt,
    price: Number(price.toFixed(6)),
    dailyReturn: asPercent(profile.return_1d),
    weeklyReturn: asPercent(profile.return_1w),
    monthlyReturn: asPercent(profile.return_1m),
    threeMonthReturn: asPercent(profile.return_3m),
    sixMonthReturn: asPercent(profile.return_6m),
    yearlyReturn: asPercent(profile.return_1y),
    totalValue: aum === null ? null : Math.round(aum),
    investorCount: investorCount === null ? null : Math.round(investorCount),
    riskMetrics: metrics
  };
}

function retryAfterMilliseconds(response) {
  const value = response.headers?.get?.('retry-after');
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? 0 : Math.max(0, date - Date.now());
}

function apiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function fetchProfile(code, {
  apiKey,
  request,
  beforeRequest,
  sleep,
  requestIntervalMs
}) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    await beforeRequest();
    const response = await request(`${API_BASE_URL}/funds/${encodeURIComponent(code)}`, {
      headers: {
        Accept: 'application/json',
        'X-API-Key': apiKey
      }
    });

    if (response.status === 404) return null;
    if (response.status === 401 || response.status === 403) {
      throw apiError(`Fon API kimlik doğrulaması başarısız oldu (HTTP ${response.status}).`, response.status);
    }
    if (response.ok) return response.json();

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw apiError(`Fon API isteği başarısız oldu (HTTP ${response.status}).`, response.status);
    }

    const retryAfter = retryAfterMilliseconds(response);
    if (response.status === 429 && retryAfter > 30000) {
      throw apiError(`Fon API kotası veya hız sınırı nedeniyle isteği erteledi (HTTP ${response.status}).`, response.status);
    }
    await sleep(Math.max(requestIntervalMs, retryAfter, 750 * (attempt + 1)));
  }
  return null;
}

function applyCachedMetrics(data, cache) {
  let applied = 0;
  for (const fund of Object.values(data.funds || {})) {
    const snapshot = cache.items[fund?.code?.toUpperCase()];
    if (!snapshot) continue;

    fund.riskMetrics = snapshot.riskMetrics;
    const canOverlayLatestValues = validDate(snapshot.currentDate)
      && (!validDate(fund.updatedDate) || snapshot.currentDate >= fund.updatedDate);
    if (!canOverlayLatestValues) continue;

    const fields = [
      ['price', snapshot.price],
      ['dailyReturn', snapshot.dailyReturn],
      ['weeklyReturn', snapshot.weeklyReturn],
      ['monthlyReturn', snapshot.monthlyReturn],
      ['threeMonthReturn', snapshot.threeMonthReturn],
      ['yearlyReturn', snapshot.yearlyReturn],
      ['totalValue', snapshot.totalValue],
      ['investorCount', snapshot.investorCount],
      ['riskLevel', snapshot.riskMetrics?.riskScore]
    ];
    for (const [field, value] of fields) {
      if (finiteNumber(value) !== null) fund[field] = value;
    }
    applied += 1;
  }
  return applied;
}

export async function syncFundRiskMetrics({
  rootDir = process.cwd(),
  apiKey = process.env.FONOLOJI_API_KEY,
  request = globalThis.fetch,
  batchSize = DEFAULT_BATCH_SIZE,
  requestIntervalMs = DEFAULT_REQUEST_INTERVAL_MS,
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  now = () => new Date(),
  logger = console
} = {}) {
  if (typeof request !== 'function') throw new Error('Fon API için fetch desteği gerekli.');
  if (!Number.isInteger(batchSize) || batchSize < 1) throw new Error('Fon API toplu işlem boyutu geçersiz.');
  if (!Number.isFinite(requestIntervalMs) || requestIntervalMs < 0) {
    throw new Error('Fon API istek aralığı geçersiz.');
  }

  const dataPath = path.join(rootDir, 'data.json');
  const cachePath = path.join(rootDir, CACHE_RELATIVE_PATH);
  const data = readJson(dataPath);
  if (!data || !data.funds || typeof data.funds !== 'object') {
    throw new Error('Fon kataloğu data.json içinde bulunamadı.');
  }
  const cache = validateCache(readJson(cachePath));
  const codes = eligibleCodes(data.funds);
  const startIndex = codes.length ? cache.nextIndex % codes.length : 0;
  const count = Math.min(batchSize, codes.length);
  const timestamp = now().toISOString();
  let processed = 0;
  let fetched = 0;
  let missing = 0;
  let cacheChanged = false;

  if (apiKey && count > 0) {
    let nextRequestAt = 0;
    const beforeRequest = async () => {
      const currentTime = Date.now();
      const scheduledTime = Math.max(currentTime, nextRequestAt);
      nextRequestAt = scheduledTime + requestIntervalMs;
      await sleep(Math.max(0, scheduledTime - currentTime));
    };

    for (let offset = 0; offset < count; offset += 1) {
      const code = codes[(startIndex + offset) % codes.length];
      let response;
      try {
        response = await fetchProfile(code, {
          apiKey,
          request,
          beforeRequest,
          sleep,
          requestIntervalMs
        });
      } catch (error) {
        if (error.status === 401 || error.status === 403
          || (error.status && error.status !== 429 && error.status < 500)) {
          throw error;
        }
        logger.warn(`Fon metrikleri güncellenemedi (${code}): ${error.message}. Kalan kodlar sonraki çalıştırmaya bırakıldı.`);
        break;
      }

      processed += 1;
      if (!response) {
        missing += 1;
        continue;
      }

      const profile = normalizeProfile(response.fund, code, timestamp);
      cache.items[code] = profile;
      fetched += 1;
      cacheChanged = true;
    }

    if (processed > 0) {
      cache.nextIndex = (startIndex + processed) % codes.length;
      cache.updatedAt = timestamp;
      cacheChanged = true;
    }
  } else if (!apiKey) {
    logger.info('FONOLOJI_API_KEY tanımlı değil; yeni veri isteği atlanıyor, kayıtlı metrikler uygulanıyor.');
  }

  const applied = applyCachedMetrics(data, cache);
  fs.writeFileSync(dataPath, `${JSON.stringify(data, null, 2)}\n`);
  if (cacheChanged) {
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, `${JSON.stringify(cache, null, 2)}\n`);
  }

  logger.info(`Fon metrikleri: ${fetched} yeni kayıt, ${missing} bulunamayan kayıt, ${applied} kataloğa uygulandı.`);
  return { fetched, missing, applied, nextIndex: cache.nextIndex };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncFundRiskMetrics().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
