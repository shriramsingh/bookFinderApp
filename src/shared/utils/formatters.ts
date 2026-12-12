import { STRINGS } from '../../constants';

export interface AuthorSummary {
  name: string;
  birth_year?: number | null;
  death_year?: number | null;
}

export function formatAuthorName(rawName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return '';
  }

  const commaIndex = trimmed.indexOf(',');
  if (commaIndex === -1) {
    return trimmed;
  }

  const lastName = trimmed.slice(0, commaIndex).trim();
  const firstName = trimmed.slice(commaIndex + 1).trim();

  if (!firstName) {
    return lastName;
  }
  if (!lastName) {
    return firstName;
  }

  return `${firstName} ${lastName}`;
}

export function formatAuthors(authors: readonly AuthorSummary[]): string {
  const formatted = authors
    .map(author => formatAuthorName(author.name))
    .filter(name => name.length > 0);

  return formatted.length > 0 ? formatted.join(', ') : STRINGS.book.unknownAuthor;
}

export function formatAuthorsDetailed(
  authors: readonly AuthorSummary[],
): string[] {
  const detailed = authors
    .map(author => {
      const name = formatAuthorName(author.name);
      if (!name) {
        return '';
      }

      const birth = author.birth_year;
      const death = author.death_year;
      if (birth != null && death != null) {
        return `${name} (${birth}–${death})`;
      }
      if (birth != null) {
        return `${name} (${birth}–)`;
      }
      if (death != null) {
        return `${name} (–${death})`;
      }
      return name;
    })
    .filter(entry => entry.length > 0);

  return detailed.length > 0 ? detailed : [STRINGS.book.unknownAuthor];
}

export function formatLanguageCodes(languages: readonly string[]): string[] {
  const seen = new Set<string>();
  const formatted: string[] = [];

  for (const lang of languages) {
    const code = lang.trim().toUpperCase();
    if (code && !seen.has(code)) {
      seen.add(code);
      formatted.push(code);
    }
  }

  return formatted.length > 0 ? formatted : [STRINGS.book.unknownLanguage];
}

export function formatLanguageName(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!normalized || normalized === STRINGS.book.unknownLanguage) {
    return STRINGS.book.unknownLanguage;
  }

  return STRINGS.filters.languageNames[normalized] ?? normalized;
}

export function formatLanguageWithCode(code: string): string {
  const normalized = code.trim().toUpperCase();
  const fullName = formatLanguageName(normalized);
  if (fullName === normalized || fullName === STRINGS.book.unknownLanguage) {
    return fullName;
  }
  return `${fullName} (${normalized})`;
}

export function formatDownloadCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) {
    return '0';
  }
  return Math.floor(count).toLocaleString('en-US');
}

const NUMERIC_IDS_PATTERN = /^\d+(?:\s*,\s*\d+)*$/;

export function isNumericIdsQuery(query: string): boolean {
  const trimmed = query.trim();
  return trimmed.length > 0 && NUMERIC_IDS_PATTERN.test(trimmed);
}

export function normalizeNumericIds(query: string): string {
  return query.trim().replace(/\s+/g, '');
}
