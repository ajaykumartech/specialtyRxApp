import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useAccess } from '@/features/auth/access';

import { facilitiesApi } from './api';
import type { Facility } from './schemas';
import { useFacilityFilter, type FacilityFilter } from './store';

export const facilityKeys = {
  list: ['facilities', 'list'] as const,
  savedFilters: ['facilities', 'saved-filters'] as const,
};

/**
 * Facilities the user can filter by. /facilities is scoped by the backend; for facility users
 * the list is also limited to their own facilities from login (entitiesAndRoles), so they never
 * see other buildings even if the API returns more.
 */
export function useFacilities() {
  const { ownFacilityIds } = useAccess();
  const own = useMemo(() => new Set(ownFacilityIds), [ownFacilityIds]);
  return useQuery({
    queryKey: [...facilityKeys.list, [...own].sort().join(',')],
    queryFn: facilitiesApi.list,
    staleTime: 10 * 60_000,
    select: (all) => (own.size ? all.filter((f) => own.has(f.id)) : all),
  });
}

export function useFacilityMap() {
  const { data } = useFacilities();
  return useMemo(() => new Map<string, Facility>(data?.map((f) => [f.id, f])), [data]);
}

export function useSavedFilters() {
  return useQuery({ queryKey: facilityKeys.savedFilters, queryFn: facilitiesApi.savedFilters });
}

export function useCreateSavedFilter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: facilitiesApi.createFilter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: facilityKeys.savedFilters }),
  });
}

export function useDeleteSavedFilter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: facilitiesApi.deleteFilter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: facilityKeys.savedFilters }),
  });
}

/** The applied filter (not the draft on the filter screen). */
export function useAppliedFacilityFilter(): FacilityFilter {
  return useFacilityFilter(useShallow((s) => ({ selectedIds: s.selectedIds, showAll: s.showAll })));
}

/** "All facilities", the single facility's name, or "3 facilities". */
export function useFacilityScopeLabel() {
  const { selectedIds } = useAppliedFacilityFilter();
  const facilities = useFacilityMap();
  if (selectedIds.length === 0) return 'All facilities';
  if (selectedIds.length === 1) return facilities.get(selectedIds[0])?.name ?? '1 facility';
  return `${selectedIds.length} facilities`;
}
