import {
  API_SORT_VALUES,
  BookSortOption,
  LANGUAGE_ALL_VALUE,
  TOPIC_ALL_VALUE,
} from '../../../constants';
import {
  isNumericIdsQuery,
  normalizeNumericIds,
} from '../../../shared/utils/formatters';
import { Book } from '../types/book.types';
import { cleanBookTitle } from './bookMapper';

export function parseBookSearchQuery(trimmedQuery: string): {
  search?: string;
  ids?: string;
} {
  if (!trimmedQuery) {
    return {};
  }

  if (isNumericIdsQuery(trimmedQuery)) {
    return { ids: normalizeNumericIds(trimmedQuery) };
  }

  return { search: trimmedQuery };
}

export function sortBooksById(
  items: readonly Book[],
  sort: BookSortOption,
): Book[] {
  if (sort === API_SORT_VALUES.POPULAR) {
    return [...items];
  }
  return [...items].sort((a, b) =>
    sort === API_SORT_VALUES.ASCENDING ? a.id - b.id : b.id - a.id,
  );
}

export function parseLanguageFilterList(languageValue: string): string[] {
  const trimmed = languageValue.trim().toLowerCase();
  if (!trimmed || trimmed === LANGUAGE_ALL_VALUE) {
    return [];
  }

  const seen = new Set<string>();
  for (const part of trimmed.split(',')) {
    const code = part.trim().toLowerCase();
    if (code && code !== LANGUAGE_ALL_VALUE) {
      seen.add(code);
    }
  }

  return Array.from(seen).sort();
}

export function normalizeLanguageFilter(languageValue: string): string {
  const codes = parseLanguageFilterList(languageValue);
  return codes.length > 0 ? codes.join(',') : LANGUAGE_ALL_VALUE;
}

export function toggleLanguageFilterValue(
  currentValue: string,
  toggledCode: string,
): string {
  const normalizedCode = toggledCode.trim().toLowerCase();
  if (!normalizedCode || normalizedCode === LANGUAGE_ALL_VALUE) {
    return LANGUAGE_ALL_VALUE;
  }

  const currentSet = new Set(parseLanguageFilterList(currentValue));
  if (currentSet.has(normalizedCode)) {
    currentSet.delete(normalizedCode);
  } else {
    currentSet.add(normalizedCode);
  }

  if (currentSet.size === 0) {
    return LANGUAGE_ALL_VALUE;
  }

  return Array.from(currentSet).sort().join(',');
}

export function normalizeTopicFilter(topicValue: string): string {
  return topicValue.trim().toLowerCase();
}

export function filterBooksByLanguages(
  items: readonly Book[],
  languageValue: string,
): Book[] {
  const allowedCodes = parseLanguageFilterList(languageValue);
  if (allowedCodes.length === 0) {
    return [...items];
  }

  const allowedSet = new Set(allowedCodes.map(code => code.toUpperCase()));
  return items.filter(book =>
    book.languages.some(code => allowedSet.has(code.toUpperCase())),
  );
}

/** Filters books client-side by case-insensitive substring match against subjects and bookshelves. */
export function filterBooksByTopic(
  items: readonly Book[],
  topicValue: string,
): Book[] {
  const normalizedTopic = normalizeTopicFilter(topicValue);
  if (!normalizedTopic) {
    return [...items];
  }

  return items.filter(book => {
    const terms =
      book.topicTerms && book.topicTerms.length > 0
        ? book.topicTerms
        : (book.subjects ?? []);
    return terms.some(term => term.toLowerCase().includes(normalizedTopic));
  });
}

export interface QueryFallbackPlan {
  useFastCombinedBudget: boolean;
  omitLanguagesOnFallback: boolean;
  omitTopicOnFallback: boolean;
  omitSortOnFallback: boolean;
}

/** Determines combined-query failover behavior when multi-parameter Gutendex queries stall. */
export function resolveQueryFallbackPlan(params: {
  hasQuery: boolean;
  hasLanguageFilter: boolean;
  hasTopicFilter: boolean;
  sort: BookSortOption;
}): QueryFallbackPlan {
  const { hasQuery, hasLanguageFilter, hasTopicFilter, sort } = params;
  const hasCombinedFilters =
    (hasQuery && (hasLanguageFilter || hasTopicFilter)) ||
    (hasTopicFilter && hasLanguageFilter);
  const hasCombinedIdSort =
    sort !== API_SORT_VALUES.POPULAR &&
    (hasQuery || hasLanguageFilter || hasTopicFilter);

  const useFastCombinedBudget = hasCombinedFilters || hasCombinedIdSort;
  if (!useFastCombinedBudget) {
    return {
      useFastCombinedBudget: false,
      omitLanguagesOnFallback: false,
      omitTopicOnFallback: false,
      omitSortOnFallback: false,
    };
  }

  // When topic is paired only with languages, keep the fast topic server query and filter languages locally.
  const omitLanguagesOnFallback =
    hasLanguageFilter && (hasQuery || hasTopicFilter);
  const omitTopicOnFallback = hasTopicFilter && hasQuery;
  const omitSortOnFallback = sort !== API_SORT_VALUES.POPULAR;

  return {
    useFastCombinedBudget: true,
    omitLanguagesOnFallback,
    omitTopicOnFallback,
    omitSortOnFallback,
  };
}

/** Applies any active client-side fallback filters in a single reusable pass. */
export function applyLocalFallbackFilters(
  items: readonly Book[],
  options: {
    language: string;
    topic: string;
    filterLanguages: boolean;
    filterTopic: boolean;
  },
): Book[] {
  let result = [...items];
  if (options.filterLanguages) {
    result = filterBooksByLanguages(result, options.language);
  }
  if (options.filterTopic) {
    result = filterBooksByTopic(result, options.topic);
  }
  return result;
}

export function buildBookSearchSignature(
  query: string,
  sort: BookSortOption,
  language: string,
  topic: string = TOPIC_ALL_VALUE,
): string {
  return `${query}::${sort}::${normalizeLanguageFilter(language)}::${normalizeTopicFilter(topic)}`;
}

export function buildBookWorkKey(book: Book): string {
  const normalizedTitle = cleanBookTitle(book.title)
    .replace(/[:;,.!?'"()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  const normalizedAuthors =
    book.authorDetails.length > 0
      ? book.authorDetails
          .map(entry =>
            entry
              .replace(/\s*\([^)]*\)\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase(),
          )
          .filter(Boolean)
          .sort()
          .join('|')
      : book.authorDisplay.replace(/\s+/g, ' ').trim().toLowerCase();

  const normalizedLanguages = [...book.languages]
    .map(lang => lang.trim().toUpperCase())
    .filter(Boolean)
    .sort()
    .join(',');

  return `${normalizedTitle}::${normalizedAuthors}::${normalizedLanguages}`;
}

export function dedupeBooks(
  items: readonly Book[],
  seenIds: Set<number>,
  seenWorkKeys?: Set<string>,
): Book[] {
  const unique: Book[] = [];
  for (const item of items) {
    if (seenIds.has(item.id)) {
      continue;
    }

    const workKey = seenWorkKeys ? buildBookWorkKey(item) : null;
    if (workKey !== null && seenWorkKeys?.has(workKey)) {
      seenIds.add(item.id);
      continue;
    }

    seenIds.add(item.id);
    if (workKey !== null) {
      seenWorkKeys?.add(workKey);
    }
    unique.push(item);
  }
  return unique;
}
