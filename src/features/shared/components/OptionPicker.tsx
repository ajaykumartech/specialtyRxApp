import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

export type Option = { id: string; name: string; detail?: string };

type Props = {
  visible: boolean;
  title: string;
  options: Option[];
  selectedIds: string[];
  /** Single: picks and closes. Multi: ticks, then Done. */
  multiple?: boolean;
  searchable?: boolean;
  onChange: (ids: string[]) => void;
  onClose: () => void;
  emptyText?: string;
};

/** Bottom sheet for choosing one or several options. */
export function OptionPicker({
  visible,
  title,
  options,
  selectedIds,
  multiple = false,
  searchable = false,
  onChange,
  onClose,
  emptyText = 'Nothing to choose from.',
}: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return options;
    return options.filter((o) =>
      [o.id, o.name, o.detail].some((v) => v?.toLowerCase().includes(term)),
    );
  }, [options, search]);

  const press = (id: string) => {
    if (!multiple) {
      onChange([id]);
      onClose();
      return;
    }
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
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
        {searchable && (
          <View style={styles.search}>
            <Icon
              name={{ ios: 'magnifyingglass', android: 'search' }}
              size={16}
              color={colors.textMuted}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search…"
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              autoCapitalize="none"
              accessibilityLabel={`Search ${title}`}
            />
          </View>
        )}
        <FlatList
          data={shown}
          keyExtractor={(o) => o.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
          renderItem={({ item }) => {
            const selected = selectedIds.includes(item.id);
            return (
              <Pressable
                onPress={() => press(item.id)}
                accessibilityRole={multiple ? 'checkbox' : 'radio'}
                accessibilityState={multiple ? { checked: selected } : { selected }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                <View style={styles.optionTexts}>
                  <Text style={[styles.optionName, selected && styles.selected]}>{item.name}</Text>
                  {!!item.detail && <Text style={styles.optionDetail}>{item.detail}</Text>}
                </View>
                {multiple ? (
                  <Icon
                    name={
                      selected
                        ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
                        : { ios: 'circle', android: 'radio_button_unchecked' }
                    }
                    size={20}
                    color={selected ? colors.primary : colors.textMuted}
                  />
                ) : (
                  selected && (
                    <Icon
                      name={{ ios: 'checkmark', android: 'check' }}
                      size={18}
                      color={colors.primary}
                    />
                  )
                )}
              </Pressable>
            );
          }}
        />
        {multiple && (
          <View style={styles.footer}>
            <Button
              title={selectedIds.length ? `Done · ${selectedIds.length} selected` : 'Done'}
              onPress={onClose}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    maxHeight: '80%',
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
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, minHeight: 40, fontSize: 15, color: colors.text },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  optionTexts: { flex: 1, gap: 2 },
  optionName: { fontSize: 15, color: colors.text },
  selected: { fontWeight: '700', color: colors.primary },
  optionDetail: { fontSize: 12, color: colors.textSecondary },
  empty: { padding: 16, fontSize: 15, color: colors.textSecondary },
  footer: { paddingHorizontal: 16, paddingTop: 12 },
});
