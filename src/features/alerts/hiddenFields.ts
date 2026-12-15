import type { AlertCategoryId } from '@/api/endpoints';

/**
 * Fields the business review asked to hide on each alert type's detail screen.
 * Names are the API keys written loosely (case, spaces and underscores are ignored), so
 * 'Pat ID', 'patID' and 'pat_id' all match. `created` hides the Created row in the ALERT section.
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

const HIDDEN: Partial<Record<AlertCategoryId, string[]>> = {
  // Authorization
  highCost: [...COMMON, 'rxBatch', 'newRx', 'byDaySupply'],
  highcostalerts: [...COMMON, 'ccid', 'orgQty', 'orgDaysSupply'],
  clarifications: ['created', 'dispenseDt', 'pharmID', 'nsID', 'phName', 'rxGuid', 'dateCreated'],
  nonCovered: ['created', 'dispenseDt', 'pharmID', 'rxGuid', 'dateCreated'],
  priorAuth: [...COMMON, 'cutoffDt', 'srxStatus'],
};

const normalize = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

const HIDDEN_SETS = Object.fromEntries(
  Object.entries(HIDDEN).map(([category, keys]) => [category, new Set(keys.map(normalize))]),
) as Partial<Record<AlertCategoryId, Set<string>>>;

export function isFieldHidden(category: AlertCategoryId, key: string) {
  return HIDDEN_SETS[category]?.has(normalize(key)) ?? false;
}
