// Dev-only request/response logging. Tokens, passwords and patient fields are masked.
import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const SECRET_KEYS = /token|password|authorization|secret/i;
const PATIENT_KEYS = /^(patName|patID|patientName|patientId|dob|dateOfBirth|ssn|mrn)$/i;
const MAX_CHARS = 3000;
/** Bodies with more values than this are logged as a structure summary. */
const MAX_NODES = 300;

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

/** Counts values up to `limit`, so a big body is spotted without walking all of it. */
function isLarge(value: unknown, limit = MAX_NODES): boolean {
  let count = 0;
  const stack: unknown[] = [value];
  while (stack.length) {
    const v = stack.pop();
    if (++count > limit) return true;
    if (Array.isArray(v)) stack.push(...v.slice(0, limit));
    else if (v && typeof v === 'object') stack.push(...Object.values(v));
  }
  return false;
}

const clip = (text: string, max = 80) => (text.length > max ? `${text.slice(0, max)}…` : text);

/** One line for a value: arrays as their length and item fields, objects as their keys. */
function shapeOf(key: string, value: unknown): string {
  if (SECRET_KEYS.test(key)) return '[hidden]';
  if (PATIENT_KEYS.test(key)) return '[patient]';
  if (Array.isArray(value)) {
    const first = value.find((v) => v != null);
    const fields =
      first && typeof first === 'object' && !Array.isArray(first)
        ? ` of { ${clip(Object.keys(first).join(', '), 200)} }`
        : first !== undefined
          ? ` e.g. ${clip(JSON.stringify(redact(first)))}`
          : '';
    return `[${value.length} items]${fields}`;
  }
  if (value && typeof value === 'object') {
    return `{ ${clip(Object.keys(value).join(', '), 200)} }`;
  }
  return clip(JSON.stringify(value) ?? String(value));
}

/** Large bodies: the structure only (keys, array lengths, item fields), never the data. */
function summarize(body: unknown) {
  if (Array.isArray(body)) return `summary: ${shapeOf('', body)}`;
  if (body && typeof body === 'object') {
    const lines = Object.entries(body).map(([k, v]) => `   ${k}: ${shapeOf(k, v)}`);
    return `summary:\n${lines.join('\n')}`;
  }
  return clip(String(body), MAX_CHARS);
}

function pretty(value: unknown) {
  const body = parseBody(value);
  if (isLarge(body)) return summarize(body);
  const text = JSON.stringify(redact(body), null, 2) ?? '';
  return text.length <= MAX_CHARS
    ? text
    : `${text.slice(0, MAX_CHARS)}\n… (${text.length} chars, truncated)`;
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
