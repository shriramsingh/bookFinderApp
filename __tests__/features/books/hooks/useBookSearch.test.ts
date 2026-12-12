import NetInfo from '@react-native-community/netinfo';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { SEARCH_CONFIG, STRINGS } from '../../../../src/constants';
import * as booksApi from '../../../../src/features/books/api/booksApi';
import { useBookSearch } from '../../../../src/features/books/hooks/useBookSearch';
import { BookPage, BooksQueryParams } from '../../../../src/features/books/types/book.types';
import { AppApiError } from '../../../../src/services/api';
import { resetNetworkStatusForTests } from '../../../../src/services/network';
import { getActiveToasts, toast } from '../../../../src/shared/toast';
import { prideBookDto, sherlockBookDto } from '../../../fixtures/bookFixtures';
import { mapBookDtoToBook } from '../../../../src/features/books/utils/bookMapper';

const sherlockBook = mapBookDtoToBook(sherlockBookDto);
const prideBook = mapBookDtoToBook(prideBookDto);

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useBookSearch', () => {
  let fetchBooksSpy: jest.SpyInstance<Promise<BookPage>, [BooksQueryParams]>;

  beforeEach(() => {
    jest.useFakeTimers();
    fetchBooksSpy = jest.spyOn(booksApi, 'fetchBooks');
  });

  afterEach(() => {
    toast.clear();
    resetNetworkStatusForTests();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('loads initial popular catalog on mount', async () => {
    fetchBooksSpy.mockResolvedValueOnce({
      items: [prideBook],
      nextPage: 2,
      totalCount: 500,
    });

    const { result } = renderHook(() => useBookSearch());

    expect(result.current.isInitialLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isInitialLoading).toBe(false);
    });

    expect(result.current.books).toEqual([prideBook]);
    expect(result.current.totalCount).toBe(500);
    expect(result.current.hasNextPage).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('debounces search input and cancels outdated requests when search changes', async () => {
    const firstDeferred = createDeferred<BookPage>();
    const secondDeferred = createDeferred<BookPage>();
    const thirdDeferred = createDeferred<BookPage>();

    fetchBooksSpy
      .mockImplementationOnce(() => firstDeferred.promise)
      .mockImplementationOnce(() => secondDeferred.promise)
      .mockImplementationOnce(() => thirdDeferred.promise);

    const { result } = renderHook(() => useBookSearch());

    // Resolve initial mount request.
    await act(async () => {
      firstDeferred.resolve({ items: [prideBook], nextPage: 2, totalCount: 100 });
    });
    expect(result.current.books).toEqual([prideBook]);

    // Rapid typing should debounce into a single request for "holmes".
    act(() => {
      result.current.setSearchQuery('h');
      result.current.setSearchQuery('ho');
      result.current.setSearchQuery('holmes');
    });

    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);
    const secondCallArgs = fetchBooksSpy.mock.calls[1][0];
    expect(secondCallArgs.search).toBe('holmes');
    expect(secondCallArgs.signal?.aborted).toBe(false);

    // While "holmes" is still in flight, user changes query to "dickens".
    act(() => {
      result.current.setSearchQuery('dickens');
    });

    // Previous in-flight request must be aborted immediately.
    expect(secondCallArgs.signal?.aborted).toBe(true);

    // Even if the stale "holmes" response resolves late, it must be ignored.
    await act(async () => {
      secondDeferred.resolve({
        items: [sherlockBook],
        nextPage: null,
        totalCount: 1,
      });
    });

    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    expect(fetchBooksSpy).toHaveBeenCalledTimes(3);
    const dickensBook = { ...prideBook, id: 766, title: 'David Copperfield' };
    await act(async () => {
      thirdDeferred.resolve({
        items: [dickensBook],
        nextPage: null,
        totalCount: 1,
      });
    });

    expect(result.current.books).toEqual([dickensBook]);
    expect(result.current.hasNextPage).toBe(false);
  });

  it('prevents duplicate pages and deduplicates duplicate book entries on infinite scroll', async () => {
    const page2Deferred = createDeferred<BookPage>();

    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: 2,
        totalCount: 2,
      })
      .mockImplementationOnce(() => page2Deferred.promise);

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.isInitialLoading).toBe(false);
    });

    // Trigger loadMore twice synchronously; only one page-2 fetch should fire.
    act(() => {
      result.current.loadMore();
      result.current.loadMore();
    });

    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);
    expect(fetchBooksSpy.mock.calls[1][0].page).toBe(2);

    // Page 2 returns a duplicate of prideBook plus sherlockBook, and nextPage=null.
    await act(async () => {
      page2Deferred.resolve({
        items: [prideBook, sherlockBook],
        nextPage: null,
        totalCount: 2,
      });
    });

    expect(result.current.books).toEqual([prideBook, sherlockBook]);
    expect(result.current.hasNextPage).toBe(false);

    // Calling loadMore at end-of-list should not trigger any extra fetch.
    act(() => {
      result.current.loadMore();
    });
    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);
  });

  it('handles initial failure with retry and pagination failure without wiping existing books', async () => {
    fetchBooksSpy
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'OFFLINE',
          message: STRINGS.errors.offline,
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: 2,
        totalCount: 2,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'TIMEOUT',
          message: 'Page 2 timed out',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [sherlockBook],
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.error).toEqual({
        code: 'OFFLINE',
        message: STRINGS.errors.offline,
        status: undefined,
        isRetryable: true,
      });
    });
    expect(result.current.books).toEqual([]);

    // Retry initial load -> succeeds with page 1.
    await act(async () => {
      result.current.retryInitial();
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });
    expect(result.current.error).toBeNull();

    // Scroll to page 2 -> fails, but keeps existing page 1 books.
    await act(async () => {
      result.current.loadMore();
    });

    await waitFor(() => {
      expect(result.current.loadMoreError).toMatchObject({
        code: 'TIMEOUT',
        message: 'Page 2 timed out',
      });
    });
    expect(result.current.books).toEqual([prideBook]);
    expect(result.current.error).toBeNull();

    // Auto loadMore should pause while loadMoreError is active.
    act(() => {
      result.current.loadMore();
    });
    expect(fetchBooksSpy).toHaveBeenCalledTimes(3);

    // Retry pagination -> appends page 2.
    await act(async () => {
      result.current.retryLoadMore();
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook, sherlockBook]);
    });
    expect(result.current.loadMoreError).toBeNull();
    expect(result.current.hasNextPage).toBe(false);
  });

  it('tracks refreshError separately from loadMoreError and recovers on refresh retry', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER_UNREACHABLE',
          message: 'Refresh failed',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [prideBook, sherlockBook],
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.refreshError).toMatchObject({
        code: 'SERVER_UNREACHABLE',
        message: 'Refresh failed',
      });
    });
    expect(result.current.loadMoreError).toBeNull();
    expect(result.current.books).toEqual([prideBook]);
    expect(getActiveToasts()[0]).toMatchObject({
      type: 'error',
      message: 'Refresh failed',
    });

    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.refreshError).toBeNull();
      expect(result.current.books).toEqual([prideBook, sherlockBook]);
    });
    expect(getActiveToasts()[0]).toMatchObject({
      type: 'success',
      message: STRINGS.toast.messages.refreshSuccess,
    });
  });

  it('keeps loading state active when refreshing from an empty error screen', async () => {
    const refreshDeferred = createDeferred<BookPage>();

    fetchBooksSpy
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'TIMEOUT',
          message: 'Timed out',
          isRetryable: true,
        }),
      )
      .mockImplementationOnce(() => refreshDeferred.promise);

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.error).toMatchObject({
        code: 'TIMEOUT',
        message: 'Timed out',
      });
    });

    act(() => {
      result.current.refresh();
    });

    expect(result.current.isInitialLoading).toBe(true);
    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.error).toBeNull();

    await act(async () => {
      refreshDeferred.resolve({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      });
    });

    await waitFor(() => {
      expect(result.current.isInitialLoading).toBe(false);
      expect(result.current.books).toEqual([prideBook]);
    });
  });

  it('routes numeric and comma-separated queries to the Gutendex ids parameter', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockResolvedValueOnce({
        items: [prideBook, sherlockBook],
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    act(() => {
      result.current.setSearchQuery('1342, 1661');
    });
    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: undefined,
          ids: '1342,1661',
        }),
      );
      expect(result.current.books).toEqual([prideBook, sherlockBook]);
    });
  });

  it('falls back to local ID sorting with a warning toast when combined server ID sort times out', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'TIMEOUT',
          message: 'Timed out',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [prideBook, sherlockBook],
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    act(() => {
      result.current.setLanguage('en');
      result.current.setSort('descending');
    });

    await waitFor(() => {
      expect(result.current.isInitialLoading).toBe(false);
      expect(result.current.books.map(book => book.id)).toEqual([1661, 1342]);
    });
    expect(result.current.error).toBeNull();
    expect(getActiveToasts()[0]).toMatchObject({
      type: 'warning',
      message: STRINGS.toast.messages.localSortFallback,
    });
  });

  it('applies sort and language updates atomically via applyFilters', async () => {
    const fetchSpy = jest.spyOn(booksApi, 'fetchBooks').mockResolvedValue({
      items: [prideBook],
      nextPage: null,
      totalCount: 1,
    });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    const callsBefore = fetchSpy.mock.calls.length;

    act(() => {
      result.current.applyFilters({ sort: 'descending', language: 'de' });
    });

    await waitFor(() => {
      expect(fetchSpy.mock.calls.length).toBe(callsBefore + 1);
    });

    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sort: 'descending',
        languages: 'de',
        page: 1,
      }),
    );
  });

  it('serves cached results within TTL and bypasses cache on pull-to-refresh', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockResolvedValueOnce({
        items: [sherlockBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockResolvedValueOnce({
        items: [prideBook, sherlockBook],
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    act(() => {
      result.current.setSearchQuery('holmes');
    });
    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([sherlockBook]);
    });
    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);

    // Reverting to default catalog within TTL serves cached prideBook without refetching.
    act(() => {
      result.current.setSearchQuery('');
    });
    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });
    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);

    // Explicit pull-to-refresh bypasses cache.
    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook, sherlockBook]);
    });
    expect(fetchBooksSpy).toHaveBeenCalledTimes(3);
  });

  it('automatically retries when NetInfo transitions back online from OFFLINE error', async () => {
    let listener: ((state: unknown) => void) | undefined;
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation(cb => {
      listener = cb as (state: unknown) => void;
      return jest.fn();
    });

    fetchBooksSpy
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'OFFLINE',
          message: STRINGS.errors.offline,
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.error?.code).toBe('OFFLINE');
    });

    await act(async () => {
      listener?.({ isConnected: true, isInternetReachable: true });
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });
    expect(result.current.error).toBeNull();
    expect(getActiveToasts()[0]).toMatchObject({
      type: 'info',
      message: STRINGS.toast.messages.backOnline,
    });
  });

  it('bypasses debounce for immediate clear when query resets to empty', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockResolvedValueOnce({
        items: [sherlockBook],
        nextPage: null,
        totalCount: 1,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    act(() => {
      result.current.setSearchQuery('holmes');
    });
    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([sherlockBook]);
    });

    // Clearing to empty restores cached default catalog immediately without waiting 400ms.
    act(() => {
      result.current.setSearchQuery('');
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });
    expect(result.current.isSearchingPending).toBe(false);
    expect(fetchBooksSpy).toHaveBeenCalledTimes(2);
  });

  it('maintains global ID sort order across paginated local-sort fallback pages', async () => {
    const book11 = { ...prideBook, id: 11, title: 'Alice' };
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'TIMEOUT',
          message: 'Timed out',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [sherlockBook], // id: 1661
        nextPage: 2,
        totalCount: 2,
      })
      .mockResolvedValueOnce({
        items: [book11], // id: 11 on page 2
        nextPage: null,
        totalCount: 2,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });

    act(() => {
      result.current.applyFilters({ sort: 'ascending', language: 'en' });
    });

    await waitFor(() => {
      expect(result.current.books.map(b => b.id)).toEqual([1661]);
    });

    await act(async () => {
      result.current.loadMore();
    });

    await waitFor(() => {
      expect(result.current.books.map(b => b.id)).toEqual([11, 1661]);
    });
  });

  it('upgrades transient SERVER_UNREACHABLE error to OFFLINE when connectivity drops and auto-recovers online', async () => {
    let listener: ((state: unknown) => void) | undefined;
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation(cb => {
      listener = cb as (state: unknown) => void;
      return jest.fn();
    });

    fetchBooksSpy
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER_UNREACHABLE',
          message: STRINGS.errors.serverUnreachable,
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [prideBook],
        nextPage: null,
        totalCount: 1,
      });

    const { result } = renderHook(() => useBookSearch());

    await waitFor(() => {
      expect(result.current.error?.code).toBe('SERVER_UNREACHABLE');
    });

    act(() => {
      listener?.({ isConnected: false, isInternetReachable: false });
    });

    expect(result.current.isOffline).toBe(true);
    expect(result.current.error).toEqual({
      code: 'OFFLINE',
      message: STRINGS.errors.offline,
      isRetryable: true,
    });

    await act(async () => {
      listener?.({ isConnected: true, isInternetReachable: true });
    });

    await waitFor(() => {
      expect(result.current.books).toEqual([prideBook]);
    });
    expect(result.current.isOffline).toBe(false);
    expect(result.current.error).toBeNull();
  });
});
