import { z } from 'zod';

import { ALERT_WIDGETS, type AlertCategoryId } from '@/api/endpoints';

/**
 * One alert row as the API sends it. Fields differ between alert types, so everything is
 * optional and unknown fields are kept (looseObject) for the detail screen.
 */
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

/**
 * Raw list response. The array is in `results`, or in the widget's own `listKey`.
 * Paging fields are not confirmed yet, so every common name is accepted.
 */
export const alertListResponseSchema = z.looseObject({
  results: z.array(apiAlertSchema).nullish(),
  totalCount: z.number().nullish(),
  totalRecords: z.number().nullish(),
  total: z.number().nullish(),
  totalPages: z.number().nullish(),
  pageCount: z.number().nullish(),
});

export type ApiAlert = z.infer<typeof apiAlertSchema>;
export type AlertListResponse = z.infer<typeof alertListResponseSchema>;

/** The app's own alert row. */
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
  /** The full API row, for the detail screen. */
  raw: ApiAlert;
};

export type AlertPage = {
  items: AlertItem[];
  page: number;
  /** Total alerts across all pages, when the API reports it. */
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
    // readByFaci stays null until someone at the facility opens the alert.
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
    page,
    total: res.totalCount ?? res.totalRecords ?? res.total ?? undefined,
    totalPages: res.totalPages ?? res.pageCount ?? undefined,
  };
}

/**
 * Next page number, or undefined when there is nothing more to load.
 * Uses totalPages / total when the API sends them; otherwise keeps going until a page
 * comes back empty. Also stops if the API ignores `page` and repeats the same rows.
 */
export function nextPageParam(pages: AlertPage[]): number | undefined {
  const last = pages[pages.length - 1];
  if (!last || last.items.length === 0) return undefined;
  if (last.totalPages != null) return last.page < last.totalPages ? last.page + 1 : undefined;
  if (last.total != null) {
    const loaded = pages.reduce((n, p) => n + p.items.length, 0);
    return loaded < last.total ? last.page + 1 : undefined;
  }
  const previous = pages[pages.length - 2];
  if (previous && previous.items[0]?.id === last.items[0]?.id) return undefined;
  return last.page + 1;
}
