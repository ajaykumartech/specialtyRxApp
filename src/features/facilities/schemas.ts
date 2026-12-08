import { z } from 'zod';

const id = z.union([z.string(), z.number()]).transform(String);

const facilityRowSchema = z.object({
  facID: id,
  facName: z.string().nullish(),
  name: z.string().nullish(),
});

export const savedFilterSchema = z.object({
  id,
  name: z.string(),
  facilityIds: z.array(id).default([]),
});

export type Facility = {
  /** facID: the value sent as `facilityIds` */
  id: string;
  /** facID without its prefix, as the web app shows it (e.g. "ADNH") */
  code: string;
  /** Name without the state prefix (e.g. "ADAMS NURSING HOME") */
  name: string;
  /** State prefix of facName (e.g. "AL"), used for the section headers */
  state: string;
  /** Raw facName, used for sorting and search */
  fullName: string;
};

export type SavedFilter = z.infer<typeof savedFilterSchema>;

// facName looks like "AL - ADAMS NURSING HOME"; the part before the dash is the state.
function toFacility(raw: z.infer<typeof facilityRowSchema>): Facility {
  const fullName = (raw.facName ?? raw.name ?? raw.facID).trim();
  const dash = fullName.indexOf('-');
  const state = dash > 0 ? fullName.slice(0, dash).trim() : '';
  return {
    id: raw.facID,
    code: raw.facID.replace(/^[^-]*-/, '').trim() || raw.facID,
    name: dash > 0 ? fullName.slice(dash + 1).trim() : fullName,
    state: state || 'Other',
    fullName,
  };
}

// The API returns either an array or { facilities: [...] }. Bad rows are skipped, not fatal.
export function parseFacilities(data: unknown): Facility[] {
  const rows = Array.isArray(data)
    ? data
    : Array.isArray((data as { facilities?: unknown })?.facilities)
      ? (data as { facilities: unknown[] }).facilities
      : [];
  return rows
    .flatMap((row) => {
      const parsed = facilityRowSchema.safeParse(row);
      return parsed.success ? [toFacility(parsed.data)] : [];
    })
    .sort((a, b) => a.fullName.toLowerCase().localeCompare(b.fullName.toLowerCase()));
}

export function parseSavedFilters(data: unknown): SavedFilter[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((row) => {
    const parsed = savedFilterSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export function facilityLabel(facility: Facility) {
  return `${facility.code} - ${facility.name}`;
}
