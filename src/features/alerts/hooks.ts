import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import type { AlertCategoryId } from '@/api/endpoints';

import { FIRST_PAGE, alertsApi } from './api';
import { nextPageParam, type AlertItem } from './schemas';

export const alertKeys = {
  list: (category: AlertCategoryId, search: string) =>
    ['alerts', 'list', category, search] as const,
};

export function useAlertList(category: AlertCategoryId, search: string) {
  const query = useInfiniteQuery({
    queryKey: alertKeys.list(category, search),
    queryFn: ({ pageParam }) => alertsApi.getList({ category, page: pageParam, search }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (_last, pages) => nextPageParam(pages),
  });

  // rows can shift between pages when new alerts arrive, so dedupe by id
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

export function useDebouncedValue<T>(value: T, delayMs = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
