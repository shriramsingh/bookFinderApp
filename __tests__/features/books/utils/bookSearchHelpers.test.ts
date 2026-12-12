import { API_SORT_VALUES } from '../../../../src/constants';
import { mapBookDtoToBook } from '../../../../src/features/books/utils/bookMapper';
import {
  buildBookSearchSignature,
  dedupeBooks,
  parseBookSearchQuery,
  sortBooksById,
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

  it('builds signatures and deduplicates items using seenIds set', () => {
    expect(buildBookSearchSignature('holmes', API_SORT_VALUES.ASCENDING, 'en')).toBe(
      'holmes::ascending::en',
    );

    const seen = new Set<number>([prideBook.id]);
    expect(dedupeBooks([prideBook, sherlockBook, sherlockBook], seen)).toEqual([
      sherlockBook,
    ]);
    expect(seen.has(sherlockBook.id)).toBe(true);
  });
});
