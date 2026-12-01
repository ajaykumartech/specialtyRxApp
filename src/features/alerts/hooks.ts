import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import type { AlertCategoryId } from '@/api/endpoints';

import { FIRST_PAGE, alertsApi } from './api';
import { nextPageParam, type AlertItem } from './schemas';

export const alertKeys = {
  list: (category: AlertCategoryId, search: string) => ['alerts', 'list', category, search] as const,
};

/** Paginated alert list for one category. Pages load as the user scrolls. */
export function useAlertList(category: AlertCategoryId, search: string) {
  const query = useInfiniteQuery({
    queryKey: alertKeys.list(category, search),
    queryFn: ({ pageParam }) => alertsApi.getList({ category, page: pageParam, search }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (_last, pages) => nextPageParam(pages),
  });

  // Flatten pages and drop duplicates (rows can shift between pages while new alerts arrive).
  const items = useMemo(() => {
    const seen = new Set<string>();
    const all: AlertItem[] = [];
    for (const page of query.data?.pages ?? []) {
      for (const item of page.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          all.push(item);
        }
      }
    }
    return all;
  }, [query.data]);

  const total = query.data?.pages[0]?.total;
  return { ...query, items, total };
}

/** Returns `value` once it has stopped changing for `delayMs`. */
export function useDebouncedValue<T>(value: T, delayMs = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
