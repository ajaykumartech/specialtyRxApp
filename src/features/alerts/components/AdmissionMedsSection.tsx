import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, radius } from '@/theme/colors';

import { formatDateOnly, formatPrice } from '../format';
import type { AdmissionMed } from '../schemas';

/** Accordion of the alert's admission meds: one open at a time, the first open initially. */
export function AdmissionMedsSection({ meds }: { meds: AdmissionMed[] }) {
  const [openId, setOpenId] = useState<string | null>(meds[0]?.id ?? null);
  const grandTotal = meds.reduce((sum, med) => sum + (med.price ?? 0), 0);

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text style={styles.sectionTitle}>ADMISSION MEDS</Text>
        <View>
          <Text style={styles.total}>
            Total Meds: <Text style={styles.strong}>{meds.length}</Text>
          </Text>
          <Text style={styles.total}>
            Grand Total: <Text style={styles.strong}>{formatPrice(grandTotal)}</Text>
          </Text>
        </View>
      </View>
      <View style={styles.card}>
        {meds.map((med, index) => {
          const isOpen = med.id === openId;
          return (
            <View key={med.id} style={index > 0 && styles.divided}>
              <Pressable
                onPress={() => setOpenId(isOpen ? null : med.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                style={({ pressed }) => [styles.medHeader, pressed && styles.pressed]}>
                <Text style={styles.medName}>{med.drugName}</Text>
                <Icon
                  name={
                    isOpen
                      ? { ios: 'chevron.down', android: 'expand_more' }
                      : { ios: 'chevron.right', android: 'chevron_right' }
                  }
                  size={13}
                  color={colors.textSecondary}
                />
              </Pressable>
              {isOpen && <MedDetails med={med} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function MedDetails({ med }: { med: AdmissionMed }) {
  const rows: [label: string, value: string | undefined][] = [
    ['Drug', med.drugName],
    ['RX Number', med.rxNo?.toString()],
    ['Dispense Date', formatDateOnly(med.dispensedOn)],
    // the API has no separate alert date for these meds
    ['Alerted On', formatDateOnly(med.dispensedOn)],
    ['Days Supply', med.daysSupply?.toString()],
    ['Is House Stock', yesNo(med.isHouseStock)],
    ['Med available in Ebox or Cubex', yesNo(med.isInEboxOrCubex)],
    ['Total Price', formatPrice(med.price)],
  ];
  return (
    <View style={styles.details}>
      {rows.map(([label, value]) => (
        <Text key={label} style={styles.detail}>
          {label}: <Text style={styles.strong}>{value ?? '—'}</Text>
        </Text>
      ))}
    </View>
  );
}

function yesNo(value?: boolean) {
  if (value == null) return undefined;
  return value ? 'Yes' : 'No';
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: colors.textSecondary,
    marginLeft: 2,
  },
  total: { fontSize: 13, color: colors.textSecondary, textAlign: 'right' },
  strong: { fontWeight: '700', color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  medHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surfaceMuted,
  },
  pressed: { opacity: 0.7 },
  medName: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  details: { paddingHorizontal: 14, paddingVertical: 14, gap: 6 },
  detail: { fontSize: 14, color: colors.textSecondary },
});
