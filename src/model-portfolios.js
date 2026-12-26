import { isComparableFund, isPlausibleFundReturn } from './fund-themes.js';
import { normalizeFundHistory } from './fund-history.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MAX_FUNDS_PER_CATEGORY = 3;
const MIN_YEAR_OBSERVATIONS = 200;

export const MODEL_PORTFOLIOS = [
  {
    id: 'conservative',
    name: 'Korumacı',
    description: 'Para piyasası ağırlıklı; kıymetli maden ve hisse fonlarıyla çeşitlendirilmiş.',
    accent: 'teal',
    allocations: {
      'Para Piyasası': 70,
      'Kıymetli Madenler': 20,
      'Hisse Senedi': 10
    }
  },
  {
    id: 'balanced',
    name: 'Dengeli',
    description: 'Para piyasası, kıymetli maden, hisse ve yabancı teknoloji arasında dengeli dağılım.',
    accent: 'sky',
    allocations: {
      'Para Piyasası': 30,
      'Kıymetli Madenler': 20,
      'Hisse Senedi': 35,
      'Yabancı & Teknoloji': 15
    }
  },
  {
    id: 'growth',
    name: 'Riskli',
    description: 'Hisse ve yabancı teknoloji fonları ağırlıklı; daha yüksek oynaklık potansiyeli taşır.',
    accent: 'amber',
    allocations: {
      'Para Piyasası': 10,
      'Kıymetli Madenler': 15,
      'Hisse Senedi': 40,
      'Yabancı & Teknoloji': 35
    }
  }
];

export function getModelCandidateFunds(funds, maxPerCategory = 12) {
  const categories = new Set(MODEL_PORTFOLIOS.flatMap(model => Object.keys(model.allocations)));
  const candidates = [];
  for (const category of categories) {
    const categoryFunds = (Array.isArray(funds) ? funds : [])
      .filter(fund => fund.category === category
        && isComparableFund(fund)
        && isPlausibleFundReturn(fund.yearlyReturn)
        && Number.isFinite(Number(fund.totalValue))
        && Number(fund.totalValue) > 0)
      .sort((a, b) => Number(b.totalValue) - Number(a.totalValue))
      .slice(0, maxPerCategory);
    candidates.push(...categoryFunds);
  }
  return [...new Map(candidates.map(fund => [fund.id, fund])).values()];
}

function hasOneYearOfHistory(history) {
  const series = normalizeFundHistory(history);
  if (series.length < MIN_YEAR_OBSERVATIONS) return false;
  const duration = series[series.length - 1].timestamp - series[0].timestamp;
  return duration >= (365 - 7) * DAY_MS;
}

export function selectModelAssets(model, funds, histories, maxFundsPerCategory = DEFAULT_MAX_FUNDS_PER_CATEGORY) {
  const assets = [];
  const missingCategories = [];
  for (const [category, categoryWeight] of Object.entries(model.allocations)) {
    const available = (Array.isArray(funds) ? funds : [])
      .filter(fund => fund.category === category
        && isComparableFund(fund)
        && isPlausibleFundReturn(fund.yearlyReturn)
        && hasOneYearOfHistory(histories?.[fund.id]))
      .sort((a, b) => Number(b.totalValue || 0) - Number(a.totalValue || 0))
      .slice(0, maxFundsPerCategory);

    if (available.length === 0) {
      missingCategories.push(category);
      continue;
    }

    const equalWeight = categoryWeight / available.length / 100;
    for (const fund of available) {
      assets.push({
        id: fund.id,
        code: fund.code,
        name: fund.name,
        category,
        weight: equalWeight,
        history: histories[fund.id]
      });
    }
  }

  const totalWeight = assets.reduce((sum, asset) => sum + asset.weight, 0);
  return {
    assets,
    missingCategories,
    totalWeight,
    complete: missingCategories.length === 0 && Math.abs(totalWeight - 1) < 1e-9
  };
}

function periodReturn(curve, days) {
  const latest = curve[curve.length - 1];
  const cutoff = latest.timestamp - days * DAY_MS;
  const start = curve.find(point => point.timestamp >= cutoff);
  if (!start || start.timestamp > cutoff + 7 * DAY_MS || start.value <= 0) return null;
  return ((latest.value / start.value) - 1) * 100;
}

function periodMaximumDrawdown(curve, days) {
  const latest = curve[curve.length - 1];
  const cutoff = latest.timestamp - days * DAY_MS;
  const points = curve.filter(point => point.timestamp >= cutoff);
  if (!points.length || points[0].timestamp > cutoff + 7 * DAY_MS) return null;

  let peak = points[0].value;
  let maximumDrawdown = 0;
  for (const point of points) {
    peak = Math.max(peak, point.value);
    if (peak > 0) maximumDrawdown = Math.min(maximumDrawdown, ((point.value / peak) - 1) * 100);
  }
  return maximumDrawdown;
}

export function backtestModelPortfolio(assets, initialInvestment = 10000) {
  if (!Array.isArray(assets) || assets.length === 0
    || !Number.isFinite(initialInvestment) || initialInvestment <= 0) {
    return null;
  }

  const prepared = assets.map(asset => ({
    ...asset,
    series: normalizeFundHistory(asset.history)
  }));
  if (prepared.some(asset => !hasOneYearOfHistory(asset.series)
    || !Number.isFinite(asset.weight) || asset.weight <= 0)) return null;
  const weightTotal = prepared.reduce((sum, asset) => sum + asset.weight, 0);
  if (Math.abs(weightTotal - 1) > 1e-9) return null;

  const lastCommonTimestamp = Math.min(...prepared.map(asset => asset.series.at(-1).timestamp));
  const oneYearCutoff = lastCommonTimestamp - 365 * DAY_MS;
  const firstAvailableTimestamp = Math.max(...prepared.map(asset => asset.series[0].timestamp));
  if (firstAvailableTimestamp > oneYearCutoff + 7 * DAY_MS) return null;

  const dateSet = new Set();
  for (const asset of prepared) {
    for (const point of asset.series) {
      if (point.timestamp >= firstAvailableTimestamp && point.timestamp <= lastCommonTimestamp) {
        dateSet.add(point.timestamp);
      }
    }
  }
  const dates = [...dateSet].sort((a, b) => a - b);
  if (dates.length < MIN_YEAR_OBSERVATIONS) return null;

  const cursors = prepared.map(() => 0);
  function pricesAt(timestamp) {
    return prepared.map((asset, index) => {
      const history = asset.series;
      while (cursors[index] + 1 < history.length && history[cursors[index] + 1].timestamp <= timestamp) {
        cursors[index] += 1;
      }
      const point = history[cursors[index]];
      return point.timestamp <= timestamp ? point.close : null;
    });
  }

  const startTimestamp = dates[0];
  let prices = pricesAt(startTimestamp);
  if (prices.some(price => !Number.isFinite(price) || price <= 0)) return null;
  let units = prepared.map((asset, index) => initialInvestment * asset.weight / prices[index]);
  const curve = [{ timestamp: startTimestamp, date: new Date(startTimestamp).toISOString().slice(0, 10), value: initialInvestment }];
  let previousMonth = new Date(startTimestamp).toISOString().slice(0, 7);

  for (const timestamp of dates.slice(1)) {
    prices = pricesAt(timestamp);
    if (prices.some(price => !Number.isFinite(price) || price <= 0)) return null;
    const value = units.reduce((sum, holdingUnits, index) => sum + holdingUnits * prices[index], 0);
    const month = new Date(timestamp).toISOString().slice(0, 7);
    if (month !== previousMonth) {
      units = prepared.map((asset, index) => value * asset.weight / prices[index]);
      previousMonth = month;
    }
    curve.push({
      timestamp,
      date: new Date(timestamp).toISOString().slice(0, 10),
      value
    });
  }

  const currentValue = curve[curve.length - 1].value;
  const drawdowns = {
    30: periodMaximumDrawdown(curve, 30),
    90: periodMaximumDrawdown(curve, 90),
    180: periodMaximumDrawdown(curve, 180),
    365: periodMaximumDrawdown(curve, 365)
  };
  return {
    curve,
    initialInvestment,
    currentValue,
    netProfit: currentValue - initialInvestment,
    totalReturn: ((currentValue / initialInvestment) - 1) * 100,
    maximumDrawdown: drawdowns[365],
    drawdowns,
    returns: {
      30: periodReturn(curve, 30),
      90: periodReturn(curve, 90),
      180: periodReturn(curve, 180),
      365: periodReturn(curve, 365)
    },
    startDate: curve[0].date,
    endDate: curve[curve.length - 1].date
  };
}
