import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { AlertCategoryId } from '@/api/endpoints';

import { useAppliedFacilityFilter } from '@/features/facilities/hooks';
import { facilityFilterKey, type FacilityFilter } from '@/features/facilities/store';

import { dashboardApi } from './api';

export const dashboardKeys = {
  summary: (hideResolved: boolean, filter: FacilityFilter) =>
    ['dashboard', 'summary', { hideResolved, ...facilityFilterKey(filter) }] as const,
  search: (
    search: string,
    categories: AlertCategoryId[],
    hideResolved: boolean,
    filter: FacilityFilter,
  ) =>
    [
      'dashboard',
      'search',
      { search, categories: categories.join(','), hideResolved, ...facilityFilterKey(filter) },
    ] as const,
};

/** Alert counts for the applied facility filter. */
export function useDashboardSummary(hideResolved: boolean) {
  const filter = useAppliedFacilityFilter();
  return useQuery({
    queryKey: dashboardKeys.summary(hideResolved, filter),
    queryFn: () => dashboardApi.getSummary({ hideResolved, filter }),
  });
}

/** Per-category match counts while searching; disabled for an empty search. */
export function useAlertSearchCounts(
  search: string,
  categories: AlertCategoryId[],
  hideResolved: boolean,
) {
  const filter = useAppliedFacilityFilter();
  return useQuery({
    queryKey: dashboardKeys.search(search, categories, hideResolved, filter),
    queryFn: ({ signal }) =>
      dashboardApi.getSearchCounts({ search, categories, hideResolved, filter, signal }),
    enabled: search.length > 0 && categories.length > 0,
    // keep the last counts on screen while the next search loads
    placeholderData: keepPreviousData,
  });
}
