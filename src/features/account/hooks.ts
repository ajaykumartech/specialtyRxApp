import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { Alert } from 'react-native';

import { ALERT_WIDGETS, buildWidgetSettingsPayload, type AlertCategoryId } from '@/api/endpoints';
import { getErrorMessage } from '@/api/errors';
import { useVisibleAlertCategories } from '@/features/auth/permissions';
import { useDashboardSummary } from '@/features/dashboard/hooks';
import { useAuthStore } from '@/store/authStore';

import { accountApi } from './api';
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  saveNotificationPrefs,
  toNotificationPreferences,
  toStoredNotificationPrefs,
  type StoredNotificationPrefs,
} from './notificationPrefs';
import type { NotificationPreferences } from './schemas';
import { buildWidgetList, canEditWidgets } from './widgets';

export const accountKeys = {
  profile: ['account', 'profile'] as const,
  notificationPreferences: ['account', 'notification-preferences'] as const,
  appInfo: ['app', 'info'] as const,
};

export function useProfile() {
  const cachedUser = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: accountKeys.profile,
    queryFn: accountApi.getProfile,
    // Show the user from the login response instantly, then refresh from the API.
    placeholderData: cachedUser ?? undefined,
  });
}

// Keeps the saved user (permissions, widget settings) in sync with /tokeninfo.
export function useSyncUser() {
  const { data, isPlaceholderData } = useProfile();
  const updateUser = useAuthStore((s) => s.updateUser);
  useEffect(() => {
    if (data && !isPlaceholderData) updateUser(data);
  }, [data, isPlaceholderData, updateUser]);
}

function useAlertCounts() {
  const { data } = useDashboardSummary(true);
  return useMemo(() => new Map(data?.alertCategories.map((c) => [c.id, c.count])), [data]);
}

export function useNotificationPreferences() {
  const userId = useAuthStore((s) => s.user?.id);
  const visible = useVisibleAlertCategories();
  const counts = useAlertCounts();
  const query = useQuery({
    queryKey: [...accountKeys.notificationPreferences, userId],
    queryFn: () => loadNotificationPrefs(userId!),
    enabled: !!userId,
  });
  const data = useMemo(
    () =>
      query.data &&
      toNotificationPreferences(
        query.data,
        visible.map((id) => ({
          id,
          label: ALERT_WIDGETS[id].label,
          openAlerts: counts.get(id) ?? 0,
        })),
      ),
    [query.data, visible, counts],
  );
  return { ...query, data };
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const queryKey = [...accountKeys.notificationPreferences, userId];
  return useMutation({
    mutationFn: async (prefs: NotificationPreferences) => {
      if (!userId) throw new Error('Not signed in');
      const previous =
        queryClient.getQueryData<StoredNotificationPrefs>(queryKey) ?? DEFAULT_NOTIFICATION_PREFS;
      const next = toStoredNotificationPrefs(prefs, previous);
      queryClient.setQueryData(queryKey, next); // update the switches immediately
      try {
        await saveNotificationPrefs(userId, next);
      } catch (error) {
        queryClient.setQueryData(queryKey, previous);
        throw error;
      }
    },
    onError: (error) => Alert.alert('Could not save', getErrorMessage(error)),
  });
}

export function useDashboardWidgets() {
  const user = useAuthStore((s) => s.user);
  const counts = useAlertCounts();
  const widgets = useMemo(() => (user ? buildWidgetList(user, counts) : []), [user, counts]);
  return { widgets, canEdit: canEditWidgets(user) };
}

// Optimistic: updates the saved user first and rolls back if the save fails.
export function useUpdateDashboardWidgets() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (widgets: { id: string; visible: boolean }[]) => {
      const { user, updateUser } = useAuthStore.getState();
      if (!user) throw new Error('Not signed in');
      const payload = buildWidgetSettingsPayload(
        user.id,
        widgets.map((w) => ({ id: w.id as AlertCategoryId, visible: w.visible })),
      );
      await updateUser({ ...user, settings: { ...user.settings, ...payload.settingValues } });
      try {
        await accountApi.saveUserSettings(payload);
      } catch (error) {
        await updateUser(user);
        throw error;
      }
    },
    onError: (error) => Alert.alert('Could not save', getErrorMessage(error)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.profile }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) => {
      const email = useAuthStore.getState().user?.email;
      if (!email) throw new Error('You are signed out. Sign in again to change your password.');
      return accountApi.changePassword({ ...input, email });
    },
  });
}

export function useAppInfo() {
  return useQuery({ queryKey: accountKeys.appInfo, queryFn: accountApi.getAppInfo });
}
