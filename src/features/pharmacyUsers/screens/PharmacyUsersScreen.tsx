import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius } from '@/theme/colors';

import { usePharmacyManageAccess, usePharmacyUsers } from '../hooks';
import type { PharmacyUser } from '../schemas';

/** Like the web Pharmacy Users page: everyone is listed, and the search filters as you type. */
export function PharmacyUsersScreen() {
  const [search, setSearch] = useState('');
  const { data, isPending, isError, error, isRefetching, refetch } = usePharmacyUsers();
  const { canEditUser } = usePharmacyManageAccess();
  const term = search.trim().toLowerCase();
  const results = useMemo(() => {
    const users = data ?? [];
    if (!term) return users;
    const digits = term.replace(/\D/g, '');
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        !!u.title?.toLowerCase().includes(term) ||
        (digits.length >= 3 && !!u.phone?.replace(/\D/g, '').includes(digits)),
    );
  }, [data, term]);

  const header = (
    <View style={styles.controls}>
      <View style={styles.search}>
        <Icon
          name={{ ios: 'magnifyingglass', android: 'search' }}
          size={18}
          color={colors.textMuted}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search name, email, phone or title…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search pharmacy users"
        />
        {search.length > 0 && (
          <Pressable
            onPress={() => setSearch('')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear search">
            <Icon
              name={{ ios: 'xmark.circle.fill', android: 'cancel' }}
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
      {!isPending && !isError && (
        <Text style={styles.total}>
          {results.length} {results.length === 1 ? 'user' : 'users'}
        </Text>
      )}
    </View>
  );

  const empty = isPending ? (
    <ActivityIndicator style={styles.loader} color={colors.primary} />
  ) : isError ? (
    <View style={styles.message}>
      <Text style={styles.messageText}>{getErrorMessage(error, 'Could not load users.')}</Text>
      <Button title="Try again" variant="secondary" onPress={() => refetch()} />
    </View>
  ) : (
    <Text style={[styles.messageText, styles.empty]}>
      {term ? `No users match "${search.trim()}".` : 'No pharmacy users found.'}
    </Text>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Pharmacy Users"
        right={
          canEditUser ? (
            <Pressable
              onPress={() => router.push('/account/admin/pharmacy-users/add')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Add pharmacy user">
              <Icon
                name={{ ios: 'person.badge.plus', android: 'person_add' }}
                size={22}
                color="#FFFFFF"
              />
            </Pressable>
          ) : undefined
        }
      />
      <FlatList
        data={results}
        keyExtractor={(u) => u.id}
        renderItem={({ item }) => <UserRow user={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={20}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }
      />
    </View>
  );
}

function UserRow({ user }: { user: PharmacyUser }) {
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/account/admin/pharmacy-users/user',
          params: { email: user.email, name: user.name },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`${user.name}, ${user.email}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {user.name}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {user.email}
        </Text>
        {!!(user.title || user.phone) && (
          <Text style={styles.detail} numberOfLines={1}>
            {[user.title, user.phone].filter(Boolean).join(' · ')}
          </Text>
        )}
      </View>
      <View style={styles.count}>
        <Icon
          name={{ ios: 'cross.case', android: 'local_pharmacy' }}
          size={14}
          color={colors.primary}
        />
        <Text style={styles.countText}>{user.pharmacyCount}</Text>
      </View>
      <Icon
        name={{ ios: 'chevron.right', android: 'chevron_right' }}
        size={14}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 32 },
  controls: { padding: 16, gap: 12 },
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
  total: { alignSelf: 'flex-end', fontSize: 13, color: colors.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  detail: { fontSize: 13, color: colors.textSecondary },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  countText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  loader: { marginTop: 48 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  empty: { paddingVertical: 32, paddingHorizontal: 24 },
});
