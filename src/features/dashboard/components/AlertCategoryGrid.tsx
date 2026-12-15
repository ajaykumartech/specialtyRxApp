import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

import type { AlertCategory } from '../schemas';

const COLUMNS = 3;

const CATEGORY_ICONS: Record<string, IconName> = {
  // highCost is the web app's "Authorization" widget
  highCost: { ios: 'checkmark.shield.fill', android: 'verified_user' },
  highcostalerts: { ios: 'dollarsign.circle.fill', android: 'paid' },
  clarifications: { ios: 'text.bubble.fill', android: 'chat' },
  nonCovered: { ios: 'nosign', android: 'block' },
  priorAuth: { ios: 'doc.text.fill', android: 'description' },
  therapeuticInt: { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  admissionMeds: { ios: 'waveform.path.ecg', android: 'monitor_heart' },
  refillTooSoon: { ios: 'clock.arrow.circlepath', android: 'history' },
  pumpPickup: { ios: 'cross.vial.fill', android: 'vaccines' },
  narcoticsRefill: { ios: 'pills.fill', android: 'medication' },
  alfNewScript: { ios: 'doc.badge.plus', android: 'note_add' },
  alfCostResponse: { ios: 'xmark.seal.fill', android: 'cancel' },
  unavailableMedicationAlerts: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
};
const FALLBACK_ICON: IconName = {
  ios: 'exclamationmark.circle.fill',
  android: 'error',
};

type Props = {
  categories: AlertCategory[];
  onPressCategory: (category: AlertCategory) => void;
};

export function AlertCategoryGrid({ categories, onPressCategory }: Props) {
  const rows: (AlertCategory | null)[][] = [];
  for (let i = 0; i < categories.length; i += COLUMNS) {
    const row: (AlertCategory | null)[] = categories.slice(i, i + COLUMNS);
    while (row.length < COLUMNS) row.push(null);
    rows.push(row);
  }

  return (
    <View style={styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((category, colIndex) =>
            category ? (
              <Pressable
                key={category.id}
                onPress={() => onPressCategory(category)}
                accessibilityRole="button"
                accessibilityLabel={`${category.label}, ${category.count} alerts${category.hasUnread ? ', unread' : ''}`}
                style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
                {category.hasUnread && <View style={styles.dot} />}
                <Icon
                  name={CATEGORY_ICONS[category.id] ?? FALLBACK_ICON}
                  size={22}
                  color={colors.primaryMuted}
                />
                {/* Middle area takes the free space so every count sits in the same centred spot. */}
                <View style={styles.countArea}>
                  <Text style={styles.count} numberOfLines={1} adjustsFontSizeToFit>
                    {category.count}
                  </Text>
                </View>
                {/* Fixed two-line height keeps counts aligned whether the name wraps or not.
                    Single-word names shrink to one line instead of breaking mid-word. */}
                <Text
                  style={styles.label}
                  numberOfLines={category.label.includes(' ') ? 2 : 1}
                  adjustsFontSizeToFit={!category.label.includes(' ')}
                  minimumFontScale={0.75}>
                  {category.label}
                </Text>
              </Pressable>
            ) : (
              <View key={`empty-${colIndex}`} style={styles.empty} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    minHeight: 132,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 6,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  empty: { flex: 1 },
  dot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.unreadDot,
  },
  countArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 22, fontWeight: '600', color: colors.text, textAlign: 'center' },
  label: { fontSize: 14, lineHeight: 18, height: 36, color: colors.textSecondary },
});
