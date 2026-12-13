import { BookSortOption } from '../../../constants';

export interface GutendexPersonDto {
  name: string;
  birth_year: number | null;
  death_year: number | null;
}

export interface GutendexBookDto {
  id: number;
  title: string;
  authors: GutendexPersonDto[];
  languages: string[];
  download_count: number;
  formats: Record<string, string | undefined>;
  subjects?: string[];
  bookshelves?: string[];
}

export interface GutendexBooksResponseDto {
  count: number;
  next: string | null;
  previous: string | null;
  results: GutendexBookDto[];
}

export interface BooksQueryParams {
  search?: string;
  page?: number;
  languages?: string;
  sort?: BookSortOption;
  topic?: string;
  ids?: string;
  signal?: AbortSignal;
  showErrorToast?: boolean;
  timeoutMs?: number;
  skipTransientRetry?: boolean;
}

export interface Book {
  id: number;
  title: string;
  authorDisplay: string;
  authorDetails: string[];
  languages: string[];
  downloadCount: number;
  downloadCountFormatted: string;
  coverUrl: string | null;
  htmlReaderUrl: string | null;
  epubUrl: string | null;
  subjects?: readonly string[];
  topicTerms?: readonly string[];
}

export interface BookPage {
  items: Book[];
  nextPage: number | null;
  totalCount: number;
}
