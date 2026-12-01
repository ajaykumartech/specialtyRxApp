import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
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
import { ALERT_WIDGETS, type AlertCategoryId } from '@/api/endpoints';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useDashboardSummary } from '@/features/dashboard/hooks';
import { colors, radius } from '@/theme/colors';

import { AlertListItem } from '../components/AlertListItem';
import { CategoryChips, type CategoryChip } from '../components/CategoryChips';
import { useAlertList, useDebouncedValue } from '../hooks';
import type { AlertItem } from '../schemas';

const DEFAULT_CATEGORY: AlertCategoryId = 'highCost';

function isCategory(value: unknown): value is AlertCategoryId {
  return typeof value === 'string' && value in ALERT_WIDGETS;
}

export function AlertListScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const category = isCategory(params.category) ? params.category : DEFAULT_CATEGORY;

  const [searchText, setSearchText] = useState('');
  // Wait until typing pauses, and ignore 1-letter searches, to avoid a request per keystroke.
  const debounced = useDebouncedValue(searchText.trim(), 400);
  const search = debounced.length >= 2 ? debounced : '';

  const {
    items,
    total,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useAlertList(category, search);

  // Chip counts come from the Dashboard summary (already cached if the user came from there).
  const { data: summary } = useDashboardSummary(true);
  const chips = useMemo<CategoryChip[]>(() => {
    const counts = new Map(summary?.alertCategories.map((c) => [c.id, c.count]));
    return (Object.keys(ALERT_WIDGETS) as AlertCategoryId[]).map((id) => ({
      id,
      label: ALERT_WIDGETS[id].label,
      count: counts.get(id),
    }));
  }, [summary]);

  const selectCategory = useCallback((id: AlertCategoryId) => {
    router.setParams({ category: id });
  }, []);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // TODO W-04: open the alert detail screen.
  const onPressItem = undefined as ((item: AlertItem) => void) | undefined;

  const label = ALERT_WIDGETS[category].label;
  const subtitle = isPending
    ? label
    : `${label} · ${total ?? items.length}${total == null && hasNextPage ? '+' : ''} alerts`;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Alerts" subtitle={subtitle} showBack={false} />

      <View style={styles.controls}>
        <View style={styles.search}>
          <Icon
            name={{ ios: 'magnifyingglass', android: 'search' }}
            size={18}
            color={colors.textMuted}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${label}`}
            placeholderTextColor={colors.textMuted}
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel={`Search ${label} alerts`}
          />
          {searchText.length > 0 && (
            <Pressable
              onPress={() => setSearchText('')}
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
        <CategoryChips categories={chips} selected={category} onSelect={selectCategory} />
      </View>

      {isPending ? (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      ) : isError ? (
        <View style={styles.message}>
          <Text style={styles.messageText}>
            {getErrorMessage(error, `Could not load ${label} alerts.`)}
          </Text>
          <Button title="Try again" variant="secondary" onPress={() => refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <AlertListItem item={item} onPress={onPressItem} />}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={Separator}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && !isFetchingNextPage}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.message}>
              <Text style={styles.messageText}>
                {search ? `No ${label} alerts match "${search}".` : `No ${label} alerts.`}
              </Text>
            </View>
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.primary} />
            ) : items.length > 0 && !hasNextPage ? (
              <Text style={styles.end}>All {items.length} alerts loaded</Text>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  controls: { paddingTop: 12, paddingBottom: 8, gap: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, minHeight: 44, fontSize: 15, color: colors.text },
  list: { padding: 16, paddingTop: 8, flexGrow: 1 },
  separator: { height: 10 },
  loader: { marginTop: 48 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  footer: { marginVertical: 16 },
  end: { textAlign: 'center', fontSize: 13, color: colors.textMuted, marginVertical: 16 },
});
