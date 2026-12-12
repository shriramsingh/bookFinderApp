export const API_CONFIG = {
  BASE_URL: 'https://gutendex.com',
  // Generous read budget for slow cold Gutendex catalog/search queries while staying under gateway cutoffs.
  TIMEOUT_MS: 45000,
  // Combined search/language + ID sort queries frequently stall on Gutendex; fail over quickly when a fallback is available.
  COMBINED_SORT_TIMEOUT_MS: 12000,
} as const;

export const API_RETRY_CONFIG = {
  MAX_TRANSIENT_RETRIES: 1,
  RETRY_DELAY_MS: 600,
  MAX_ELAPSED_FOR_RETRY_MS: 15000,
} as const;

export const API_ENDPOINTS = {
  BOOKS: '/books/',
} as const;

export const API_HEADERS = {
  ACCEPT: 'application/json',
} as const;

export const API_QUERY_PARAMS = {
  SEARCH: 'search',
  PAGE: 'page',
  LANGUAGES: 'languages',
  SORT: 'sort',
  TOPIC: 'topic',
  IDS: 'ids',
} as const;

export const API_SORT_VALUES = {
  POPULAR: 'popular',
  ASCENDING: 'ascending',
  DESCENDING: 'descending',
} as const;

export type BookSortOption =
  (typeof API_SORT_VALUES)[keyof typeof API_SORT_VALUES];

export const HTTP_STATUS = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  SERVER_ERROR_MIN: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
} as const;

export const RETRYABLE_SERVER_STATUSES: readonly number[] = [
  HTTP_STATUS.BAD_GATEWAY,
  HTTP_STATUS.SERVICE_UNAVAILABLE,
  HTTP_STATUS.GATEWAY_TIMEOUT,
];
