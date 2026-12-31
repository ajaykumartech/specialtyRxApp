import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ALERT_WIDGETS,
  buildWidgetSettingsPayload,
  getVisibleWidgets,
  hasWidgetPermission,
  type AlertCategoryId,
} from '@/api/endpoints';
import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { BrandSwitch, SettingsRow, SettingsSection } from '@/components/settings/SettingsList';
import { SortableList } from '@/features/account/components/SortableList';
import { rolesFor } from '@/features/auth/permissions';
import { useAuthStore } from '@/store/authStore';
import { colors, radius } from '@/theme/colors';

import { useCachedFacilityUser, useSaveUserSettings } from '../hooks';
import type { FacilityUser } from '../schemas';

type Widget = { id: AlertCategoryId; label: string };

/**
 * Web: Facility Users → … → Edit User Settings ("<name>'s alert settings"): which alert widgets
 * show on their dashboard, in what order, and whether they may change it themselves (the lock).
 */
export function UserSettingsScreen() {
  const { email = '', name } = useLocalSearchParams<{ email: string; name?: string }>();
  const cached = useCachedFacilityUser(email);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="User Settings" subtitle={name || email} compactSubtitle />
      {cached ? (
        <SettingsForm user={cached} />
      ) : (
        <Text style={styles.missing}>Open this user from the Facility Users list first.</Text>
      )}
    </View>
  );
}

function SettingsForm({ user }: { user: FacilityUser }) {
  const insets = useSafeAreaInsets();
  const me = useAuthStore((s) => s.user);
  const save = useSaveUserSettings(user);
  const [dragging, setDragging] = useState(false);

  // Like the web: only the widgets the signed-in user may see are listed
  const initial = useMemo(() => {
    const roles = rolesFor(me);
    const toWidget = (id: AlertCategoryId): Widget => ({ id, label: ALERT_WIDGETS[id].label });
    // No saved settings at all: the web shows every widget switched on
    const shown = getVisibleWidgets(roles, user.settings ?? {});
    const hidden = (Object.keys(ALERT_WIDGETS) as AlertCategoryId[]).filter(
      (id) => hasWidgetPermission(id, roles) && !shown.includes(id),
    );
    return { visible: shown.map(toWidget), hidden: hidden.map(toWidget) };
  }, [me, user.settings]);

  const [visible, setVisible] = useState<Widget[]>(initial.visible);
  const [hidden, setHidden] = useState<Widget[]>(initial.hidden);
  const [locked, setLocked] = useState(user.settings?.allowToSetSettings === 'false');

  const hide = (w: Widget) => {
    setVisible((list) => list.filter((x) => x.id !== w.id));
    setHidden((list) => [w, ...list]);
  };
  const show = (w: Widget) => {
    setHidden((list) => list.filter((x) => x.id !== w.id));
    setVisible((list) => [...list, w]);
  };
  const reorder = (ids: string[]) =>
    setVisible((list) => ids.map((id) => list.find((w) => w.id === id)!).filter(Boolean));

  const submit = () => {
    const { settingValues } = buildWidgetSettingsPayload(user.id, [
      ...visible.map((w) => ({ id: w.id, visible: true })),
      ...hidden.map((w) => ({ id: w.id, visible: false })),
    ]);
    save.mutate(
      { ...settingValues, allowToSetSettings: String(!locked) },
      {
        onSuccess: () => {
          Alert.alert('Settings saved', `Saved settings for ${user.name}.`);
          router.back();
        },
        onError: (e) =>
          Alert.alert('Could not save settings', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  const confirm = () =>
    Alert.alert(
      `Set settings for ${user.name}?`,
      locked
        ? 'You set this user’s settings to be locked; they won’t be able to change them.'
        : undefined,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Proceed', onPress: submit },
      ],
    );

  const empty = visible.length === 0 && hidden.length === 0;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={!dragging}>
        <SettingsSection title="PERMISSION">
          <SettingsRow
            title="Lock user’s settings"
            subtitle={
              locked
                ? 'Locked: they can’t change their widgets'
                : 'Unlocked: they can change their widgets'
            }
            showChevron={false}
            right={
              <BrandSwitch
                value={locked}
                onValueChange={setLocked}
                accessibilityLabel="Lock user’s settings"
              />
            }
          />
        </SettingsSection>

        {empty ? (
          <Text style={styles.empty}>No alert types are enabled for your account.</Text>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>ON THEIR DASHBOARD</Text>
              <Text style={styles.hint}>Drag to reorder. Switch off to hide.</Text>
              <View style={styles.card}>
                {visible.length === 0 ? (
                  <Text style={styles.empty}>No widgets on their dashboard.</Text>
                ) : (
                  <SortableList
                    items={visible}
                    onReorder={reorder}
                    onDragStateChange={setDragging}
                    renderRow={(w) => (
                      <>
                        <Text style={styles.label} numberOfLines={1}>
                          {w.label}
                        </Text>
                        <BrandSwitch
                          value
                          onValueChange={() => hide(w)}
                          accessibilityLabel={`Show ${w.label}`}
                        />
                      </>
                    )}
                  />
                )}
              </View>
            </View>

            {hidden.length > 0 && (
              <SettingsSection title="HIDDEN">
                {hidden.map((w) => (
                  <SettingsRow
                    key={w.id}
                    title={w.label}
                    showChevron={false}
                    right={
                      <BrandSwitch
                        value={false}
                        onValueChange={() => show(w)}
                        accessibilityLabel={`Show ${w.label}`}
                      />
                    }
                  />
                ))}
              </SettingsSection>
            )}
          </>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button title="Save Changes" onPress={confirm} loading={save.isPending} disabled={empty} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 20, paddingBottom: 32 },
  missing: { padding: 24, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  section: { gap: 8 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: colors.textSecondary,
    marginLeft: 2,
  },
  hint: { fontSize: 13, color: colors.textMuted, marginLeft: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  label: { flex: 1, fontSize: 15, color: colors.text },
  empty: { padding: 16, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
