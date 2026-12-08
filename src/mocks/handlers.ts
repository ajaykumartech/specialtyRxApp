/**
 * Maps each ENDPOINTS path to a mock response built from ./data.
 * To mock a new endpoint: add the path to src/api/endpoints.ts, the data to ./data.ts, and a handler here.
 */
import { ALERT_WIDGETS, ENDPOINTS } from '@/api/endpoints';

import {
  mockAccounts,
  mockAlertRows,
  mockAppInfo,
  mockDashboardSummary,
  mockFacilities,
  mockSavedFilters,
} from './data';

export type MockRequest = {
  body: Record<string, unknown>;
  params: Record<string, string>;
  query: Record<string, unknown>;
  authorization?: string;
};

export type MockResult = { status: number; data: unknown };

type Handler = (req: MockRequest) => MockResult;
type AuthedHandler = (req: MockRequest, account: (typeof mockAccounts)[number]) => MockResult;

const MOCK_ACCESS_PREFIX = 'Bearer mock-access.';
const MOCK_REFRESH_PREFIX = 'mock-refresh.';

const unauthorized: MockResult = {
  status: 401,
  data: { message: 'Your session has expired. Please sign in again.' },
};

function issueSession(userId: string) {
  const account = mockAccounts.find((a) => a.user.id === userId);
  if (!account) return null;
  return {
    accessToken: `mock-access.${userId}.${Date.now()}`,
    refreshToken: `${MOCK_REFRESH_PREFIX}${userId}`,
    user: account.user,
  };
}

/** Token format is mock-access.<userId>.<timestamp>. */
function withAuth(handler: AuthedHandler): Handler {
  return (req) => {
    if (!req.authorization?.startsWith(MOCK_ACCESS_PREFIX)) return unauthorized;
    const userId = req.authorization.slice(MOCK_ACCESS_PREFIX.length).split('.')[0];
    const account = mockAccounts.find((a) => a.user.id === userId);
    return account ? handler(req, account) : unauthorized;
  };
}

export const mockHandlers: Record<string, Handler> = {
  // ---------- auth ----------
  [`POST ${ENDPOINTS.auth.login}`]: ({ body }) => {
    const email = String(body.email ?? '')
      .trim()
      .toLowerCase();
    const account = mockAccounts.find(
      (a) => a.user.email.toLowerCase() === email && a.password === body.password,
    );
    if (!account) return { status: 401, data: { message: 'Invalid email or password.' } };
    const { user } = account;
    return {
      status: 200,
      data: {
        token: `mock-access.${user.id}.${Date.now()}`,
        refreshToken: `${MOCK_REFRESH_PREFIX}${user.id}`, // real API does not send this yet
        expiration: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        enviroment: 'DEV',
        userInfo: {
          userId: user.id,
          displayName: user.fullName,
          email: user.email,
          phone: user.phone ?? '',
          userTitle: user.title ?? '',
          userRole: user.roles,
          userType: user.userType,
          userSettings: user.settings,
        },
        roles: mockRoles(user),
      },
    };
  },

  [`POST ${ENDPOINTS.auth.refresh}`]: ({ body }) => {
    const token = String(body.refreshToken ?? '');
    const session = token.startsWith(MOCK_REFRESH_PREFIX)
      ? issueSession(token.slice(MOCK_REFRESH_PREFIX.length))
      : null;
    if (!session) return { status: 401, data: { message: 'Please sign in with your password.' } };
    return { status: 200, data: session };
  },

  [`POST ${ENDPOINTS.auth.forgotPassword}`]: ({ body }) => {
    const email = String(body.email ?? '')
      .trim()
      .toLowerCase();
    const exists = mockAccounts.some((a) => a.user.email.toLowerCase() === email);
    if (!exists) {
      return { status: 400, data: { status: 'Error', message: `Email: ${email} not found` } };
    }
    return { status: 200, data: { status: 'Success', message: 'Reset link sent.' } };
  },

  [`POST ${ENDPOINTS.auth.logout}`]: () => ({ status: 204, data: null }),

  // ---------- dashboard ----------
  // Counts shrink in proportion to the selected facilities so the filter visibly works.
  [`GET ${ENDPOINTS.dashboard.summary}`]: withAuth(({ query }) => {
    const ids = facilityIdsOf(query);
    const share = ids.length ? ids.length / mockFacilities.length : 1;
    const scale = (counts: Record<string, number>) =>
      Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, Math.round(n * share)]));
    return {
      status: 200,
      data: {
        ...mockDashboardSummary,
        totals: scale(mockDashboardSummary.totals),
        createdLast24Hours: scale(mockDashboardSummary.createdLast24Hours),
      },
    };
  }),

  // ---------- facilities ----------
  [`GET ${ENDPOINTS.facilities.list}`]: withAuth(() => ({ status: 200, data: mockFacilities })),

  [`GET ${ENDPOINTS.facilities.filters}`]: withAuth(() => ({
    status: 200,
    data: mockSavedFilters,
  })),

  [`POST ${ENDPOINTS.facilities.filters}`]: withAuth(({ body }) => {
    const name = String(body.name ?? '').trim();
    const facilityIds = Array.isArray(body.facilityIds) ? body.facilityIds.map(String) : [];
    if (!name || facilityIds.length === 0) {
      return { status: 400, data: { message: 'A name and at least one facility are required.' } };
    }
    const filter = { id: Date.now(), name, facilityIds };
    mockSavedFilters.push(filter);
    return { status: 200, data: filter };
  }),

  [`DELETE ${ENDPOINTS.facilities.filter}`]: withAuth(({ params }) => {
    const index = mockSavedFilters.findIndex((f) => String(f.id) === params.id);
    if (index === -1) return { status: 404, data: { message: 'Filter not found.' } };
    mockSavedFilters.splice(index, 1);
    return { status: 200, data: { message: 'Filter deleted.' } };
  }),

  // ---------- account ----------
  [`GET ${ENDPOINTS.account.profile}`]: withAuth((_, { user }) => ({
    status: 200,
    data: {
      userInfo: {
        userId: user.id,
        displayName: user.fullName,
        email: user.email,
        phone: user.phone ?? '',
        userTitle: user.title ?? '',
        userRole: user.roles,
        userType: user.userType,
        userSettings: user.settings,
      },
      roles: mockRoles(user),
      entitiesAndRoles: [],
    },
  })),

  [`POST ${ENDPOINTS.account.changePassword}`]: withAuth(({ body }, account) => {
    if (body.password) account.password = String(body.password);
    return { status: 200, data: { message: 'Password updated.' } };
  }),

  [`POST ${ENDPOINTS.user.settings}`]: withAuth(({ body }, account) => {
    const values = (body.settingValues ?? {}) as Record<string, unknown>;
    for (const [key, value] of Object.entries(values)) account.user.settings[key] = String(value);
    return { status: 200, data: { message: 'Settings saved.' } };
  }),

  // ---------- app ----------
  [`GET ${ENDPOINTS.app.info}`]: () => ({ status: 200, data: mockAppInfo }),

  // ---------- alert lists ----------
  ...Object.fromEntries(
    Object.entries(ALERT_WIDGETS).map(([category, widget]) => [
      `GET ${widget.path}`,
      withAuth(({ query }) => alertListResponse(category, query)),
    ]),
  ),

  [`GET ${ENDPOINTS.alerts.detail}`]: withAuth(({ params }) => {
    const entry = Object.entries(ALERT_WIDGETS).find(([, w]) => w.detailType === params.type);
    if (!entry) return { status: 404, data: { message: 'Unknown alert type.' } };
    const [category, widget] = entry;
    const idField = ('idField' in widget ? widget.idField : undefined) ?? 'rxNo';
    const row = mockAlertRows(category, MOCK_ALERTS_PER_CATEGORY).find(
      (r) => String(r[idField as keyof typeof r]) === params.alertId,
    );
    if (!row) return { status: 404, data: { message: 'Alert not found.' } };
    return {
      status: 200,
      data: { ...row, pharmName: 'Mock Pharmacy', alertReason: 'Mock reason' },
    };
  }),
};

function mockRoles(user: (typeof mockAccounts)[number]['user']) {
  return [
    {
      id: 'mock-role',
      name: user.roles[0] ?? 'User',
      permissions: Object.fromEntries(user.permissions.map((p) => [p, true])),
    },
  ];
}

const MOCK_ALERTS_PER_CATEGORY = 45;
const MOCK_PAGE_SIZE = 20;

function alertListResponse(category: string, query: Record<string, unknown>): MockResult {
  const search = String(query.searchValue ?? '')
    .trim()
    .toLowerCase();
  const page = Math.max(1, Number(query.page) || 1);
  const facilityIds = facilityIdsOf(query);
  const rows = mockAlertRows(category, MOCK_ALERTS_PER_CATEGORY).filter(
    (row) =>
      (facilityIds.length === 0 || facilityIds.includes(row.facID)) &&
      (!search ||
        [row.patName, row.drugLabelName, row.facName, String(row.rxNo)].some((v) =>
          v.toLowerCase().includes(search),
        )),
  );
  const totalPages = Math.ceil(rows.length / MOCK_PAGE_SIZE);
  return {
    status: 200,
    data: {
      count: rows.length,
      page,
      nextPage: page < totalPages ? page + 1 : null,
      totalPages,
      results: rows.slice((page - 1) * MOCK_PAGE_SIZE, page * MOCK_PAGE_SIZE),
    },
  };
}

/** facilityIds arrives as an array (several ids) or a string (one id). */
function facilityIdsOf(query: Record<string, unknown>): string[] {
  const raw = query.facilityIds;
  if (Array.isArray(raw)) return raw.map(String);
  return raw === undefined || raw === null || raw === '' ? [] : [String(raw)];
}
