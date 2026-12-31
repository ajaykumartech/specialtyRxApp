import type { AlertCategoryId } from '@/api/endpoints';

import { normalizeKey as normalize } from './schemas';

/**
 * Fields the business review asked to hide on each alert type's detail screen.
 * Names are the API keys written loosely (case, spaces and underscores are ignored), so
 * 'Pat ID', 'patID' and 'pat_id' all match. `created` hides the Created row in the ALERT section
 * and `ttlPrice` the Price row.
 * Alert types not listed here show every field until they are reviewed.
 */
const COMMON = [
  'patID',
  'dispenseDt',
  'patStatus',
  'pharmID',
  'phName',
  'ndc',
  'admDate',
  'entered',
  'initReview',
  'profileOnly',
  'isActive',
  'rxGuid',
  'dateCreated',
];

/** COMMON without the fields the web shows for that alert type. */
const commonExcept = (...shown: string[]) => COMMON.filter((key) => !shown.includes(key));

const HIDDEN: Partial<Record<AlertCategoryId, string[]>> = {
  // Authorization
  highCost: [...COMMON, 'rxBatch', 'newRx', 'byDaySupply'],
  highcostalerts: [...COMMON, 'ccid', 'orgQty', 'orgDaysSupply'],
  clarifications: ['created', 'dispenseDt', 'pharmID', 'phName', 'rxGuid', 'dateCreated'],
  nonCovered: ['created', 'dispenseDt', 'pharmID', 'rxGuid', 'dateCreated'],
  priorAuth: [...COMMON, 'cutoffDt', 'srxStatus'],
  // The entries below follow what the web detail pages show
  therapeuticInt: [...commonExcept('dispenseDt'), 'lastModified', 'cutoffDt', 'alertUpdatedOn'],
  admissionMeds: [...commonExcept('admDate'), 'hdrRxGuid', 'admissionMedsGroupID', 'sumTtlPrice'],
  refillTooSoon: COMMON,
  pumpPickup: [
    ...commonExcept('dispenseDt'),
    'alertCreatedOnFormatted',
    'roNo',
    'billedFinalPump',
    'requestedDate',
    'qty',
    'daysSupply',
    'invoiceGrp',
  ],
  narcoticsRefill: [...COMMON, 'phRxExpireDate', 'ttlPrice'],
  alfNewScript: [...commonExcept('phName'), 'roNo', 'patDoctor'],
  // ALF High Cost Alerts
  alfCostResponse: [
    ...commonExcept('phName'),
    'loggedOn',
    'denied',
    'actionBy',
    'actionOn',
    'isACopay',
    'ttlPrice',
  ],
};

const HIDDEN_SETS = Object.fromEntries(
  Object.entries(HIDDEN).map(([category, keys]) => [category, new Set(keys.map(normalize))]),
) as Partial<Record<AlertCategoryId, Set<string>>>;

export function isFieldHidden(category: AlertCategoryId, key: string) {
  return HIDDEN_SETS[category]?.has(normalize(key)) ?? false;
}
