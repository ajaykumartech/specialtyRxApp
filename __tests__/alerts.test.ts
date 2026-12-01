import { describe, expect, it } from '@jest/globals';
import type { InternalAxiosRequestConfig } from 'axios';

import { ENDPOINTS, alertPaths } from '@/api/endpoints';
import {
  alertListResponseSchema,
  nextPageParam,
  toAlertPage,
  type AlertPage,
} from '@/features/alerts/schemas';
import { mockAdapter } from '@/mocks/adapter';

function request(method: string, url: string, params?: Record<string, unknown>, data?: unknown, token?: string) {
  return mockAdapter({
    method,
    url,
    params,
    data: data ? JSON.stringify(data) : undefined,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  } as unknown as InternalAxiosRequestConfig);
}

/** Shape of one real /highCost row (fake values). */
const realRow = {
  patStatus: 'A',
  _internalID: 126612683,
  pharmID: 'FLW',
  facID: 'SAND',
  facName: 'FL - TEST FACILITY',
  patID: '1',
  patName: 'DOE, JANE',
  rxNo: 513136542,
  drugLabelName: 'GABARONE     TAB 400MG',
  ttlPrice: 146.7,
  room: '202',
  bed: 'A',
  readByFaci: null,
  sig: '1 TABLET BY MOUTH THREE TIMES DAILY',
  alertCreatedOn: '2026-10-28T09:41:15.5000000',
  requestedActions: null,
};

const page = (n: number, ids: string[], extra: Partial<AlertPage> = {}): AlertPage => ({
  page: n,
  items: ids.map((id) => ({ id }) as AlertPage['items'][number]),
  ...extra,
});

describe('alert list', () => {
  it('converts a real /highCost row', () => {
    const result = toAlertPage(alertListResponseSchema.parse({ results: [realRow] }), 'highCost', 1);
    expect(result.items[0]).toMatchObject({
      id: '126612683',
      patientName: 'DOE, JANE',
      drugName: 'GABARONE     TAB 400MG',
      facilityName: 'FL - TEST FACILITY',
      roomBed: '202-A',
      price: 146.7,
      isUnread: true,
    });
  });

  it('reads rows from the widget listKey when `results` is missing', () => {
    const res = alertListResponseSchema.parse({ priorAuthList: [realRow] });
    expect(toAlertPage(res, 'priorAuth', 1).items).toHaveLength(1);
  });

  it('uses the widget idField (admissionMeds)', () => {
    const res = alertListResponseSchema.parse({ results: [{ ...realRow, admissionMedsGroupID: 77 }] });
    expect(toAlertPage(res, 'admissionMeds', 1).items[0].id).toBe('77');
  });

  it('works out the next page from totalPages, total, or an empty page', () => {
    expect(nextPageParam([page(1, ['a'], { totalPages: 2 })])).toBe(2);
    expect(nextPageParam([page(2, ['a'], { totalPages: 2 })])).toBeUndefined();
    expect(nextPageParam([page(1, ['a', 'b'], { total: 3 })])).toBe(2);
    expect(nextPageParam([page(1, ['a', 'b'], { total: 2 })])).toBeUndefined();
    expect(nextPageParam([page(1, ['a'])])).toBe(2);
    expect(nextPageParam([page(1, ['a']), page(2, [])])).toBeUndefined();
    // API ignored `page` and sent the same rows again: stop.
    expect(nextPageParam([page(1, ['a']), page(2, ['a'])])).toBeUndefined();
  });

  it('mock API pages and searches like the real one', async () => {
    const login = await request('post', ENDPOINTS.auth.login, undefined, {
      email: 'mobiledemo@test.com',
      password: 'Password1!',
    });
    const token = login.data.token;
    const list = alertPaths('highCost').list;

    const first = await request('get', list, { showAll: true, page: 1 }, undefined, token);
    expect(first.data.results).toHaveLength(20);
    expect(first.data.totalCount).toBe(45);

    const third = await request('get', list, { showAll: true, page: 3 }, undefined, token);
    expect(third.data.results).toHaveLength(5);

    const search = await request('get', list, { showAll: true, searchValue: 'pral', page: 1 }, undefined, token);
    expect(search.data.results.length).toBeGreaterThan(0);
    for (const row of search.data.results) expect(row.drugLabelName).toContain('PRALUENT');
  });
});
