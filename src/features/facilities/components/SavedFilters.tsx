import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TextField } from '@/components/TextField';
import { colors, radius } from '@/theme/colors';

import { useCreateSavedFilter, useDeleteSavedFilter, useSavedFilters } from '../hooks';
import type { SavedFilter } from '../schemas';

type Props = {
  selectedIds: string[];
  isApplied: (filter: SavedFilter) => boolean;
  onToggle: (filter: SavedFilter) => void;
};

/** Saved filter presets plus the "Create New Filter" form. */
export function SavedFilters({ selectedIds, isApplied, onToggle }: Props) {
  const { data: filters = [], isPending } = useSavedFilters();
  const createFilter = useCreateSavedFilter();
  const deleteFilter = useDeleteSavedFilter();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');

  const cancelCreate = () => {
    setIsCreating(false);
    setName('');
  };

  const save = () => {
    if (!name.trim()) {
      Alert.alert('Filter name', 'Please enter a filter name.');
      return;
    }
    createFilter.mutate(
      { name: name.trim(), facilityIds: selectedIds },
      {
        onSuccess: () => {
          cancelCreate();
          setIsOpen(true);
        },
        onError: (error) => Alert.alert('Could not save filter', getErrorMessage(error)),
      },
    );
  };

  const confirmDelete = (filter: SavedFilter) =>
    Alert.alert('Delete filter?', `"${filter.name}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteFilter.mutate(filter.id, {
            onError: (error) => Alert.alert('Could not delete filter', getErrorMessage(error)),
          }),
      },
    ]);

  const summary = isPending
    ? 'Loading…'
    : filters.length > 0
      ? `${filters.length} saved filter${filters.length === 1 ? '' : 's'}`
      : 'No saved filters';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>Saved Filters</Text>
        {!isCreating && (
          <Pressable
            onPress={() => setIsCreating(true)}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.createButton}>
            <Icon name={{ ios: 'plus', android: 'add' }} size={14} color={colors.textOnPrimary} />
            <Text style={styles.createText}>Create New Filter</Text>
          </Pressable>
        )}
      </View>

      {isCreating && (
        <View style={styles.newFilter}>
          <Text style={styles.newFilterTitle}>NEW FILTER</Text>
          <TextField
            label="Filter name"
            placeholder="e.g. Southeast Region"
            value={name}
            onChangeText={setName}
            returnKeyType="done"
            onSubmitEditing={save}
            autoFocus
          />
          {selectedIds.length === 0 && (
            <Text style={styles.hint}>Select at least one facility below to save a filter.</Text>
          )}
          <View style={styles.newFilterActions}>
            <Button
              title="Save Filter"
              onPress={save}
              loading={createFilter.isPending}
              disabled={selectedIds.length === 0}
              style={styles.flex}
            />
            <Button title="Cancel" variant="link" onPress={cancelCreate} />
          </View>
        </View>
      )}

      <Pressable
        onPress={() => setIsOpen((open) => !open)}
        disabled={filters.length === 0}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.dropdown}>
        <Text style={styles.dropdownText}>{summary}</Text>
        {isPending ? (
          <ActivityIndicator size="small" color={colors.textMuted} />
        ) : (
          filters.length > 0 && (
            <Icon
              name={
                isOpen
                  ? { ios: 'chevron.up', android: 'expand_less' }
                  : { ios: 'chevron.down', android: 'expand_more' }
              }
              size={14}
              color={colors.textMuted}
            />
          )
        )}
      </Pressable>

      {isOpen &&
        filters.map((filter) => {
          const applied = isApplied(filter);
          return (
            <View key={filter.id} style={styles.filterRow}>
              <Pressable
                onPress={() => onToggle(filter)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: applied }}
                style={styles.filterMain}>
                <Icon
                  name={
                    applied
                      ? { ios: 'checkmark.square.fill', android: 'check_box' }
                      : { ios: 'square', android: 'check_box_outline_blank' }
                  }
                  size={20}
                  color={applied ? colors.primary : colors.textMuted}
                />
                <Text style={styles.filterName} numberOfLines={1}>
                  {filter.name}
                </Text>
                <Text style={styles.filterCount}>{filter.facilityIds.length}</Text>
              </Pressable>
              <Pressable
                onPress={() => confirmDelete(filter)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${filter.name}`}>
                <Icon
                  name={{ ios: 'trash', android: 'delete' }}
                  size={16}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 15, color: colors.textSecondary },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  createText: { fontSize: 13, fontWeight: '600', color: colors.textOnPrimary },
  newFilter: {
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  newFilterTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, color: colors.primary },
  hint: { fontSize: 13, color: colors.textSecondary },
  newFilterActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  dropdownText: { fontSize: 14, color: colors.textMuted },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
  },
  filterMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  filterName: { flex: 1, fontSize: 14, color: colors.text },
  filterCount: { fontSize: 13, color: colors.textMuted },
});
