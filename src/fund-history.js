const DAY_MS = 24 * 60 * 60 * 1000;

function makeUtcDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

export function parseTurkishOrIsoDate(dateValue) {
  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime()) ? null : new Date(dateValue.getTime());
  }

  if (typeof dateValue === 'number' && Number.isFinite(dateValue)) {
    const timestamp = Math.abs(dateValue) < 1e12 ? dateValue * 1000 : dateValue;
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof dateValue !== 'string') return null;
  const value = dateValue.trim();
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoDate) return makeUtcDate(Number(isoDate[1]), Number(isoDate[2]), Number(isoDate[3]));

  const turkishDate = /^(\d{2})[./-](\d{2})[./-](\d{4})$/.exec(value);
  if (turkishDate) return makeUtcDate(Number(turkishDate[3]), Number(turkishDate[2]), Number(turkishDate[1]));

  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? null : new Date(timestamp);
  }
  return null;
}

export function normalizeFundHistory(history) {
  if (!Array.isArray(history)) return [];
  const byDate = new Map();
  for (const item of history) {
    const date = parseTurkishOrIsoDate(item?.date);
    const close = Number(item?.close);
    if (!date || !Number.isFinite(close) || close <= 0) continue;
    const normalizedDate = date.toISOString().slice(0, 10);
    byDate.set(normalizedDate, { ...item, date: normalizedDate, timestamp: Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    ), close });
  }
  return [...byDate.values()].sort((a, b) => a.timestamp - b.timestamp);
}

export function filterFundHistoryByDays(history, days) {
  if (!Array.isArray(history) || history.length === 0 || !Number.isFinite(days) || days < 1) return [];
  const latestTimestamp = history[history.length - 1].timestamp;
  const cutoffTimestamp = latestTimestamp - ((days - 1) * DAY_MS);
  return history.filter(item => item.timestamp >= cutoffTimestamp);
}
