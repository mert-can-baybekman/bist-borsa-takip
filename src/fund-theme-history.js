import { median } from './fund-themes.js';
import { normalizeFundHistory, parseTurkishOrIsoDate } from './fund-history.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_STALE_DAYS = 7;

function priceAtOrBefore(series, timestamp) {
  let low = 0;
  let high = series.length - 1;
  let match = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (series[middle].timestamp <= timestamp) {
      match = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  if (match < 0 || timestamp - series[match].timestamp > MAX_STALE_DAYS * DAY_MS) return null;
  return series[match].close;
}

export function buildFundGroupPerformance(historyRecords, days = 365) {
  if (!Array.isArray(historyRecords) || historyRecords.length === 0
    || !Number.isFinite(days) || days < 1) {
    return { points: [], fundCount: 0, startDate: null, endDate: null };
  }

  const parsed = historyRecords
    .map(record => ({ id: record?.id, series: normalizeFundHistory(record?.history) }))
    .filter(record => record.series.length > 1);
  if (parsed.length === 0) return { points: [], fundCount: 0, startDate: null, endDate: null };

  const latestAvailable = Math.max(...parsed.map(record => record.series[record.series.length - 1].timestamp));
  const fresh = parsed.filter(record =>
    record.series[record.series.length - 1].timestamp >= latestAvailable - MAX_STALE_DAYS * DAY_MS);
  const endTimestamp = Math.min(...fresh.map(record => record.series[record.series.length - 1].timestamp));
  const startTimestamp = endTimestamp - days * DAY_MS;
  const minObservations = Math.max(2, Math.ceil(days * 0.55));
  const eligible = fresh.flatMap(record => {
    const series = record.series;
    const baseIndex = series.findIndex(point => point.timestamp >= startTimestamp);
    if (series.length < minObservations
      || series[series.length - 1].timestamp - series[0].timestamp < (days - MAX_STALE_DAYS) * DAY_MS
      || baseIndex < 0
      || series[baseIndex].timestamp > startTimestamp + MAX_STALE_DAYS * DAY_MS) {
      return [];
    }
    return [{
      ...record,
      basePrice: series[baseIndex].close,
      baseTimestamp: series[baseIndex].timestamp
    }];
  });
  if (eligible.length === 0) return { points: [], fundCount: 0, startDate: null, endDate: null };

  const timestamps = new Set([startTimestamp, endTimestamp]);
  for (const record of eligible) {
    for (const point of record.series) {
      if (point.timestamp >= startTimestamp && point.timestamp <= endTimestamp) {
        timestamps.add(point.timestamp);
      }
    }
  }

  const points = [...timestamps].sort((a, b) => a - b).flatMap(timestamp => {
    const returns = eligible.flatMap(record => {
      if (timestamp <= record.baseTimestamp) return [0];
      const close = priceAtOrBefore(record.series, timestamp);
      return close === null ? [] : [((close / record.basePrice) - 1) * 100];
    });
    const value = median(returns);
    return value === null ? [] : [{
      date: new Date(timestamp).toISOString().slice(0, 10),
      timestamp,
      value
    }];
  });

  return {
    points,
    fundCount: eligible.length,
    startDate: new Date(startTimestamp).toISOString().slice(0, 10),
    endDate: new Date(endTimestamp).toISOString().slice(0, 10)
  };
}

export function buildInflationPerformance(history, startDate, endDate) {
  const start = parseTurkishOrIsoDate(startDate);
  const end = parseTurkishOrIsoDate(endDate);
  if (!Array.isArray(history) || !start || !end || end < start) return { points: [] };

  const startTimestamp = start.getTime();
  const endTimestamp = end.getTime();
  const observations = history
    .map(record => {
      const date = parseTurkishOrIsoDate(record?.date);
      const index = Number(record?.index);
      return date && Number.isFinite(index) && index > 0
        ? { timestamp: date.getTime(), date: date.toISOString().slice(0, 10), index }
        : null;
    })
    .filter(record => record !== null)
    .sort((a, b) => a.timestamp - b.timestamp);
  const base = observations.filter(record => record.timestamp <= startTimestamp).at(-1);
  if (!base) return { points: [] };

  return {
    points: [
      { date: start.toISOString().slice(0, 10), timestamp: startTimestamp, value: 0 },
      ...observations
        .filter(record => record.timestamp > startTimestamp && record.timestamp <= endTimestamp)
        .map(record => ({
          date: record.date,
          timestamp: record.timestamp,
          value: ((record.index / base.index) - 1) * 100
        }))
    ]
  };
}
