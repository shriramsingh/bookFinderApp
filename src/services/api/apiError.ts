import axios from 'axios';
import { HTTP_STATUS, STRINGS } from '../../constants';

export type ApiErrorCode =
  | 'ABORTED'
  | 'OFFLINE'
  | 'SERVER_UNREACHABLE'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'SERVER'
  | 'NOT_FOUND'
  | 'CLIENT'
  | 'UNKNOWN';

export interface UiErrorState {
  code: ApiErrorCode;
  message: string;
  status?: number;
  isRetryable: boolean;
}

interface AppApiErrorOptions {
  code: ApiErrorCode;
  message: string;
  status?: number;
  isRetryable: boolean;
  originalError?: unknown;
}

export class AppApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly isRetryable: boolean;
  readonly originalError?: unknown;

  constructor(options: AppApiErrorOptions) {
    super(options.message);
    this.name = 'AppApiError';
    this.code = options.code;
    this.status = options.status;
    this.isRetryable = options.isRetryable;
    this.originalError = options.originalError;
  }
}

export function toUiErrorState(
  error: unknown,
  fallbackMessage: string = STRINGS.errors.unknown,
): UiErrorState {
  if (error instanceof AppApiError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
      isRetryable: error.isRetryable,
    };
  }

  return {
    code: 'UNKNOWN',
    message: error instanceof Error ? error.message : fallbackMessage,
    isRetryable: true,
  };
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof AppApiError && error.code === 'ABORTED') {
    return true;
  }

  if (axios.isCancel(error)) {
    return true;
  }

  if (typeof error === 'object' && error !== null) {
    const candidate = error as { code?: string; name?: string };
    return (
      candidate.code === 'ERR_CANCELED' ||
      candidate.name === 'CanceledError' ||
      candidate.name === 'AbortError'
    );
  }

  return false;
}

function extractServerMessage(data: unknown): string | null {
  if (typeof data === 'object' && data !== null && 'detail' in data) {
    const detail = (data as { detail?: unknown }).detail;
    if (typeof detail === 'string' && detail.trim().length > 0) {
      return detail.trim();
    }
  }
  return null;
}

function hasNativeTimeoutText(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  const lower = value.toLowerCase();
  return lower.includes('timeout') || lower.includes('timed out');
}

export interface NormalizeErrorOptions {
  elapsedMs?: number;
  timeoutMs?: number;
  isDeviceOffline?: boolean;
}

const TIMEOUT_THRESHOLD_BUFFER_MS = 500;

export function isTimeoutAxiosError(
  error: unknown,
  options?: Pick<NormalizeErrorOptions, 'elapsedMs' | 'timeoutMs'>,
): boolean {
  if (!axios.isAxiosError(error) || error.response) {
    return false;
  }

  const elapsedMs = options?.elapsedMs;
  const timeoutMs = options?.timeoutMs;
  const nativeResponse = (error.request as { _response?: unknown } | undefined)
    ?._response;
  // On React Native Android, OkHttp callTimeout throws InterruptedIOException, which
  // Axios maps to ERR_NETWORK ("Network Error") instead of ECONNABORTED.
  const reachedClientTimeout =
    elapsedMs !== undefined &&
    timeoutMs !== undefined &&
    timeoutMs > 0 &&
    elapsedMs >= timeoutMs - TIMEOUT_THRESHOLD_BUFFER_MS;
  const hasTimeoutMessage =
    hasNativeTimeoutText(error.message) || hasNativeTimeoutText(nativeResponse);

  return (
    error.code === 'ECONNABORTED' || reachedClientTimeout || hasTimeoutMessage
  );
}

export function normalizeAxiosError(
  error: unknown,
  options?: NormalizeErrorOptions,
): AppApiError {
  if (error instanceof AppApiError) {
    return error;
  }

  if (isAbortError(error)) {
    return new AppApiError({
      code: 'ABORTED',
      message: STRINGS.errors.aborted,
      isRetryable: false,
      originalError: error,
    });
  }

  if (axios.isAxiosError(error)) {
    if (isTimeoutAxiosError(error, options)) {
      return new AppApiError({
        code: 'TIMEOUT',
        message: STRINGS.errors.timeout,
        isRetryable: true,
        originalError: error,
      });
    }

    if (!error.response) {
      return options?.isDeviceOffline
        ? new AppApiError({
            code: 'OFFLINE',
            message: STRINGS.errors.offline,
            isRetryable: true,
            originalError: error,
          })
        : new AppApiError({
            code: 'SERVER_UNREACHABLE',
            message: STRINGS.errors.serverUnreachable,
            isRetryable: true,
            originalError: error,
          });
    }

    const { status, data } = error.response;

    if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
      return new AppApiError({
        code: 'RATE_LIMITED',
        message: STRINGS.errors.rateLimited,
        status,
        isRetryable: true,
        originalError: error,
      });
    }

    if (status >= HTTP_STATUS.SERVER_ERROR_MIN) {
      return new AppApiError({
        code: 'SERVER',
        message: STRINGS.errors.server(status),
        status,
        isRetryable: true,
        originalError: error,
      });
    }

    const detailMessage = extractServerMessage(data);

    if (status === HTTP_STATUS.NOT_FOUND) {
      return new AppApiError({
        code: 'NOT_FOUND',
        message: detailMessage ?? STRINGS.errors.notFound,
        status,
        isRetryable: false,
        originalError: error,
      });
    }

    return new AppApiError({
      code: 'CLIENT',
      message: detailMessage ?? STRINGS.errors.client,
      status,
      isRetryable: false,
      originalError: error,
    });
  }

  return new AppApiError({
    code: 'UNKNOWN',
    message: STRINGS.errors.unknown,
    isRetryable: true,
    originalError: error,
  });
}
