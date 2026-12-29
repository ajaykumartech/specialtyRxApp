import { useMemo, useState, type ReactElement } from 'react';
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
import { colors, radius } from '@/theme/colors';

type Props<T> = {
  data?: T[];
  isPending: boolean;
  isError: boolean;
  error: unknown;
  isRefetching: boolean;
  refetch: () => void;
  keyOf: (item: T) => string;
  /** Text matched against the search box. */
  searchOf: (item: T) => (string | undefined)[];
  renderItem: (item: T) => ReactElement;
  searchPlaceholder: string;
  /** e.g. "facilities", for "12 facilities" and "No facilities found". */
  noun: string;
  errorMessage: string;
  /** Shown above the search box, e.g. "Pharmacy ID: ALRX". */
  intro?: string;
};

/** Search box + total + list with loading, error, empty and pull-to-refresh states. */
export function SearchableList<T>({
  data,
  isPending,
  isError,
  error,
  isRefetching,
  refetch,
  keyOf,
  searchOf,
  renderItem,
  searchPlaceholder,
  noun,
  errorMessage,
  intro,
}: Props<T>) {
  const [search, setSearch] = useState('');
  const results = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term || !data) return data ?? [];
    return data.filter((item) => searchOf(item).some((v) => v?.toLowerCase().includes(term)));
  }, [data, search, searchOf]);

  if (isPending) return <ActivityIndicator style={styles.loader} color={colors.primary} />;
  if (isError && !data) {
    return (
      <View style={styles.message}>
        <Text style={styles.messageText}>{getErrorMessage(error, errorMessage)}</Text>
        <Button title="Try again" variant="secondary" onPress={() => refetch()} />
      </View>
    );
  }

  const header = (
    <View style={styles.controls}>
      {!!intro && <Text style={styles.intro}>{intro}</Text>}
      <View style={styles.search}>
        <Icon
          name={{ ios: 'magnifyingglass', android: 'search' }}
          size={18}
          color={colors.textMuted}
        />
        <TextInput
          style={styles.searchInput}
          placeholder={searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel={searchPlaceholder}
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
      <Text style={styles.total}>
        {results.length} {noun}
      </Text>
    </View>
  );

  return (
    <FlatList
      data={results}
      keyExtractor={keyOf}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={[styles.messageText, styles.empty]}>
          {search.trim() ? `No ${noun} match "${search.trim()}".` : `No ${noun} found.`}
        </Text>
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />
      }
    />
  );
}

export const listRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary },
  role: { fontSize: 13, fontStyle: 'italic', color: colors.textSecondary, maxWidth: '35%' },
});

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  controls: { padding: 16, gap: 12 },
  intro: { fontSize: 15, color: colors.textSecondary },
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
  loader: { marginTop: 48 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  empty: { paddingVertical: 32, paddingHorizontal: 24 },
});
