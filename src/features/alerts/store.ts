import { create } from 'zustand';

import type { AlertCategoryId } from '@/api/endpoints';

type AlertListState = {
  /** Category shown on the Alerts tab; null until one is picked. */
  category: AlertCategoryId | null;
  /** Search carried over from the dashboard. */
  search: string;
  /** Goes up on every open from the dashboard, so the list starts fresh. */
  openCount: number;
  /** Call before navigating to /alerts from another tab. */
  open: (category: AlertCategoryId, search?: string) => void;
  setCategory: (category: AlertCategoryId) => void;
  /** Called on sign-out. */
  reset: () => void;
};

/**
 * Kept here instead of in route params: after a tab switch, expo-router 58.0.32 puts back the
 * params the screen was first opened with, so the list kept showing the first category.
 */
export const useAlertListStore = create<AlertListState>((set) => ({
  category: null,
  search: '',
  openCount: 0,
  open: (category, search = '') => set((s) => ({ category, search, openCount: s.openCount + 1 })),
  setCategory: (category) => set({ category }),
  reset: () => set({ category: null, search: '' }),
}));
