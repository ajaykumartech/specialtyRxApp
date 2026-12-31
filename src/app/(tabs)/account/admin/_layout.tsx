import { Redirect, Stack } from 'expo-router';

import { useAccess } from '@/features/auth/access';

/** Admin tools are for pharmacy users and super admins only (facility users are sent back). */
export default function AdminLayout() {
  const { canAdminister } = useAccess();
  if (!canAdminister) return <Redirect href="/account" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
