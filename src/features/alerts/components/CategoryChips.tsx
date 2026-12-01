import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, type ScrollViewInstance } from 'react-native';

import type { AlertCategoryId } from '@/api/endpoints';
import { colors, radius } from '@/theme/colors';

import { formatCount } from '../format';

export type CategoryChip = { id: AlertCategoryId; label: string; count?: number };

type Props = {
  categories: CategoryChip[];
  selected: AlertCategoryId;
  onSelect: (id: AlertCategoryId) => void;
};

export function CategoryChips({ categories, selected, onSelect }: Props) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<string, number>>({});

  // Keep the selected chip in view (e.g. when opened from a Dashboard tile).
  useEffect(() => {
    const x = offsets.current[selected];
    if (x != null) scrollRef.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
  }, [selected]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}>
      {categories.map((c) => {
        const active = c.id === selected;
        return (
          <Pressable
            key={c.id}
            onLayout={(e) => {
              offsets.current[c.id] = e.nativeEvent.layout.x;
            }}
            onPress={() => onSelect(c.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={c.count != null ? `${c.label}, ${c.count} alerts` : c.label}
            style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.label, active && styles.labelActive]}>
              {c.label}
              {c.count != null && (
                <Text style={[styles.count, active && styles.labelActive]}>
                  {'  '}
                  {formatCount(c.count)}
                </Text>
              )}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, paddingHorizontal: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  label: { fontSize: 14, fontWeight: '500', color: colors.text },
  labelActive: { color: colors.textOnPrimary },
  count: { fontSize: 13, color: colors.textSecondary },
});
