import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAccess } from '@/features/auth/access';
import type { RoleTemplate } from '@/features/shared/userAdmin';
import { useAuthStore } from '@/store/authStore';

import { pharmacyUsersApi, type NewPharmacyUser } from './api';
import type { PharmacyUser } from './schemas';

export const pharmacyUserKeys = {
  all: ['pharmacy-users'] as const,
  list: ['pharmacy-users', 'list'] as const,
  pharmacies: (email: string) => ['pharmacy-users', 'pharmacies', email] as const,
  options: ['pharmacy-users', 'pharmacy-options'] as const,
  templates: ['pharmacy-users', 'role-templates'] as const,
  roles: ['pharmacy-users', 'roles'] as const,
  lookup: (email: string) => ['pharmacy-users', 'lookup', email] as const,
};

export function usePharmacyUsers() {
  return useQuery({ queryKey: pharmacyUserKeys.list, queryFn: pharmacyUsersApi.list });
}

export function usePharmacyUser(email: string): PharmacyUser | undefined {
  const { data } = usePharmacyUsers();
  return data?.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function useUserPharmacies(email: string) {
  return useQuery({
    queryKey: pharmacyUserKeys.pharmacies(email),
    queryFn: () => pharmacyUsersApi.pharmacies(email),
    enabled: !!email,
  });
}

/** Pharmacies the signed-in user can see (GET /pharmacies is scoped by the backend). */
export function usePharmacyOptions() {
  return useQuery({
    queryKey: pharmacyUserKeys.options,
    queryFn: pharmacyUsersApi.pharmacyOptions,
    staleTime: 10 * 60_000,
  });
}

export function usePharmacyRoleTemplates() {
  return useQuery({
    queryKey: pharmacyUserKeys.templates,
    queryFn: pharmacyUsersApi.roleTemplates,
    staleTime: 60 * 60_000,
  });
}

export function usePharmacyRoles() {
  return useQuery({
    queryKey: pharmacyUserKeys.roles,
    queryFn: pharmacyUsersApi.roles,
    staleTime: 60 * 60_000,
  });
}

export function usePharmacyUserLookup(email: string, enabled: boolean) {
  return useQuery({
    queryKey: pharmacyUserKeys.lookup(email.toLowerCase()),
    queryFn: () => pharmacyUsersApi.lookup(email),
    enabled,
    staleTime: 0,
  });
}

/**
 * Pharmacy users and super admins manage pharmacy users, for the pharmacies they can see.
 * Nobody edits their own account.
 */
export function usePharmacyManageAccess(email?: string) {
  const { canAdminister } = useAccess();
  const me = useAuthStore((s) => s.user?.email);
  const { data: options = [] } = usePharmacyOptions();
  return useMemo(() => {
    const ids = new Set(options.map((p) => p.id));
    const isSelf = !!email && !!me && email.toLowerCase() === me.toLowerCase();
    const canEdit = canAdminister && !isSelf;
    return {
      options,
      canEditUser: canEdit,
      canManage: (pharmId: string) => canEdit && ids.has(pharmId),
    };
  }, [canAdminister, me, email, options]);
}

function useRefresh(email: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: pharmacyUserKeys.pharmacies(email) }),
      queryClient.invalidateQueries({ queryKey: pharmacyUserKeys.list }),
    ]);
}

export function useEditPharmacyUserInfo(user: PharmacyUser) {
  const refresh = useRefresh(user.email);
  return useMutation({
    mutationFn: (input: { displayName: string; phone: string; title: string }) =>
      pharmacyUsersApi.editInfo(user, input),
    onSuccess: refresh,
  });
}

export function useChangePharmacyRole(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: ({ pharmId, templateId }: { pharmId: string; templateId: string }) =>
      pharmacyUsersApi.changeRole(email, pharmId, templateId),
    onSuccess: refresh,
  });
}

export function useRemovePharmacy(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: (pharmId: string) => pharmacyUsersApi.removePharmacy(email, pharmId),
    onSuccess: refresh,
  });
}

export function useAddPharmacies(email: string) {
  const refresh = useRefresh(email);
  return useMutation({
    mutationFn: ({ pharmIds, template }: { pharmIds: string[]; template: RoleTemplate }) =>
      pharmacyUsersApi.addPharmacies(email, pharmIds, template),
    onSuccess: refresh,
  });
}

export function useCreatePharmacyUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewPharmacyUser) => pharmacyUsersApi.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pharmacyUserKeys.all }),
  });
}
