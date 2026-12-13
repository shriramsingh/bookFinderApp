import axios, {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { API_CONFIG, API_HEADERS, STRINGS } from '../../constants';
import { toast } from '../../shared/toast';
import { isDeviceOffline } from '../network';
import {
  isAbortError,
  isTimeoutAxiosError,
  normalizeAxiosError,
} from './apiError';

declare module 'axios' {
  export interface AxiosRequestConfig {
    showErrorToast?: boolean;
  }
}

function sanitizeParams(
  params?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!params) {
    return undefined;
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function serializeQueryParams(params: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      // Preserve literal commas for Gutendex list params (e.g. languages=en,fr, ids=1342,11,84)
      // because %2C misses Gutendex CDN cache keys and stalls origin lookups.
      const encodedValue = encodeURIComponent(String(value)).replace(
        /%2C/gi,
        ',',
      );
      parts.push(`${encodeURIComponent(key)}=${encodedValue}`);
    }
  }
  return parts.join('&');
}

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_CONFIG.BASE_URL,
    timeout: API_CONFIG.TIMEOUT_MS,
    headers: {
      Accept: API_HEADERS.ACCEPT,
    },
    paramsSerializer: {
      serialize: serializeQueryParams,
    },
  });

  const requestStartTimes = new WeakMap<InternalAxiosRequestConfig, number>();

  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      requestStartTimes.set(config, Date.now());
      if (config.params && typeof config.params === 'object') {
        config.params = sanitizeParams(
          config.params as Record<string, unknown>,
        );
      }
      return config;
    },
    (error: unknown) => Promise.reject(normalizeAxiosError(error)),
  );

  client.interceptors.response.use(
    (response: AxiosResponse) => {
      if (__DEV__) {
        const start = requestStartTimes.get(response.config);
        const duration = start ? `${Date.now() - start}ms` : 'n/a';
        const method = (response.config.method ?? 'GET').toUpperCase();
        console.debug(
          `[API] ${method} ${response.config.url} -> ${response.status} (${duration})`,
        );
      }
      return response;
    },
    async (error: unknown) => {
      const axiosError = error as AxiosError | undefined;
      const config = axiosError?.config;
      const startTime = config ? requestStartTimes.get(config) : undefined;
      const elapsedMs =
        startTime !== undefined ? Date.now() - startTime : undefined;
      const timeoutMs = config?.timeout ?? API_CONFIG.TIMEOUT_MS;

      let offline = false;
      if (
        !isAbortError(error) &&
        axios.isAxiosError(error) &&
        !error.response &&
        !isTimeoutAxiosError(error, { elapsedMs, timeoutMs })
      ) {
        offline = await isDeviceOffline();
      }

      const normalized = normalizeAxiosError(error, {
        elapsedMs,
        timeoutMs,
        isDeviceOffline: offline,
      });

      // Canceled requests are expected when search/filter inputs change rapidly.
      if (!isAbortError(normalized)) {
        if (config?.showErrorToast) {
          if (normalized.code === 'RATE_LIMITED') {
            toast.warning(normalized.message, {
              id: 'api-error-toast',
              title: STRINGS.toast.titles.warning,
            });
          } else {
            toast.error(normalized.message, {
              id: 'api-error-toast',
              title: STRINGS.toast.titles.error,
            });
          }
        }

        if (__DEV__) {
          const url = config?.url ?? 'unknown';
          const status = axiosError?.response?.status ?? normalized.code;
          console.debug(`[API Error] ${url} (${status}):`, normalized.message);
        }
      }
      return Promise.reject(normalized);
    },
  );

  return client;
}

export const axiosClient = createApiClient();
