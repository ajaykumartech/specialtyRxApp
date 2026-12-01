import {
  ALERT_WIDGETS,
  getVisibleWidgets,
  hasWidgetPermission,
  type AlertCategoryId,
} from '@/api/endpoints';
import { rolesFor } from '@/features/auth/permissions';
import type { User } from '@/features/auth/schemas';

import type { DashboardWidget } from './schemas';

// Visible widgets first (user order), then hidden ones. Only permitted widgets are listed.
export function buildWidgetList(
  user: User,
  counts: ReadonlyMap<string, number>,
): DashboardWidget[] {
  const roles = rolesFor(user);
  const shown = getVisibleWidgets(roles, user.settings);
  const hidden = (Object.keys(ALERT_WIDGETS) as AlertCategoryId[]).filter(
    (id) => hasWidgetPermission(id, roles) && !shown.includes(id),
  );
  const toWidget = (id: AlertCategoryId, visible: boolean): DashboardWidget => ({
    id,
    label: ALERT_WIDGETS[id].label,
    openAlerts: counts.get(id) ?? 0,
    visible,
    locked: false,
  });
  return [...shown.map((id) => toWidget(id, true)), ...hidden.map((id) => toWidget(id, false))];
}

export function canEditWidgets(user: User | null | undefined) {
  return user?.settings.allowToSetSettings !== 'false';
}
