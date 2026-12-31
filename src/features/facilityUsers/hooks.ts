import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAuthStore } from '@/store/authStore';

import { facilityUsersApi, type NewFacilityUser } from './api';
import type { FacilityUser, RoleTemplate } from './schemas';

export const facilityUserKeys = {
  all: ['facility-users'] as const,
  list: (search: string) => ['facility-users', 'list', search] as const,
  facilities: (email: string) => ['facility-users', 'facilities', email] as const,
  roleTemplates: ['facility-users', 'role-templates'] as const,
  managed: ['facility-users', 'managed-facilities'] as const,
  lookup: (email: string) => ['facility-users', 'lookup', email] as const,
  facilityRoles: ['facility-users', 'facility-roles'] as const,
};

/** `search` of 3+ characters, or '' with `enabled` for Show All. */
export function useFacilityUsers(search: string, enabled: boolean) {
  return useQuery({
    queryKey: facilityUserKeys.list(search),
    queryFn: () => facilityUsersApi.list(search),
    enabled,
  });
}

/** The user as the list returned them (the detail call doesn't return profile fields). */
export function useCachedFacilityUser(email: string): FacilityUser | undefined {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const lists = queryClient.getQueriesData<{ users: FacilityUser[] }>({
      queryKey: ['facility-users', 'list'],
    });
    for (const [, data] of lists) {
      const user = data?.users.find((u) => u.email === email);
      if (user) return user;
    }
    return undefined;
  }, [queryClient, email]);
}

export function useUserFacilities(email: string) {
  return useQuery({
    queryKey: facilityUserKeys.facilities(email),
    queryFn: () => facilityUsersApi.facilities(email),
    enabled: !!email,
  });
}

export function useRoleTemplates() {
  return useQuery({
    queryKey: facilityUserKeys.roleTemplates,
    queryFn: facilityUsersApi.roleTemplates,
    staleTime: 60 * 60_000,
  });
}

/** Facilities the signed-in user can manage users for, and whether they may edit `email`. */
export function useManageAccess(email?: string) {
  const me = useAuthStore((s) => s.user?.email);
  const query = useQuery({
    queryKey: facilityUserKeys.managed,
    queryFn: facilityUsersApi.managedFacilities,
    staleTime: 10 * 60_000,
  });
  return useMemo(() => {
    const managed = (query.data ?? []).filter((f) => f.canManage);
    const ids = new Set(managed.map((f) => f.id));
    const isSelf = !!email && !!me && email.toLowerCase() === me.toLowerCase();
    return {
      managed,
      canManage: (facId: string) => !isSelf && ids.has(facId),
      canEditUser: !isSelf && managed.length > 0,
      isLoading: query.isPending,
    };
  }, [query.data, query.isPending, email, me]);
}

function useRefresh(email: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: facilityUserKeys.facilities(email) }),
      queryClient.invalidateQueries({ queryKey: ['facility-users', 'list'] }),
    ]);
}

export function useEditUserInfo(user: FacilityUser) {
  const refresh = useRefresh(user.email);
  return useMutation({
    mutationFn: (input: { displayName: string; phone: string; title: string }) =>
      facilityUsersApi.editInfo(user, input),
    onSuccess: refresh,
  });
}

export function useChangeRole(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: ({ facId, templateId }: { facId: string; templateId: string }) =>
      facilityUsersApi.changeRole(email, facId, templateId),
    onSuccess: refresh,
  });
}

export function useRemoveFacility(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: (facId: string) => facilityUsersApi.removeFacility(email, facId),
    onSuccess: refresh,
  });
}

export function useAddFacilities(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: ({ facIds, template }: { facIds: string[]; template: RoleTemplate }) =>
      facilityUsersApi.addFacilities(email, facIds, template),
    onSuccess: refresh,
  });
}

/** Existing user for an email (Add Facility User), once the email looks complete. */
export function useUserLookup(email: string, enabled: boolean) {
  return useQuery({
    queryKey: facilityUserKeys.lookup(email.toLowerCase()),
    queryFn: () => facilityUsersApi.lookup(email),
    enabled,
    staleTime: 0,
  });
}

export function useFacilityRoles() {
  return useQuery({
    queryKey: facilityUserKeys.facilityRoles,
    queryFn: facilityUsersApi.facilityRoles,
    staleTime: 60 * 60_000,
  });
}

export function useCreateFacilityUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewFacilityUser) => facilityUsersApi.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: facilityUserKeys.all }),
  });
}
