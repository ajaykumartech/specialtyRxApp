import { describe, expect, it } from '@jest/globals';
import type { InternalAxiosRequestConfig } from 'axios';

import { ENDPOINTS, getVisibleWidgets, hasWidgetPermission } from '@/api/endpoints';
import { hasPermission, rolesFor } from '@/features/auth/permissions';
import {
  grantedPermissions,
  loginResponseSchema,
  toSession,
  tokenInfoResponseSchema,
  toUser,
} from '@/features/auth/schemas';
import { mockAdapter } from '@/mocks/adapter';

function request(method: string, url: string, data?: unknown, token?: string) {
  return mockAdapter({
    method,
    url,
    data: data ? JSON.stringify(data) : undefined,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  } as unknown as InternalAxiosRequestConfig);
}

/** Real /login shape (fake values). */
const realLogin = {
  token: 'jwt',
  expiration: '2026-12-01T13:13:22.0000000Z',
  enviroment: 'DEV',
  userInfo: {
    userId: 'u1',
    email: 'test@example.com',
    displayName: 'Test User',
    phone: '',
    userRole: ['SysAdmin'],
    userType: 'PharmacyUser',
    userTitle: '',
    entitiesAndRoles: [{ entityID: 'FLW', roleName: 'SysAdmin' }],
    userSettings: {
      widget_highCost_Show: 'true',
      widget_highCost_SortOrder: '1',
      widget_openBatch_Show: 'true',
      widget_openBatch_SortOrder: '2',
      widget_nonCovered_Show: 'false',
      allowToSetSettings: 'true',
    },
    userHasToken: false,
  },
  roles: [
    {
      id: 'r1',
      name: 'SysAdmin',
      permissions: {
        canViewHighCost: true,
        canViewOpenBatch: true,
        canViewNonCovered: true,
        canViewSpecialtyMedOrNotAvailable: false,
      },
    },
  ],
};

describe('permissions and user settings', () => {
  it('keeps granted permissions and widget settings from the real login response', () => {
    const { user } = toSession(loginResponseSchema.parse(realLogin));
    expect(user.permissions).toEqual(['canViewHighCost', 'canViewNonCovered', 'canViewOpenBatch']);
    expect(user.settings).toMatchObject({ widget_highCost_SortOrder: '1', allowToSetSettings: 'true' });
    expect(hasPermission(user, 'canViewHighCost')).toBe(true);
    expect(hasPermission(user, 'canViewSpecialtyMedOrNotAvailable')).toBe(false);
  });

  it('merges permissions across several roles (true in any role wins)', () => {
    expect(
      grantedPermissions([
        { name: 'A', permissions: { canViewHighCost: true, canViewOpenBatch: false } },
        { name: 'B', permissions: { canViewOpenBatch: true, canRunReports: 'yes' } },
      ]),
    ).toEqual(['canViewHighCost', 'canViewOpenBatch']);
  });

  it('reads the same data from /tokeninfo', () => {
    const res = tokenInfoResponseSchema.parse({ userInfo: realLogin.userInfo, roles: realLogin.roles });
    expect(toUser(res.userInfo, res.roles).permissions).toContain('canViewOpenBatch');
  });

  it('works with the widget helpers in api/endpoints.ts', () => {
    const { user } = toSession(loginResponseSchema.parse(realLogin));
    const roles = rolesFor(user);
    expect(hasWidgetPermission('highCost', roles)).toBe(true);
    expect(hasWidgetPermission('unavailableMedicationAlerts', roles)).toBe(false);
    // nonCovered is hidden by its setting; the rest follow SortOrder.
    expect(getVisibleWidgets(roles, user.settings)).toEqual(['highCost', 'clarifications']);
  });

  it('mock login and /tokeninfo return permissions and settings too', async () => {
    const login = await request('post', ENDPOINTS.auth.login, {
      email: 'mobiledemo@test.com',
      password: 'Password1!',
    });
    const session = toSession(loginResponseSchema.parse(login.data));
    expect(session.user.permissions).toContain('canViewHighCost');
    expect(session.user.permissions).not.toContain('canViewSpecialtyMedOrNotAvailable');
    expect(session.user.settings.widget_nonCovered_Show).toBe('false');

    const info = await request('get', ENDPOINTS.account.profile, undefined, login.data.token);
    const res = tokenInfoResponseSchema.parse(info.data);
    expect(toUser(res.userInfo, res.roles)).toEqual(session.user);
  });
});
