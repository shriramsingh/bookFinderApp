import { BOOK_DETAIL_CONFIG, BOOK_FORMAT_MIME_TYPES } from '../../../constants';
import {
  formatAuthors,
  formatAuthorsDetailed,
  formatDownloadCount,
  formatLanguageCodes,
} from '../../../shared/utils/formatters';
import {
  Book,
  BookPage,
  GutendexBookDto,
  GutendexBooksResponseDto,
} from '../types/book.types';

function pickFormatUrl(
  formats: Record<string, string | undefined> | undefined,
  mimePrefix: string,
): string | null {
  if (!formats) {
    return null;
  }

  const exact = formats[mimePrefix];
  if (typeof exact === 'string' && exact.trim().length > 0) {
    return exact.trim();
  }

  const matchingKey = Object.keys(formats).find(key =>
    key.toLowerCase().startsWith(mimePrefix.toLowerCase()),
  );
  if (!matchingKey) {
    return null;
  }

  const fallback = formats[matchingKey];
  return typeof fallback === 'string' && fallback.trim().length > 0
    ? fallback.trim()
    : null;
}

export function parseNextPageFromUrl(nextUrl: string | null): number | null {
  if (!nextUrl) {
    return null;
  }

  const match = nextUrl.match(/[?&]page=(\d+)/);
  if (!match) {
    return null;
  }

  const parsed = Number.parseInt(match[1], 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function cleanBookTitle(rawTitle?: string): string {
  if (!rawTitle) {
    return '';
  }

  return rawTitle
    .replace(/\s*:\s*\$b\s*/gi, ': ')
    .replace(/\s*\$b\s*/gi, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function appendUniqueTerms(
  target: string[],
  seen: Set<string>,
  entries: readonly string[] | undefined,
  stripCategoryPrefix: boolean,
  maxItems?: number,
): void {
  if (!Array.isArray(entries)) {
    return;
  }

  for (const entry of entries) {
    if (maxItems !== undefined && target.length >= maxItems) {
      break;
    }
    if (typeof entry !== 'string') {
      continue;
    }

    const cleaned = (
      stripCategoryPrefix ? entry.replace(/^Category:\s*/i, '') : entry
    ).trim();
    if (!cleaned) {
      continue;
    }

    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    target.push(cleaned);
  }
}

function collectMetadataTerms(
  subjects?: readonly string[],
  bookshelves?: readonly string[],
  maxItems?: number,
): string[] {
  const seen = new Set<string>();
  const collected: string[] = [];

  appendUniqueTerms(collected, seen, subjects, false, maxItems);
  appendUniqueTerms(collected, seen, bookshelves, true, maxItems);

  return collected;
}

export function mapBookDtoToBook(dto: GutendexBookDto): Book {
  const safeAuthors = Array.isArray(dto.authors) ? dto.authors : [];
  const safeLanguages = Array.isArray(dto.languages) ? dto.languages : [];
  const downloadCount =
    typeof dto.download_count === 'number' ? dto.download_count : 0;

  return {
    id: dto.id,
    title: cleanBookTitle(dto.title),
    authorDisplay: formatAuthors(safeAuthors),
    authorDetails: formatAuthorsDetailed(safeAuthors),
    languages: formatLanguageCodes(safeLanguages),
    downloadCount,
    downloadCountFormatted: formatDownloadCount(downloadCount),
    coverUrl:
      pickFormatUrl(dto.formats, BOOK_FORMAT_MIME_TYPES.COVER_JPEG) ??
      pickFormatUrl(dto.formats, BOOK_FORMAT_MIME_TYPES.COVER_PNG),
    htmlReaderUrl: pickFormatUrl(
      dto.formats,
      BOOK_FORMAT_MIME_TYPES.HTML_READER,
    ),
    epubUrl: pickFormatUrl(dto.formats, BOOK_FORMAT_MIME_TYPES.EPUB),
    subjects: collectMetadataTerms(
      dto.subjects,
      dto.bookshelves,
      BOOK_DETAIL_CONFIG.MAX_SUBJECTS_SHOWN,
    ),
    topicTerms: collectMetadataTerms(dto.subjects, dto.bookshelves),
  };
}

export function mapBooksResponseToPage(
  dto: GutendexBooksResponseDto,
): BookPage {
  const safeResults = Array.isArray(dto.results) ? dto.results : [];

  return {
    items: safeResults.map(mapBookDtoToBook),
    nextPage: parseNextPageFromUrl(dto.next),
    totalCount: typeof dto.count === 'number' ? dto.count : safeResults.length,
  };
}
