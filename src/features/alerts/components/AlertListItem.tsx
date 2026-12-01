import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

import { formatAlertDate, formatPrice } from '../format';
import type { AlertItem } from '../schemas';

type Props = {
  item: AlertItem;
  onPress?: (item: AlertItem) => void;
};

function AlertListItemBase({ item, onPress }: Props) {
  const date = formatAlertDate(item.createdOn);
  const price = formatPrice(item.price);
  const meta = [
    item.rxNo != null ? `Rx ${item.rxNo}` : undefined,
    item.roomBed ? `Room ${item.roomBed}` : undefined,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={onPress ? () => onPress(item) : undefined}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[
        item.isUnread ? 'Unread.' : undefined,
        item.patientName,
        item.drugName,
        item.facilityName,
        price,
        date,
      ]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.header}>
        {item.isUnread && <View style={styles.dot} />}
        <Text style={styles.patient} numberOfLines={1}>
          {item.patientName}
        </Text>
        {!!price && <Text style={styles.price}>{price}</Text>}
      </View>

      {!!item.drugName && (
        <Text style={styles.drug} numberOfLines={1}>
          {item.drugName}
        </Text>
      )}

      {!!item.facilityName && (
        <View style={styles.row}>
          <Icon
            name={{ ios: 'building.2', android: 'apartment' }}
            size={14}
            color={colors.textMuted}
          />
          <Text style={styles.secondary} numberOfLines={1}>
            {item.facilityName}
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.muted} numberOfLines={1}>
          {meta.join('  ·  ')}
        </Text>
        {!!date && <Text style={styles.muted}>{date}</Text>}
      </View>

      {!!onPress && (
        <Icon
          name={{ ios: 'chevron.right', android: 'chevron_right' }}
          size={16}
          color={colors.textMuted}
          style={styles.chevron}
        />
      )}
    </Pressable>
  );
}

export const AlertListItem = memo(AlertListItemBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    paddingRight: 32,
    gap: 4,
  },
  pressed: { opacity: 0.7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.unreadDot },
  patient: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  price: { fontSize: 15, fontWeight: '600', color: colors.primary },
  drug: { fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondary: { flex: 1, fontSize: 13, color: colors.textSecondary },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 2 },
  muted: { flexShrink: 1, fontSize: 12, color: colors.textMuted },
  chevron: { position: 'absolute', right: 10, top: '50%', marginTop: -8 },
});
