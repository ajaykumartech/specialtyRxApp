import { pick, pickRaw, rowsOf, type Row } from '@/api/loose';

// Shared by Facility Users and Pharmacy Users (same web dashboard patterns).

export const texts = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.flatMap((v) => {
        const text =
          typeof v === 'string'
            ? v
            : v && typeof v === 'object'
              ? pick(v as Row, ['role', 'name'])
              : undefined;
        return text ? [text] : [];
      })
    : [];

// ---------- GET /roletemplates?entity=facility|pharmacy ----------

export type RoleTemplate = { id: string; name: string; roles: string[] };

export function parseRoleTemplates(data: unknown): RoleTemplate[] {
  return rowsOf(data, ['roleTemplates']).flatMap((row) => {
    const id = pick(row, ['roleTemplateId', 'id']);
    if (!id) return [];
    return [
      {
        id,
        name: pick(row, ['templateName', 'name']) ?? id,
        roles: texts(pickRaw(row, ['userRoles'])),
      },
    ];
  });
}

// ---------- GET /userlookup?email ----------

export type UserLookup =
  | { exists: false }
  | { exists: true; isDeleted: boolean; name?: string; phone?: string; title?: string };

export function parseUserLookup(data: unknown): UserLookup {
  const row = data && typeof data === 'object' ? (data as Row) : {};
  if (pick(row, ['exists']) !== 'true') return { exists: false };
  return {
    exists: true,
    isDeleted: pick(row, ['isDeleted']) === 'true',
    name: pick(row, ['displayName']),
    phone: pick(row, ['phone']),
    title: pick(row, ['title']),
  };
}

// ---------- GET /roles?entity=facility|pharmacy ----------

export type EntityRole = { name: string; label: string };

export function parseEntityRoles(data: unknown): EntityRole[] {
  return rowsOf(data, ['roles']).flatMap((row) => {
    const name = pick(row, ['name', 'roleName']);
    return name ? [{ name, label: pick(row, ['label', 'displayName']) ?? name }] : [];
  });
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
