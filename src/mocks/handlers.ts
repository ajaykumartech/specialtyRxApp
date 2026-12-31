/**
 * Maps each ENDPOINTS path to a mock response built from ./data.
 * To mock a new endpoint: add the path to src/api/endpoints.ts, the data to ./data.ts, and a handler here.
 */
import { ALERT_WIDGETS, ENDPOINTS } from '@/api/endpoints';

import {
  mockAccounts,
  mockAdmissionMeds,
  mockAlertRows,
  mockAppInfo,
  mockDashboardSummary,
  mockFacilities,
  mockFacilityUsers,
  mockPharmacies,
  mockPharmacyRoleTemplates,
  mockPharmacyUsers,
  mockRoleTemplates,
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

const unauthorized: MockResult = {
  status: 401,
  data: { message: 'Your session has expired. Please sign in again.' },
};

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

  // Like the real API: Bearer token in, fresh { token } out.
  [`POST ${ENDPOINTS.auth.loginWithToken}`]: withAuth((_, { user }) => ({
    status: 200,
    data: {
      token: `mock-access.${user.id}.${Date.now()}`,
      expiration: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    },
  })),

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
  // userType decides who may manage facility users (pharmacy users can manage all)
  [`GET ${ENDPOINTS.facilities.list}`]: withAuth(() => ({
    status: 200,
    data: mockFacilities.map((f) => ({ ...f, userType: 'pharmacyUser', userRoles: [] })),
  })),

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

  // ---------- facility users ----------
  [`GET ${ENDPOINTS.facilityUsers.list}`]: withAuth(({ query }) => {
    const term = String(query.search ?? '').toLowerCase();
    const items = mockFacilityUsers
      .filter((u) => !term || `${u.displayName} ${u.email} ${u.phone}`.toLowerCase().includes(term))
      .map((u) => ({
        userId: u.email,
        displayName: u.displayName,
        email: u.email,
        phone: u.phone,
        title: u.title,
        isDeleted: false,
        numberFacilities: u.facilities.length,
        entityTypeAndRole: u.facilities.map((f) => ({
          facid: f.facID,
          userRole: roleOf(f.roleTemplateId),
        })),
      }));
    return { status: 200, data: { items, pageNumber: 1, totalPages: 1, totalCount: items.length } };
  }),

  [`GET ${ENDPOINTS.facilityUsers.facilities}`]: withAuth(({ query }) => {
    const user = mockFacilityUsers.find((u) => u.email === query.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    const facilities = user.facilities.map((f) => {
      const template = mockRoleTemplates.find((t) => t.roleTemplateId === f.roleTemplateId);
      return {
        facID: f.facID,
        facName: mockFacilities.find((m) => m.facID === f.facID)?.facName ?? f.facID,
        userRoles: template?.userRoles ?? [],
        roleTemplate: template ?? null,
        standardRoles: [],
      };
    });
    return { status: 200, data: { facilities } };
  }),

  [`GET ${ENDPOINTS.facilityUsers.roleTemplates}`]: withAuth(({ query }) => ({
    status: 200,
    data: {
      roleTemplates: query.entity === 'pharmacy' ? mockPharmacyRoleTemplates : mockRoleTemplates,
    },
  })),

  [`POST ${ENDPOINTS.facilityUsers.editInfo}`]: withAuth(({ body }) => {
    const pharmUser = mockPharmacyUsers.find((u) => u.email === body.email);
    if (pharmUser) {
      pharmUser.displayName = String(body.displayName ?? pharmUser.displayName);
      pharmUser.phone = String(body.phone ?? pharmUser.phone);
      pharmUser.title = body.title == null ? pharmUser.title : String(body.title);
      return { status: 200, data: { message: 'User updated' } };
    }
    const user = mockFacilityUsers.find((u) => u.email === body.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    user.displayName = String(body.displayName ?? user.displayName);
    user.phone = String(body.phone ?? user.phone);
    user.title = body.Title == null ? user.title : String(body.Title);
    return { status: 200, data: { message: 'User updated' } };
  }),

  [`POST ${ENDPOINTS.facilityUsers.editRole}`]: withAuth(({ body }) => {
    const pharmacy = mockPharmacyUsers
      .find((u) => u.email === body.email)
      ?.pharmacies.find((p) => p.pharmID === body.entityID);
    if (pharmacy) {
      pharmacy.roleTemplateId = Number(body.RoleTemplateId);
      return { status: 200, data: { message: 'User role successfully changed' } };
    }
    const user = mockFacilityUsers.find((u) => u.email === body.email);
    const facility = user?.facilities.find((f) => f.facID === body.entityID);
    if (!facility) return { status: 404, data: { message: 'Facility not found for user.' } };
    facility.roleTemplateId = Number(body.RoleTemplateId);
    return { status: 200, data: { message: 'User role successfully changed' } };
  }),

  [`POST ${ENDPOINTS.facilityUsers.removeFacility}`]: withAuth(({ body }) => {
    const user = mockFacilityUsers.find((u) => u.email === body.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    user.facilities = user.facilities.filter((f) => f.facID !== body.facID);
    return { status: 200, data: { message: 'Removed' } };
  }),

  [`POST ${ENDPOINTS.facilityUsers.addFacilities}`]: withAuth(({ body }) => {
    const user = mockFacilityUsers.find((u) => u.email === body.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    const entities = Array.isArray(body.entities)
      ? (body.entities as Record<string, unknown>[])
      : [];
    for (const e of entities) {
      if (!user.facilities.some((f) => f.facID === e.entityID)) {
        user.facilities.push({
          facID: String(e.entityID),
          roleTemplateId: Number(e.roleTemplateId),
        });
      }
    }
    return { status: 200, data: { message: 'Added' } };
  }),

  [`GET ${ENDPOINTS.facilityUsers.lookup}`]: withAuth(({ query }) => {
    const user = [...mockFacilityUsers, ...mockPharmacyUsers].find(
      (u) => u.email.toLowerCase() === String(query.email ?? '').toLowerCase(),
    );
    return {
      status: 200,
      data: user
        ? {
            exists: true,
            isDeleted: false,
            displayName: user.displayName,
            phone: user.phone,
            title: user.title,
          }
        : { exists: false },
    };
  }),

  [`POST ${ENDPOINTS.facilityUsers.create}`]: withAuth(({ body }) => {
    const email = String(body.email ?? '');
    if (mockFacilityUsers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { status: 400, data: { message: 'A user with this email already exists.' } };
    }
    const template = mockRoleTemplates.find(
      (t) => t.roleTemplateId === Number(body.RoleTemplateId),
    );
    mockFacilityUsers.push({
      displayName: String(body.displayName ?? ''),
      email,
      phone: String(body.phone ?? ''),
      title: body.Title == null ? null : String(body.Title),
      facilities: [{ facID: String(body.faciID), roleTemplateId: template?.roleTemplateId ?? 1 }],
    });
    return { status: 200, data: { message: 'Facility user successfully created' } };
  }),

  [`GET ${ENDPOINTS.user.roles}`]: withAuth(({ query }) => ({
    status: 200,
    data: {
      roles:
        query.entity === 'facility'
          ? [
              { name: 'facilityUser', label: 'Facility User' },
              { name: 'facilityAdmin', label: 'Facility Admin' },
            ]
          : query.entity === 'pharmacy'
            ? [
                { name: 'pharmacist', label: 'Pharmacist' },
                { name: 'pharmacyAdmin', label: 'Pharmacy Admin' },
                { name: 'technician', label: 'Technician' },
              ]
            : [],
    },
  })),

  // ---------- pharmacy users ----------
  [`GET ${ENDPOINTS.pharmacies.list}`]: withAuth(() => ({
    status: 200,
    data: { pharmacies: mockPharmacies },
  })),

  [`GET ${ENDPOINTS.pharmacies.users}`]: withAuth(() => ({
    status: 200,
    data: {
      users: mockPharmacyUsers.map((u) => ({
        userId: u.email,
        email: u.email,
        displayName: u.displayName,
        phone: u.phone,
        title: u.title,
        isDeleted: false,
        numberPharmacies: u.pharmacies.length,
        pharmRole: u.pharmacies.map((p) => ({
          pharid: p.pharmID,
          role: pharmRoleOf(p.roleTemplateId),
        })),
      })),
    },
  })),

  [`GET ${ENDPOINTS.pharmacyUsers.pharmacies}`]: withAuth(({ query }) => {
    const user = mockPharmacyUsers.find((u) => u.email === query.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    const pharmacies = user.pharmacies.map((p) => {
      const template = mockPharmacyRoleTemplates.find((t) => t.roleTemplateId === p.roleTemplateId);
      return {
        pharmacyId: p.pharmID,
        pharmName: mockPharmacies.find((m) => m.pharmID === p.pharmID)?.pharmName ?? p.pharmID,
        userRoles: template?.userRoles ?? [],
        roleTemplate: template ?? null,
        templateRoles: [],
        standardRoles: [],
      };
    });
    return { status: 200, data: { pharmacies } };
  }),

  [`POST ${ENDPOINTS.pharmacyUsers.removePharmacy}`]: withAuth(({ body }) => {
    const user = mockPharmacyUsers.find((u) => u.email === body.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    user.pharmacies = user.pharmacies.filter((p) => p.pharmID !== body.pharmID);
    return { status: 200, data: { message: 'Removed' } };
  }),

  [`POST ${ENDPOINTS.pharmacyUsers.addPharmacies}`]: withAuth(({ body }) => {
    const user = mockPharmacyUsers.find((u) => u.email === body.email);
    if (!user) return { status: 404, data: { message: 'User not found.' } };
    const entities = Array.isArray(body.entities)
      ? (body.entities as Record<string, unknown>[])
      : [];
    for (const e of entities) {
      if (!user.pharmacies.some((p) => p.pharmID === e.entityid)) {
        // The role group is applied right after by POST /edituser
        user.pharmacies.push({ pharmID: String(e.entityid), roleTemplateId: 0 });
      }
    }
    return { status: 200, data: { message: 'Added' } };
  }),

  [`POST ${ENDPOINTS.pharmacyUsers.create}`]: withAuth(({ body }) => {
    const email = String(body.email ?? '');
    if (!email.toLowerCase().endsWith('@srxltc.com')) {
      return { status: 400, data: { message: 'Only srxltc.com email addresses are allowed.' } };
    }
    if (mockPharmacyUsers.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { status: 400, data: { message: 'A user with this email already exists.' } };
    }
    const templateId = Number(body.RoleTemplateId) || 11;
    const ids = Array.isArray(body.pharmID) ? body.pharmID.map(String) : [];
    mockPharmacyUsers.push({
      displayName: String(body.displayName ?? ''),
      email,
      phone: String(body.phone ?? ''),
      title: body.title ? String(body.title) : null,
      pharmacies: ids.map((pharmID) => ({ pharmID, roleTemplateId: templateId })),
    });
    return { status: 200, data: { message: 'Pharmacy user successfully created' } };
  }),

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
      data: {
        ...row,
        pharmName: 'Mock Pharmacy',
        alertReason: 'Mock reason',
        ...(category === 'admissionMeds'
          ? { admissionMedsDetailsList: mockAdmissionMeds(row.admissionMedsGroupID) }
          : {}),
      },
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

function pharmRoleOf(templateId: number) {
  return (
    mockPharmacyRoleTemplates.find((t) => t.roleTemplateId === templateId)?.userRoles[0] ?? null
  );
}

function roleOf(templateId: number) {
  return mockRoleTemplates.find((t) => t.roleTemplateId === templateId)?.userRoles[0] ?? null;
}
