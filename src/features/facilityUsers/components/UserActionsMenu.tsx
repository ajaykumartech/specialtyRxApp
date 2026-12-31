import { router } from 'expo-router';
import { Alert } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { ActionMenu, type ActionMenuItem } from '@/features/shared/components/ActionMenu';

import { useDeleteFacilityUser, useManageAccess, useUserActions } from '../hooks';
import type { FacilityUser } from '../schemas';

type Props = {
  /** The user the menu is open for; null keeps it closed */
  user: FacilityUser | null;
  onClose: () => void;
  /** List rows: first item opens the user (web: Update User / View Facilities) */
  showOpen?: boolean;
  /** User screen: Update User switches it to the edit controls */
  onUpdate?: () => void;
  /** Reset password, settings and delete need the user's id from the list */
  accountActions?: boolean;
  /** Called after the user was deleted (the user screen goes back) */
  onDeleted?: () => void;
};

/** The web's Facility Users "…" menu. Items follow the signed-in user's permissions. */
export function UserActionsMenu({
  user,
  onClose,
  showOpen = false,
  onUpdate,
  accountActions = true,
  onDeleted,
}: Props) {
  const actions = useUserActions(user);
  const access = useManageAccess(user?.email);
  const remove = useDeleteFacilityUser();
  const items = user ? menuItems() : [];

  function menuItems(): ActionMenuItem[] {
    if (!user) return [];
    const params = { email: user.email, name: user.name };
    const canUpdate = access.canEditUser && actions.canUpdate;
    const list: ActionMenuItem[] = [];
    if (showOpen) {
      list.push({
        key: 'open',
        label: canUpdate ? 'Update User' : 'View Facilities',
        icon: canUpdate
          ? { ios: 'person.crop.circle.badge.checkmark', android: 'manage_accounts' }
          : { ios: 'eye', android: 'visibility' },
        onPress: () =>
          router.push({
            pathname: '/account/admin/facility-users/user',
            params: canUpdate ? { ...params, edit: '1' } : params,
          }),
      });
    } else if (onUpdate && canUpdate) {
      list.push({
        key: 'update',
        label: 'Update User',
        icon: { ios: 'person.crop.circle.badge.checkmark', android: 'manage_accounts' },
        onPress: onUpdate,
      });
    }
    if (!accountActions) return list;
    if (actions.canResetPassword) {
      list.push({
        key: 'reset',
        label: 'Reset Password',
        icon: { ios: 'key.fill', android: 'key' },
        disabled: actions.resetPasswordDisabled,
        detail: actions.resetPasswordDisabled ? 'Only this user’s admin can reset it' : undefined,
        onPress: () =>
          router.push({ pathname: '/account/admin/facility-users/reset-password', params }),
      });
    }
    if (actions.canEditSettings) {
      list.push({
        key: 'settings',
        label: 'Edit User Settings',
        icon: { ios: 'slider.horizontal.3', android: 'tune' },
        onPress: () =>
          router.push({ pathname: '/account/admin/facility-users/user-settings', params }),
      });
    }
    if (actions.canDelete) {
      list.push({
        key: 'delete',
        label: 'Delete User',
        icon: { ios: 'trash.fill', android: 'delete' },
        destructive: true,
        onPress: () => confirmDelete(user),
      });
    }
    return list;
  }

  function confirmDelete(target: FacilityUser) {
    const count = target.facilityCount ?? target.facilityRoles.length;
    Alert.alert(
      'Delete user?',
      `Are you sure you want to delete ${target.name}?` +
        (count > 0
          ? ` Deleting this user will also remove them from ${count} ${
              count === 1 ? 'facility' : 'facilities'
            }.`
          : ''),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            remove.mutate(target, {
              onSuccess: () => {
                Alert.alert('User deleted', `${target.name} was deleted.`);
                onDeleted?.();
              },
              onError: (e) =>
                Alert.alert('Could not delete the user', getErrorMessage(e, 'Please try again.')),
            }),
        },
      ],
    );
  }

  return (
    <ActionMenu
      visible={!!user}
      title={user?.name ?? ''}
      subtitle={user?.email}
      items={items}
      onClose={onClose}
    />
  );
}
