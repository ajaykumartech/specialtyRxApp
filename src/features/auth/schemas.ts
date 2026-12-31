import { z } from 'zod';

import { pick, type Row } from '@/api/loose';

export const userSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  phone: z.string().optional(),
  title: z.string().optional(),
  facilities: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  userType: z.string().optional(),
  // granted permission names, e.g. canViewHighCost
  permissions: z.array(z.string()).default([]),
  settings: z.record(z.string(), z.string()).default({}),
});

export const sessionSchema = z.object({
  accessToken: z.string(),
  // Not sent by the API today; FaceID re-uses the access token instead (see secureStorage).
  refreshToken: z.string().optional(),
  expiresAt: z.string().optional(),
  user: userSchema,
});

export const apiUserInfoSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  userTitle: z.string().optional(),
  userRole: z.array(z.string()).default([]),
  userType: z.string().optional(),
  userSettings: z.record(z.string(), z.unknown()).nullish(),
});

export const apiRoleSchema = z.object({
  name: z.string().optional(),
  permissions: z.record(z.string(), z.unknown()).nullish(),
});

export const loginResponseSchema = z.object({
  token: z.string(),
  expiration: z.string(),
  refreshToken: z.string().optional(),
  userInfo: apiUserInfoSchema,
  roles: z.array(apiRoleSchema).default([]),
  /** The user's facilities/pharmacies and role at each (also on /tokeninfo) */
  entitiesAndRoles: z.unknown().optional(),
});

/** /loginWithToken: the web app only reads `token`; the rest may or may not be present. */
export const tokenExchangeResponseSchema = z.looseObject({
  token: z.string(),
  expiration: z.string().nullish(),
});

export const tokenInfoResponseSchema = z.object({
  userInfo: apiUserInfoSchema,
  roles: z.array(apiRoleSchema).default([]),
  entitiesAndRoles: z.unknown().optional(),
});

export type ApiUserInfo = z.infer<typeof apiUserInfoSchema>;
export type ApiRole = z.infer<typeof apiRoleSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export function grantedPermissions(roles: readonly ApiRole[]) {
  const granted = new Set<string>();
  for (const role of roles) {
    for (const [name, value] of Object.entries(role.permissions ?? {})) {
      if (value === true) granted.add(name);
    }
  }
  return [...granted].sort();
}

function toSettings(settings: ApiUserInfo['userSettings']) {
  return Object.fromEntries(
    Object.entries(settings ?? {})
      .filter(([, v]) => v !== null && v !== undefined)
      .map(([k, v]) => [k, String(v)]),
  );
}

/**
 * Facility ids from entitiesAndRoles (e.g. [{ entityType: 'facility', entityID: 'ADNH', role }]).
 * Entries for pharmacies are skipped. Field names are read loosely.
 */
export function facilityIdsOf(entitiesAndRoles: unknown): string[] {
  if (!Array.isArray(entitiesAndRoles)) return [];
  const ids = entitiesAndRoles.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const row = entry as Row;
    const type = pick(row, ['entityType', 'type'])?.toLowerCase();
    if (type && !type.includes('facil')) return [];
    const id = pick(row, [
      'facid',
      'facID',
      'facilityID',
      ...(type ? ['entityID', 'entityId'] : []),
    ]);
    return id ? [id] : [];
  });
  return [...new Set(ids)];
}

export function toUser(
  u: ApiUserInfo,
  roles: readonly ApiRole[] = [],
  entitiesAndRoles?: unknown,
): User {
  return {
    id: u.userId,
    fullName: u.displayName,
    email: u.email,
    phone: u.phone || undefined,
    title: u.userTitle || undefined,
    facilities: facilityIdsOf(entitiesAndRoles),
    roles: u.userRole,
    userType: u.userType,
    permissions: grantedPermissions(roles),
    settings: toSettings(u.userSettings),
  };
}

export function toSession(res: LoginResponse): Session {
  return {
    accessToken: res.token,
    refreshToken: res.refreshToken,
    expiresAt: res.expiration,
    user: toUser(res.userInfo, res.roles, res.entitiesAndRoles),
  };
}

/** Expiry from the JWT `exp` claim, for responses that don't include `expiration`. */
export function jwtExpiry(token: string): string | undefined {
  try {
    const part = token.split('.')[1];
    if (!part) return undefined;
    const json = atob(
      part
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(part.length / 4) * 4, '='),
    );
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === 'number' ? new Date(exp * 1000).toISOString() : undefined;
  } catch {
    return undefined;
  }
}

// API sends 7 fractional digits which Hermes can't parse, so trim to 3
export function isExpired(expiresAt: string | undefined, now = Date.now()) {
  if (!expiresAt) return false;
  const time = Date.parse(expiresAt.replace(/(\.\d{3})\d+/, '$1'));
  return Number.isFinite(time) && time <= now;
}

// Errors come back as 400 { status: 'Error', message }; the success body isn't confirmed yet
export const forgotPasswordResponseSchema = z.looseObject({
  status: z.string().nullish(),
  message: z.string().nullish(),
});

export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export const forgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address'),
});

export type User = z.infer<typeof userSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
