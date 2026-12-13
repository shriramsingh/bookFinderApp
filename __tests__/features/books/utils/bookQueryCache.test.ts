import { createBookQueryCache } from '../../../../src/features/books/utils/bookQueryCache';
import { sherlockBookDto, prideBookDto } from '../../../fixtures/bookFixtures';
import { mapBookDtoToBook } from '../../../../src/features/books/utils/bookMapper';

const prideBook = mapBookDtoToBook(prideBookDto);
const sherlockBook = mapBookDtoToBook(sherlockBookDto);

describe('bookQueryCache', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('stores and returns fresh entries and expires stale entries by TTL', () => {
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(1000);
    const cache = createBookQueryCache({
      ttlMs: 5000,
      maxEntries: 5,
      maxItemsPerEntry: 10,
    });

    cache.set('holmes::popular::all::', {
      items: [sherlockBook],
      totalCount: 1,
      nextPage: null,
      loadedPages: [1],
      seenIds: [sherlockBook.id],
      seenWorkKeys: ['the adventures of sherlock holmes::arthur conan doyle::EN'],
      duplicatesRemoved: 2,
      cachedAt: 1000,
    });

    nowSpy.mockReturnValue(4500);
    const cached = cache.get('holmes::popular::all::');
    expect(cached?.items).toEqual([sherlockBook]);
    expect(cached?.seenWorkKeys).toEqual([
      'the adventures of sherlock holmes::arthur conan doyle::EN',
    ]);
    expect(cached?.duplicatesRemoved).toBe(2);

    nowSpy.mockReturnValue(6500);
    expect(cache.get('holmes::popular::all::')).toBeNull();
  });

  it('evicts least-recently-used keys and skips entries exceeding maxItemsPerEntry', () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    const cache = createBookQueryCache({
      ttlMs: 60000,
      maxEntries: 2,
      maxItemsPerEntry: 1,
    });

    cache.set('k1', {
      items: [prideBook],
      totalCount: 1,
      nextPage: null,
      loadedPages: [1],
      seenIds: [prideBook.id],
      cachedAt: 1000,
    });
    cache.set('k2', {
      items: [sherlockBook],
      totalCount: 1,
      nextPage: null,
      loadedPages: [1],
      seenIds: [sherlockBook.id],
      cachedAt: 1000,
    });

    // Touch k1 so k2 becomes the least-recently-used entry.
    expect(cache.get('k1')?.items).toEqual([prideBook]);

    cache.set('k3', {
      items: [prideBook],
      totalCount: 1,
      nextPage: null,
      loadedPages: [1],
      seenIds: [prideBook.id],
      cachedAt: 1000,
    });

    expect(cache.get('k2')).toBeNull();
    expect(cache.get('k1')).not.toBeNull();
    expect(cache.get('k3')).not.toBeNull();

    // Entry with 2 items exceeds maxItemsPerEntry=1 and should not be cached.
    cache.set('oversized', {
      items: [prideBook, sherlockBook],
      totalCount: 2,
      nextPage: null,
      loadedPages: [1],
      seenIds: [prideBook.id, sherlockBook.id],
      cachedAt: 1000,
    });
    expect(cache.get('oversized')).toBeNull();
  });
});
