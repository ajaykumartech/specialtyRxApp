import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

import {
  parseFacilityRoles,
  parseFacilityUsers,
  parseManagedFacilities,
  parseRoleTemplates,
  parseUserFacilities,
  parseUserLookup,
  type FacilityUser,
  type RoleTemplate,
} from './schemas';

const E = ENDPOINTS.facilityUsers;

export const facilityUsersApi = {
  /** Like the web: one big page for a search or Show All. */
  async list(search: string) {
    const { data } = await apiClient.get(E.list, {
      params: { search: search || undefined, pageNumber: 1, pageSize: 100000 },
    });
    return parseFacilityUsers(data);
  },

  async facilities(email: string) {
    const { data } = await apiClient.get(E.facilities, { params: { email } });
    return parseUserFacilities(data);
  },

  async roleTemplates() {
    const { data } = await apiClient.get(E.roleTemplates, { params: { entity: 'facility' } });
    return parseRoleTemplates(data);
  },

  async managedFacilities() {
    const { data } = await apiClient.get(ENDPOINTS.facilities.list);
    return parseManagedFacilities(data);
  },

  async editInfo(user: FacilityUser, input: { displayName: string; phone: string; title: string }) {
    await apiClient.post(E.editInfo, {
      displayName: input.displayName.trim(),
      phone: input.phone.replace(/\D/g, ''),
      Title: input.title.trim(),
      UserRole: user.firstFacility?.role ?? null,
      email: user.email,
      entityId: user.firstFacility?.facId ?? null,
    });
  },

  /** Reset Password: sets a new password for the user (min 4 characters, as on the web). */
  async resetPassword(user: FacilityUser, password: string, confirmPassword: string) {
    const { data } = await apiClient.post(E.resetPassword, {
      password,
      confirmPassword,
      email: user.email,
      entityId: user.firstFacility?.facId ?? null,
    });
    return data as { message?: string } | undefined;
  },

  async deleteUser(user: FacilityUser) {
    await apiClient.post(E.deleteUser, {
      email: user.email,
      entityId: user.firstFacility?.facId ?? null,
      UserId: user.id,
    });
  },

  /** Edit User Settings: widget order/visibility plus allowToSetSettings (the lock). */
  async saveSettings(user: FacilityUser, settingValues: Record<string, string>) {
    await apiClient.post(ENDPOINTS.user.settings, { UserId: user.id, settingValues });
  },

  async changeRole(email: string, facId: string, templateId: string) {
    await apiClient.post(E.editRole, { entityID: facId, email, RoleTemplateId: templateId });
  },

  async removeFacility(email: string, facId: string) {
    await apiClient.post(E.removeFacility, { email, facID: facId });
  },

  async addFacilities(email: string, facIds: string[], template: RoleTemplate) {
    await apiClient.post(E.addFacilities, {
      email,
      entities: facIds.map((entityID) => ({
        entityID,
        userRole: template.roles[0] ?? null,
        roleTemplateId: template.id,
        userRoles: [],
      })),
    });
  },

  async lookup(email: string) {
    const { data } = await apiClient.get(E.lookup, { params: { email: email.trim() } });
    return parseUserLookup(data);
  },

  async facilityRoles() {
    const { data } = await apiClient.get(ENDPOINTS.user.roles, { params: { entity: 'facility' } });
    return parseFacilityRoles(data);
  },

  /** Creates the user on the first facility, then adds the others (same two calls as the web). */
  async create(input: NewFacilityUser) {
    const email = input.email.trim();
    const [first, ...rest] = input.facIds;
    const userRole = input.role ?? null;
    await apiClient.post(E.create, {
      displayName: input.displayName.trim(),
      email,
      phone: input.phone.replace(/\D/g, ''),
      Title: input.title.trim(),
      password: input.password,
      confirmPassword: input.confirmPassword,
      faciID: first,
      UserRole: userRole,
      RoleTemplateId: input.template?.id ?? null,
      UserType: 'FacilityUser',
    });
    if (rest.length) {
      await apiClient.post(E.addFacilities, {
        email,
        entities: rest.map((entityID) => ({
          entityID,
          userRole: userRole ?? input.template?.roles[0] ?? null,
          roleTemplateId: input.template?.id ?? null,
        })),
      });
    }
  },
};

export type NewFacilityUser = {
  email: string;
  displayName: string;
  phone: string;
  title: string;
  password: string;
  confirmPassword: string;
  facIds: string[];
  /** Facility Role (role name) and/or Role Group (template): at least one is required */
  role?: string;
  template?: RoleTemplate;
};
