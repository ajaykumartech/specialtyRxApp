import { useMemo } from 'react';

import { useAuthStore } from '@/store/authStore';

import type { User } from './schemas';

/**
 * What a user may do in the app, by user type (client rules, Dec 2026):
 * - Facility users: only their own facilities and alerts; no admin tools, can't create users.
 * - Pharmacy users and super admins: admin tools (facility users, pharmacy users, pharmacies).
 */
export function accessFor(user: User | null | undefined) {
  const type = user?.userType?.toLowerCase().replace(/[^a-z]/g, '') ?? '';
  const isFacilityUser = type === 'facilityuser';
  const isPharmacyUser = type === 'pharmacyuser';
  const isSuperAdmin = type === 'superadmin';
  return {
    isFacilityUser,
    isPharmacyUser,
    isSuperAdmin,
    canAdminister: isPharmacyUser || isSuperAdmin,
    /** For facility users: the facilities they belong to (empty = not known; trust the API) */
    ownFacilityIds: isFacilityUser ? (user?.facilities ?? []) : [],
  };
}

export function useAccess() {
  const user = useAuthStore((s) => s.user);
  return useMemo(() => accessFor(user), [user]);
}
