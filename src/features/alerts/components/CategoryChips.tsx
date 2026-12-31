import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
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
  const chipLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const viewportWidth = useRef(0);
  // once the user drags the row, late layout changes must not pull it back
  const userScrolled = useRef(false);

  const centerSelected = useCallback(
    (animated: boolean) => {
      const chip = chipLayouts.current[selected];
      if (!chip || !viewportWidth.current || userScrolled.current) return;
      const x = chip.x + chip.width / 2 - viewportWidth.current / 2;
      scrollRef.current?.scrollTo({ x: Math.max(0, x), animated });
    },
    [selected],
  );

  // Runs when the screen gains focus and when the selection changes. On the first render nothing
  // is measured yet, so the layout callbacks below do the initial scroll.
  useFocusEffect(
    useCallback(() => {
      userScrolled.current = false;
      centerSelected(true);
    }, [centerSelected]),
  );

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => {
        viewportWidth.current = e.nativeEvent.layout.width;
        centerSelected(false);
      }}
      // chips get wider when their counts load
      onContentSizeChange={() => centerSelected(false)}
      onScrollBeginDrag={() => {
        userScrolled.current = true;
      }}
      contentContainerStyle={styles.container}>
      {categories.map((c) => {
        const active = c.id === selected;
        return (
          <Pressable
            key={c.id}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              chipLayouts.current[c.id] = { x, width };
              if (active) centerSelected(false);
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
