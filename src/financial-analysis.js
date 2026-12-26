import { filterFundHistoryByDays, normalizeFundHistory, parseTurkishOrIsoDate } from './fund-history.js';

export { filterFundHistoryByDays, normalizeFundHistory };

const TRADING_DAYS_PER_YEAR = 252;
const DEFAULT_RISK_FREE_RATE_PERCENT = 0;

function finiteNumber(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
    ? Number(value)
    : null;
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function sampleStandardDeviation(values) {
  if (values.length < 2) return null;
  const average = mean(values);
  const variance = values.reduce((sum, value) => sum + ((value - average) ** 2), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function calculateRiskMetrics(history, riskFreeRatePercent = DEFAULT_RISK_FREE_RATE_PERCENT) {
  const series = normalizeFundHistory(history);
  const riskFreeRate = finiteNumber(riskFreeRatePercent);
  const prices = series.map(item => item.close);
  const returns = [];
  for (let index = 1; index < prices.length; index += 1) {
    if (prices[index - 1] > 0) returns.push((prices[index] / prices[index - 1]) - 1);
  }

  let peak = 0;
  let maximumDrawdown = null;
  for (const price of prices) {
    peak = Math.max(peak, price);
    if (peak > 0) {
      const drawdown = ((price / peak) - 1) * 100;
      maximumDrawdown = maximumDrawdown === null ? drawdown : Math.min(maximumDrawdown, drawdown);
    }
  }

  const standardDeviation = sampleStandardDeviation(returns);
  const annualizedVolatility = standardDeviation === null
    ? null
    : standardDeviation * Math.sqrt(TRADING_DAYS_PER_YEAR) * 100;
  const dailyRiskFreeRate = riskFreeRate !== null && riskFreeRate > -100
    ? ((1 + (riskFreeRate / 100)) ** (1 / TRADING_DAYS_PER_YEAR)) - 1
    : null;
  const excessReturns = dailyRiskFreeRate === null ? [] : returns.map(value => value - dailyRiskFreeRate);
  const sharpeRatio = standardDeviation && standardDeviation > 0 && excessReturns.length > 1
    ? (mean(excessReturns) / standardDeviation) * Math.sqrt(TRADING_DAYS_PER_YEAR)
    : null;

  return {
    annualizedVolatility,
    maximumDrawdown,
    sharpeRatio,
    observations: returns.length
  };
}

function averageLast(prices, period, end = prices.length) {
  if (end < period) return null;
  const values = prices.slice(end - period, end);
  if (values.length !== period) return null;
  return values.reduce((sum, value) => sum + value, 0) / period;
}

export function calculateTechnicalSnapshot(history, currentPrice = null) {
  const series = normalizeFundHistory(history);
  const prices = series.map(item => item.close);
  const current = finiteNumber(currentPrice) ?? prices[prices.length - 1] ?? null;
  if (current === null) {
    return {
      sma20: null, sma50: null, sma200: null, crossSignal: 'Yeterli veri yok',
      high52: null, low52: null, rangePositionPercent: null, distanceFromHighPercent: null
    };
  }

  const sma20 = averageLast(prices, 20);
  const sma50 = averageLast(prices, 50);
  const sma200 = averageLast(prices, 200);
  const previousSma50 = averageLast(prices, 50, prices.length - 1);
  const previousSma200 = averageLast(prices, 200, prices.length - 1);
  let crossSignal = '200 günlük ortalama için veri yetersiz';
  if (sma50 !== null && sma200 !== null) {
    if (previousSma50 !== null && previousSma200 !== null
      && previousSma50 <= previousSma200 && sma50 > sma200) {
      crossSignal = 'Golden Cross';
    } else if (previousSma50 !== null && previousSma200 !== null
      && previousSma50 >= previousSma200 && sma50 < sma200) {
      crossSignal = 'Death Cross';
    } else {
      crossSignal = sma50 > sma200 ? 'SMA 50, SMA 200 üzerinde' : 'SMA 50, SMA 200 altında';
    }
  }

  const yearPrices = prices.slice(-TRADING_DAYS_PER_YEAR);
  if (yearPrices.length === 0) yearPrices.push(current);
  const high52 = Math.max(current, ...yearPrices);
  const low52 = Math.min(current, ...yearPrices);
  const rangePositionPercent = high52 > low52
    ? Math.max(0, Math.min(100, ((current - low52) / (high52 - low52)) * 100))
    : 100;

  return {
    sma20,
    sma50,
    sma200,
    crossSignal,
    high52,
    low52,
    rangePositionPercent,
    distanceFromHighPercent: high52 > 0 ? ((current / high52) - 1) * 100 : null
  };
}

function usdRateAtOrBefore(history, timestamp) {
  let rate = null;
  for (const item of history) {
    if (item.timestamp > timestamp) break;
    rate = item.close;
  }
  return rate;
}

function addOneCalendarMonth(timestamp) {
  const date = new Date(timestamp);
  const targetDay = date.getUTCDate();
  const nextMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
  const lastDayOfMonth = new Date(Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, 0)).getUTCDate();
  nextMonth.setUTCDate(Math.min(targetDay, lastDayOfMonth));
  return nextMonth.getTime();
}

export function calculateDcaBacktest(history, {
  days,
  initialAmount = 0,
  monthlyContribution = 0,
  usdHistory = []
} = {}) {
  const allPrices = normalizeFundHistory(history);
  const selected = filterFundHistoryByDays(allPrices, Number(days));
  const initial = finiteNumber(initialAmount);
  const monthly = finiteNumber(monthlyContribution);
  if (!selected.length || initial === null || monthly === null || initial < 0 || monthly < 0 || initial + monthly <= 0) {
    return null;
  }

  const usdSeries = normalizeFundHistory(usdHistory);
  let totalInvested = 0;
  let units = 0;
  let usdInvested = 0;
  let usdContributionCount = 0;
  const startTimestamp = selected[0].timestamp;
  let nextMonthlyTimestamp = monthly > 0
    ? (initial > 0 ? addOneCalendarMonth(startTimestamp) : startTimestamp)
    : Infinity;
  let contributionCount = 0;

  for (const item of selected) {
    const amounts = [];
    if (item.timestamp === startTimestamp && initial > 0) amounts.push(initial);
    while (monthly > 0 && item.timestamp >= nextMonthlyTimestamp) {
      amounts.push(monthly);
      nextMonthlyTimestamp = addOneCalendarMonth(nextMonthlyTimestamp);
    }
    for (const amount of amounts) {
      units += amount / item.close;
      totalInvested += amount;
      const usdRate = usdRateAtOrBefore(usdSeries, item.timestamp);
      if (usdRate && usdRate > 0) {
        usdInvested += amount / usdRate;
        usdContributionCount += 1;
      }
      contributionCount += 1;
    }
  }

  const latest = selected[selected.length - 1];
  const currentValue = units * latest.close;
  const netProfit = currentValue - totalInvested;
  const returnPercent = totalInvested > 0 ? (netProfit / totalInvested) * 100 : null;
  const endingUsdRate = usdRateAtOrBefore(usdSeries, latest.timestamp);
  const hasCompleteUsdHistory = endingUsdRate && endingUsdRate > 0
    && usdContributionCount === contributionCount;
  const usdCurrentValue = hasCompleteUsdHistory ? currentValue / endingUsdRate : null;
  const usdProfit = usdCurrentValue !== null && usdInvested > 0 ? usdCurrentValue - usdInvested : null;
  const usdReturnPercent = usdProfit !== null && usdInvested > 0 ? (usdProfit / usdInvested) * 100 : null;

  return {
    totalInvested,
    currentValue,
    netProfit,
    returnPercent,
    contributionCount,
    usdInvested: usdInvested > 0 ? usdInvested : null,
    usdCurrentValue,
    usdProfit,
    usdReturnPercent,
    startDate: selected[0].date,
    endDate: latest.date
  };
}

export function buildNormalizedComparisonSeries(seriesList, days) {
  const prepared = seriesList
    .map(series => {
      const data = filterFundHistoryByDays(normalizeFundHistory(series.history), Number(days));
      if (data.length < 2) return null;
      const baseline = data[0].close;
      if (baseline <= 0) return null;
      return {
        label: series.label,
        data: data.map(item => ({
          date: item.date,
          returnPercent: ((item.close / baseline) - 1) * 100
        }))
      };
    })
    .filter(Boolean);
  const labels = [...new Set(prepared.flatMap(series => series.data.map(item => item.date)))]
    .sort((a, b) => a.localeCompare(b));

  return {
    labels,
    datasets: prepared.map(series => {
      const valuesByDate = new Map(series.data.map(item => [item.date, item.returnPercent]));
      return {
        label: series.label,
        data: labels.map(date => valuesByDate.get(date) ?? null)
      };
    })
  };
}

export function buildInflationComparisonHistory(cpiHistory, referenceHistory, days) {
  const reference = filterFundHistoryByDays(normalizeFundHistory(referenceHistory), Number(days));
  if (reference.length < 2 || !Array.isArray(cpiHistory)) return [];

  const observations = cpiHistory
    .map(item => {
      const periodDate = parseTurkishOrIsoDate(item?.date);
      const index = finiteNumber(item?.index);
      const effectiveTimestamp = periodDate
        ? Date.UTC(periodDate.getUTCFullYear(), periodDate.getUTCMonth() + 1, 1)
        : null;
      return effectiveTimestamp !== null && index !== null && index > 0
        ? {
          date: new Date(effectiveTimestamp).toISOString().slice(0, 10),
          timestamp: effectiveTimestamp,
          index
        }
        : null;
    })
    .filter(Boolean)
    .sort((left, right) => left.timestamp - right.timestamp);
  const start = reference[0];
  const end = reference[reference.length - 1];
  const base = observations.filter(item => item.timestamp <= start.timestamp).at(-1);
  const latest = observations.filter(item => item.timestamp <= end.timestamp).at(-1);
  if (!base || !latest) return [];

  return [
    { date: start.date, close: base.index },
    ...observations
      .filter(item => item.timestamp > start.timestamp && item.timestamp < end.timestamp)
      .map(item => ({ date: item.date, close: item.index })),
    { date: end.date, close: latest.index }
  ];
}
