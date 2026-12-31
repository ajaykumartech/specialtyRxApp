import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { colors, radius } from '@/theme/colors';

import { useCachedFacilityUser, useResetUserPassword } from '../hooks';
import type { FacilityUser } from '../schemas';

const MIN_LENGTH = 4;

/** Web: Facility Users → … → Reset Password ("Reset Password for <name>"). */
export function ResetUserPasswordScreen() {
  const { email = '', name } = useLocalSearchParams<{ email: string; name?: string }>();
  const cached = useCachedFacilityUser(email);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Reset Password" subtitle={name || email} compactSubtitle />
      {cached ? (
        <ResetForm user={cached} />
      ) : (
        <Text style={styles.missing}>Open this user from the Facility Users list first.</Text>
      )}
    </View>
  );
}

function ResetForm({ user }: { user: FacilityUser }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const reset = useResetUserPassword(user);

  // Same checks as the web form
  const passwordError =
    password.length < MIN_LENGTH
      ? `Password must include a minimum of ${MIN_LENGTH} characters`
      : undefined;
  const confirmError =
    confirm.length < MIN_LENGTH
      ? `Password must include a minimum of ${MIN_LENGTH} characters`
      : confirm !== password
        ? 'Passwords do not match'
        : undefined;

  const save = () => {
    setSubmitted(true);
    if (passwordError || confirmError) return;
    reset.mutate(
      { password, confirm },
      {
        onSuccess: (data) => {
          Alert.alert(
            'Password reset',
            data?.message
              ? `${data.message} for "${user.email}"`
              : `${user.name}’s password was reset.`,
          );
          router.back();
        },
        onError: (e) =>
          Alert.alert('Could not reset the password', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>
          Set a new password for {user.name} ({user.email}). Let them know the new password; they
          can change it after signing in.
        </Text>
        <View style={styles.card}>
          <TextField
            label="New password *"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter new password"
            error={submitted ? passwordError : undefined}
            secure
            autoCapitalize="none"
            textContentType="newPassword"
          />
          <TextField
            label="Confirm new password *"
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Confirm new password"
            error={submitted ? confirmError : undefined}
            secure
            autoCapitalize="none"
            textContentType="newPassword"
          />
          <Button title="Reset Password" onPress={save} loading={reset.isPending} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  hint: { fontSize: 14, color: colors.textSecondary },
  missing: { padding: 24, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  card: {
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
