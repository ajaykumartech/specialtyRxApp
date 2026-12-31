import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import {
  parseEntityRoles,
  parseRoleTemplates,
  parseUserLookup,
  type RoleTemplate,
} from '@/features/shared/userAdmin';

import {
  parsePharmacyOptions,
  parsePharmacyUsers,
  parseUserPharmacies,
  type PharmacyUser,
} from './schemas';

const E = ENDPOINTS.pharmacyUsers;
const F = ENDPOINTS.facilityUsers;

export type NewPharmacyUser = {
  email: string;
  displayName: string;
  phone: string;
  title: string;
  password: string;
  confirmPassword: string;
  pharmIds: string[];
  /** Pharmacy Role and/or Role Group: at least one is required */
  role?: string;
  template?: RoleTemplate;
};

export const pharmacyUsersApi = {
  async list() {
    const { data } = await apiClient.get(ENDPOINTS.pharmacies.users);
    return parsePharmacyUsers(data);
  },

  async pharmacies(email: string) {
    const { data } = await apiClient.get(E.pharmacies, { params: { email } });
    return parseUserPharmacies(data);
  },

  async pharmacyOptions() {
    const { data } = await apiClient.get(ENDPOINTS.pharmacies.list);
    return parsePharmacyOptions(data);
  },

  async roleTemplates() {
    const { data } = await apiClient.get(F.roleTemplates, { params: { entity: 'pharmacy' } });
    return parseRoleTemplates(data);
  },

  async roles() {
    const { data } = await apiClient.get(ENDPOINTS.user.roles, { params: { entity: 'pharmacy' } });
    return parseEntityRoles(data);
  },

  async lookup(email: string) {
    const { data } = await apiClient.get(F.lookup, { params: { email: email.trim() } });
    return parseUserLookup(data);
  },

  async create(input: NewPharmacyUser) {
    await apiClient.post(E.create, {
      displayName: input.displayName.trim(),
      email: input.email.trim(),
      phone: input.phone.replace(/\D/g, ''),
      title: input.title.trim(),
      password: input.password,
      confirmPassword: input.confirmPassword,
      pharmID: input.pharmIds,
      UserRole: input.role ?? null,
      RoleTemplateId: input.template?.id ?? null,
      UserType: 'PharmacyUser',
    });
  },

  async editInfo(user: PharmacyUser, input: { displayName: string; phone: string; title: string }) {
    const first = user.pharmRoles[0];
    await apiClient.post(F.editInfo, {
      displayName: input.displayName.trim(),
      phone: input.phone.replace(/\D/g, ''),
      title: input.title.trim(),
      UserRole: first?.role ?? null,
      email: user.email,
      entityId: first?.pharmId ?? null,
    });
  },

  async changeRole(email: string, pharmId: string, templateId: string) {
    await apiClient.post(F.editRole, { entityID: pharmId, email, RoleTemplateId: templateId });
  },

  async removePharmacy(email: string, pharmId: string) {
    await apiClient.post(E.removePharmacy, { email, pharmID: pharmId });
  },

  /** Adds the pharmacies with the template's first role, then applies the role group to each. */
  async addPharmacies(email: string, pharmIds: string[], template: RoleTemplate) {
    await apiClient.post(E.addPharmacies, {
      email,
      entities: pharmIds.map((entityid) => ({ entityid, userRole: template.roles[0] ?? null })),
    });
    await Promise.all(pharmIds.map((pharmId) => this.changeRole(email, pharmId, template.id)));
  },
};
