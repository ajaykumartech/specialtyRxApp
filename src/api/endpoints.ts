/**
 * Single source of truth for every backend path.
 * Feature code and mocks both read from this file.
 * Use `:param` placeholders for path params and build them with `buildPath`.
 *
 * Paths match the live SpecialtyRx backend used by the web dashboard
 * (alert-dashboard-frontend-prod). EXPO_PUBLIC_API_URL = the web app's REACT_APP_API_BASE_URL.
 * Auth header: `Authorization: Bearer <token>`.
 * Array query params repeat (`facilityIds=1&facilityIds=2`): pass
 * `paramsSerializer: { indexes: null }` to axios for those calls.
 */
export const ENDPOINTS = {
  /** Public routes: a 401 here must not trigger sign-out (see PUBLIC_PATHS in client.ts). */
  auth: {
    /** POST { email, password } -> { token, userInfo, roles } */
    login: '/login',
    /** POST, SSO link token in the Authorization header -> { token } */
    loginWithToken: '/loginWithToken',
    /** POST { email } -> { message } */
    forgotPassword: '/forgotpassword',
    /** POST { email, token, password, confirmPassword }; email + token come from the reset link */
    resetPassword: '/resetPassword',
    /** GET -> notifications[]; type 'lockout' = login blocked (maintenance), 'lockin' = banner */
    loginNotifications: '/GetActiveNotification',
    /**
     * The backend has no logout route and never revokes tokens. Like the web app, logout records
     * the event here — POST { userId, userName, actionName, ActionType: 'logout', ActionDetails: '' } —
     * then clears the token on the device. Same route as ENDPOINTS.user.activity.
     */
    logout: '/activity/navigation',
  },

  user: {
    /** GET -> { userInfo, roles, entitiesAndRoles } — validates the token and loads the profile */
    tokenInfo: '/tokeninfo',
    /** GET ?entity=facility|pharmacy|standardUser -> { roles: [{ name, label }] } */
    roles: '/roles',
    /** POST { UserId, settingValues: { widget_<category>_SortOrder, widget_<category>_Show } } */
    settings: '/usersetting',
    /** POST { email, ...profileFields }, or { email, password } to change the password */
    editInfo: '/edituserinfo',
    /** POST { userId, userName, actionName, ActionType, ActionDetails } — screen tracking */
    activity: '/activity/navigation',
  },

  dashboard: {
    /**
     * GET ?hideResolved&showAll&facilityIds
     * -> { asOf, totals: { [countKey]: n }, createdLast24Hours: { [countKey]: n } }
     */
    summary: '/alerts/summary',
    /** GET ?facilityIds&showAll -> { [countKey]: n } for every widget (see ALERT_WIDGETS) */
    counts: '/alerts/count',
    /** GET -> in-app announcements (bell icon) */
    appAlerts: '/GetAppAlerts',
  },

  alerts: {
    /** GET ?archived=false -> single alert. type = ALERT_WIDGETS[x].detailType */
    detail: '/alerts/:type/:alertId',
    /**
     * POST { requestedAction, widget, _internalID, _internalUUID, rxNo, actionComment,
     *        limitDays? (when requestedAction is 'submitLimit'), username? } -> { message }
     */
    requestAction: '/requestaction',
    /** POST { requestActionID, readByFaci } — mark a reply on an alert as read */
    actionMessageRead: '/requestaction_readByFaci',
    // List / archive / read-status paths vary per widget: use alertPaths(category) below.
  },

  facilities: {
    /** GET -> [{ facID, name, pharmID, permissions, ... }] — drives the facility filter */
    list: '/facilities',
    detail: '/facility/:facId',
    saveSettings: '/facilitysetting',
    users: '/facilityusers',
    /** GET list / POST create saved facility-filter presets */
    filters: '/facilityfilters',
    /** DELETE */
    filter: '/facilityfilters/:id',
  },

  /** Account → Admin → Facility Users (web: /facility-users). Bodies match the web app. */
  facilityUsers: {
    /** GET ?search&pageNumber&pageSize -> { items, pageNumber, totalPages, totalCount } */
    list: '/getusers',
    /** GET ?email -> { facilities: [{ facID, facName, userRoles, roleTemplate, standardRoles }] } */
    facilities: '/userfacilities',
    /** GET ?entity=facility -> { roleTemplates: [{ roleTemplateId, templateName, userRoles }] } */
    roleTemplates: '/roletemplates',
    /** POST { email, displayName, phone (digits), Title, UserRole, entityId } */
    editInfo: '/edituserinfo',
    /** POST { entityID: facID, email, RoleTemplateId } — change the role at one facility */
    editRole: '/edituser',
    /** POST { email, entities: [{ entityID, userRole, roleTemplateId, userRoles }] } */
    addFacilities: '/adduserfacilities',
    /** POST { email, facID } */
    removeFacility: '/removefacility',
    /** GET ?email -> { exists, isDeleted, displayName, phone, title } — Add Facility User */
    lookup: '/userlookup',
    /**
     * POST { displayName, email, phone (digits), Title, password, confirmPassword, faciID,
     *        UserRole, RoleTemplateId, UserType: 'FacilityUser' } — first facility only;
     * the rest are added with addFacilities, as the web does.
     */
    create: '/createuser',
    /** POST { password, confirmPassword, email, entityId: first facID } — Reset Password */
    resetPassword: '/adminpwdreset',
    /** POST { email, entityId: first facID, UserId } — Delete User */
    deleteUser: '/deleteuser',
    // Edit User Settings posts { UserId, settingValues } to ENDPOINTS.user.settings
  },

  pharmacies: {
    list: '/pharmacies',
    users: '/getpharmacyusers',
    secureFormConfigs: '/secureformconfigs/:pharmId',
  },

  packingSlips: {
    /** GET ?facID + filters/paging */
    headers: '/packingslipheaders',
    search: '/packingslipheadersearch',
    /** GET ?facID&toteID */
    details: '/packingslipdetails',
    /** GET ?facID&toteID&auth — public deposit-slip link */
    detailsOpen: '/packingslipdetailsopen',
  },

  /** Used by the existing account screens, mapped onto the real routes where one exists. */
  account: {
    /** Real backend returns { userInfo, roles, entitiesAndRoles }; there is no /me route. */
    profile: '/tokeninfo',
    /** Real backend: POST { email, password }. It does not check the current password. */
    changePassword: '/edituserinfo',
    /** No backend route yet (mock only). */
    notificationPreferences: '/me/notification-preferences',
    /** Real backend: POST /usersetting saves widget order/visibility; read it from tokeninfo. */
    dashboardWidgets: '/usersetting',
  },

  app: {
    /** GET -> latest released version */
    info: '/versions/latest-version',
    /** GET ?pageNumber&pageSize */
    versions: '/versions',
    releaseNotes: '/versions/release-notes/:versionId',
  },

  utilities: {
    drugQuotes: {
      search: '/drugsearch/quote',
      /** GET ?pageNumber&pageSize&facilityIds */
      saved: '/drugsearch/savedquotes',
      add: '/drugsearch/addquote',
      save: '/drugsearch/savequote',
      /** PUT */
      update: '/drugsearch/updatequote',
      recalculate: '/drugsearch/recalculatequote/:id',
      /** DELETE */
      remove: '/drugsearch/deletequote/:id',
    },
    orderReturns: {
      /** GET ?pageNumber&pageSize&facilityIds */
      saved: '/orderReturns/saved-returns',
      addItem: '/orderReturns/add-return-item',
      save: '/orderReturns/save-return',
      update: '/orderReturns/update-return',
      /** DELETE */
      remove: '/orderReturns/:id',
    },
    narcoticDestruction: {
      /** GET ?ndc&userId */
      ndcLookup: '/destructions/ndcLookup',
      /** GET ?pageNumber&pageSize&facilityIds */
      saved: '/destructions/saved-destructions',
      save: '/destructions/save-destruction',
      update: '/destructions/update-destruction',
      /** DELETE */
      remove: '/destructions/:id',
    },
    dischargeSummary: {
      /** GET ?FacId */
      patients: '/dischargesummary/patients',
      /** GET ?FacId&patid&dispenseDt */
      medList: '/dischargesummary/medlist',
      /** POST -> PDF bytes (responseType: 'arraybuffer') */
      pdf: '/dischargesummary/pdf',
    },
    reports: {
      available: '/internalreports/availablereports',
      facilityGroups: '/internalreports/facilitygroups',
      preview: '/internalreports/previewreport',
      /** POST { ...params, format } -> file bytes */
      run: '/internalreports/runreport',
    },
  },

  /** Mediprocity secure-messaging integration (Messages tab). */
  messaging: {
    login: '/loginmediprocity',
    clear: '/clearMediprocity',
  },
} as const;

/**
 * Real-time updates: SignalR hub at the web app's REACT_APP_WEBSOCKET_BASE_URL,
 * connected with `accessTokenFactory: () => token`. Refetch counts / lists on these events.
 */
export const HUB_EVENTS = {
  newAlerts: 'NewAlertsCreated',
  /** payload: { internalID, readStatus } */
  alertRead: 'AlertMarkAsRead',
  /** payload: { userActionNotification: { widgetRecord, ... } } */
  userAction: 'UserActionMsg',
  message: 'ReceiveMessageHandler',
} as const;

type AlertWidget = {
  /** Display name: the web app's `sidebarName` (its dashboard tiles show the same text). */
  label: string;
  /** Role capability required to see the widget: true in any `roles[].permissions` from /login or /tokeninfo. */
  viewPermission: string;
  /** List path. GET ?facilityIds&hideResolved=false&showAll=true&searchValue&sort&sortOrder&page */
  path: string;
  /** Response key holding the array when `results` is absent. */
  listKey: string;
  /** Key in /alerts/count and /alerts/summary totals. */
  countKey: string;
  /**
   * The <key> in the user's widget settings, `widget_<key>_Show` ("true"/"false") and
   * `widget_<key>_SortOrder`, when it differs from countKey (the web uses its widget value).
   */
  settingKey?: string;
  /** POST { alertId, readByFaci } */
  readPath: string;
  /** `:type` segment for ENDPOINTS.alerts.detail */
  detailType: string;
  /** Alert field sent as alertId (default `_internalID`). */
  idField?: string;
  /** `widget` value sent to /requestaction (default: the category key). */
  actionWidget?: string;
};

/** One entry per dashboard alert category, keyed by the category id the web app uses. */
export const ALERT_WIDGETS = {
  highCost: {
    label: 'Authorization',
    viewPermission: 'canViewHighCost',
    path: '/highCost',
    listKey: 'highCostList',
    countKey: 'highCost',
    readPath: '/highcost_readByFaci',
    detailType: 'highcost',
  },
  highcostalerts: {
    label: 'High Cost Alert',
    viewPermission: 'canViewHighCostAlerts',
    path: '/highcostalerts',
    listKey: 'highCostAlertsListFlat',
    countKey: 'highCostAlerts',
    readPath: '/highcostalerts_readByFaci',
    detailType: 'highcostalerts',
  },
  clarifications: {
    label: 'Clarifications',
    viewPermission: 'canViewOpenBatch',
    path: '/openbatch',
    listKey: 'openBatchList',
    countKey: 'openBatch',
    readPath: '/openbatch_readByFaci',
    detailType: 'openbatch',
  },
  nonCovered: {
    label: 'Non-Covered',
    viewPermission: 'canViewNonCovered',
    path: '/nonCovered',
    listKey: 'nonCoveredList',
    countKey: 'nonCovered',
    readPath: '/noncovered_readByFaci',
    detailType: 'noncovered',
  },
  priorAuth: {
    label: 'Prior Auth',
    viewPermission: 'canViewPriorAuth',
    path: '/priorAuth',
    listKey: 'priorAuthList',
    countKey: 'priorAuth',
    readPath: '/priorauth_readByFaci',
    detailType: 'priorauth',
  },
  therapeuticInt: {
    label: 'Therapeutic Int',
    viewPermission: 'canViewTherapeuticInterchange',
    path: '/therapeuticint',
    listKey: 'therapeuticInterchangeList',
    countKey: 'theraInt',
    readPath: '/therapeuticint_readByFaci',
    detailType: 'therapeuticint',
  },
  admissionMeds: {
    label: 'Admission Meds',
    viewPermission: 'canViewAdmissionMeds',
    path: '/admissionmeds',
    listKey: 'admissionMedsList',
    countKey: 'admissionMeds',
    readPath: '/admissionmeds_readByFaci',
    detailType: 'admissionmeds',
    idField: 'admissionMedsGroupID',
  },
  refillTooSoon: {
    label: 'Refill Too Soon',
    viewPermission: 'canViewRefillTooSoon',
    path: '/refilltoosoon',
    listKey: 'refillTooSoonList',
    countKey: 'refillTooSoon',
    readPath: '/refilltoosoon_readByFaci',
    detailType: 'refilltoosoon',
  },
  pumpPickup: {
    label: 'Pump Pickup',
    viewPermission: 'canViewPumpPickup',
    path: '/pumppickup',
    listKey: 'pumpPickupList',
    countKey: 'pumpPickup',
    readPath: '/pumppickup_readByFaci',
    detailType: 'pumppickup',
  },
  narcoticsRefill: {
    label: 'Narcotics Refill',
    viewPermission: 'canViewNarcoticsRefill',
    path: '/narcoticsrefill',
    listKey: 'narcoticsRefillList',
    countKey: 'narcoticsRefill',
    readPath: '/narcoticsrefill_readByFaci',
    detailType: 'narcoticsrefill',
  },
  alfNewScript: {
    label: 'ALF New Script',
    viewPermission: 'canViewAlfNewScript',
    path: '/alfnewscriptneeded',
    listKey: 'alfNewScriptList',
    countKey: 'alfNewScriptNeeded',
    settingKey: 'alfNewScript',
    readPath: '/alfnewscriptneeded_readByFaci',
    detailType: 'alfnewscriptneeded',
    actionWidget: 'alfNewScriptNeeded',
  },
  alfCostResponse: {
    label: 'ALF High Cost Alerts',
    viewPermission: 'canViewAlfNonActionOrDenial',
    path: '/alfnonactionordenial',
    listKey: 'alfCostResponseList',
    countKey: 'alfNonActionOrDenial',
    settingKey: 'alfCostResponse',
    readPath: '/alfnonactionordenial_readByFaci',
    detailType: 'alfnonactionordenial',
  },
  unavailableMedicationAlerts: {
    label: 'Unavailable Medication',
    viewPermission: 'canViewSpecialtyMedOrNotAvailable',
    path: '/specialtymedornotavailable',
    listKey: 'unavailableMedicationAlertsList',
    countKey: 'specialtyMedOrNotAvailable',
    settingKey: 'unavailableMedicationAlerts',
    readPath: '/unavailablemedicationalerts_readByFaci',
    detailType: 'unavailablemedicationalerts',
  },
} as const satisfies Record<string, AlertWidget>;

export type AlertCategoryId = keyof typeof ALERT_WIDGETS;

/** Shape of `roles` returned by /login and /tokeninfo (only the part used here). */
export type RoleWithPermissions = { permissions?: Record<string, unknown> | null };

/** User widget settings from `userInfo.userSettings` (string values, e.g. "true", "3"). */
export type WidgetUserSettings = Record<string, unknown> | null | undefined;

/** The <key> in `widget_<key>_Show` / `widget_<key>_SortOrder` (same names as the web). */
export function widgetSettingKey(category: AlertCategoryId): string {
  const widget: AlertWidget = ALERT_WIDGETS[category];
  return widget.settingKey ?? widget.countKey;
}

export function hasWidgetPermission(
  category: AlertCategoryId,
  roles: readonly RoleWithPermissions[] | null | undefined,
) {
  const capability = ALERT_WIDGETS[category].viewPermission;
  return !!roles?.some((role) => role?.permissions?.[capability] === true);
}

/**
 * Widgets the dashboard should show, in the user's saved order. Same rules as the web app:
 * - the user needs the widget's view permission in one of their roles;
 * - only an explicit `widget_<key>_Show = "false"` hides it (a missing key stays visible);
 * - order by `widget_<key>_SortOrder`; widgets without one go last, in ALERT_WIDGETS order;
 * - no `userSettings` at all = no widgets (the web dashboard does the same).
 */
export function getVisibleWidgets(
  roles: readonly RoleWithPermissions[] | null | undefined,
  userSettings: WidgetUserSettings,
): AlertCategoryId[] {
  if (!userSettings) return [];
  const categories = Object.keys(ALERT_WIDGETS) as AlertCategoryId[];
  const sortOrder = (category: AlertCategoryId) => {
    const raw = userSettings?.[`widget_${widgetSettingKey(category)}_SortOrder`];
    const n = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
    return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
  };
  return categories
    .filter((category) => hasWidgetPermission(category, roles))
    .filter(
      (category) => String(userSettings?.[`widget_${widgetSettingKey(category)}_Show`]) !== 'false',
    )
    .map((category, index) => ({ category, index, order: sortOrder(category) }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ category }) => category);
}

/**
 * Body for POST ENDPOINTS.user.settings from the Customize Widgets screen.
 * `widgets` is in display order; hidden widgets keep their position.
 */
export function buildWidgetSettingsPayload(
  userId: string | number,
  widgets: readonly { id: AlertCategoryId; visible: boolean }[],
) {
  const settingValues: Record<string, string> = {};
  widgets.forEach(({ id, visible }, index) => {
    const key = widgetSettingKey(id);
    settingValues[`widget_${key}_SortOrder`] = String(index);
    settingValues[`widget_${key}_Show`] = String(visible);
  });
  return { UserId: userId, settingValues };
}

/** All paths for one alert category: list, archive (?fdate&edate), read status and detail. */
export function alertPaths(category: AlertCategoryId, alertId?: string | number) {
  const w: AlertWidget = ALERT_WIDGETS[category];
  return {
    list: w.path,
    archive: `${w.path}_archive`,
    markRead: w.readPath,
    detail:
      alertId === undefined
        ? undefined
        : buildPath(ENDPOINTS.alerts.detail, { type: w.detailType, alertId }),
  };
}

export function buildPath(template: string, params: Record<string, string | number>) {
  return template.replace(/:(\w+)/g, (_, key: string) => encodeURIComponent(String(params[key])));
}
