// The API sends date-only fields (due date, last fill, ...) as midnight, with or without +00:00
const MIDNIGHT = /T00:00(:00(\.0+)?)?(Z|\+00:00)?$/;

export function formatAlertDate(value?: string) {
  if (!value) return undefined;
  if (MIDNIGHT.test(value)) return formatDateOnly(value);
  // Hermes can't parse 7 fractional digits
  const date = new Date(value.replace(/(\.\d{3})\d+/, '$1'));
  if (Number.isNaN(date.getTime())) return undefined;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatPrice(value?: number) {
  if (value == null) return undefined;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function formatCount(value: number) {
  if (value < 1000) return String(value);
  if (value < 1_000_000)
    return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function formatFieldValue(value: string) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return formatAlertDate(value) ?? value;
  return value;
}

/** Calendar date as MM/DD/YYYY, read from the string so time zones can't shift the day. */
export function formatDateOnly(value?: string) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[2]}/${match[3]}/${match[1]}` : undefined;
}
