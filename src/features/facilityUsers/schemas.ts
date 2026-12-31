import { byText, pick, pickRaw, rowsOf, type Row } from '@/api/loose';
import { texts } from '@/features/shared/userAdmin';

export {
  isEmail,
  parseEntityRoles as parseFacilityRoles,
  parseRoleTemplates,
  parseUserLookup,
  type EntityRole as FacilityRole,
  type RoleTemplate,
  type UserLookup,
} from '@/features/shared/userAdmin';

// Shapes follow the web dashboard's Facility Users page (dev.specialty365.com/facility-users).

// ---------- GET /getusers ----------

export type FacilityUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  facilityCount?: number;
  /** First facility and role: /edituserinfo needs them as entityId and UserRole */
  firstFacility?: { facId: string; role?: string };
};

export type FacilityUserPage = { users: FacilityUser[]; total?: number };

export function parseFacilityUsers(data: unknown): FacilityUserPage {
  const users = rowsOf(data, ['items', 'users'])
    .flatMap((row) => {
      const email = pick(row, ['email']);
      if (!email || pick(row, ['isDeleted']) === 'true') return [];
      const roles = rowsOf(pickRaw(row, ['entityTypeAndRole']), []);
      const first = roles[0];
      const count = Number(pick(row, ['numberFacilities']));
      return [
        {
          id: pick(row, ['userId', 'id']) ?? email,
          name: pick(row, ['displayName', 'name']) ?? email,
          email,
          phone: pick(row, ['phone']),
          title: pick(row, ['title', 'userTitle']),
          facilityCount: Number.isFinite(count) ? count : roles.length || undefined,
          firstFacility: first
            ? {
                facId: pick(first, ['facid', 'facID']) ?? '',
                role: pick(first, ['userRole', 'role']),
              }
            : undefined,
        },
      ];
    })
    .sort((a, b) => byText(a.name, b.name));
  const total = Number(pick((data ?? {}) as Row, ['totalCount']));
  return { users, total: Number.isFinite(total) ? total : undefined };
}

// ---------- GET /userfacilities?email ----------

export type UserFacility = {
  id: string;
  name: string;
  /** Role names at this facility, e.g. ["facilityUser"] */
  roles: string[];
  roleTemplateId?: string;
  standardRoles: string[];
};

export function parseUserFacilities(data: unknown): UserFacility[] {
  return rowsOf(data, ['facilities'])
    .flatMap((row) => {
      const id = pick(row, ['facID', 'facId']);
      if (!id) return [];
      const template = pickRaw(row, ['roleTemplate']);
      const roles = texts(pickRaw(row, ['userRoles']));
      const single = pick(row, ['userRole', 'role']);
      return [
        {
          id,
          name: pick(row, ['facName', 'facilityName', 'name']) ?? id,
          roles: roles.length ? roles : single ? [single] : [],
          roleTemplateId:
            template && typeof template === 'object'
              ? pick(template as Row, ['roleTemplateId', 'id'])
              : undefined,
          standardRoles: texts(pickRaw(row, ['standardRoles'])),
        },
      ];
    })
    .sort((a, b) => byText(a.name, b.name));
}

// ---------- GET /facilities: the signed-in user's own access, which decides what they can edit ----------

export type ManagedFacility = { id: string; name: string; canManage: boolean };

/** Same rule as the web: pharmacy users and super admins, or facility users with facilityAdmin. */
export function parseManagedFacilities(data: unknown): ManagedFacility[] {
  return rowsOf(data, ['facilities'])
    .flatMap((row) => {
      const id = pick(row, ['facID']);
      if (!id) return [];
      const type = pick(row, ['userType'])?.toLowerCase();
      const roles = texts(pickRaw(row, ['userRoles'])).map((r) => r.toLowerCase());
      const canManage =
        type === 'pharmacyuser' ||
        type === 'superadmin' ||
        (type === 'facilityuser' && roles.includes('facilityadmin'));
      return [{ id, name: pick(row, ['facName', 'name']) ?? id, canManage }];
    })
    .sort((a, b) => byText(a.name, b.name));
}
