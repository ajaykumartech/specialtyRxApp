import { describe, expect, it } from '@jest/globals';
import type { InternalAxiosRequestConfig } from 'axios';

import { ENDPOINTS } from '@/api/endpoints';
import { isExpired, loginResponseSchema, toSession } from '@/features/auth/schemas';
import { summaryResponseSchema, toDashboardSummary } from '@/features/dashboard/schemas';
import { mockAdapter } from '@/mocks/adapter';

function request(method: string, url: string, data?: unknown, token?: string) {
  return mockAdapter({
    method,
    url,
    data: data ? JSON.stringify(data) : undefined,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  } as unknown as InternalAxiosRequestConfig);
}

describe('mock API', () => {
  it('signs in the demo account and returns a valid session', async () => {
    const res = await request('post', ENDPOINTS.auth.login, {
      email: 'mobiledemo@test.com',
      password: 'Password1!',
    });
    expect(loginResponseSchema.safeParse(res.data).success).toBe(true);
  });

  it('rejects a wrong password with 401', async () => {
    await expect(
      request('post', ENDPOINTS.auth.login, {
        email: 'mobiledemo@test.com',
        password: 'nope',
      }),
    ).rejects.toMatchObject({ response: { status: 401 } });
  });

  it('serves a dashboard summary that matches the schema when signed in', async () => {
    const login = await request('post', ENDPOINTS.auth.login, {
      email: 'mobiledemo@test.com',
      password: 'Password1!',
    });
    const res = await request(
      'get',
      ENDPOINTS.dashboard.summary,
      undefined,
      login.data.token,
    );
    expect(summaryResponseSchema.safeParse(res.data).success).toBe(true);
  });

  it('returns 401 for the dashboard without a token', async () => {
    await expect(request('get', ENDPOINTS.dashboard.summary)).rejects.toMatchObject({
      response: { status: 401 },
    });
  });

  it('exchanges a refresh token for a new session (biometric sign-in)', async () => {
    const res = await request('post', ENDPOINTS.auth.refresh, {
      refreshToken: 'mock-refresh.usr_001',
    });
    expect(res.data.user.email).toBe('mobiledemo@test.com');
  });

  it('converts the real API login response into a session', () => {
    const session = toSession(
      loginResponseSchema.parse({
        enviroment: 'DEV',
        expiration: '2026-12-01T05:15:16.0000000Z',
        roles: [],
        token: 'jwt',
        userInfo: {
          userId: 'eb69f4cd',
          displayName: 'Test User',
          email: 'test@example.com',
          phone: '',
          userTitle: '',
          userRole: ['SysAdmin'],
          userType: 'PharmacyUser',
          betaUser: false,
        },
      }),
    );
    expect(session).toMatchObject({
      accessToken: 'jwt',
      refreshToken: undefined,
      user: { id: 'eb69f4cd', fullName: 'Test User', phone: undefined, roles: ['SysAdmin'] },
    });
  });

  it('parses the API expiry format (7 fractional digits)', () => {
    const now = Date.parse('2026-12-01T05:00:00Z');
    expect(isExpired('2026-12-01T05:15:16.0000000Z', now)).toBe(false);
    expect(isExpired('2026-12-01T04:15:16.0000000Z', now)).toBe(true);
    expect(isExpired(undefined, now)).toBe(false);
  });

  it('converts the real /alerts/summary response into dashboard tiles', () => {
    const summary = toDashboardSummary(
      summaryResponseSchema.parse({
        asOf: '2026-12-01T08:43:39.8338058Z',
        totals: { highCost: 3, priorAuth: 2, openBatch: 0, specialtyMedOrNotAvailable: 1, unknownNew: 5 },
        createdLast24Hours: { highCost: 1 },
      }),
    );
    expect(summary.openAlerts).toBe(11);
    expect(summary.stats).toEqual({ newToday: 1 });
    expect(summary.delivery).toBeUndefined();
    expect(summary.alertCategories).toEqual([
      { id: 'highCost', label: 'High Cost', count: 3, hasUnread: true },
      { id: 'clarifications', label: 'Clarifications', count: 0, hasUnread: false },
      { id: 'priorAuth', label: 'Prior Auth', count: 2, hasUnread: false },
      { id: 'unavailableMedicationAlerts', label: 'Specialty Med / Not Available', count: 1, hasUnread: false },
    ]);
  });
});
