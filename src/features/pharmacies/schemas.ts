import { env } from '@/config/env';
import { normalizeKey } from '@/features/alerts/schemas';

/**
 * The pharmacy admin responses aren't documented, so each field is read from the first of
 * several likely API names (case, spaces and underscores ignored). Rows without an id are skipped.
 */
type Row = Record<string, unknown>;

function pick(row: Row, keys: string[]): string | undefined {
  for (const want of keys.map(normalizeKey)) {
    for (const [key, value] of Object.entries(row)) {
      if (normalizeKey(key) !== want) continue;
      const text = Array.isArray(value)
        ? value.filter((v) => v != null && typeof v !== 'object').join(', ')
        : value != null && typeof value !== 'object'
          ? String(value)
          : '';
      if (text.trim()) return text.trim();
    }
  }
  return undefined;
}

/** The array itself, or the first array found under one of `keys` (e.g. { pharmacies: [...] }). */
function rowsOf(data: unknown, keys: string[]): Row[] {
  if (Array.isArray(data)) return data.filter((r): r is Row => !!r && typeof r === 'object');
  if (!data || typeof data !== 'object') return [];
  const obj = data as Row;
  for (const key of [...keys, 'results', 'data']) {
    if (Array.isArray(obj[key])) return rowsOf(obj[key], []);
  }
  return [];
}

const byText = (a: string, b: string) => a.toLowerCase().localeCompare(b.toLowerCase());

// ---------- pharmacies ----------

export type Pharmacy = {
  /** pharmID, e.g. "ALRX" */
  id: string;
  name?: string;
  /** From the pharmacy row when the API sends it, else counted from /facilities */
  facilityCount?: number;
};

const PHARMACY_ID = ['pharmID', 'pharmId', 'pharmacyID', 'id'];

export function parsePharmacies(data: unknown): Pharmacy[] {
  return rowsOf(data, ['pharmacies', 'pharmacyList'])
    .flatMap((row) => {
      const id = pick(row, PHARMACY_ID);
      if (!id) return [];
      const name = pick(row, ['pharmName', 'pharmacyName', 'phName', 'name']);
      const facilities = Object.entries(row).find(([k]) => normalizeKey(k) === 'facilities')?.[1];
      const count = Array.isArray(facilities)
        ? facilities.length
        : Number(pick(row, ['numFacilities', 'numOfFacilities', 'facilityCount', 'facCount']));
      return [
        {
          id,
          name: name && name !== id ? name : undefined,
          facilityCount: Number.isFinite(count) ? count : undefined,
        },
      ];
    })
    .sort((a, b) => byText(a.id, b.id));
}

// ---------- facilities of a pharmacy (from GET /facilities, which carries pharmID) ----------

export type PharmacyFacility = {
  id: string;
  pharmId?: string;
  /** e.g. "AL - ADAMS NURSING HOME" */
  name: string;
  role?: string;
};

export function parsePharmacyFacilities(data: unknown): PharmacyFacility[] {
  return rowsOf(data, ['facilities'])
    .flatMap((row) => {
      const id = pick(row, ['facID', 'facilityID', 'id']);
      if (!id) return [];
      return [
        {
          id,
          pharmId: pick(row, PHARMACY_ID.slice(0, 3)),
          name: pick(row, ['facName', 'facilityName', 'name']) ?? id,
          role: pick(row, ['role', 'roleName', 'roleLabel', 'userRole']),
        },
      ];
    })
    .sort((a, b) => byText(a.name, b.name));
}

// ---------- users of a pharmacy ----------

export type PharmacyUser = { id: string; name: string; email?: string; role?: string };

/**
 * GET /getpharmacyusers returns every user with their role per pharmacy:
 * { users: [{ userId, email, displayName, pharmRole: [{ pharid, role }] }] }.
 * Only users with a role at `pharmId` are kept (as the web app shows), with that role.
 */
export function parsePharmacyUsers(data: unknown, pharmId: string): PharmacyUser[] {
  const wanted = pharmId.trim().toLowerCase();
  return rowsOf(data, ['users', 'pharmacyUsers'])
    .flatMap((row, index) => {
      const roles = Object.entries(row).find(([k]) => normalizeKey(k) === 'pharmrole')?.[1];
      let role: string | undefined;
      if (Array.isArray(roles)) {
        const entry = roles.find(
          (r): r is Row =>
            !!r &&
            typeof r === 'object' &&
            pick(r as Row, ['pharid', 'pharmID'])?.toLowerCase() === wanted,
        );
        // no role at this pharmacy: not one of its users
        if (!entry) return [];
        role = pick(entry, ['role', 'roleName']);
      } else {
        role = pick(row, ['role', 'roleName', 'userRole']);
      }
      const email = pick(row, ['email', 'userEmail']);
      const fullName = [pick(row, ['firstName']), pick(row, ['lastName'])]
        .filter(Boolean)
        .join(' ');
      const name = pick(row, ['displayName', 'name', 'fullName', 'userName']) || fullName || email;
      if (!name || pick(row, ['isDeleted']) === 'true') return [];
      return [
        { id: pick(row, ['userId', 'id']) ?? email ?? `${name}-${index}`, name, email, role },
      ];
    })
    .sort((a, b) => byText(a.name, b.name));
}

// ---------- secure forms of a pharmacy (GET /secureformconfigs/:pharmId) ----------

export type SecureForm = {
  id: string;
  name: string;
  /** The form's id on the secure forms site, e.g. "8e10be42" */
  formKey?: string;
  /** The config as the API sent it, logged in dev when no form id is found */
  raw: Row;
};

// Secure form ids are hex, e.g. "8e10be42" (or a full GUID)
const FORM_ID_SHAPE = /^[0-9a-f]{8}(-?[0-9a-f]{4}){0,3}(-?[0-9a-f]{12})?$/i;

/**
 * The form's id for its link: a known form-id field, else a value shaped like one,
 * else the config's own id (the response has no separate link).
 */
function formKeyOf(row: Row) {
  const named = pick(row, FORM_KEY);
  if (named) return named;
  for (const [key, value] of Object.entries(row)) {
    if (key.startsWith('_') || typeof value !== 'string') continue;
    if (FORM_ID_SHAPE.test(value.trim())) return value.trim();
  }
  return pick(row, ['id', 'configId', 'secureFormConfigID', '_internalID']);
}

/** Field holding the form's id on the secure forms site (the response has no link). */
const FORM_KEY = [
  'secureFormId',
  'secureFormID',
  'secureFormKey',
  'secureFormGuid',
  'formId',
  'formID',
  'formKey',
  'formGuid',
  'formCode',
  'formHash',
  'formUuid',
];

export function parseSecureForms(data: unknown): SecureForm[] {
  return rowsOf(data, ['forms', 'secureFormConfigs', 'configs']).flatMap((row, index) => {
    const name = pick(row, ['formName', 'name', 'title', 'formTitle', 'displayName', 'label']);
    if (!name) return [];
    const formKey = formKeyOf(row);
    return [
      {
        id:
          pick(row, ['secureFormConfigID', '_internalID', 'id', 'configId']) ??
          formKey ??
          `${name}-${index}`,
        name,
        formKey,
        raw: row,
      },
    ];
  });
}

/**
 * The page the web app opens for a form, pre-filled with the facility, e.g.
 * https://secure-forms.mediprocity.com/forms/8e10be42?fill_from_url=true&facility_name=AL%20-%20ADAMS%20NURSING%20HOME
 */
export function secureFormLink(form: SecureForm, facilityName: string) {
  const base = env.secureFormsUrl.replace(/\/+$/, '');
  const path = form.formKey ? `/forms/${encodeURIComponent(form.formKey)}` : '/forms';
  return `${base}${path}?fill_from_url=true&facility_name=${encodeURIComponent(facilityName)}`;
}
