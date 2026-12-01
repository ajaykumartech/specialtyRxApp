/**
 * ALL mock responses live in this file.
 * Edit these objects to change what the app shows while EXPO_PUBLIC_USE_MOCKS=true.
 * Types come from each feature's zod schemas, so mocks can't drift from what the app expects.
 * Handlers mutate these objects in memory (e.g. saving preferences); a reload resets them.
 */
import { ALERT_WIDGETS } from '@/api/endpoints';
import type { AppInfo, NotificationPreferences } from '@/features/account/schemas';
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
      // Like a real facility user: can view every alert type except Specialty Med.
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

/** Every alert type the pharmacy supports. `shortLabel` is used on dashboard tiles. */
export const mockAlertTypes = [
  { id: 'authorization', label: 'Authorization', shortLabel: 'Authorization', openAlerts: 29 },
  { id: 'clarification', label: 'Clarifications', shortLabel: 'Clarification', openAlerts: 11 },
  {
    id: 'prior_auth',
    label: 'Prior Authorization Medication',
    shortLabel: 'Prior Auth',
    openAlerts: 29,
  },
  { id: 'non_covered', label: 'Non-covered', shortLabel: 'Non Covered', openAlerts: 6 },
  { id: 'high_cost', label: 'High Cost Alert', shortLabel: 'High Cost', openAlerts: 7 },
  { id: 'refill_too_soon', label: 'Refill Too Soon', shortLabel: 'Refill Too Soon', openAlerts: 2 },
  { id: 'narcotics_refill', label: 'Narcotics Refill', shortLabel: 'Narcotics', openAlerts: 2 },
  {
    id: 'admission_review',
    label: 'Admission / Medication Review',
    shortLabel: 'Admission Review',
    openAlerts: 2,
  },
  {
    id: 'therapeutic_interchange',
    label: 'Therapeutic Interchange',
    shortLabel: 'Interchange',
    openAlerts: 0,
  },
  { id: 'pump_pickup', label: 'Pump Pickup', shortLabel: 'Pump Pickup', openAlerts: 0 },
  {
    id: 'alf_new_script',
    label: 'ALF - New Script Needed',
    shortLabel: 'ALF Script',
    openAlerts: 0,
  },
];

/** Dashboard widget order + visibility (Customize Widgets screen). */
export const mockDashboardWidgets: { id: string; visible: boolean; locked: boolean }[] = [
  { id: 'authorization', visible: true, locked: true },
  { id: 'clarification', visible: true, locked: false },
  { id: 'prior_auth', visible: true, locked: false },
  { id: 'non_covered', visible: true, locked: false },
  { id: 'high_cost', visible: true, locked: false },
  { id: 'refill_too_soon', visible: true, locked: false },
  { id: 'narcotics_refill', visible: false, locked: false },
  { id: 'admission_review', visible: false, locked: false },
  { id: 'therapeutic_interchange', visible: false, locked: false },
  { id: 'pump_pickup', visible: false, locked: false },
  { id: 'alf_new_script', visible: false, locked: false },
];

/** Same shape as the real GET /alerts/summary (keys = ALERT_WIDGETS[x].countKey). */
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

export const mockNotificationPreferences: NotificationPreferences = {
  channels: { push: true, email: true, sms: true },
  alertTypes: mockAlertTypes.slice(0, 7).map((t) => ({
    id: t.id,
    label: t.label,
    openAlerts: t.openAlerts,
    enabled: t.id !== 'narcotics_refill',
  })),
  operations: { packingSlips: true, deliveryUpdates: true },
  quietHours: { enabled: true, label: 'Mute 10 PM – 6 AM' },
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

/** Fake alert rows (no real patients). Same field names as the real list endpoints. */
const FAKE_PATIENTS = ['DOE, JANE', 'SMITH, JOHN', 'LEE, ANNA', 'BROWN, MARK', 'GARCIA, ROSA', 'PATEL, RAJ'];
const FAKE_DRUGS = ['GABAPENTIN TAB 400MG', 'LETROZOLE 2.5MG TABS', 'PRALUENT 75MG/ML PEN', 'ELIQUIS 5MG TAB', 'XARELTO 20MG TAB'];
const FAKE_FACILITIES = [
  { facID: 'TESTA', facName: 'NJ - TEST FACILITY A' },
  { facID: 'BEACH', facName: 'FL - BEACHSIDE REHAB' },
  { facID: 'ARTMICK', facName: 'NY - ART MICK CARE CENTER' },
];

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
