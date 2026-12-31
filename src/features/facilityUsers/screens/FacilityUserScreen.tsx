import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsList';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { colors, radius } from '@/theme/colors';

import { RoleTemplatePicker } from '@/features/shared/components/RoleTemplatePicker';
import {
  useCachedFacilityUser,
  useChangeRole,
  useEditUserInfo,
  useManageAccess,
  useRemoveFacility,
  useRoleTemplates,
  useUserActions,
  useUserFacilities,
} from '../hooks';
import { UserActionsMenu } from '../components/UserActionsMenu';
import type { FacilityUser, RoleTemplate, UserFacility } from '../schemas';

/**
 * A facility user's details and facilities. Opens read-only like the web's View Facilities;
 * Update User (header menu, or the list's menu with `edit=1`) switches to the edit controls.
 */
export function FacilityUserScreen() {
  const {
    email = '',
    name,
    edit,
  } = useLocalSearchParams<{ email: string; name?: string; edit?: string }>();
  const cached = useCachedFacilityUser(email);
  const access = useManageAccess(email);
  const facilities = useUserFacilities(email);
  const { data: templates = [] } = useRoleTemplates();
  // Opened from Add Facility User before any list loaded: build the user from their facilities
  const user: FacilityUser = cached ?? {
    id: email,
    email,
    name: name || email,
    facilityRoles: (facilities.data ?? []).map((f) => ({ facId: f.id, role: f.roles[0] })),
  };
  const actions = useUserActions(user);
  // Web: "Update User" needs canAddFacilityToUser, otherwise the dialog is "View Facilities"
  const canUpdate = access.canEditUser && actions.canUpdate;
  const [editRequested, setEditRequested] = useState(edit === '1');
  const editing = canUpdate && editRequested;
  const [menuOpen, setMenuOpen] = useState(false);
  // Reset password, settings and delete need the user's id, which comes from the list
  const hasAccountActions =
    !!cached && (actions.canResetPassword || actions.canEditSettings || actions.canDelete);
  const hasMenu = (canUpdate && !editing) || hasAccountActions;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={user.name}
        subtitle={email}
        compactSubtitle
        right={
          editing ? (
            <Pressable
              onPress={() => setEditRequested(false)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Done editing">
              <Text style={styles.done}>Done</Text>
            </Pressable>
          ) : hasMenu ? (
            <Pressable
              onPress={() => setMenuOpen(true)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`Actions for ${user.name}`}>
              <Icon
                name={{ ios: 'ellipsis.circle', android: 'more_vert' }}
                size={22}
                color="#FFFFFF"
              />
            </Pressable>
          ) : undefined
        }
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={facilities.isRefetching}
              onRefresh={() => void facilities.refetch()}
              tintColor={colors.primary}
            />
          }>
          {editing ? <ProfileForm user={user} /> : <ProfileView user={user} />}

          {facilities.isPending ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : facilities.isError && !facilities.data ? (
            <View style={styles.message}>
              <Text style={styles.messageText}>
                {getErrorMessage(facilities.error, 'Could not load this user’s facilities.')}
              </Text>
              <Button title="Try again" variant="secondary" onPress={() => facilities.refetch()} />
            </View>
          ) : (
            <FacilityList
              email={email}
              userName={user.name}
              facilities={facilities.data ?? []}
              templates={templates}
              canManage={(facId) => editing && access.canManage(facId)}
            />
          )}

          {editing && (
            <Button
              title="Add facilities"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/account/admin/facility-users/add-facilities',
                  params: { email, name: user.name },
                })
              }
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <UserActionsMenu
        user={menuOpen ? user : null}
        onClose={() => setMenuOpen(false)}
        onUpdate={editing ? undefined : () => setEditRequested(true)}
        accountActions={!!cached}
        onDeleted={() => router.back()}
      />
    </View>
  );
}

function ProfileView({ user }: { user: FacilityUser }) {
  return (
    <SettingsSection title="USER">
      <SettingsRow caption="Display name" title={user.name} />
      <SettingsRow caption="Email" title={user.email} />
      <SettingsRow caption="Phone" title={user.phone || '—'} />
      <SettingsRow caption="Title" title={user.title || '—'} />
    </SettingsSection>
  );
}

/** Display name and Title are required, as on the web. */
function ProfileForm({ user }: { user: FacilityUser }) {
  const [displayName, setDisplayName] = useState(user.name === user.email ? '' : user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [title, setTitle] = useState(user.title ?? '');
  const [submitted, setSubmitted] = useState(false);
  const edit = useEditUserInfo(user);
  const changed =
    displayName.trim() !== (user.name === user.email ? '' : user.name) ||
    phone.replace(/\D/g, '') !== (user.phone ?? '').replace(/\D/g, '') ||
    title.trim() !== (user.title ?? '');

  const save = () => {
    setSubmitted(true);
    if (!displayName.trim() || !title.trim()) return;
    edit.mutate(
      { displayName, phone, title },
      {
        onSuccess: () => Alert.alert('User updated', `${displayName.trim()}’s details were saved.`),
        onError: (e) => Alert.alert('Could not save', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  return (
    <View style={styles.form}>
      <Text style={styles.sectionTitle}>USER</Text>
      <TextField
        label="Display name *"
        value={displayName}
        onChangeText={setDisplayName}
        error={submitted && !displayName.trim() ? 'Enter a display name' : undefined}
        autoCapitalize="words"
      />
      <TextField label="Email" value={user.email} editable={false} />
      <TextField
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="(xxx) xxx-xxxx"
      />
      <TextField
        label="Title *"
        value={title}
        onChangeText={setTitle}
        error={submitted && !title.trim() ? 'Enter a title' : undefined}
      />
      <Button title="Save details" onPress={save} loading={edit.isPending} disabled={!changed} />
    </View>
  );
}

function FacilityList({
  email,
  userName,
  facilities,
  templates,
  canManage,
}: {
  email: string;
  userName: string;
  facilities: UserFacility[];
  templates: RoleTemplate[];
  canManage: (facId: string) => boolean;
}) {
  const [picking, setPicking] = useState<UserFacility | null>(null);
  const changeRole = useChangeRole(email);
  const remove = useRemoveFacility(email);
  const templateName = (f: UserFacility) =>
    templates.find((t) => t.id === f.roleTemplateId)?.name ?? (f.roles.join(', ') || 'No role');

  const onPick = (template: RoleTemplate) => {
    const facility = picking;
    setPicking(null);
    if (!facility || template.id === facility.roleTemplateId) return;
    changeRole.mutate(
      { facId: facility.id, templateId: template.id },
      {
        onSuccess: () => Alert.alert('Role changed', `${facility.name}: ${template.name}`),
        onError: (e) =>
          Alert.alert('Could not change the role', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  const onRemove = (facility: UserFacility) =>
    Alert.alert(
      'Remove from facility?',
      `Remove ${userName} from ${facility.name}? They will also stop getting this facility’s alert notifications.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            remove.mutate(facility.id, {
              onError: (e) =>
                Alert.alert('Could not remove', getErrorMessage(e, 'Please try again.')),
            }),
        },
      ],
    );

  if (facilities.length === 0) {
    return <Text style={styles.messageText}>This user has no facilities.</Text>;
  }

  return (
    <>
      <SettingsSection title={`FACILITIES (${facilities.length})`}>
        {facilities.map((facility) => {
          const editable = canManage(facility.id);
          const busy =
            (changeRole.isPending && changeRole.variables?.facId === facility.id) ||
            (remove.isPending && remove.variables === facility.id);
          return (
            <View key={facility.id} style={styles.facility}>
              <View style={styles.facilityTexts}>
                <Text style={styles.facilityId}>{facility.id}</Text>
                <Text style={styles.facilityName}>{facility.name}</Text>
                <Pressable
                  disabled={!editable || busy}
                  onPress={() => setPicking(facility)}
                  accessibilityRole="button"
                  accessibilityLabel={`Role at ${facility.name}: ${templateName(facility)}`}
                  style={[styles.role, editable && styles.roleEditable]}>
                  <Text style={[styles.roleText, editable && styles.roleTextEditable]}>
                    {templateName(facility)}
                  </Text>
                  {editable && (
                    <Icon
                      name={{ ios: 'chevron.down', android: 'expand_more' }}
                      size={12}
                      color={colors.primary}
                    />
                  )}
                </Pressable>
              </View>
              {busy ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                editable && (
                  <Pressable
                    onPress={() => onRemove(facility)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove from ${facility.name}`}
                    style={({ pressed }) => [styles.trash, pressed && styles.pressed]}>
                    <Icon
                      name={{ ios: 'trash', android: 'delete' }}
                      size={18}
                      color={colors.danger}
                    />
                  </Pressable>
                )
              )}
            </View>
          );
        })}
      </SettingsSection>
      <RoleTemplatePicker
        visible={!!picking}
        title={picking ? `Role at ${picking.name}` : ''}
        templates={templates}
        selectedId={picking?.roleTemplateId}
        onSelect={onPick}
        onClose={() => setPicking(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  loader: { marginTop: 24 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  form: {
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, color: colors.textMuted },
  facility: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  facilityTexts: { flex: 1, gap: 4 },
  facilityId: { fontSize: 12, color: colors.textMuted },
  facilityName: { fontSize: 15, color: colors.text },
  role: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  roleEditable: { backgroundColor: colors.primarySoft },
  roleText: { fontSize: 13, color: colors.textSecondary },
  roleTextEditable: { color: colors.primary, fontWeight: '600' },
  trash: { padding: 6 },
  done: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  pressed: { opacity: 0.6 },
});
