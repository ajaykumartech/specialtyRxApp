import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { colors } from '@/theme/colors';

import { RowAction } from '../components/RowAction';
import { SearchableList, listRowStyles } from '../components/SearchableList';
import { usePharmacyFacilities } from '../hooks';
import type { PharmacyFacility } from '../schemas';

export function PharmacyFacilitiesScreen() {
  const { pharmId = '' } = useLocalSearchParams<{ pharmId: string }>();
  const { data, isPending, isError, error, isRefetching, refetch } = usePharmacyFacilities(pharmId);
  const searchOf = useCallback((f: PharmacyFacility) => [f.id, f.name], []);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={pharmId} subtitle="Facilities" />
      <SearchableList
        data={data}
        isPending={isPending}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        refetch={refetch}
        keyOf={(f) => f.id}
        searchOf={searchOf}
        renderItem={(f) => (
          <View style={listRowStyles.row}>
            <View style={listRowStyles.texts}>
              <Text style={listRowStyles.title}>{f.id}</Text>
              <Text style={listRowStyles.subtitle}>{f.name}</Text>
            </View>
            {!!f.role && <Text style={listRowStyles.role}>{f.role}</Text>}
            <RowAction
              icon={{ ios: 'doc.text', android: 'description' }}
              label={`Forms for ${f.name}`}
              onPress={() =>
                router.push({
                  pathname: '/account/admin/pharmacies/[pharmId]/forms',
                  params: { pharmId, facId: f.id, facName: f.name },
                })
              }
            />
          </View>
        )}
        intro={`Pharmacy ID: ${pharmId}`}
        searchPlaceholder="Search facilities"
        noun="facilities"
        errorMessage="Could not load facilities."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
