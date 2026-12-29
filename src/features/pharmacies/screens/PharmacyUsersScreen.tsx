import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { colors } from '@/theme/colors';

import { SearchableList, listRowStyles } from '../components/SearchableList';
import { usePharmacyUsers } from '../hooks';
import type { PharmacyUser } from '../schemas';

export function PharmacyUsersScreen() {
  const { pharmId = '' } = useLocalSearchParams<{ pharmId: string }>();
  const { data, isPending, isError, error, isRefetching, refetch } = usePharmacyUsers(pharmId);
  const searchOf = useCallback((u: PharmacyUser) => [u.name, u.email, u.role], []);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={pharmId} subtitle="Users" />
      <SearchableList
        data={data}
        isPending={isPending}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        refetch={refetch}
        keyOf={(u) => u.id}
        searchOf={searchOf}
        renderItem={(u) => (
          <View style={listRowStyles.row}>
            <View style={listRowStyles.texts}>
              <Text style={listRowStyles.title}>{u.name}</Text>
              {!!u.email && u.email !== u.name && (
                <Text style={listRowStyles.subtitle}>{u.email}</Text>
              )}
            </View>
            {!!u.role && <Text style={listRowStyles.role}>{u.role}</Text>}
          </View>
        )}
        intro={`Pharmacy ID: ${pharmId}`}
        searchPlaceholder="Search users"
        noun="users"
        errorMessage="Could not load users."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
