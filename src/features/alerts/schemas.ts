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
