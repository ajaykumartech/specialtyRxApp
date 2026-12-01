/**
 * Dev-only network logger: prints every API request and response to the Metro console.
 * Secrets (tokens, passwords) are replaced with "[hidden]" before printing.
 * Does nothing in release builds.
 */
import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const SECRET_KEYS = /token|password|authorization|secret/i;
/** Patient identifiers (PHI): never printed, even in dev logs. */
const PATIENT_KEYS = /^(patName|patID|patientName|patientId|dob|dateOfBirth|ssn|mrn)$/i;
const MAX_CHARS = 3000;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        SECRET_KEYS.test(k) ? '[hidden]' : PATIENT_KEYS.test(k) ? '[patient]' : redact(v),
      ]),
    );
  }
  return value;
}

function parseBody(data: unknown) {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

function pretty(value: unknown) {
  const body = parseBody(value);
  const text = JSON.stringify(redact(body), null, 2) ?? '';
  if (text.length <= MAX_CHARS) return text;
  // Long body: list top-level keys first so fields after a big array (e.g. paging) still show.
  const summary =
    body && typeof body === 'object' && !Array.isArray(body)
      ? Object.entries(body)
          .map(([k, v]) =>
            Array.isArray(v) ? `${k}: [${v.length} items]` : `${k}: ${JSON.stringify(redact(v))}`,
          )
          .join('\n   ')
      : '';
  return `${summary ? `top-level:\n   ${summary}\n` : ''}${text.slice(0, MAX_CHARS)}\n… (${text.length} chars, truncated)`;
}

function describe(config?: InternalAxiosRequestConfig) {
  const method = (config?.method ?? 'get').toUpperCase();
  const url = `${config?.baseURL ?? ''}${config?.url ?? ''}`;
  return `${method} ${url}`;
}

export function attachNetworkLogger(client: AxiosInstance) {
  if (!__DEV__) return;

  client.interceptors.request.use((config) => {
    (config as InternalAxiosRequestConfig & { startedAt?: number }).startedAt = Date.now();
    console.log(
      `➡️ API ${describe(config)}` +
        (config.params ? `\n   params: ${pretty(config.params)}` : '') +
        (config.data ? `\n   body: ${pretty(config.data)}` : ''),
    );
    return config;
  });

  const elapsed = (config?: InternalAxiosRequestConfig) => {
    const startedAt = (config as { startedAt?: number } | undefined)?.startedAt;
    return startedAt ? `${Date.now() - startedAt}ms` : '';
  };

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      console.log(
        `✅ API ${response.status} ${describe(response.config)} ${elapsed(response.config)}\n${pretty(response.data)}`,
      );
      return response;
    },
    (error: AxiosError) => {
      console.log(
        `❌ API ${error.response?.status ?? 'NETWORK'} ${describe(error.config)} ${elapsed(error.config)}\n` +
          (error.response ? pretty(error.response.data) : error.message),
      );
      return Promise.reject(error);
    },
  );
}
