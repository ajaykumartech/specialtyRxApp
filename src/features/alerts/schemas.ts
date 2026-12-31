import { z } from 'zod';

import { ALERT_WIDGETS, type AlertCategoryId } from '@/api/endpoints';

// Fields differ per alert type, so all are optional; unknown fields are kept for the detail screen.
export const apiAlertSchema = z.looseObject({
  _internalID: z.number().nullish(),
  patName: z.string().nullish(),
  patID: z.string().nullish(),
  facID: z.string().nullish(),
  facName: z.string().nullish(),
  drugLabelName: z.string().nullish(),
  rxNo: z.number().nullish(),
  room: z.string().nullish(),
  bed: z.string().nullish(),
  ttlPrice: z.number().nullish(),
  sig: z.string().nullish(),
  alertCreatedOn: z.string().nullish(),
  dispenseDt: z.string().nullish(),
  readByFaci: z.unknown().optional(),
});

// e.g. { count: 410, page: 2, nextPage: 3, totalPages: 5, results: [...] }
export const alertListResponseSchema = z.looseObject({
  results: z.array(apiAlertSchema).nullish(),
  count: z.number().nullish(),
  page: z.number().nullish(),
  nextPage: z.number().nullish(),
  totalPages: z.number().nullish(),
});

export type ApiAlert = z.infer<typeof apiAlertSchema>;
export type AlertListResponse = z.infer<typeof alertListResponseSchema>;

export type AlertItem = {
  id: string;
  /** id the detail route expects: the web uses admissionMedsGroupID, else rxNo */
  detailId?: string;
  category: AlertCategoryId;
  patientName: string;
  drugName?: string;
  facilityName?: string;
  rxNo?: number;
  roomBed?: string;
  price?: number;
  sig?: string;
  createdOn?: string;
  isUnread: boolean;
  raw: ApiAlert;
};

export type AlertPage = {
  items: AlertItem[];
  page: number;
  nextPage?: number;
  total?: number;
  totalPages?: number;
};

export function toAlertItem(raw: ApiAlert, category: AlertCategoryId, index: number): AlertItem {
  const widget = ALERT_WIDGETS[category];
  const idField = ('idField' in widget ? widget.idField : undefined) ?? '_internalID';
  const id = raw[idField] ?? raw._internalID ?? `${category}-${index}`;
  const roomBed = [raw.room, raw.bed].filter(Boolean).join('-');
  return {
    id: String(id),
    detailId: detailIdFor(raw, category),
    category,
    patientName: raw.patName?.trim() || 'Unknown patient',
    drugName: raw.drugLabelName?.trim() || undefined,
    facilityName: raw.facName ?? raw.facID ?? undefined,
    rxNo: raw.rxNo ?? undefined,
    roomBed: roomBed || undefined,
    price: raw.ttlPrice ?? undefined,
    sig: raw.sig ?? undefined,
    createdOn: raw.alertCreatedOn ?? raw.dispenseDt ?? undefined,
    // readByFaci stays null until the facility opens the alert
    isUnread: raw.readByFaci == null || raw.readByFaci === false,
    raw,
  };
}

function detailIdFor(raw: ApiAlert, category: AlertCategoryId) {
  const widget = ALERT_WIDGETS[category];
  const value = 'idField' in widget && widget.idField ? raw[widget.idField] : raw.rxNo;
  return value == null || value === '' ? undefined : String(value);
}

export function toAlertPage(
  res: AlertListResponse,
  category: AlertCategoryId,
  page: number,
): AlertPage {
  const listKey = ALERT_WIDGETS[category].listKey;
  const fromListKey = res[listKey];
  const rows: unknown[] = res.results ?? (Array.isArray(fromListKey) ? fromListKey : []);
  const items = rows
    .map((row) => apiAlertSchema.safeParse(row))
    .flatMap((parsed, index) =>
      parsed.success ? [toAlertItem(parsed.data, category, index)] : [],
    );
  return {
    items,
    page: res.page ?? page,
    nextPage: res.nextPage ?? undefined,
    total: res.count ?? undefined,
    totalPages: res.totalPages ?? undefined,
  };
}

export function nextPageParam(pages: AlertPage[]): number | undefined {
  const last = pages[pages.length - 1];
  if (!last || last.items.length === 0) return undefined;
  if (last.totalPages != null && last.page >= last.totalPages) return undefined;
  return last.nextPage;
}

// The detail body isn't confirmed yet: accept the record itself, an array, or a wrapper object
function pickRecord(data: unknown, listKey: string): unknown {
  if (Array.isArray(data)) return data[0];
  if (!data || typeof data !== 'object') return undefined;
  const obj = data as Record<string, unknown>;
  for (const key of ['result', 'results', 'data', listKey]) {
    const value = obj[key];
    if (Array.isArray(value)) return value[0];
    if (value && typeof value === 'object') return value;
  }
  return obj;
}

export function toAlertDetail(data: unknown, category: AlertCategoryId, id: string): AlertItem {
  const parsed = apiAlertSchema.safeParse(pickRecord(data, ALERT_WIDGETS[category].listKey));
  if (!parsed.success) throw new Error('Unexpected alert detail response');
  return { ...toAlertItem(parsed.data, category, 0), id };
}

// fields the detail screen already shows in their own rows or in the header
const SUMMARY_FIELDS = new Set([
  'patName',
  'drugLabelName',
  'facName',
  'facID',
  'rxNo',
  'room',
  'bed',
  'ttlPrice',
  'sig',
  'alertCreatedOn',
  'readByFaci',
]);

export type DetailField = { key: string; label: string; value: string };

/** Lowercase, letters and digits only, so 'Nursing Station', 'nursing_station' and 'nursingStation' match. */
export const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Fields pulled out of the generic list and shown in a fixed place on the detail screen.
 * `keys` are the API names we accept for each (first non-empty one wins).
 */
const PINNED = {
  alertUpdate: {
    label: 'Alert update',
    keys: ['alertUpdate', 'alertUpdated', 'alertUpdatedOn', 'alertUpdateDt'],
  },
  nursingStation: {
    label: 'Nursing station',
    keys: ['nsID'],
  },
  sig: { label: 'Directions', keys: ['sig'] },
} as const;

export type PinnedFieldId = keyof typeof PINNED;

const PINNED_KEYS = new Set(Object.values(PINNED).flatMap((field) => field.keys.map(normalizeKey)));

function fieldValue(value: unknown) {
  if (value == null || typeof value === 'object') return undefined;
  return String(value).trim() || undefined;
}

export function pinnedField(raw: ApiAlert, id: PinnedFieldId): DetailField | undefined {
  const { label, keys } = PINNED[id];
  const wanted = new Set<string>(keys.map(normalizeKey));
  for (const [key, value] of Object.entries(raw)) {
    const text = wanted.has(normalizeKey(key)) ? fieldValue(value) : undefined;
    if (text) return { key, label, value: text };
  }
  return undefined;
}

export function extraFields(raw: ApiAlert): DetailField[] {
  return Object.entries(raw).flatMap(([key, value]) => {
    if (key.startsWith('_') || SUMMARY_FIELDS.has(key) || PINNED_KEYS.has(normalizeKey(key))) {
      return [];
    }
    const text = fieldValue(value);
    return text ? [{ key, label: labelFor(key), value: text }] : [];
  });
}

export type AlertComment = { id: string; text: string; reason?: string; loggedAt?: string };

const commentIssueSchema = z.looseObject({
  reason: z.string().nullish(),
  comment: z.string().nullish(),
  qerGuid: z.string().nullish(),
  loggedAt: z.string().nullish(),
});

const batchCommentSchema = z.looseObject({
  _internalID: z.number().nullish(),
  /** JSON string: [{ reason, comment, qerGuid, loggedAt }] */
  issues: z.string().nullish(),
  comment: z.string().nullish(),
  qerDescription: z.string().nullish(),
  /** nonCoveredCommentList spells it this way */
  qetDdescription: z.string().nullish(),
  loggedDateTime: z.string().nullish(),
  qerGUID: z.string().nullish(),
});

function parseIssues(issues?: string | null) {
  if (!issues) return [];
  try {
    const parsed = z.array(commentIssueSchema).safeParse(JSON.parse(issues));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

/**
 * Comments from the alert's `...CommentList` (openBatchCommentList, nonCoveredCommentList, ...):
 * each entry's own comment plus those in its `issues` JSON string.
 */
export function alertComments(raw: ApiAlert): AlertComment[] {
  const list = Object.entries(raw).flatMap(([key, value]) =>
    /commentlist$/i.test(key) && Array.isArray(value) ? value : [],
  );
  return list.flatMap((row, rowIndex) => {
    const parsed = batchCommentSchema.safeParse(row);
    if (!parsed.success) return [];
    const entry = parsed.data;
    const base = entry._internalID ?? rowIndex;
    const items = [
      {
        comment: entry.comment,
        reason: entry.qerDescription ?? entry.qetDdescription,
        loggedAt: entry.loggedDateTime,
        qerGuid: entry.qerGUID,
      },
      ...parseIssues(entry.issues),
    ];
    return items.flatMap((item, i) => {
      const text = item.comment?.replace(/\r\n?/g, '\n').trim();
      if (!text) return [];
      return [
        {
          id: item.qerGuid ?? `${base}-${i}`,
          text,
          reason: item.reason?.trim() || undefined,
          loggedAt: item.loggedAt ?? undefined,
        },
      ];
    });
  });
}

// a field of an unexpected type is dropped, never the whole med
const admissionMedSchema = z.looseObject({
  _internalID: z.number().nullish().catch(undefined),
  drugLabelName: z.string().nullish().catch(undefined),
  rxNo: z.number().nullish().catch(undefined),
  dispenseDt: z.string().nullish().catch(undefined),
  daysSupply: z.number().nullish().catch(undefined),
  ttlPrice: z.number().nullish().catch(undefined),
  /** 'Y' | 'N' */
  isHouseStock: z.unknown().optional(),
  /** the web's "Med available in Ebox or Cubex" */
  oss: z.unknown().optional(),
});

export type AdmissionMed = {
  id: string;
  drugName: string;
  rxNo?: number;
  dispensedOn?: string;
  daysSupply?: number;
  price?: number;
  isHouseStock?: boolean;
  isInEboxOrCubex?: boolean;
};

function toFlag(value: unknown): boolean | undefined {
  if (value === true || value === 'Y') return true;
  if (value === false || value === 'N') return false;
  return undefined;
}

/** Meds from an admission alert's `admissionMedsDetailsList`; empty for other alerts. */
export function admissionMeds(raw: ApiAlert): AdmissionMed[] {
  const list = raw.admissionMedsDetailsList;
  if (!Array.isArray(list)) return [];
  return list.flatMap((row, index) => {
    const parsed = admissionMedSchema.safeParse(row);
    if (!parsed.success) return [];
    const med = parsed.data;
    return [
      {
        id: String(med._internalID ?? `med-${index}`),
        drugName: med.drugLabelName?.trim() || 'Unknown medication',
        rxNo: med.rxNo ?? undefined,
        dispensedOn: med.dispenseDt ?? undefined,
        daysSupply: med.daysSupply ?? undefined,
        price: med.ttlPrice ?? undefined,
        isHouseStock: toFlag(med.isHouseStock),
        isInEboxOrCubex: toFlag(med.oss),
      },
    ];
  });
}

function labelFor(key: string) {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
