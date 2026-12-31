/**
 * Helpers for responses whose field names aren't documented: a field is read from the first
 * of several likely API names, ignoring case, spaces and underscores.
 */
export type Row = Record<string, unknown>;

export const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

/** First non-empty text value under one of `keys` (arrays of plain values are joined). */
export function pick(row: Row, keys: string[]): string | undefined {
  for (const want of keys.map(normalizeKey)) {
    for (const [key, value] of Object.entries(row)) {
      if (normalizeKey(key) !== want) continue;
      const text = Array.isArray(value)
        ? value.filter((v) => v != null && typeof v !== 'object').join(', ')
        : value != null && typeof value !== 'object'
          ? String(value)
          : '';
      if (text.trim()) return text.trim();
    }
  }
  return undefined;
}

/** Value under one of `keys`, whatever its type. */
export function pickRaw(row: Row, keys: string[]): unknown {
  for (const want of keys.map(normalizeKey)) {
    const hit = Object.entries(row).find(([key]) => normalizeKey(key) === want);
    if (hit && hit[1] != null) return hit[1];
  }
  return undefined;
}

/** The array itself, or the first array found under one of `keys` (e.g. { users: [...] }). */
export function rowsOf(data: unknown, keys: string[]): Row[] {
  if (Array.isArray(data)) return data.filter((r): r is Row => !!r && typeof r === 'object');
  if (!data || typeof data !== 'object') return [];
  const value = pickRaw(data as Row, [...keys, 'results', 'data']);
  return Array.isArray(value) ? rowsOf(value, []) : [];
}

export const byText = (a: string, b: string) => a.toLowerCase().localeCompare(b.toLowerCase());
