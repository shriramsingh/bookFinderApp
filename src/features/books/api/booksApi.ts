import {
  API_ENDPOINTS,
  API_QUERY_PARAMS,
  API_RETRY_CONFIG,
  API_SORT_VALUES,
  LANGUAGE_ALL_VALUE,
  RETRYABLE_SERVER_STATUSES,
  STRINGS,
} from '../../../constants';
import { AppApiError, axiosClient, isAbortError } from '../../../services/api';
import { isCachedDeviceOffline } from '../../../services/network';
import { toast } from '../../../shared/toast';
import {
  BookPage,
  BooksQueryParams,
  GutendexBooksResponseDto,
} from '../types/book.types';
import { mapBooksResponseToPage } from '../utils/bookMapper';

function isTransientServerError(error: unknown): boolean {
  return (
    error instanceof AppApiError &&
    error.code === 'SERVER' &&
    error.status !== undefined &&
    RETRYABLE_SERVER_STATUSES.includes(error.status)
  );
}

function createAbortedError(): AppApiError {
  return new AppApiError({
    code: 'ABORTED',
    message: STRINGS.errors.aborted,
    isRetryable: false,
  });
}

function waitWithAbort(delayMs: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortedError());
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timerId);
      signal?.removeEventListener('abort', onAbort);
      reject(createAbortedError());
    };

    const timerId = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, delayMs);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchBooks({
  search,
  page,
  languages,
  sort,
  topic,
  ids,
  signal,
  showErrorToast,
  timeoutMs,
  skipTransientRetry,
}: BooksQueryParams): Promise<BookPage> {
  const trimmedSearch = search?.trim();
  const normalizedLang =
    languages && languages !== LANGUAGE_ALL_VALUE ? languages : undefined;
  // Gutendex defaults to popular sorting, so omit sort=popular to keep default URLs clean.
  const normalizedSort =
    sort && sort !== API_SORT_VALUES.POPULAR ? sort : undefined;

  const queryParams: Record<string, string | number | undefined> = {
    [API_QUERY_PARAMS.SEARCH]: trimmedSearch || undefined,
    [API_QUERY_PARAMS.PAGE]: page && page > 1 ? page : undefined,
    [API_QUERY_PARAMS.LANGUAGES]: normalizedLang,
    [API_QUERY_PARAMS.SORT]: normalizedSort,
    [API_QUERY_PARAMS.TOPIC]: topic?.trim() || undefined,
    [API_QUERY_PARAMS.IDS]: ids?.trim() || undefined,
  };

  if (signal?.aborted) {
    throw createAbortedError();
  }

  if (isCachedDeviceOffline()) {
    throw new AppApiError({
      code: 'OFFLINE',
      message: STRINGS.errors.offline,
      isRetryable: true,
    });
  }

  const maxRetries = skipTransientRetry
    ? 0
    : API_RETRY_CONFIG.MAX_TRANSIENT_RETRIES;

  const executeAttempt = async (attempt: number): Promise<BookPage> => {
    const attemptStart = Date.now();
    try {
      const response = await axiosClient.get<GutendexBooksResponseDto>(
        API_ENDPOINTS.BOOKS,
        {
          params: queryParams,
          signal,
          ...(showErrorToast ? { showErrorToast } : {}),
          ...(timeoutMs ? { timeout: timeoutMs } : {}),
        },
      );
      return mapBooksResponseToPage(response.data);
    } catch (error) {
      const attemptElapsedMs = Date.now() - attemptStart;
      const canRetry =
        attempt < maxRetries &&
        !signal?.aborted &&
        !isAbortError(error) &&
        isTransientServerError(error) &&
        attemptElapsedMs <= API_RETRY_CONFIG.MAX_ELAPSED_FOR_RETRY_MS;

      if (!canRetry) {
        throw error;
      }

      toast.warning(STRINGS.toast.messages.serverRetryWarning, {
        id: 'server-retry-warning',
        title: STRINGS.toast.titles.warning,
      });

      await waitWithAbort(API_RETRY_CONFIG.RETRY_DELAY_MS, signal);
      return executeAttempt(attempt + 1);
    }
  };

  return executeAttempt(0);
}
