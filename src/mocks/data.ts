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
  { facID: 'ADNH', facName: 'AL - ADAMS NURSING HOME' },
  { facID: 'FRHOPE', facName: 'AL - ALTERA HEALTH & REHAB' },
  { facID: 'BEACH', facName: 'FL - BEACHSIDE REHAB' },
  { facID: 'PALMS', facName: 'FL - PALMS CARE CENTER' },
  { facID: 'SUNC', facName: 'FL - SUNCOAST SENIOR LIVING' },
  { facID: 'PEACH', facName: 'GA - PEACHTREE HEALTH' },
  { facID: 'TESTA', facName: 'NJ - TEST FACILITY A' },
  { facID: 'SHORE', facName: 'NJ - SHORELINE NURSING' },
  { facID: 'ARTMICK', facName: 'NY - ART MICK CARE CENTER' },
  { facID: 'HUDSON', facName: 'NY - HUDSON VALLEY REHAB' },
  { facID: 'LIBERTY', facName: 'PA - LIBERTY ASSISTED LIVING' },
  { facID: 'LONESTAR', facName: 'TX - LONE STAR CARE' },
];

/** Facility role templates (web: GET /roletemplates?entity=facility). */
export const mockRoleTemplates = [
  { roleTemplateId: 1, templateName: 'User', userRoles: ['facilityUser'] },
  { roleTemplateId: 2, templateName: 'Admin', userRoles: ['facilityAdmin'] },
  { roleTemplateId: 3, templateName: 'Nurse Manager', userRoles: ['facilityUser', 'nurseManager'] },
];

/**
 * Facility users (web: GET /getusers) and their facilities (GET /userfacilities?email).
 * Mutated by the mock POST handlers so edits show up.
 */
export const mockFacilityUsers: {
  displayName: string;
  email: string;
  phone: string;
  title: string | null;
  facilities: { facID: string; roleTemplateId: number }[];
}[] = [
  {
    displayName: 'Kristen Tuten',
    email: 'ktuten@example.com',
    phone: '',
    title: 'DON',
    facilities: [
      { facID: 'ADNH', roleTemplateId: 1 },
      { facID: 'FRHOPE', roleTemplateId: 1 },
      { facID: 'BEACH', roleTemplateId: 2 },
    ],
  },
  {
    displayName: 'Kris Osler',
    email: 'kosler@example.com',
    phone: '4405230137',
    title: 'Wound Nurse',
    facilities: [{ facID: 'PALMS', roleTemplateId: 1 }],
  },
  {
    displayName: 'Kristie Campbell',
    email: 'kcampbell@example.com',
    phone: '',
    title: null,
    facilities: [
      { facID: 'SUNC', roleTemplateId: 3 },
      { facID: 'PEACH', roleTemplateId: 1 },
    ],
  },
  {
    displayName: 'Dana Mills',
    email: 'dmills@example.com',
    phone: '3525621177',
    title: 'Administrator',
    facilities: [],
  },
];

export const mockPharmacies = [
  { pharmID: 'SRXFL', pharmName: 'SpecialtyRx Florida' },
  { pharmID: 'SRXNJ', pharmName: 'SpecialtyRx New Jersey' },
  { pharmID: 'SRXNY', pharmName: 'SpecialtyRx New York' },
];

/** Pharmacy role templates (web: GET /roletemplates?entity=pharmacy). */
export const mockPharmacyRoleTemplates = [
  { roleTemplateId: 11, templateName: 'Pharmacist', userRoles: ['pharmacist'] },
  { roleTemplateId: 12, templateName: 'Pharmacy Admin', userRoles: ['pharmacyAdmin'] },
  { roleTemplateId: 13, templateName: 'Technician', userRoles: ['technician'] },
];

/**
 * Pharmacy users (web: GET /getpharmacyusers) and their pharmacies (GET /userpharmacies?email).
 * Mutated by the mock POST handlers so edits show up.
 */
export const mockPharmacyUsers: {
  displayName: string;
  email: string;
  phone: string;
  title: string | null;
  pharmacies: { pharmID: string; roleTemplateId: number }[];
}[] = [
  {
    displayName: 'Maria Lopez',
    email: 'mlopez@srxltc.com',
    phone: '9545550142',
    title: 'Pharmacist',
    pharmacies: [
      { pharmID: 'SRXFL', roleTemplateId: 11 },
      { pharmID: 'SRXNJ', roleTemplateId: 11 },
    ],
  },
  {
    displayName: 'Tom Becker',
    email: 'tbecker@srxltc.com',
    phone: '',
    title: null,
    pharmacies: [{ pharmID: 'SRXNY', roleTemplateId: 12 }],
  },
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

/** Meds of one admission alert (`admissionMedsDetailsList` in the detail response). */
export function mockAdmissionMeds(admissionMedsGroupID: number) {
  return FAKE_DRUGS.map((drugLabelName, i) => ({
    _internalID: admissionMedsGroupID * 100 + i,
    admissionMedsGroupID,
    drugLabelName,
    rxNo: 500000000 + i,
    dispenseDt: '2026-10-17T00:00:00.0000000+00:00',
    daysSupply: i % 2 ? 30 : 16,
    ttlPrice: 23.86 + i * 14.5,
    isHouseStock: i % 3 === 2 ? 'Y' : 'N',
    oss: i % 2 === 0,
  }));
}
