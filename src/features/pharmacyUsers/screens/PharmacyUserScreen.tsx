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
  usePharmacyUser,
  useChangePharmacyRole,
  useEditPharmacyUserInfo,
  usePharmacyManageAccess,
  useRemovePharmacy,
  usePharmacyRoleTemplates,
  useUserPharmacies,
} from '../hooks';
import type { PharmacyUser, RoleTemplate, UserPharmacy } from '../schemas';

/** A pharmacy user's details and pharmacies (web: Pharmacy Users → View Pharmacies). */
export function PharmacyUserScreen() {
  const { email = '', name } = useLocalSearchParams<{ email: string; name?: string }>();
  const cached = usePharmacyUser(email);
  const access = usePharmacyManageAccess(email);
  const pharmacies = useUserPharmacies(email);
  // Opened from Add Pharmacy User before the list loaded: build the user from their pharmacies
  const user: PharmacyUser = cached ?? {
    id: email,
    email,
    name: name || email,
    pharmacyCount: pharmacies.data?.length ?? 0,
    pharmRoles: (pharmacies.data ?? []).map((p) => ({ pharmId: p.id, role: p.roles[0] })),
  };
  const { data: templates = [] } = usePharmacyRoleTemplates();

  return (
    <View style={styles.screen}>
      <ScreenHeader title={user.name} subtitle={email} compactSubtitle />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={pharmacies.isRefetching}
              onRefresh={() => void pharmacies.refetch()}
              tintColor={colors.primary}
            />
          }>
          {access.canEditUser ? <ProfileForm user={user} /> : <ProfileView user={user} />}

          {pharmacies.isPending ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : pharmacies.isError && !pharmacies.data ? (
            <View style={styles.message}>
              <Text style={styles.messageText}>
                {getErrorMessage(pharmacies.error, 'Could not load this user’s pharmacies.')}
              </Text>
              <Button title="Try again" variant="secondary" onPress={() => pharmacies.refetch()} />
            </View>
          ) : (
            <PharmacyList
              email={email}
              userName={user.name}
              pharmacies={pharmacies.data ?? []}
              templates={templates}
              canManage={access.canManage}
            />
          )}

          {access.canEditUser && (
            <Button
              title="Add pharmacies"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/account/admin/pharmacy-users/add-pharmacies',
                  params: { email, name: user.name },
                })
              }
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function ProfileView({ user }: { user: PharmacyUser }) {
  return (
    <SettingsSection title="USER">
      <SettingsRow caption="Display name" title={user.name} />
      <SettingsRow caption="Email" title={user.email} />
      <SettingsRow caption="Phone" title={user.phone || '—'} />
      <SettingsRow caption="Title" title={user.title || '—'} />
    </SettingsSection>
  );
}

/** Display name is required; Title is optional for pharmacy users, as on the web. */
function ProfileForm({ user }: { user: PharmacyUser }) {
  const [displayName, setDisplayName] = useState(user.name === user.email ? '' : user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [title, setTitle] = useState(user.title ?? '');
  const [submitted, setSubmitted] = useState(false);
  const edit = useEditPharmacyUserInfo(user);
  const changed =
    displayName.trim() !== (user.name === user.email ? '' : user.name) ||
    phone.replace(/\D/g, '') !== (user.phone ?? '').replace(/\D/g, '') ||
    title.trim() !== (user.title ?? '');

  const save = () => {
    setSubmitted(true);
    if (!displayName.trim()) return;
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
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <Button title="Save details" onPress={save} loading={edit.isPending} disabled={!changed} />
    </View>
  );
}

function PharmacyList({
  email,
  userName,
  pharmacies,
  templates,
  canManage,
}: {
  email: string;
  userName: string;
  pharmacies: UserPharmacy[];
  templates: RoleTemplate[];
  canManage: (pharmId: string) => boolean;
}) {
  const [picking, setPicking] = useState<UserPharmacy | null>(null);
  const changeRole = useChangePharmacyRole(email);
  const remove = useRemovePharmacy(email);
  const templateName = (f: UserPharmacy) =>
    templates.find((t) => t.id === f.roleTemplateId)?.name ?? (f.roles.join(', ') || 'No role');

  const onPick = (template: RoleTemplate) => {
    const pharmacy = picking;
    setPicking(null);
    if (!pharmacy || template.id === pharmacy.roleTemplateId) return;
    changeRole.mutate(
      { pharmId: pharmacy.id, templateId: template.id },
      {
        onSuccess: () => Alert.alert('Role changed', `${pharmacy.name}: ${template.name}`),
        onError: (e) =>
          Alert.alert('Could not change the role', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  const onRemove = (pharmacy: UserPharmacy) =>
    Alert.alert('Remove from pharmacy?', `Remove ${userName} from ${pharmacy.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          remove.mutate(pharmacy.id, {
            onError: (e) =>
              Alert.alert('Could not remove', getErrorMessage(e, 'Please try again.')),
          }),
      },
    ]);

  if (pharmacies.length === 0) {
    return <Text style={styles.messageText}>This user has no pharmacies.</Text>;
  }

  return (
    <>
      <SettingsSection title={`PHARMACIES (${pharmacies.length})`}>
        {pharmacies.map((pharmacy) => {
          const editable = canManage(pharmacy.id);
          const busy =
            (changeRole.isPending && changeRole.variables?.pharmId === pharmacy.id) ||
            (remove.isPending && remove.variables === pharmacy.id);
          return (
            <View key={pharmacy.id} style={styles.pharmacy}>
              <View style={styles.pharmacyTexts}>
                <Text style={styles.pharmacyId}>{pharmacy.id}</Text>
                <Text style={styles.pharmacyName}>{pharmacy.name}</Text>
                <Pressable
                  disabled={!editable || busy}
                  onPress={() => setPicking(pharmacy)}
                  accessibilityRole="button"
                  accessibilityLabel={`Role at ${pharmacy.name}: ${templateName(pharmacy)}`}
                  style={[styles.role, editable && styles.roleEditable]}>
                  <Text style={[styles.roleText, editable && styles.roleTextEditable]}>
                    {templateName(pharmacy)}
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
                    onPress={() => onRemove(pharmacy)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove from ${pharmacy.name}`}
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
  pharmacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pharmacyTexts: { flex: 1, gap: 4 },
  pharmacyId: { fontSize: 12, color: colors.textMuted },
  pharmacyName: { fontSize: 15, color: colors.text },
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
  pressed: { opacity: 0.6 },
});
