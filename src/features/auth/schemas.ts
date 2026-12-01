import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.email(),
  phone: z.string().optional(),
  title: z.string().optional(),
  facilities: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  userType: z.string().optional(),
  /** Names of the permissions the user HAS (true in any of their roles), e.g. "canViewHighCost". */
  permissions: z.array(z.string()).default([]),
  /** `userInfo.userSettings` as strings, e.g. { widget_highCost_Show: "true" }. */
  settings: z.record(z.string(), z.string()).default({}),
});

/** The app's own session shape. Every API response is converted to this. */
export const sessionSchema = z.object({
  accessToken: z.string(),
  /** The real API does not issue refresh tokens yet; without one, FaceID sign-in stays off. */
  refreshToken: z.string().optional(),
  /** ISO timestamp from the API; the session is dropped once it passes. */
  expiresAt: z.string().optional(),
  user: userSchema,
});

/** `userInfo` as the Specialty365 API sends it (in /login and /tokeninfo). */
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

/** One entry of the API's top-level `roles`: { id, name, permissions: { canViewHighCost: true, … } }. */
export const apiRoleSchema = z.object({
  name: z.string().optional(),
  permissions: z.record(z.string(), z.unknown()).nullish(),
});

/** Raw POST /login response. */
export const loginResponseSchema = z.object({
  token: z.string(),
  expiration: z.string(),
  refreshToken: z.string().optional(),
  userInfo: apiUserInfoSchema,
  roles: z.array(apiRoleSchema).default([]),
});

/** Raw GET /tokeninfo response (profile of the signed-in user). */
export const tokenInfoResponseSchema = z.object({
  userInfo: apiUserInfoSchema,
  roles: z.array(apiRoleSchema).default([]),
});

export type ApiUserInfo = z.infer<typeof apiUserInfoSchema>;
export type ApiRole = z.infer<typeof apiRoleSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

/** Permission names that are `true` in at least one role, sorted. */
export function grantedPermissions(roles: readonly ApiRole[]) {
  const granted = new Set<string>();
  for (const role of roles) {
    for (const [name, value] of Object.entries(role.permissions ?? {})) {
      if (value === true) granted.add(name);
    }
  }
  return [...granted].sort();
}

/** userSettings values arrive as strings ("true", "3"); keep them as strings. */
function toSettings(settings: ApiUserInfo['userSettings']) {
  return Object.fromEntries(
    Object.entries(settings ?? {})
      .filter(([, v]) => v !== null && v !== undefined)
      .map(([k, v]) => [k, String(v)]),
  );
}

/** Converts the API's userInfo (+ top-level roles) into the app's User. */
export function toUser(u: ApiUserInfo, roles: readonly ApiRole[] = []): User {
  return {
    id: u.userId,
    fullName: u.displayName,
    email: u.email,
    phone: u.phone || undefined,
    title: u.userTitle || undefined,
    facilities: [],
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
    user: toUser(res.userInfo, res.roles),
  };
}

/**
 * True once an API expiry time has passed. The API sends 7 fractional digits
 * ("...05:15:16.0000000Z"), which some JS engines cannot parse, so trim to 3 first.
 */
export function isExpired(expiresAt: string | undefined, now = Date.now()) {
  if (!expiresAt) return false;
  const time = Date.parse(expiresAt.replace(/(\.\d{3})\d+/, '$1'));
  return Number.isFinite(time) && time <= now;
}

export const messageResponseSchema = z.object({ message: z.string() });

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
