import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { Button } from '@/components/Button';
import { SettingsRow, SettingsSection } from '@/components/settings/SettingsList';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors } from '@/theme/colors';

import { usePharmacyForms } from '../hooks';
import { secureFormLink, type SecureForm } from '../schemas';

/** A facility's details and the secure forms of its pharmacy (web: facility popup "Forms"). */
export function FacilityFormsScreen() {
  const {
    pharmId = '',
    facId = '',
    facName,
  } = useLocalSearchParams<{ pharmId: string; facId: string; facName?: string }>();
  const { data, isPending, isError, error, isRefetching, refetch } = usePharmacyForms(pharmId);
  const name = facName || facId;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={name} subtitle="Forms" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }>
        <SettingsSection title="FACILITY">
          <SettingsRow caption="Facility ID" title={facId} />
          <SettingsRow caption="Facility name" title={name} />
          <SettingsRow caption="Pharmacy ID" title={pharmId} />
        </SettingsSection>

        {isPending ? (
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        ) : isError && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageText}>
              {getErrorMessage(error, 'Could not load the forms.')}
            </Text>
            <Button title="Try again" variant="secondary" onPress={() => refetch()} />
          </View>
        ) : data && data.length > 0 ? (
          <SettingsSection title="FORMS">
            {data.map((form) => {
              return (
                <SettingsRow
                  key={form.id}
                  title={form.name}
                  icon={{ ios: 'doc.text', android: 'description' }}
                  onPress={() => openForm(form, name)}
                />
              );
            })}
          </SettingsSection>
        ) : (
          <Text style={styles.messageText}>No forms are set up for this pharmacy.</Text>
        )}
      </ScrollView>
    </View>
  );
}

/** Opens the form full screen in the in-app browser, with Done to come back. */
function openForm(form: SecureForm, facilityName: string) {
  const link = secureFormLink(form, facilityName);
  if (__DEV__) console.log(`Opening secure form ${link}\n`, JSON.stringify(form.raw));
  WebBrowser.openBrowserAsync(link, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
    controlsColor: colors.primary,
    toolbarColor: colors.surface,
  }).catch(() => Alert.alert(form.name, 'Could not open the form. Please try again.'));
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  loader: { marginTop: 24 },
  message: { alignItems: 'center', gap: 16, paddingVertical: 24 },
  messageText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
});
