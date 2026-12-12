import { STRINGS } from '../../../src/constants';
import {
  formatAuthorName,
  formatAuthors,
  formatAuthorsDetailed,
  formatDownloadCount,
  formatLanguageCodes,
  formatLanguageName,
  formatLanguageWithCode,
  isNumericIdsQuery,
  normalizeNumericIds,
} from '../../../src/shared/utils/formatters';

describe('formatters', () => {
  it('converts "Last, First" author format to "First Last"', () => {
    expect(formatAuthorName('Doyle, Arthur Conan')).toBe('Arthur Conan Doyle');
    expect(formatAuthorName('Plato')).toBe('Plato');
    expect(formatAuthorName('  ')).toBe('');
  });

  it('formats author list or returns unknown author fallback', () => {
    expect(
      formatAuthors([
        { name: 'Austen, Jane' },
        { name: 'Brontë, Charlotte' },
      ]),
    ).toBe('Jane Austen, Charlotte Brontë');
    expect(formatAuthors([])).toBe(STRINGS.book.unknownAuthor);
  });

  it('formats detailed authors with lifespan years when present', () => {
    expect(
      formatAuthorsDetailed([
        { name: 'Doyle, Arthur Conan', birth_year: 1859, death_year: 1930 },
        { name: 'Homer', birth_year: null, death_year: null },
      ]),
    ).toEqual(['Arthur Conan Doyle (1859–1930)', 'Homer']);
  });

  it('normalizes and deduplicates language codes', () => {
    expect(formatLanguageCodes(['en', 'FR', 'en', ' '])).toEqual(['EN', 'FR']);
    expect(formatLanguageCodes([])).toEqual([STRINGS.book.unknownLanguage]);
  });

  it('formats full language names and labels with code', () => {
    expect(formatLanguageName('en')).toBe('English');
    expect(formatLanguageName('FR')).toBe('French');
    expect(formatLanguageName('xx')).toBe('XX');
    expect(formatLanguageName('')).toBe(STRINGS.book.unknownLanguage);

    expect(formatLanguageWithCode('en')).toBe('English (EN)');
    expect(formatLanguageWithCode('fi')).toBe('Finnish (FI)');
    expect(formatLanguageWithCode('xx')).toBe('XX');
    expect(formatLanguageWithCode('')).toBe(STRINGS.book.unknownLanguage);
  });

  it('formats download counts safely', () => {
    expect(formatDownloadCount(96353)).toBe('96,353');
    expect(formatDownloadCount(-5)).toBe('0');
    expect(formatDownloadCount(Number.NaN)).toBe('0');
  });

  it('detects and normalizes numeric Gutenberg ID queries', () => {
    expect(isNumericIdsQuery('1342')).toBe(true);
    expect(isNumericIdsQuery('1342, 11, 84')).toBe(true);
    expect(isNumericIdsQuery('sherlock 1342')).toBe(false);
    expect(isNumericIdsQuery('   ')).toBe(false);
    expect(normalizeNumericIds(' 1342, 11 , 84 ')).toBe('1342,11,84');
  });
});
