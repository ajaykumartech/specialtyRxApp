import AppTabs from '@/components/app-tabs';
import { useSyncUser } from '@/features/account/hooks';

export const unstable_settings = {
  // Open on Dashboard after sign-in, even though it's the middle tab.
  anchor: 'dashboard',
};

export default function TabsLayout() {
  useSyncUser();
  return <AppTabs />;
}
