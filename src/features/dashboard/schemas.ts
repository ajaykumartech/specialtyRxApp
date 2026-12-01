import { z } from 'zod';

import { ALERT_WIDGETS } from '@/api/endpoints';

export const deliveryStepSchema = z.enum(['packed', 'picked_up', 'out_for_delivery', 'delivered']);

export const alertCategorySchema = z.object({
  id: z.string(),
  label: z.string(),
  count: z.number().int().nonnegative(),
  newCount: z.number().int().nonnegative().default(0),
  hasUnread: z.boolean(),
});

export const dashboardSummarySchema = z.object({
  scopeLabel: z.string(),
  openAlerts: z.number().int().nonnegative(),
  asOf: z.string().optional(),
  stats: z.object({
    newToday: z.number().int().nonnegative(),
    // not in the API yet
    pending: z.number().int().nonnegative().optional(),
    urgent: z.number().int().nonnegative().optional(),
  }),
  // not in /alerts/summary
  delivery: z
    .object({
      toteId: z.string(),
      currentStep: deliveryStepSchema,
    })
    .optional(),
  alertCategories: z.array(alertCategorySchema),
});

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
    alertCategories: Object.entries(ALERT_WIDGETS)
      .filter(([, widget]) => widget.countKey in res.totals)
      .map(([id, widget]) => ({
        id,
        label: widget.label,
        count: res.totals[widget.countKey] ?? 0,
        newCount: res.createdLast24Hours[widget.countKey] ?? 0,
        hasUnread: (res.createdLast24Hours[widget.countKey] ?? 0) > 0,
      })),
  };
}

// Filters tiles to the user's visible widgets and recalculates totals.
export function forVisibleCategories(
  summary: DashboardSummary,
  visible: readonly string[],
): DashboardSummary {
  const byId = new Map(summary.alertCategories.map((c) => [c.id, c]));
  const alertCategories = visible.flatMap((id) => {
    const category = byId.get(id);
    return category ? [category] : [];
  });
  return {
    ...summary,
    alertCategories,
    openAlerts: alertCategories.reduce((n, c) => n + c.count, 0),
    stats: { ...summary.stats, newToday: alertCategories.reduce((n, c) => n + c.newCount, 0) },
  };
}

export type DeliveryStep = z.infer<typeof deliveryStepSchema>;
export type AlertCategory = z.infer<typeof alertCategorySchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
