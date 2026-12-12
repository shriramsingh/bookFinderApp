import { API_SORT_VALUES, BookSortOption } from '../../../constants';
import {
  isNumericIdsQuery,
  normalizeNumericIds,
} from '../../../shared/utils/formatters';
import { Book } from '../types/book.types';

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

export function buildBookSearchSignature(
  query: string,
  sort: BookSortOption,
  language: string,
): string {
  return `${query}::${sort}::${language}`;
}

export function dedupeBooks(
  items: readonly Book[],
  seenIds: Set<number>,
): Book[] {
  const unique: Book[] = [];
  for (const item of items) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}
