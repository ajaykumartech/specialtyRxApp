import { z } from 'zod';

import { ALERT_WIDGETS } from '@/api/endpoints';

export const deliveryStepSchema = z.enum(['packed', 'picked_up', 'out_for_delivery', 'delivered']);

export const alertCategorySchema = z.object({
  id: z.string(),
  label: z.string(),
  count: z.number().int().nonnegative(),
  hasUnread: z.boolean(),
});

/** The app's own dashboard shape. The API response is converted to this. */
export const dashboardSummarySchema = z.object({
  scopeLabel: z.string(),
  openAlerts: z.number().int().nonnegative(),
  asOf: z.string().optional(),
  stats: z.object({
    newToday: z.number().int().nonnegative(),
    /** Not provided by the real API yet: the card hides missing values. */
    pending: z.number().int().nonnegative().optional(),
    urgent: z.number().int().nonnegative().optional(),
  }),
  /** Not provided by /alerts/summary: the card is hidden when missing. */
  delivery: z
    .object({
      toteId: z.string(),
      currentStep: deliveryStepSchema,
    })
    .optional(),
  alertCategories: z.array(alertCategorySchema),
});

/** Raw GET /alerts/summary response: alert counts keyed by ALERT_WIDGETS[x].countKey. */
export const summaryResponseSchema = z.object({
  asOf: z.string().optional(),
  totals: z.record(z.string(), z.number()),
  createdLast24Hours: z.record(z.string(), z.number()).default({}),
});

export type SummaryResponse = z.infer<typeof summaryResponseSchema>;

const sum = (counts: Record<string, number>) =>
  Object.values(counts).reduce((total, n) => total + n, 0);

export function toDashboardSummary(res: SummaryResponse): DashboardSummary {
  return {
    scopeLabel: 'All facilities',
    openAlerts: sum(res.totals),
    asOf: res.asOf,
    stats: { newToday: sum(res.createdLast24Hours) },
    // One tile per known alert type the API reports, in ALERT_WIDGETS order.
    alertCategories: Object.entries(ALERT_WIDGETS)
      .filter(([, widget]) => widget.countKey in res.totals)
      .map(([id, widget]) => ({
        id,
        label: widget.label,
        count: res.totals[widget.countKey] ?? 0,
        hasUnread: (res.createdLast24Hours[widget.countKey] ?? 0) > 0,
      })),
  };
}

export type DeliveryStep = z.infer<typeof deliveryStepSchema>;
export type AlertCategory = z.infer<typeof alertCategorySchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
