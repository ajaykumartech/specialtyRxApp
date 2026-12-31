import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import type { AlertCategoryId } from '@/api/endpoints';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useVisibleAlertCategories } from '@/features/auth/permissions';
import { useDebouncedValue } from '@/features/alerts/hooks';
import { useAlertListStore } from '@/features/alerts/store';
import { useAppliedFacilityFilter, useFacilityScopeLabel } from '@/features/facilities/hooks';
import { colors, radius } from '@/theme/colors';

import { AlertCategoryGrid } from '../components/AlertCategoryGrid';
import { DeliveryTrackingCard } from '../components/DeliveryTrackingCard';
import { StatsCard } from '../components/StatsCard';
import { useAlertSearchCounts, useDashboardSummary } from '../hooks';
import { forVisibleCategories } from '../schemas';

export function DashboardScreen() {
  const [search, setSearch] = useState('');
  const [hideResolved, setHideResolved] = useState(true);
  const openAlertList = useAlertListStore((s) => s.open);
  const {
    data: rawSummary,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
  } = useDashboardSummary(hideResolved);

  const visible = useVisibleAlertCategories();
  const data = useMemo(
    () => (rawSummary ? forVisibleCategories(rawSummary, visible) : undefined),
    [rawSummary, visible],
  );

  // Search by Rx no, patient name or drug name; tiles show the match count per category.
  const debounced = useDebouncedValue(search.trim(), 500);
  const activeSearch = debounced.length >= 2 ? debounced : '';
  const searchCounts = useAlertSearchCounts(activeSearch, visible, hideResolved);
  const isSearching = activeSearch.length > 0;
  const shown = useMemo(() => {
    if (!data || !isSearching || !searchCounts.data) return data;
    const counts = searchCounts.data;
    const alertCategories = data.alertCategories.map((c) => ({
      ...c,
      count: counts[c.id] ?? 0,
    }));
    return {
      ...data,
      alertCategories,
      openAlerts: alertCategories.reduce((n, c) => n + c.count, 0),
    };
  }, [data, isSearching, searchCounts.data]);

  const { selectedIds } = useAppliedFacilityFilter();
  const scopeLabel = useFacilityScopeLabel();
  const filterCount = selectedIds.length;
  const subtitle = shown
    ? isSearching && searchCounts.data
      ? `${scopeLabel} · ${shown.openAlerts} matching alerts`
      : `${scopeLabel} · ${shown.openAlerts} open alerts`
    : scopeLabel;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="SpecialtyRX"
        subtitle={subtitle}
        compactSubtitle
        showBack={false}
        right={
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/facility-filter')}
              hitSlop={10}
              style={({ pressed }) => [
                styles.filterButton,
                filterCount > 0 && styles.filterButtonActive,
                pressed && { opacity: 0.7 },
              ]}
              accessibilityRole="button"
              accessibilityLabel={
                filterCount > 0
                  ? `Facility filter, ${filterCount} selected`
                  : 'Facility filter, all facilities'
              }>
              <Icon
                name={{ ios: 'slider.horizontal.3', android: 'tune' }}
                size={12}
                color={filterCount > 0 ? colors.primary : '#FFFFFF'}
              />
              <Text style={[styles.filterText, filterCount > 0 && styles.filterTextActive]}>
                Facility Filter
              </Text>
              {filterCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{filterCount}</Text>
                </View>
              )}
            </Pressable>
            <View style={styles.headerToggle}>
              <Text style={styles.headerToggleLabel}>Hide Resolved</Text>
              <Switch
                value={hideResolved}
                onValueChange={setHideResolved}
                trackColor={{ true: '#FFFFFF', false: 'rgba(255,255,255,0.3)' }}
                thumbColor={hideResolved ? colors.primary : '#FFFFFF'}
                ios_backgroundColor="rgba(255,255,255,0.3)"
                style={styles.headerSwitch}
                accessibilityLabel="Hide resolved alerts"
              />
            </View>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.primary}
          />
        }>
        {isPending || (!isError && !data) ? (
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        ) : isError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {getErrorMessage(error, 'Could not load the dashboard.')}
            </Text>
            <Button title="Try again" variant="secondary" onPress={() => refetch()} />
          </View>
        ) : data ? (
          <>
            <StatsCard stats={data.stats} />
            {data.delivery && <DeliveryTrackingCard currentStep={data.delivery.currentStep} />}
            <Text style={styles.sectionTitle}>
              {isSearching && searchCounts.data
                ? `RESULTS FOR "${activeSearch}"`
                : 'ALERT CATEGORIES'}
            </Text>
            <View style={styles.search}>
              <Icon
                name={{ ios: 'magnifyingglass', android: 'search' }}
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Rx no, patient name, drug name"
                placeholderTextColor={colors.textMuted}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                accessibilityLabel="Search alerts by Rx number, patient name or drug name"
              />
              {searchCounts.isFetching ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : search.length > 0 ? (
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
              ) : null}
            </View>
            {isSearching && searchCounts.isError && (
              <Text style={styles.searchError}>
                {getErrorMessage(searchCounts.error, 'Search failed. Showing all alerts.')}
              </Text>
            )}
            {data.alertCategories.length === 0 && (
              <Text style={styles.emptyText}>
                No alert types are enabled for your account. Ask your administrator for access.
              </Text>
            )}
            <AlertCategoryGrid
              categories={(shown ?? data).alertCategories}
              onPressCategory={(category) => {
                // carry the search over so the list shows the same matches
                openAlertList(category.id as AlertCategoryId, activeSearch);
                router.push('/alerts');
              }}
            />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  search: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, minHeight: 46, fontSize: 15, color: colors.text },
  // Right side of the blue header: filter button on top, Hide Resolved below.
  headerActions: { alignItems: 'flex-end', justifyContent: 'center', gap: 10 },
  headerToggle: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  // Same size/colour as the header subtitle so the two read as one line of text.
  headerToggleLabel: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  // Switch has a fixed native size; scale it to sit with 12pt text and trim the
  // empty space the scale leaves behind.
  headerSwitch: { transform: [{ scale: 0.7 }], marginVertical: -6, marginRight: -8 },
  // On the blue header: translucent white, solid white when a filter is applied.
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  filterButtonActive: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  filterText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  filterTextActive: { color: colors.primary },
  badge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: colors.textOnPrimary },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.text,
    marginTop: 8,
    marginBottom: -4,
  },
  searchError: { fontSize: 13, color: colors.danger },
  emptyText: { fontSize: 15, color: colors.textSecondary },
  loader: { marginTop: 48 },
  errorBox: { gap: 12, marginTop: 24 },
  errorText: { fontSize: 15, color: colors.danger, textAlign: 'center' },
});
