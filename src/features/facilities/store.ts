import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

export type FacilityFilter = {
  /** facIDs; empty = no filter (all facilities) */
  selectedIds: string[];
  /** Web app's "Show All Facilities" switch (on by default) */
  showAll: boolean;
};

const DEFAULT_FILTER: FacilityFilter = { selectedIds: [], showAll: true };

// SecureStore values should stay under ~2 KB, and a big selection can exceed that,
// so the JSON is split across numbered keys.
const KEY = 'facilityFilter';
const CHUNK_SIZE = 1800;

async function readChunks(): Promise<string | null> {
  const count = Number(await SecureStore.getItemAsync(`${KEY}.count`));
  if (!count) return null;
  const parts = await Promise.all(
    Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${KEY}.${i}`)),
  );
  return parts.some((p) => p === null) ? null : parts.join('');
}

async function clearChunks() {
  const count = Number(await SecureStore.getItemAsync(`${KEY}.count`)) || 0;
  await Promise.all(
    Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(`${KEY}.${i}`)),
  );
  await SecureStore.deleteItemAsync(`${KEY}.count`);
}

async function writeChunks(value: string) {
  await clearChunks();
  const count = Math.max(1, Math.ceil(value.length / CHUNK_SIZE));
  for (let i = 0; i < count; i++) {
    await SecureStore.setItemAsync(
      `${KEY}.${i}`,
      value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
    );
  }
  await SecureStore.setItemAsync(`${KEY}.count`, String(count));
}

type FacilityFilterState = FacilityFilter & {
  isLoaded: boolean;
  load: () => Promise<void>;
  apply: (next: FacilityFilter) => Promise<void>;
  /** Called on sign-out so the next user starts unfiltered. */
  reset: () => Promise<void>;
};

/** The applied facility filter. The filter screen edits a draft and calls `apply`. */
export const useFacilityFilter = create<FacilityFilterState>((set) => ({
  ...DEFAULT_FILTER,
  isLoaded: false,

  async load() {
    try {
      const raw = await readChunks();
      const saved = raw ? (JSON.parse(raw) as Partial<FacilityFilter>) : {};
      set({
        selectedIds: Array.isArray(saved.selectedIds) ? saved.selectedIds.map(String) : [],
        showAll: typeof saved.showAll === 'boolean' ? saved.showAll : DEFAULT_FILTER.showAll,
        isLoaded: true,
      });
    } catch {
      set({ ...DEFAULT_FILTER, isLoaded: true });
    }
  },

  async apply(next) {
    set(next);
    try {
      await writeChunks(JSON.stringify(next));
    } catch (error) {
      if (__DEV__) console.warn('Could not save facility filter', error);
    }
  },

  async reset() {
    set(DEFAULT_FILTER);
    await clearChunks().catch(() => undefined);
  },
}));

/**
 * Query params the web app sends with alert calls. Use with
 * `paramsSerializer: { indexes: null }` so ids go out as facilityIds=1&facilityIds=2.
 */
export function facilityQueryParams({ selectedIds, showAll }: FacilityFilter) {
  return {
    showAll,
    ...(selectedIds.length > 0 ? { facilityIds: selectedIds } : {}),
  };
}

/** Stable query-key part so React Query refetches when the filter changes. */
export function facilityFilterKey({ selectedIds, showAll }: FacilityFilter) {
  return { showAll, facilityIds: [...selectedIds].sort().join(',') };
}
