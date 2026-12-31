import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useDebouncedValue } from '@/features/alerts/hooks';
import { colors, radius } from '@/theme/colors';

import { OptionPicker } from '@/features/shared/components/OptionPicker';
import { RoleTemplatePicker } from '@/features/shared/components/RoleTemplatePicker';
import {
  useCreatePharmacyUser,
  usePharmacyRoles,
  usePharmacyManageAccess,
  usePharmacyRoleTemplates,
  usePharmacyUserLookup,
} from '../hooks';
import { isEmail, type RoleTemplate } from '@/features/shared/userAdmin';
import { isPharmacyEmail, PHARMACY_EMAIL_DOMAIN } from '../schemas';

/**
 * Web: Pharmacy Users → Add Pharmacy User. Type an email: an existing user opens their screen
 * (details and pharmacies); a new email shows the create form.
 */
export function AddPharmacyUserScreen() {
  const [email, setEmail] = useState('');
  const typed = useDebouncedValue(email.trim(), 500);
  // Like the web: only company addresses can be pharmacy users
  const wrongDomain = isEmail(typed) && !isPharmacyEmail(typed);
  const ready = isEmail(typed) && !wrongDomain;
  const lookup = usePharmacyUserLookup(typed, ready);
  const found = ready && lookup.data?.exists ? lookup.data : null;
  const isNew = ready && lookup.data?.exists === false;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Add Pharmacy User" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <TextField
              label="Email *"
              value={email}
              onChangeText={setEmail}
              placeholder={`name@${PHARMACY_EMAIL_DOMAIN}`}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
            />
            {wrongDomain ? (
              <Text style={[styles.hint, styles.error]}>
                Only {PHARMACY_EMAIL_DOMAIN} email addresses are allowed.
              </Text>
            ) : ready && lookup.isFetching ? (
              <View style={styles.status}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.hint}>Looking up this email…</Text>
              </View>
            ) : found ? (
              <Text style={[styles.hint, styles.ok]}>
                Existing user found{found.isDeleted ? ' (deleted)' : ''} — open them to edit their
                details and pharmacies.
              </Text>
            ) : isNew ? (
              <Text style={styles.hint}>
                No existing user found — fill out the details below to create one.
              </Text>
            ) : lookup.isError && ready ? (
              <Text style={[styles.hint, styles.error]}>
                {getErrorMessage(lookup.error, 'Could not look up this email.')}
              </Text>
            ) : null}
          </View>

          {found && (
            <Pressable
              onPress={() =>
                router.replace({
                  pathname: '/account/admin/pharmacy-users/user',
                  params: { email: typed, name: found.name ?? typed },
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [styles.found, pressed && styles.pressed]}>
              <View style={styles.flex}>
                <Text style={styles.foundName}>{found.name || typed}</Text>
                <Text style={styles.hint}>{typed}</Text>
                {!!found.phone && <Text style={styles.hint}>{found.phone}</Text>}
              </View>
              <Text style={styles.openText}>Open</Text>
              <Icon
                name={{ ios: 'chevron.right', android: 'chevron_right' }}
                size={14}
                color={colors.primary}
              />
            </Pressable>
          )}

          {isNew && <CreateForm key={typed} email={typed} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

type Errors = Partial<
  Record<'displayName' | 'phone' | 'password' | 'confirm' | 'pharmacies' | 'role', string>
>;

function CreateForm({ email }: { email: string }) {
  const { options: managed } = usePharmacyManageAccess();
  const { data: templates = [] } = usePharmacyRoleTemplates();
  const { data: roles = [] } = usePharmacyRoles();
  const create = useCreatePharmacyUser();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pharmIds, setPharmIds] = useState<string[]>([]);
  const [template, setTemplate] = useState<RoleTemplate | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [picker, setPicker] = useState<'pharmacies' | 'template' | 'role' | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  // Same checks as the web form
  const validate = (): Errors => {
    const digits = phone.replace(/\D/g, '');
    return {
      displayName: displayName.trim().length < 4 ? 'At least 4 characters' : undefined,
      phone:
        digits.length !== 0 && digits.length !== 10 ? 'Enter a 10-digit phone number' : undefined,
      password: !password ? 'Enter a password' : undefined,
      confirm: password !== confirm ? 'Passwords do not match' : undefined,
      pharmacies: pharmIds.length === 0 ? 'Select at least one pharmacy' : undefined,
      role: !role && !template ? 'Choose a pharmacy role or a role group' : undefined,
    };
  };

  const save = () => {
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    create.mutate(
      {
        email,
        displayName,
        phone,
        title,
        password,
        confirmPassword: confirm,
        pharmIds,
        role: role ?? undefined,
        template: template ?? undefined,
      },
      {
        onSuccess: () => {
          Alert.alert('User created', `${displayName.trim()} can now sign in with ${email}.`);
          router.replace({
            pathname: '/account/admin/pharmacy-users/user',
            params: { email, name: displayName.trim() },
          });
        },
        onError: (e) =>
          Alert.alert('Could not create the user', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  const pharmacyNames = pharmIds
    .map((id) => managed.find((f) => f.id === id)?.name ?? id)
    .join(', ');
  const roleLabel = roles.find((r) => r.name === role)?.label;

  return (
    <View style={styles.card}>
      <TextField
        label="Display name *"
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.displayName}
        autoCapitalize="words"
      />
      <TextField
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        keyboardType="phone-pad"
        placeholder="(xxx) xxx-xxxx"
      />
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <TextField
        label="Password *"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        textContentType="newPassword"
      />
      <TextField
        label="Confirm password *"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secure
        autoCapitalize="none"
        textContentType="newPassword"
      />

      <Select
        label="Pharmacies *"
        value={pharmIds.length ? `${pharmIds.length} selected · ${pharmacyNames}` : undefined}
        placeholder="Select pharmacies…"
        error={errors.pharmacies}
        onPress={() => setPicker('pharmacies')}
      />
      <Select
        label="Role group"
        value={template?.name}
        placeholder="Select role group…"
        error={errors.role}
        onPress={() => setPicker('template')}
      />
      <Select
        label="Pharmacy role"
        value={roleLabel}
        placeholder="Select role…"
        error={errors.role}
        onPress={() => setPicker('role')}
      />

      <Button title="Create user" onPress={save} loading={create.isPending} />

      <OptionPicker
        visible={picker === 'pharmacies'}
        title="Pharmacies"
        options={managed.map((f) => ({ id: f.id, name: f.name, detail: f.id }))}
        selectedIds={pharmIds}
        multiple
        searchable
        onChange={setPharmIds}
        onClose={() => setPicker(null)}
        emptyText="You don’t manage any pharmacies."
      />
      <RoleTemplatePicker
        visible={picker === 'template'}
        title="Role group"
        templates={templates}
        selectedId={template?.id}
        onSelect={setTemplate}
        onClose={() => setPicker(null)}
      />
      <OptionPicker
        visible={picker === 'role'}
        title="Pharmacy role"
        options={roles.map((r) => ({ id: r.name, name: r.label }))}
        selectedIds={role ? [role] : []}
        onChange={([id]) => setRole(id ?? null)}
        onClose={() => setPicker(null)}
        emptyText="No pharmacy roles are set up."
      />
    </View>
  );
}

function Select({
  label,
  value,
  placeholder,
  error,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder: string;
  error?: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.select}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={error}
        style={[styles.selectBox, !!error && styles.selectError]}>
        <Text style={[styles.selectValue, !value && styles.placeholder]} numberOfLines={2}>
          {value ?? placeholder}
        </Text>
        <Icon
          name={{ ios: 'chevron.down', android: 'expand_more' }}
          size={14}
          color={colors.textSecondary}
        />
      </Pressable>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  card: {
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { fontSize: 13, color: colors.textSecondary },
  ok: { color: colors.success },
  error: { color: colors.danger },
  found: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
  },
  pressed: { opacity: 0.7 },
  foundName: { fontSize: 16, fontWeight: '600', color: colors.text },
  openText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  select: { gap: 6 },
  selectLabel: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selectError: { borderColor: colors.danger },
  selectValue: { flex: 1, fontSize: 15, color: colors.text },
  placeholder: { color: colors.textMuted },
  errorText: { fontSize: 12, color: colors.danger },
});
