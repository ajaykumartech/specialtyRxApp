import { useMemo } from 'react';

import { getVisibleWidgets, type AlertCategoryId, type RoleWithPermissions } from '@/api/endpoints';
import { useAuthStore } from '@/store/authStore';

import type { User } from './schemas';

export function hasPermission(user: User | null | undefined, permission: string) {
  return !!user?.permissions.includes(permission);
}

// Converts stored permissions to the roles shape used by getVisibleWidgets.
export function rolesFor(user: User | null | undefined): RoleWithPermissions[] {
  if (!user) return [];
  return [{ permissions: Object.fromEntries(user.permissions.map((p) => [p, true])) }];
}

export function usePermission(permission: string) {
  return useAuthStore((s) => hasPermission(s.user, permission));
}

// Used by both the dashboard tiles and the alert chips.
export function useVisibleAlertCategories(): AlertCategoryId[] {
  const user = useAuthStore((s) => s.user);
  return useMemo(() => getVisibleWidgets(rolesFor(user), user?.settings), [user]);
}
