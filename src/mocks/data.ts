/**
 * ALL mock responses live in this file.
 * Edit these objects to change what the app shows while EXPO_PUBLIC_USE_MOCKS=true.
 * Types come from each feature's zod schemas, so mocks can't drift from what the app expects.
 * Handlers mutate these objects in memory (e.g. saving preferences); a reload resets them.
 */
import { ALERT_WIDGETS } from '@/api/endpoints';
import type { AppInfo } from '@/features/account/schemas';
import type { User } from '@/features/auth/schemas';
import type { SummaryResponse } from '@/features/dashboard/schemas';

/** Demo login: mobiledemo@test.com / Password1! */
export const mockAccounts: { password: string; user: User }[] = [
  {
    password: 'Password1!',
    user: {
      id: 'usr_001',
      fullName: 'Mobile Demo',
      email: 'mobiledemo@test.com',
      phone: '(908) 241-6337',
      title: 'Facility User',
      facilities: ['TESTA', 'BEACH', 'ARTMICK'],
      roles: ['FacilityUser'],
      userType: 'FacilityUser',
      permissions: Object.values(ALERT_WIDGETS)
        .map((w): string => w.viewPermission)
        .filter((p) => p !== 'canViewSpecialtyMedOrNotAvailable')
        .concat(['canViewPackingSlips', 'canMarkAlertReadManually'])
        .sort(),
      settings: {
        widget_highCost_Show: 'true',
        widget_highCost_SortOrder: '1',
        widget_openBatch_Show: 'true',
        widget_openBatch_SortOrder: '2',
        widget_priorAuth_Show: 'true',
        widget_priorAuth_SortOrder: '3',
        widget_nonCovered_Show: 'false',
        widget_nonCovered_SortOrder: '4',
        allowToSetSettings: 'true',
      },
    },
  },
];

export const mockDashboardSummary: SummaryResponse = {
  asOf: '2026-12-01T08:00:00Z',
  totals: {
    highCost: 7,
    priorAuth: 29,
    theraInt: 3,
    openBatch: 11,
    nonCovered: 6,
    admissionMeds: 4,
    highCostAlerts: 2,
    refillTooSoon: 2,
    narcoticsRefill: 2,
    pumpPickup: 1,
    alfNewScriptNeeded: 0,
    alfNonActionOrDenial: 0,
    specialtyMedOrNotAvailable: 1,
  },
  createdLast24Hours: { highCost: 1, priorAuth: 4, openBatch: 2, nonCovered: 1 },
};

export const mockAppInfo: AppInfo = {
  latestVersion: '1.0.0',
  releaseNotesUrl: 'https://example.com/specialty365/release-notes',
  whatsNew: {
    version: '1.0.0',
    highlights: [
      'Mobile packing slips with delivery tracking',
      'Faster clarification discussions',
      'Alert widget performance fixes',
    ],
  },
};

/** Fake alert rows (no real patient data). */
const FAKE_PATIENTS = [
  'DOE, JANE',
  'SMITH, JOHN',
  'LEE, ANNA',
  'BROWN, MARK',
  'GARCIA, ROSA',
  'PATEL, RAJ',
];
const FAKE_DRUGS = [
  'GABAPENTIN TAB 400MG',
  'LETROZOLE 2.5MG TABS',
  'PRALUENT 75MG/ML PEN',
  'ELIQUIS 5MG TAB',
  'XARELTO 20MG TAB',
];
/** Facility list for the facility filter (web: GET /facilities). Names follow "ST - NAME". */
export const mockFacilities = [
  { facID: 'ADNH', facName: 'AL - ADAMS NURSING HOME', pharmID: 'ALRX', role: 'SysAdmin' },
  { facID: 'FRHOPE', facName: 'AL - ALTERA HEALTH & REHAB', pharmID: 'ALRX', role: 'SysAdmin' },
  { facID: 'BEACH', facName: 'FL - BEACHSIDE REHAB', pharmID: 'FLL', role: 'SysAdmin' },
  { facID: 'PALMS', facName: 'FL - PALMS CARE CENTER', pharmID: 'FLL', role: 'SysAdmin' },
  { facID: 'SUNC', facName: 'FL - SUNCOAST SENIOR LIVING', pharmID: 'FLN', role: 'SysAdmin' },
  { facID: 'PEACH', facName: 'GA - PEACHTREE HEALTH', pharmID: 'GARX', role: 'SysAdmin' },
  { facID: 'TESTA', facName: 'NJ - TEST FACILITY A', pharmID: 'NJRX', role: 'SysAdmin' },
  { facID: 'SHORE', facName: 'NJ - SHORELINE NURSING', pharmID: 'NJRX', role: 'SysAdmin' },
  { facID: 'ARTMICK', facName: 'NY - ART MICK CARE CENTER', pharmID: 'NYRX', role: 'SysAdmin' },
  { facID: 'HUDSON', facName: 'NY - HUDSON VALLEY REHAB', pharmID: 'NYRX', role: 'SysAdmin' },
  { facID: 'LIBERTY', facName: 'PA - LIBERTY ASSISTED LIVING', pharmID: 'PARX', role: 'SysAdmin' },
  { facID: 'LONESTAR', facName: 'TX - LONE STAR CARE', pharmID: 'TXRX', role: 'SysAdmin' },
];

/** Pharmacies (web: GET /pharmacies). Facility counts come from mockFacilities' pharmID. */
export const mockPharmacies = ['ALRX', 'FLL', 'FLN', 'GARX', 'NJRX', 'NYRX', 'PARX', 'TXRX'].map(
  (pharmID) => ({ pharmID }),
);

/** Pharmacy users (web: GET /getpharmacyusers?pharmID=). */
export function mockPharmacyUsers(pharmID: string) {
  const people = [
    ['Jennifer Krause', 'jkrause', 'Manager'],
    ['Shloma Singer', 'ssinger', 'SysAdmin'],
    ['Mariel Aznar', 'maznar', 'Manager'],
    ['Marie Reid', 'mreid', 'Manager'],
    ['Zack Ilarraza', 'zilarraza', 'SysAdmin'],
  ];
  return people.map(([displayName, handle, role], i) => ({
    userId: `${pharmID}-${i}`,
    displayName,
    email: `${handle}@${pharmID.toLowerCase()}.example.com`,
    isDeleted: false,
    pharmRole: [{ pharid: pharmID, role }],
  }));
}

/** Secure forms of a pharmacy (web: GET /secureformconfigs/:pharmId). */
export const mockSecureForms = [
  {
    id: 1,
    formName: 'OTC Override Authorization Form',
    formId: '8e10be42',
  },
  { id: 2, formName: 'Out On Pass Medication Form', formId: 'mock0002' },
];

/** Saved facility filters (web: /facilityfilters). Mutated by the mock POST/DELETE handlers. */
export const mockSavedFilters: { id: number; name: string; facilityIds: string[] }[] = [
  { id: 1, name: 'Florida', facilityIds: ['BEACH', 'PALMS', 'SUNC'] },
  { id: 2, name: 'Northeast Region', facilityIds: ['TESTA', 'SHORE', 'ARTMICK', 'HUDSON'] },
];

const FAKE_FACILITIES = mockFacilities;

export function mockAlertRows(category: string, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const facility = FAKE_FACILITIES[i % FAKE_FACILITIES.length];
    const day = String(28 - (i % 20)).padStart(2, '0');
    return {
      _internalID: 1000 + i,
      admissionMedsGroupID: 5000 + i,
      patName: FAKE_PATIENTS[i % FAKE_PATIENTS.length],
      patID: String(900000 + i),
      ...facility,
      drugLabelName: FAKE_DRUGS[i % FAKE_DRUGS.length],
      rxNo: 400000000 + i,
      room: String(100 + (i % 40)),
      bed: i % 2 ? 'B' : 'A',
      ttlPrice: category === 'highCost' ? 150 + ((i * 137) % 3000) + 0.5 : null,
      sig: '1 TABLET BY MOUTH ONCE DAILY',
      alertCreatedOn: `2026-10-${day}T09:${String(i % 60).padStart(2, '0')}:15.5000000`,
      readByFaci: i % 3 === 0 ? null : '2026-10-29T10:00:00',
    };
  });
}
