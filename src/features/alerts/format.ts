/** "2026-10-28T09:41:15.5000000" -> "Oct 28, 9:41 AM". Trims 7-digit fractions Hermes can't parse. */
export function formatAlertDate(value?: string) {
  if (!value) return undefined;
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

/** 3315.48 -> "$3,315.48" */
export function formatPrice(value?: number) {
  if (value == null) return undefined;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

/** 100939 -> "100.9K", 42 -> "42" */
export function formatCount(value: number) {
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}
