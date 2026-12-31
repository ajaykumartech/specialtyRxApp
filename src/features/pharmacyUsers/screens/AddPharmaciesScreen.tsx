import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius } from '@/theme/colors';

import { RoleTemplatePicker } from '@/features/shared/components/RoleTemplatePicker';
import {
  useAddPharmacies,
  usePharmacyManageAccess,
  usePharmacyRoleTemplates,
  useUserPharmacies,
} from '../hooks';
import type { RoleTemplate } from '../schemas';

/** Give a user access to more pharmacies, all with one role (web: add pharmacy in the dialog). */
export function AddPharmaciesScreen() {
  const { email = '', name } = useLocalSearchParams<{ email: string; name?: string }>();
  const insets = useSafeAreaInsets();
  const { options: managed } = usePharmacyManageAccess(email);
  const { data: current = [] } = useUserPharmacies(email);
  const { data: templates = [] } = usePharmacyRoleTemplates();
  const add = useAddPharmacies(email);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [template, setTemplate] = useState<RoleTemplate | null>(null);
  const [picking, setPicking] = useState(false);

  const available = useMemo(() => {
    const has = new Set(current.map((f) => f.id));
    const term = search.trim().toLowerCase();
    return managed.filter(
      (f) =>
        !has.has(f.id) &&
        (!term || f.id.toLowerCase().includes(term) || f.name.toLowerCase().includes(term)),
    );
  }, [managed, current, search]);

  const toggle = (id: string) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const save = () => {
    if (!template) return setPicking(true);
    add.mutate(
      { pharmIds: selected, template },
      {
        onSuccess: () => router.back(),
        onError: (e) =>
          Alert.alert('Could not add pharmacies', getErrorMessage(e, 'Please try again.')),
      },
    );
  };

  const count = selected.length;
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Add pharmacies" subtitle={name || email} compactSubtitle />
      <FlatList
        data={available}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={styles.controls}>
            <Pressable
              onPress={() => setPicking(true)}
              accessibilityRole="button"
              style={styles.rolePicker}>
              <View style={styles.flex}>
                <Text style={styles.caption}>Role for the new pharmacies</Text>
                <Text style={[styles.roleValue, !template && styles.placeholder]}>
                  {template?.name ?? 'Select a role…'}
                </Text>
              </View>
              <Icon
                name={{ ios: 'chevron.down', android: 'expand_more' }}
                size={16}
                color={colors.textSecondary}
              />
            </Pressable>
            <View style={styles.search}>
              <Icon
                name={{ ios: 'magnifyingglass', android: 'search' }}
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search pharmacies…"
                placeholderTextColor={colors.textMuted}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                autoCapitalize="none"
                accessibilityLabel="Search pharmacies"
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {managed.length === 0
              ? 'You don’t manage any pharmacies.'
              : 'No other pharmacies you manage match.'}
          </Text>
        }
        renderItem={({ item }) => {
          const on = selected.includes(item.id);
          return (
            <Pressable
              onPress={() => toggle(item.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.row, on && styles.rowOn]}>
              <View style={styles.flex}>
                <Text style={styles.rowId}>{item.id}</Text>
                <Text style={[styles.rowName, on && styles.rowNameOn]}>{item.name}</Text>
              </View>
              <Icon
                name={
                  on
                    ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
                    : { ios: 'circle', android: 'radio_button_unchecked' }
                }
                size={20}
                color={on ? colors.primary : colors.textMuted}
              />
            </Pressable>
          );
        }}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          title={
            count ? `Add ${count} ${count === 1 ? 'pharmacy' : 'pharmacies'}` : 'Add pharmacies'
          }
          onPress={save}
          loading={add.isPending}
          disabled={count === 0}
        />
      </View>
      <RoleTemplatePicker
        visible={picking}
        title="Role for the new pharmacies"
        templates={templates}
        selectedId={template?.id}
        onSelect={(t) => {
          setTemplate(t);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  controls: { padding: 16, gap: 12 },
  rolePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  caption: { fontSize: 12, color: colors.textMuted },
  roleValue: { fontSize: 15, fontWeight: '600', color: colors.text },
  placeholder: { color: colors.textMuted, fontWeight: '400' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, minHeight: 46, fontSize: 15, color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowOn: { backgroundColor: colors.primarySoft },
  rowId: { fontSize: 12, color: colors.textMuted },
  rowName: { fontSize: 15, color: colors.text },
  rowNameOn: { fontWeight: '600', color: colors.primary },
  empty: { padding: 24, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
