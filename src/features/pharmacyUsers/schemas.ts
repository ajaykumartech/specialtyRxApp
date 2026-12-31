import { byText, pick, pickRaw, rowsOf, type Row } from '@/api/loose';
import { texts } from '@/features/shared/userAdmin';

// Shapes follow the web dashboard's Pharmacy Users page (qa.specialty365.com/pharmacy-users).

/** Pharmacy users must have a company address (web: "Only srxltc.com email addresses are allowed."). */
export const PHARMACY_EMAIL_DOMAIN = 'srxltc.com';
export const isPharmacyEmail = (email: string) =>
  email.trim().toLowerCase().endsWith(`@${PHARMACY_EMAIL_DOMAIN}`);

// ---------- GET /getpharmacyusers ----------

export type PharmacyRole = { pharmId: string; role?: string };

export type PharmacyUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  pharmacyCount: number;
  /** Role at each pharmacy; the first is sent with /edituserinfo as entityId + UserRole */
  pharmRoles: PharmacyRole[];
};

export function parsePharmacyUsers(data: unknown): PharmacyUser[] {
  return rowsOf(data, ['users'])
    .flatMap((row) => {
      const email = pick(row, ['email']);
      if (!email || pick(row, ['isDeleted']) === 'true') return [];
      const pharmRoles = rowsOf(pickRaw(row, ['pharmRole']), []).flatMap((r) => {
        const pharmId = pick(r, ['pharid', 'pharmID', 'pharmacyId']);
        return pharmId ? [{ pharmId, role: pick(r, ['role', 'userRole']) }] : [];
      });
      const count = Number(pick(row, ['numberPharmacies']));
      return [
        {
          id: pick(row, ['userId', 'id']) ?? email,
          name: pick(row, ['displayName', 'name']) ?? email,
          email,
          phone: pick(row, ['phone']),
          title: pick(row, ['title', 'userTitle']),
          pharmacyCount: Number.isFinite(count) ? count : pharmRoles.length,
          pharmRoles,
        },
      ];
    })
    .sort((a, b) => byText(a.name, b.name));
}

// ---------- GET /userpharmacies?email ----------

export type UserPharmacy = {
  id: string;
  name: string;
  roles: string[];
  roleTemplateId?: string;
};

export function parseUserPharmacies(data: unknown): UserPharmacy[] {
  return rowsOf(data, ['pharmacies'])
    .flatMap((row) => {
      const id = pick(row, ['pharmacyId', 'pharmID', 'pharmId']);
      if (!id) return [];
      const template = pickRaw(row, ['roleTemplate']);
      const roles = texts(pickRaw(row, ['userRoles']));
      const single = pick(row, ['userRole', 'role']);
      return [
        {
          id,
          name: pick(row, ['pharmName', 'pharmacyName', 'name']) ?? id,
          roles: roles.length ? roles : single ? [single] : [],
          roleTemplateId:
            template && typeof template === 'object'
              ? pick(template as Row, ['roleTemplateId', 'id'])
              : undefined,
        },
      ];
    })
    .sort((a, b) => byText(a.id, b.id));
}

// ---------- GET /pharmacies: the pharmacies the signed-in user can assign ----------

export type PharmacyOption = { id: string; name: string };

export function parsePharmacyOptions(data: unknown): PharmacyOption[] {
  return rowsOf(data, ['pharmacies'])
    .flatMap((row) => {
      const id = pick(row, ['pharmID', 'pharmacyId']);
      return id ? [{ id, name: pick(row, ['pharmName', 'name']) ?? id }] : [];
    })
    .sort((a, b) => byText(a.id, b.id));
}

export type { RoleTemplate } from '@/features/shared/userAdmin';
