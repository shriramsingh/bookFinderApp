import {
  API_SORT_VALUES,
  LANGUAGE_ALL_VALUE,
} from '../../../../src/constants';
import { mapBookDtoToBook } from '../../../../src/features/books/utils/bookMapper';
import {
  applyLocalFallbackFilters,
  buildBookSearchSignature,
  buildBookWorkKey,
  dedupeBooks,
  filterBooksByLanguages,
  filterBooksByTopic,
  normalizeLanguageFilter,
  parseBookSearchQuery,
  parseLanguageFilterList,
  resolveQueryFallbackPlan,
  sortBooksById,
  toggleLanguageFilterValue,
} from '../../../../src/features/books/utils/bookSearchHelpers';
import { prideBookDto, sherlockBookDto } from '../../../fixtures/bookFixtures';

const prideBook = mapBookDtoToBook(prideBookDto);
const sherlockBook = mapBookDtoToBook(sherlockBookDto);

describe('bookSearchHelpers', () => {
  it('routes numeric IDs and text queries properly', () => {
    expect(parseBookSearchQuery('')).toEqual({});
    expect(parseBookSearchQuery('1342')).toEqual({ ids: '1342' });
    expect(parseBookSearchQuery('1342, 1661 , 84')).toEqual({
      ids: '1342,1661,84',
    });
    expect(parseBookSearchQuery('sherlock holmes')).toEqual({
      search: 'sherlock holmes',
    });
  });

  it('sorts books by ID ascending, descending, or preserves popular order', () => {
    const items = [sherlockBook, prideBook]; // IDs: 1661, 1342
    expect(sortBooksById(items, API_SORT_VALUES.POPULAR).map(b => b.id)).toEqual([
      1661, 1342,
    ]);
    expect(
      sortBooksById(items, API_SORT_VALUES.ASCENDING).map(b => b.id),
    ).toEqual([1342, 1661]);
    expect(
      sortBooksById(items, API_SORT_VALUES.DESCENDING).map(b => b.id),
    ).toEqual([1661, 1342]);
  });

  it('normalizes multi-language filters and canonical signatures', () => {
    expect(normalizeLanguageFilter('fr, en , fr')).toBe('en,fr');
    expect(normalizeLanguageFilter('')).toBe(LANGUAGE_ALL_VALUE);
    expect(parseLanguageFilterList('fr,en')).toEqual(['en', 'fr']);
    expect(toggleLanguageFilterValue(LANGUAGE_ALL_VALUE, 'fr')).toBe('fr');
    expect(toggleLanguageFilterValue('fr', 'en')).toBe('en,fr');
    expect(toggleLanguageFilterValue('en,fr', 'en')).toBe('fr');
    expect(toggleLanguageFilterValue('fr', 'fr')).toBe(LANGUAGE_ALL_VALUE);
    expect(toggleLanguageFilterValue('en,fr', LANGUAGE_ALL_VALUE)).toBe(
      LANGUAGE_ALL_VALUE,
    );

    expect(
      buildBookSearchSignature(
        'holmes',
        API_SORT_VALUES.ASCENDING,
        'fr,en',
        'Children',
      ),
    ).toBe('holmes::ascending::en,fr::children');
  });

  it('deduplicates by ID and canonical work+language key while preserving distinct translations and adaptations', () => {
    const alternateEdition = {
      ...prideBook,
      id: 42671,
      downloadCount: 13643,
      downloadCountFormatted: '13,643',
    };
    const audiobookEdition = {
      ...prideBook,
      id: 26301,
      title: '  pride and   prejudice ',
      downloadCount: 9838,
      downloadCountFormatted: '9,838',
    };
    const frenchTranslation = {
      ...prideBook,
      id: 55555,
      languages: ['FR'],
    };
    const stageAdaptation = {
      ...prideBook,
      id: 37431,
      title: "Pride and Prejudice, a play founded on Jane Austen's novel",
    };

    const seenIds = new Set<number>();
    const seenWorkKeys = new Set<string>();

    const deduped = dedupeBooks(
      [
        prideBook,
        alternateEdition,
        audiobookEdition,
        frenchTranslation,
        stageAdaptation,
        sherlockBook,
        sherlockBook,
      ],
      seenIds,
      seenWorkKeys,
    );

    expect(deduped.map(book => book.id)).toEqual([
      prideBook.id,
      55555,
      37431,
      sherlockBook.id,
    ]);
    expect(seenIds.has(42671)).toBe(true);
    expect(seenIds.has(26301)).toBe(true);
    expect(seenWorkKeys.has(buildBookWorkKey(prideBook))).toBe(true);

    // When seenWorkKeys is omitted (e.g. explicit ?ids= lookup), different IDs remain distinct.
    expect(
      dedupeBooks([prideBook, alternateEdition], new Set<number>()).map(
        b => b.id,
      ),
    ).toEqual([prideBook.id, 42671]);
  });

  it('filters books by single or multiple language codes', () => {
    const germanBook = { ...sherlockBook, id: 700, languages: ['DE'] };
    const frenchBook = { ...sherlockBook, id: 701, languages: ['FR'] };

    expect(
      filterBooksByLanguages(
        [sherlockBook, germanBook, frenchBook],
        'en,fr',
      ).map(b => b.id),
    ).toEqual([sherlockBook.id, 701]);

    expect(
      filterBooksByLanguages(
        [sherlockBook, germanBook, frenchBook],
        LANGUAGE_ALL_VALUE,
      ),
    ).toHaveLength(3);
  });

  it('filters books by topic using topicTerms or subjects fallback', () => {
    const childrenBook = {
      ...prideBook,
      id: 11,
      subjects: ['Fantasy fiction'],
      topicTerms: ['Fantasy fiction', "Children's Literature"],
    };
    const fallbackSubjectsBook = {
      ...sherlockBook,
      subjects: ['Mystery fiction'],
    };

    expect(
      filterBooksByTopic([childrenBook, fallbackSubjectsBook], 'children').map(
        b => b.id,
      ),
    ).toEqual([11]);
    expect(
      filterBooksByTopic([childrenBook, fallbackSubjectsBook], 'mystery').map(
        b => b.id,
      ),
    ).toEqual([1661]);
    expect(
      filterBooksByTopic([childrenBook, fallbackSubjectsBook], ''),
    ).toHaveLength(2);
  });

  it('resolves combined query fallback plans accurately across search, topic, language, and sort', () => {
    expect(
      resolveQueryFallbackPlan({
        hasQuery: false,
        hasLanguageFilter: false,
        hasTopicFilter: true,
        sort: API_SORT_VALUES.POPULAR,
      }),
    ).toEqual({
      useFastCombinedBudget: false,
      omitLanguagesOnFallback: false,
      omitTopicOnFallback: false,
      omitSortOnFallback: false,
    });

    expect(
      resolveQueryFallbackPlan({
        hasQuery: false,
        hasLanguageFilter: true,
        hasTopicFilter: true,
        sort: API_SORT_VALUES.POPULAR,
      }),
    ).toEqual({
      useFastCombinedBudget: true,
      omitLanguagesOnFallback: true,
      omitTopicOnFallback: false,
      omitSortOnFallback: false,
    });

    expect(
      resolveQueryFallbackPlan({
        hasQuery: true,
        hasLanguageFilter: true,
        hasTopicFilter: true,
        sort: API_SORT_VALUES.DESCENDING,
      }),
    ).toEqual({
      useFastCombinedBudget: true,
      omitLanguagesOnFallback: true,
      omitTopicOnFallback: true,
      omitSortOnFallback: true,
    });

    const filtered = applyLocalFallbackFilters(
      [
        {
          ...sherlockBook,
          id: 10,
          languages: ['FR'],
          topicTerms: ['Mystery fiction'],
        },
        {
          ...prideBook,
          id: 20,
          languages: ['DE'],
          topicTerms: ['Mystery fiction'],
        },
      ],
      {
        language: 'fr,en',
        topic: 'mystery',
        filterLanguages: true,
        filterTopic: true,
      },
    );
    expect(filtered.map(b => b.id)).toEqual([10]);
  });
});
