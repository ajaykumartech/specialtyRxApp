import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';

import { facilityLabel, type Facility } from '../schemas';

type Props = {
  facility: Facility;
  selected: boolean;
  onToggle: (id: string) => void;
};

export function FacilityRow({ facility, selected, onToggle }: Props) {
  return (
    <Pressable
      onPress={() => onToggle(facility.id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={facility.fullName}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}>
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={2}>
        {facilityLabel(facility)}
      </Text>
      <Icon
        name={
          selected
            ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
            : { ios: 'circle', android: 'radio_button_unchecked' }
        }
        size={20}
        color={selected ? colors.primary : colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  label: { flex: 1, fontSize: 14, color: colors.text },
  labelSelected: { fontWeight: '600', color: colors.primary },
});
