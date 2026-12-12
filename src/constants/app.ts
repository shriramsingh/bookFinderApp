import { API_SORT_VALUES, BookSortOption } from './api';
import { STRINGS } from './strings';

export const SEARCH_CONFIG = {
  DEBOUNCE_MS: 400,
  INITIAL_PAGE: 1,
  SLOW_LOADING_HINT_MS: 5000,
  SLOW_LOADING_SECONDARY_HINT_MS: 15000,
} as const;

export const CACHE_CONFIG = {
  TTL_MS: 180000,
  MAX_ENTRIES: 20,
  MAX_ITEMS_PER_ENTRY: 64,
} as const;

export const RESPONSIVE_LAYOUT = {
  CONTENT_MAX_WIDTH: 760,
  MODAL_MAX_WIDTH: 600,
  TOAST_MAX_WIDTH: 560,
  COMPACT_SCREEN_WIDTH: 360,
  TABLET_MIN_WIDTH: 680,
  COMPACT_COVER_WIDTH: 58,
  COMPACT_COVER_HEIGHT: 87,
  COMPACT_MODAL_COVER_WIDTH: 84,
  COMPACT_MODAL_COVER_HEIGHT: 126,
  COMPACT_MAX_LANGUAGE_BADGES: 2,
} as const;

export const FLATLIST_CONFIG = {
  END_REACHED_THRESHOLD: 0.4,
  INITIAL_NUM_TO_RENDER: 10,
  MAX_TO_RENDER_PER_BATCH: 10,
  WINDOW_SIZE: 7,
} as const;

export const TOAST_CONFIG = {
  DEFAULT_DURATION_MS: 3500,
  ERROR_DURATION_MS: 5000,
  ANIMATION_DURATION_MS: 220,
  MAX_VISIBLE: 2,
} as const;

export const BOOK_CARD_LAYOUT = {
  CARD_HEIGHT: 132,
  CARD_GAP: 12,
  ITEM_STRIDE: 144,
  COVER_WIDTH: 68,
  COVER_HEIGHT: 102,
  MODAL_COVER_WIDTH: 112,
  MODAL_COVER_HEIGHT: 168,
  TITLE_MAX_LINES: 2,
  AUTHOR_MAX_LINES: 1,
  MAX_LANGUAGE_BADGES: 3,
  MAX_FONT_SCALE: 1.25,
} as const;

export const BOOK_FORMAT_MIME_TYPES = {
  COVER_JPEG: 'image/jpeg',
  COVER_PNG: 'image/png',
  HTML_READER: 'text/html',
  EPUB: 'application/epub+zip',
} as const;

export interface SortChipOption {
  value: BookSortOption;
  label: string;
  fullLabel: string;
  description: string;
}

export const SORT_OPTIONS: readonly SortChipOption[] = [
  {
    value: API_SORT_VALUES.POPULAR,
    label: STRINGS.filters.sort.popular,
    fullLabel: STRINGS.filters.sortDetailed.popular.label,
    description: STRINGS.filters.sortDetailed.popular.description,
  },
  {
    value: API_SORT_VALUES.ASCENDING,
    label: STRINGS.filters.sort.ascending,
    fullLabel: STRINGS.filters.sortDetailed.ascending.label,
    description: STRINGS.filters.sortDetailed.ascending.description,
  },
  {
    value: API_SORT_VALUES.DESCENDING,
    label: STRINGS.filters.sort.descending,
    fullLabel: STRINGS.filters.sortDetailed.descending.label,
    description: STRINGS.filters.sortDetailed.descending.description,
  },
];

export interface LanguageChipOption {
  value: string;
  label: string;
}

export const LANGUAGE_ALL_VALUE = 'all';

export const LANGUAGE_OPTIONS: readonly LanguageChipOption[] = [
  { value: LANGUAGE_ALL_VALUE, label: STRINGS.filters.languages.all },
  { value: 'en', label: STRINGS.filters.languages.en },
  { value: 'fr', label: STRINGS.filters.languages.fr },
  { value: 'de', label: STRINGS.filters.languages.de },
  { value: 'es', label: STRINGS.filters.languages.es },
  { value: 'it', label: STRINGS.filters.languages.it },
  { value: 'pt', label: STRINGS.filters.languages.pt },
  { value: 'nl', label: STRINGS.filters.languages.nl },
  { value: 'fi', label: STRINGS.filters.languages.fi },
];
