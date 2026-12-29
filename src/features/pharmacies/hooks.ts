import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { pharmaciesApi } from './api';
import type { Pharmacy } from './schemas';

export const pharmacyKeys = {
  list: ['pharmacies', 'list'] as const,
  facilities: ['pharmacies', 'facilities'] as const,
  users: (pharmId: string) => ['pharmacies', 'users', pharmId] as const,
  forms: (pharmId: string) => ['pharmacies', 'forms', pharmId] as const,
};

function usePharmacyFacilitiesAll() {
  return useQuery({
    queryKey: pharmacyKeys.facilities,
    queryFn: pharmaciesApi.facilities,
    staleTime: 10 * 60_000,
  });
}

/** Pharmacies with a facility count: the API's own, else counted from /facilities. */
export function usePharmacies() {
  const query = useQuery({ queryKey: pharmacyKeys.list, queryFn: pharmaciesApi.list });
  const { data: facilities } = usePharmacyFacilitiesAll();
  const pharmacies = useMemo<Pharmacy[] | undefined>(() => {
    if (!query.data) return undefined;
    const counts = new Map<string, number>();
    for (const f of facilities ?? []) {
      if (f.pharmId) counts.set(f.pharmId, (counts.get(f.pharmId) ?? 0) + 1);
    }
    return query.data.map((p) => ({
      ...p,
      facilityCount: p.facilityCount ?? (facilities ? (counts.get(p.id) ?? 0) : undefined),
    }));
  }, [query.data, facilities]);
  return { ...query, data: pharmacies };
}

export function usePharmacyFacilities(pharmId: string) {
  const query = usePharmacyFacilitiesAll();
  const data = useMemo(
    () => query.data?.filter((f) => f.pharmId === pharmId),
    [query.data, pharmId],
  );
  return { ...query, data };
}

export function usePharmacyUsers(pharmId: string) {
  return useQuery({
    queryKey: pharmacyKeys.users(pharmId),
    queryFn: () => pharmaciesApi.users(pharmId),
  });
}

export function usePharmacyForms(pharmId: string) {
  return useQuery({
    queryKey: pharmacyKeys.forms(pharmId),
    queryFn: () => pharmaciesApi.forms(pharmId),
    staleTime: 10 * 60_000,
  });
}
