import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { ALERT_WIDGETS, type AlertCategoryId } from '@/api/endpoints';
import { Button } from '@/components/Button';
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsList';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius } from '@/theme/colors';

import { AdmissionMedsSection } from '../components/AdmissionMedsSection';
import { formatAlertDate, formatFieldValue, formatPrice } from '../format';
import { useAlertDetail } from '../hooks';
import { isFieldHidden } from '../hiddenFields';
import {
  admissionMeds,
  alertComments,
  extraFields,
  pinnedField,
  type AlertItem,
  type PinnedFieldId,
} from '../schemas';

function isCategory(value?: string): value is AlertCategoryId {
  return !!value && value in ALERT_WIDGETS;
}

export function AlertDetailScreen() {
  const params = useLocalSearchParams<{ id: string; category?: string; ref?: string }>();

  if (!params.id || !isCategory(params.category)) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Alert" />
        <View style={styles.message}>
          <Text style={styles.messageText}>This alert link is not valid.</Text>
        </View>
      </View>
    );
  }
  return <AlertDetail category={params.category} id={params.id} detailRef={params.ref} />;
}

function AlertDetail({
  category,
  id,
  detailRef,
}: {
  category: AlertCategoryId;
  id: string;
  detailRef?: string;
}) {
  const { item, isFullRecord, isFetching, isError, error, refetch } = useAlertDetail(
    category,
    id,
    detailRef,
  );
  const label = ALERT_WIDGETS[category].label;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={label}
        subtitle={item?.patientName}
        right={item && <ReadBadge isUnread={item.isUnread} />}
      />
      {item ? (
        <ScrollView contentContainerStyle={styles.content}>
          {!isFullRecord && isFetching && (
            <View style={styles.inline}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.inlineText}>Loading full details…</Text>
            </View>
          )}

          <Details item={item} category={category} />
        </ScrollView>
      ) : isError ? (
        <View style={styles.message}>
          <Text style={styles.messageText}>
            {getErrorMessage(error, 'Could not load this alert.')}
          </Text>
          <Button title="Try again" variant="secondary" onPress={() => refetch()} />
        </View>
      ) : (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      )}
    </View>
  );
}

function ReadBadge({ isUnread }: { isUnread: boolean }) {
  return (
    <View style={[styles.badge, isUnread ? styles.badgeNew : styles.badgeRead]}>
      <Text style={[styles.badgeText, isUnread && styles.badgeTextNew]}>
        {isUnread ? 'Unread' : 'Read'}
      </Text>
    </View>
  );
}

function Details({ item, category }: { item: AlertItem; category: AlertCategoryId }) {
  const created = isFieldHidden(category, 'created') ? null : formatAlertDate(item.createdOn);
  const pinned = (id: PinnedFieldId) => {
    const field = pinnedField(item.raw, id);
    return field && !isFieldHidden(category, field.key) ? field : undefined;
  };
  const nursingStation = pinned('nursingStation');
  const alertUpdate = pinned('alertUpdate');
  const sig = pinned('sig');
  const price = isFieldHidden(category, 'ttlPrice') ? undefined : formatPrice(item.price);
  const comments = alertComments(item.raw);
  const meds = admissionMeds(item.raw);
  const moreFields = extraFields(item.raw).filter((field) => !isFieldHidden(category, field.key));
  const hasMoreDetails =
    !!item.drugName || !!price || !!sig || moreFields.length > 0 || comments.length > 0;
  return (
    <>
      <SettingsSection title="ALERT">
        <SettingsRow caption="Patient Name" title={item.patientName} />
        {!!item.facilityName && <SettingsRow caption="Facility Name" title={item.facilityName} />}
        {!!nursingStation && (
          <SettingsRow caption={nursingStation.label} title={nursingStation.value} />
        )}
        {!!item.roomBed && <SettingsRow caption="Room / bed" title={item.roomBed} />}
        {item.rxNo != null && <SettingsRow caption="Rx number" title={String(item.rxNo)} />}
        {!!alertUpdate && (
          <SettingsRow caption={alertUpdate.label} title={formatFieldValue(alertUpdate.value)} />
        )}
        {!!created && <SettingsRow caption="Created" title={created} />}
      </SettingsSection>

      {meds.length > 0 && <AdmissionMedsSection meds={meds} />}

      {hasMoreDetails && (
        <SettingsSection title="MORE DETAILS">
          {!!item.drugName && (
            <SettingsRow caption="Drug label name" title={item.drugName} titleLines={0} />
          )}
          {!!price && <SettingsRow caption="Price" title={price} />}
          {!!sig && <SettingsRow caption={sig.label} title={sig.value} titleLines={0} />}
          {moreFields.map((field) => (
            <SettingsRow
              key={field.key}
              caption={field.label}
              title={formatFieldValue(field.value)}
            />
          ))}
          {comments.length > 0 && <SettingsRow title="Comments" value={String(comments.length)} />}
          {comments.map((comment) => (
            <SettingsRow
              key={comment.id}
              caption={comment.reason}
              title={comment.text}
              subtitle={formatAlertDate(comment.loggedAt)}
              titleLines={0}
            />
          ))}
        </SettingsSection>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  loader: { marginTop: 48 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  badgeNew: { backgroundColor: '#FFFFFF' },
  badgeRead: { backgroundColor: 'rgba(255,255,255,0.2)' },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  badgeTextNew: { color: colors.primary },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  inlineText: { fontSize: 13, color: colors.textSecondary },
});
