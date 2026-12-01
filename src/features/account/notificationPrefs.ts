// No backend API for notification preferences yet, so they're saved on the device per user.
import * as SecureStore from 'expo-secure-store';

import type { NotificationPreferences } from './schemas';

export type StoredNotificationPrefs = {
  channels: NotificationPreferences['channels'];
  disabledAlertTypes: string[];
  operations: NotificationPreferences['operations'];
  quietHoursEnabled: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: StoredNotificationPrefs = {
  channels: { push: true, email: true, sms: false },
  disabledAlertTypes: [],
  operations: { packingSlips: true, deliveryUpdates: true },
  quietHoursEnabled: false,
};

const QUIET_HOURS_LABEL = 'Mute 10 PM – 6 AM';

const storageKey = (userId: string) => `notificationPrefs.${userId.replace(/[^\w.-]/g, '_')}`;

export async function loadNotificationPrefs(userId: string): Promise<StoredNotificationPrefs> {
  try {
    const raw = await SecureStore.getItemAsync(storageKey(userId));
    const saved = raw ? (JSON.parse(raw) as Partial<StoredNotificationPrefs>) : {};
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...saved,
      channels: { ...DEFAULT_NOTIFICATION_PREFS.channels, ...saved.channels },
      operations: { ...DEFAULT_NOTIFICATION_PREFS.operations, ...saved.operations },
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefs(userId: string, prefs: StoredNotificationPrefs) {
  return SecureStore.setItemAsync(storageKey(userId), JSON.stringify(prefs));
}

export function toNotificationPreferences(
  stored: StoredNotificationPrefs,
  alertTypes: { id: string; label: string; openAlerts: number }[],
): NotificationPreferences {
  return {
    channels: stored.channels,
    alertTypes: alertTypes.map((t) => ({
      ...t,
      enabled: !stored.disabledAlertTypes.includes(t.id),
    })),
    operations: stored.operations,
    quietHours: { enabled: stored.quietHoursEnabled, label: QUIET_HOURS_LABEL },
  };
}

export function toStoredNotificationPrefs(
  prefs: NotificationPreferences,
  previous: StoredNotificationPrefs,
): StoredNotificationPrefs {
  const listed = new Set(prefs.alertTypes.map((t) => t.id));
  return {
    channels: prefs.channels,
    disabledAlertTypes: [
      ...previous.disabledAlertTypes.filter((id) => !listed.has(id)),
      ...prefs.alertTypes.filter((t) => !t.enabled).map((t) => t.id),
    ],
    operations: prefs.operations,
    quietHoursEnabled: prefs.quietHours.enabled,
  };
}
