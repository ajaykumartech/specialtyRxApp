import type { RoleWithPermissions } from '@/api/endpoints';
import { useAuthStore } from '@/store/authStore';

import type { User } from './schemas';

/** True when the user has the permission, e.g. hasPermission(user, 'canViewHighCost'). */
export function hasPermission(user: User | null | undefined, permission: string) {
  return !!user?.permissions.includes(permission);
}

/**
 * The stored permissions in the `roles` shape that the helpers in api/endpoints.ts expect
 * (getVisibleWidgets, hasWidgetPermission).
 */
export function rolesFor(user: User | null | undefined): RoleWithPermissions[] {
  if (!user) return [];
  return [{ permissions: Object.fromEntries(user.permissions.map((p) => [p, true])) }];
}

/** React hook: re-renders when the signed-in user's permissions change. */
export function usePermission(permission: string) {
  return useAuthStore((s) => hasPermission(s.user, permission));
}
