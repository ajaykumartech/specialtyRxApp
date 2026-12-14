import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { BrandSwitch } from '@/components/settings/SettingsList';
import { colors, radius } from '@/theme/colors';

import { FacilityRow } from '../components/FacilityRow';
import { SavedFilters } from '../components/SavedFilters';
import { SelectedFacilities } from '../components/SelectedFacilities';
import { useAppliedFacilityFilter, useFacilities } from '../hooks';
import type { Facility, SavedFilter } from '../schemas';
import { useFacilityFilter } from '../store';

type Section = { title: string; data: Facility[] };

function groupByState(facilities: Facility[]): Section[] {
  const sections: Section[] = [];
  for (const facility of facilities) {
    const last = sections[sections.length - 1];
    if (last?.title === facility.state) last.data.push(facility);
    else sections.push({ title: facility.state, data: [facility] });
  }
  return sections;
}

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/dashboard');
}

/** Facility filter (web: FacilityFilterModal). Edits a draft; Apply saves it. */
export function FacilityFilterScreen() {
  const insets = useSafeAreaInsets();
  const applied = useAppliedFacilityFilter();
  const apply = useFacilityFilter((s) => s.apply);
  const { data: facilities = [], isPending, isError, error, refetch } = useFacilities();

  const [draftIds, setDraftIds] = useState<string[]>(applied.selectedIds);
  const [showAll, setShowAll] = useState(applied.showAll);
  const [search, setSearch] = useState('');

  const selected = useMemo(() => new Set(draftIds), [draftIds]);
  const byId = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);

  const results = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return facilities;
    return facilities.filter(
      (f) => f.fullName.toLowerCase().includes(term) || f.id.toLowerCase().includes(term),
    );
  }, [facilities, search]);
  const sections = useMemo(() => groupByState(results), [results]);

  const toggle = (id: string) =>
    setDraftIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const isSavedFilterApplied = (filter: SavedFilter) =>
    filter.facilityIds.length > 0 && filter.facilityIds.every((id) => selected.has(id));

  // Same as the web app: a saved filter adds its facilities to the selection, or removes them.
  const toggleSavedFilter = (filter: SavedFilter) => {
    if (isSavedFilterApplied(filter)) {
      setDraftIds((ids) => ids.filter((id) => !filter.facilityIds.includes(id)));
      return;
    }
    const known = facilities.length
      ? filter.facilityIds.filter((id) => byId.has(id))
      : filter.facilityIds;
    setDraftIds((ids) => [...ids, ...known.filter((id) => !ids.includes(id))]);
  };

  const onApply = async () => {
    await apply({ selectedIds: draftIds, showAll });
    close();
  };

  const count = draftIds.length;
  const applyTitle =
    count === 0
      ? 'Apply · All facilities'
      : `Apply · ${count} ${count === 1 ? 'facility' : 'facilities'}`;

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
          placeholder="Search facilities…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search facilities"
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

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Show All Facilities</Text>
        <BrandSwitch
          value={showAll}
          onValueChange={setShowAll}
          accessibilityLabel="Show all facilities"
        />
      </View>

      <SavedFilters
        selectedIds={draftIds}
        isApplied={isSavedFilterApplied}
        onToggle={toggleSavedFilter}
      />

      <SelectedFacilities
        selectedIds={draftIds}
        facilities={byId}
        onRemove={toggle}
        onClear={() => setDraftIds([])}
      />

      <Text style={styles.total}>
        Total Facilities: <Text style={styles.totalCount}>{results.length}</Text>
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Facility Filter"
        showBack={false}
        gradient={colors.facilityGradient}
        compact
        right={
          <Pressable
            onPress={close}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close facility filter">
            <Icon name={{ ios: 'xmark', android: 'close' }} size={20} color="#FFFFFF" />
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          stickySectionHeadersEnabled
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={20}
          windowSize={11}
          renderSectionHeader={({ section }) => (
            <LinearGradient
              colors={colors.facilityGradient.colors}
              locations={colors.facilityGradient.locations}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.sectionHeader}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {section.title}
              </Text>
            </LinearGradient>
          )}
          renderItem={({ item }) => (
            <FacilityRow facility={item} selected={selected.has(item.id)} onToggle={toggle} />
          )}
          ListEmptyComponent={
            <View style={styles.message}>
              {isPending ? (
                <ActivityIndicator color={colors.primary} />
              ) : isError ? (
                <>
                  <Text style={styles.messageText}>
                    {getErrorMessage(error, 'Could not load facilities.')}
                  </Text>
                  <Button title="Try again" variant="secondary" onPress={() => refetch()} />
                </>
              ) : (
                <Text style={styles.messageText}>
                  {search ? `No facilities match "${search.trim()}".` : 'No facilities available.'}
                </Text>
              )}
            </View>
          }
        />

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Button title={applyTitle} onPress={onApply} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  controls: { padding: 16, gap: 18 },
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
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontSize: 15, color: colors.textSecondary },
  total: { alignSelf: 'flex-end', fontSize: 14, color: colors.textSecondary },
  totalCount: { fontWeight: '700', color: colors.text },
  sectionHeader: { paddingHorizontal: 16, paddingVertical: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5, color: '#FFFFFF' },
  message: { padding: 24, gap: 12, alignItems: 'center' },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
