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
  /** First facility and role: /edituserinfo, /adminpwdreset and /deleteuser send it */
  firstFacility?: { facId: string; role?: string };
  /** Role at each facility (entityTypeAndRole); decides which row actions the web offers */
  facilityRoles: { facId: string; role?: string }[];
  /** Web: Reset Password is greyed out unless the requestor is an admin for this user */
  requestorIsAdmin?: boolean;
  /** Dashboard widget settings, e.g. { widget_highCost_Show: 'true', allowToSetSettings: 'false' } */
  settings?: Record<string, string>;
};

/** userSettings comes as [{ settingName, value }] (or already as an object). */
function settingsOf(value: unknown): Record<string, string> | undefined {
  if (Array.isArray(value)) {
    const entries = value.flatMap((v) => {
      if (!v || typeof v !== 'object') return [];
      const name = pick(v as Row, ['settingName', 'name']);
      return name ? [[name, pick(v as Row, ['value']) ?? ''] as const] : [];
    });
    return Object.fromEntries(entries);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, String(v)]));
  }
  return undefined;
}

export type FacilityUserPage = { users: FacilityUser[]; total?: number };

export function parseFacilityUsers(data: unknown): FacilityUserPage {
  const users = rowsOf(data, ['items', 'users'])
    .flatMap((row) => {
      const email = pick(row, ['email']);
      if (!email || pick(row, ['isDeleted']) === 'true') return [];
      const facilityRoles = rowsOf(pickRaw(row, ['entityTypeAndRole']), []).flatMap((r) => {
        const facId = pick(r, ['facid', 'facID', 'entityID']);
        return facId ? [{ facId, role: pick(r, ['userRole', 'role']) }] : [];
      });
      const count = Number(pick(row, ['numberFacilities']));
      return [
        {
          id: pick(row, ['userId', 'id']) ?? email,
          name: pick(row, ['displayName', 'name']) ?? email,
          email,
          phone: pick(row, ['phone']),
          title: pick(row, ['title', 'userTitle']),
          facilityCount: Number.isFinite(count) ? count : facilityRoles.length || undefined,
          firstFacility: facilityRoles[0],
          facilityRoles,
          requestorIsAdmin:
            pick(row, ['requestorIsAdmin']) == null
              ? undefined
              : pick(row, ['requestorIsAdmin']) === 'true',
          settings: settingsOf(pickRaw(row, ['userSettings'])),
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

export type ManagedFacility = {
  id: string;
  name: string;
  canManage: boolean;
  /** The signed-in user's capabilities here, e.g. canEditUserStaff, canSetSettingsForUsers */
  permissions?: Record<string, boolean>;
};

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
      const raw = pickRaw(row, ['permissions', 'userPermissions']);
      const permissions =
        raw && typeof raw === 'object' && !Array.isArray(raw)
          ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v === true]))
          : undefined;
      return [{ id, name: pick(row, ['facName', 'name']) ?? id, canManage, permissions }];
    })
    .sort((a, b) => byText(a.name, b.name));
}

// ---------- Row actions (web: the "…" menu on Facility Users) ----------

/** Permission names per role, as the web checks them: can<Action>User<Role>. */
const ROLE_PERMISSIONS: Record<string, string> = {
  customerservice: 'CustomerService',
  facilityadmin: 'FacilityAdmin',
  manager: 'Manager',
  staff: 'Staff',
  sysadmin: 'SysAdmin',
  user: 'User',
  viewonly: 'ViewOnly',
  pharmacist: 'Pharmacist',
};

export type UserActions = {
  /** Update User (edit details and facilities) rather than View Facilities */
  canUpdate: boolean;
  canResetPassword: boolean;
  /** Shown but greyed out on the web when the requestor isn't this user's admin */
  resetPasswordDisabled: boolean;
  canEditSettings: boolean;
  canDelete: boolean;
};

/**
 * Same checks as the web's row menu, using the signed-in user's permissions at the facilities
 * they share with `user`. Backends that send no permissions fall back to `canManage`.
 * Nobody acts on their own account.
 */
export function userActionsFor(
  user: Pick<FacilityUser, 'facilityRoles' | 'requestorIsAdmin'>,
  mine: ManagedFacility[],
  isSelf: boolean,
): UserActions {
  const none: UserActions = {
    canUpdate: false,
    canResetPassword: false,
    resetPasswordDisabled: false,
    canEditSettings: false,
    canDelete: false,
  };
  if (isSelf) return none;
  const theirs = new Set(user.facilityRoles.map((r) => r.facId));
  const shared = mine.filter((f) => theirs.has(f.id));
  if (shared.length === 0) return none;

  const withPermissions = shared.filter((f) => f.permissions);
  if (withPermissions.length === 0) {
    const can = shared.some((f) => f.canManage);
    return {
      canUpdate: can,
      canResetPassword: can,
      resetPasswordDisabled: user.requestorIsAdmin === false,
      canEditSettings: can,
      canDelete: can,
    };
  }

  const roleNames = [...new Set(user.facilityRoles.map((r) => r.role?.toLowerCase() ?? ''))]
    .map((r) => ROLE_PERMISSIONS[r])
    .filter(Boolean);
  const granted = (name: string) => withPermissions.some((f) => f.permissions?.[name] === true);
  const forRoles = (action: 'Edit' | 'Delete') =>
    roleNames.some((role) => granted(`can${action}User${role}`));

  const canEdit = forRoles('Edit');
  return {
    canUpdate: granted('canAddFacilityToUser'),
    canResetPassword: canEdit,
    resetPasswordDisabled: user.requestorIsAdmin !== true,
    // The web checks the first shared facility only
    canEditSettings: withPermissions[0].permissions?.canSetSettingsForUsers === true,
    canDelete: forRoles('Delete'),
  };
}
