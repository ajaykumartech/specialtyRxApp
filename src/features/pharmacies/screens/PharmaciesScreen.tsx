import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { colors } from '@/theme/colors';

import { RowAction } from '../components/RowAction';
import { SearchableList, listRowStyles } from '../components/SearchableList';
import { usePharmacies } from '../hooks';
import type { Pharmacy } from '../schemas';

export function PharmaciesScreen() {
  const { data, isPending, isError, error, isRefetching, refetch } = usePharmacies();
  const searchOf = useCallback((p: Pharmacy) => [p.id, p.name], []);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Pharmacies" />
      <SearchableList
        data={data}
        isPending={isPending}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        refetch={refetch}
        keyOf={(p) => p.id}
        searchOf={searchOf}
        renderItem={(p) => <PharmacyRow pharmacy={p} />}
        searchPlaceholder="Search by pharmacy"
        noun="pharmacies"
        errorMessage="Could not load pharmacies."
      />
    </View>
  );
}

function PharmacyRow({ pharmacy }: { pharmacy: Pharmacy }) {
  const params = { pharmId: pharmacy.id };
  const count = pharmacy.facilityCount;
  const openFacilities = () =>
    router.push({ pathname: '/account/admin/pharmacies/[pharmId]/facilities', params });
  return (
    <Pressable
      onPress={openFacilities}
      accessibilityRole="button"
      accessibilityLabel={`Facilities of ${pharmacy.id}`}
      style={({ pressed }) => [listRowStyles.row, pressed && styles.pressed]}>
      <View style={listRowStyles.texts}>
        <Text style={listRowStyles.title}>{pharmacy.id}</Text>
        {!!pharmacy.name && (
          <Text style={listRowStyles.subtitle} numberOfLines={1}>
            {pharmacy.name}
          </Text>
        )}
        {count != null && (
          <Text style={listRowStyles.subtitle}>
            {count} {count === 1 ? 'facility' : 'facilities'}
          </Text>
        )}
      </View>
      <RowAction
        icon={{ ios: 'building.2', android: 'apartment' }}
        label={`Facilities of ${pharmacy.id}`}
        onPress={openFacilities}
      />
      <RowAction
        icon={{ ios: 'person.2', android: 'group' }}
        label={`Users of ${pharmacy.id}`}
        onPress={() =>
          router.push({ pathname: '/account/admin/pharmacies/[pharmId]/users', params })
        }
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.7 },
});
