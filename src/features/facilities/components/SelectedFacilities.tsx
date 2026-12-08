import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

import type { Facility } from '../schemas';

const MAX_CHIPS = 30;

type Props = {
  selectedIds: string[];
  facilities: Map<string, Facility>;
  onRemove: (id: string) => void;
  onClear: () => void;
};

export function SelectedFacilities({ selectedIds, facilities, onRemove, onClear }: Props) {
  const shown = selectedIds.slice(0, MAX_CHIPS);
  const hidden = selectedIds.length - shown.length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Selected Facilities</Text>
        <Pressable
          onPress={onClear}
          disabled={selectedIds.length === 0}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Remove filters">
          <Text style={[styles.link, selectedIds.length === 0 && styles.linkDisabled]}>
            Remove Filters
          </Text>
        </Pressable>
      </View>

      <View style={[styles.box, selectedIds.length === 0 && styles.boxEmpty]}>
        {selectedIds.length === 0 ? (
          <Text style={styles.empty}>No Filters Selected</Text>
        ) : (
          <View style={styles.chips}>
            {shown.map((id) => {
              const facility = facilities.get(id);
              const label = facility ? `(${facility.code}) ${facility.name}` : id;
              return (
                <View key={id} style={styles.chip}>
                  <Text style={styles.chipText} numberOfLines={1}>
                    {label}
                  </Text>
                  <Pressable
                    onPress={() => onRemove(id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${facility?.name ?? id}`}>
                    <Icon
                      name={{ ios: 'xmark.circle.fill', android: 'cancel' }}
                      size={16}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>
              );
            })}
            {hidden > 0 && <Text style={styles.more}>+{hidden} more</Text>}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  link: { fontSize: 14, color: colors.info },
  linkDisabled: { color: colors.textMuted },
  box: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    borderRadius: radius.md,
    padding: 8,
  },
  boxEmpty: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    paddingVertical: 5,
    paddingLeft: 8,
    paddingRight: 6,
  },
  chipText: { flexShrink: 1, fontSize: 12, fontWeight: '600', color: colors.text },
  more: { alignSelf: 'center', fontSize: 12, color: colors.textSecondary },
});
