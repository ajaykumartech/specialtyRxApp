import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

export type ActionMenuItem = {
  key: string;
  label: string;
  icon: IconName;
  detail?: string;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  items: ActionMenuItem[];
  onClose: () => void;
};

/** Bottom sheet of actions, like the web's "…" row menu. */
export function ActionMenu({ visible, title, subtitle, items, onClose }: Props) {
  const insets = useSafeAreaInsets();

  const press = (item: ActionMenuItem) => {
    onClose();
    // Let the sheet finish closing first: iOS won't present an alert over a closing modal
    setTimeout(item.onPress, Platform.OS === 'ios' ? 350 : 0);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.header}>
          <View style={styles.texts}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {!!subtitle && (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <Icon
              name={{ ios: 'xmark', android: 'close' }}
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
        {items.map((item) => {
          const tint = item.disabled
            ? colors.textMuted
            : item.destructive
              ? colors.danger
              : colors.text;
          return (
            <Pressable
              key={item.key}
              disabled={item.disabled}
              onPress={() => press(item)}
              accessibilityRole="button"
              accessibilityState={{ disabled: !!item.disabled }}
              accessibilityHint={item.detail}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
              <Icon
                name={item.icon}
                size={18}
                color={item.destructive && !item.disabled ? colors.danger : colors.textSecondary}
              />
              <View style={styles.texts}>
                <Text style={[styles.label, { color: tint }]}>{item.label}</Text>
                {!!item.detail && <Text style={styles.detail}>{item.detail}</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  label: { fontSize: 16 },
  detail: { fontSize: 12, color: colors.textMuted },
});
