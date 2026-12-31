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

import { useDebouncedValue } from '@/features/alerts/hooks';

import { UserActionsMenu } from '../components/UserActionsMenu';
import { useFacilityUsers, useManageAccess } from '../hooks';
import type { FacilityUser } from '../schemas';

const MIN_SEARCH = 3;

/** Like the web Facility Users page: type 3+ characters to search, or Show All. */
export function FacilityUsersScreen() {
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const term = useDebouncedValue(search.trim(), 400);
  const searching = term.length >= MIN_SEARCH;
  // Like the web: the server searches once 3+ characters are typed; Show All lists everyone
  const active = searching || showAll;
  const { data, isPending, isError, error, isRefetching, refetch } = useFacilityUsers(
    searching ? term : '',
    active,
  );
  // Filter here too, as the web does: the backend's search can return users that don't match
  const results = useMemo(() => {
    if (!active) return [];
    const users = data?.users ?? [];
    if (!searching) return users;
    const t = term.toLowerCase();
    const digits = t.replace(/\D/g, '');
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(t) ||
        u.email.toLowerCase().includes(t) ||
        (digits.length >= 3 && !!u.phone?.replace(/\D/g, '').includes(digits)),
    );
  }, [active, searching, data, term]);
  const { managed } = useManageAccess();
  const [menuUser, setMenuUser] = useState<FacilityUser | null>(null);

  const header = (
    <View style={styles.controls}>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Icon
            name={{ ios: 'magnifyingglass', android: 'search' }}
            size={18}
            color={colors.textMuted}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Type at least 3 characters…"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            accessibilityLabel="Search users"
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
        <Pressable
          onPress={() => setShowAll((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ selected: showAll }}
          style={[styles.showAll, showAll && styles.showAllOn]}>
          <Text style={[styles.showAllText, showAll && styles.showAllTextOn]}>Show All</Text>
        </Pressable>
      </View>
      {active && !isPending && (
        <Text style={styles.total}>
          {results.length} {results.length === 1 ? 'user' : 'users'}
        </Text>
      )}
    </View>
  );

  const empty =
    active && isPending ? (
      <ActivityIndicator style={styles.loader} color={colors.primary} />
    ) : active && isError ? (
      <View style={styles.message}>
        <Text style={styles.messageText}>{getErrorMessage(error, 'Could not load users.')}</Text>
        <Button title="Try again" variant="secondary" onPress={() => refetch()} />
      </View>
    ) : (
      <Text style={[styles.messageText, styles.empty]}>
        {active
          ? searching
            ? `No users match "${term}".`
            : 'No users found.'
          : 'Type at least 3 characters to search for users, or tap Show All.'}
      </Text>
    );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Facility Users"
        right={
          managed.length > 0 ? (
            <Pressable
              onPress={() => router.push('/account/admin/facility-users/add')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Add facility user">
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
        renderItem={({ item }) => <UserRow user={item} onMenu={() => setMenuUser(item)} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={20}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => (active ? void refetch() : undefined)}
            tintColor={colors.primary}
          />
        }
      />
      <UserActionsMenu user={menuUser} onClose={() => setMenuUser(null)} showOpen />
    </View>
  );
}

function UserRow({ user, onMenu }: { user: FacilityUser; onMenu: () => void }) {
  const count = user.facilityCount;
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/account/admin/facility-users/user',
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
        {!!user.phone && <Text style={styles.detail}>{user.phone}</Text>}
      </View>
      {count != null && (
        <View style={styles.count}>
          <Icon
            name={{ ios: 'building.2', android: 'apartment' }}
            size={14}
            color={colors.primary}
          />
          <Text style={styles.countText}>{count}</Text>
        </View>
      )}
      <Pressable
        onPress={onMenu}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Actions for ${user.name}`}
        style={({ pressed }) => [styles.more, pressed && styles.morePressed]}>
        <Icon
          name={{ ios: 'ellipsis', android: 'more_horiz' }}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 32 },
  controls: { padding: 16, gap: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: {
    flex: 1,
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
  showAll: {
    minHeight: 46,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  showAllOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  showAllText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  showAllTextOn: { color: colors.textOnPrimary },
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
  more: { padding: 8, marginRight: -8, borderRadius: radius.pill },
  morePressed: { backgroundColor: colors.surfaceMuted },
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
