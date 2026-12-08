import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useEffect, useMemo, useState } from 'react';

import type { AlertCategoryId } from '@/api/endpoints';
import { useAppliedFacilityFilter } from '@/features/facilities/hooks';
import { facilityFilterKey, type FacilityFilter } from '@/features/facilities/store';

import { FIRST_PAGE, alertsApi } from './api';
import { nextPageParam, type AlertItem, type AlertPage } from './schemas';

export const alertKeys = {
  list: (category: AlertCategoryId, search: string, filter: FacilityFilter) =>
    ['alerts', 'list', category, search, facilityFilterKey(filter)] as const,
  detail: (category: AlertCategoryId, id: string) => ['alerts', 'detail', category, id] as const,
};

// show the row from the list right away while the full record loads
function findInLists(
  queryClient: ReturnType<typeof useQueryClient>,
  category: AlertCategoryId,
  id: string,
) {
  const lists = queryClient.getQueriesData<InfiniteData<AlertPage>>({
    queryKey: ['alerts', 'list', category],
  });
  for (const [, data] of lists) {
    for (const page of data?.pages ?? []) {
      const item = page.items.find((i) => i.id === id);
      if (item) return item;
    }
  }
  return undefined;
}

export function useAlertDetail(category: AlertCategoryId, id: string, ref?: string) {
  const queryClient = useQueryClient();
  // kept outside the query so it still shows if the detail call fails
  const [fromList] = useState(() => findInLists(queryClient, category, id));
  const detailId = ref ?? fromList?.detailId;
  const query = useQuery({
    queryKey: alertKeys.detail(category, id),
    queryFn: () => alertsApi.getDetail({ category, id, detailId: detailId! }),
    enabled: !!detailId,
    retry: (count, error) => !(isAxiosError(error) && error.response?.status === 404) && count < 1,
  });
  return { ...query, item: query.data ?? fromList, isFullRecord: !!query.data };
}

export function useAlertList(category: AlertCategoryId, search: string) {
  const filter = useAppliedFacilityFilter();
  const query = useInfiniteQuery({
    queryKey: alertKeys.list(category, search, filter),
    queryFn: ({ pageParam }) => alertsApi.getList({ category, page: pageParam, search, filter }),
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
