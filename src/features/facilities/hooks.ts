import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { facilitiesApi } from './api';
import type { Facility } from './schemas';
import { useFacilityFilter, type FacilityFilter } from './store';

export const facilityKeys = {
  list: ['facilities', 'list'] as const,
  savedFilters: ['facilities', 'saved-filters'] as const,
};

export function useFacilities() {
  return useQuery({
    queryKey: facilityKeys.list,
    queryFn: facilitiesApi.list,
    staleTime: 10 * 60_000,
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
