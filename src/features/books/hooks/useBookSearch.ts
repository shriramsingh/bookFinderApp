import { useCallback, useEffect, useRef, useState } from 'react';
import {
  API_CONFIG,
  API_SORT_VALUES,
  BookSortOption,
  LANGUAGE_ALL_VALUE,
  SEARCH_CONFIG,
  STRINGS,
} from '../../../constants';
import {
  AppApiError,
  isAbortError,
  toUiErrorState,
  UiErrorState,
} from '../../../services/api';
import {
  isCachedDeviceOffline,
  subscribeToConnectivity,
} from '../../../services/network';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { toast } from '../../../shared/toast';
import { fetchBooks } from '../api/booksApi';
import { Book, BookPage } from '../types/book.types';
import { BookQueryCache, createBookQueryCache } from '../utils/bookQueryCache';
import {
  buildBookSearchSignature,
  dedupeBooks,
  parseBookSearchQuery,
  sortBooksById,
} from '../utils/bookSearchHelpers';

export interface BookSearchFilters {
  sort: BookSortOption;
  language: string;
}

export interface UseBookSearchResult {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  sort: BookSortOption;
  setSort: (value: BookSortOption) => void;
  language: string;
  setLanguage: (value: string) => void;
  applyFilters: (filters: BookSearchFilters) => void;
  books: Book[];
  totalCount: number;
  hasNextPage: boolean;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  isSearchingPending: boolean;
  isOffline: boolean;
  error: UiErrorState | null;
  refreshError: UiErrorState | null;
  loadMoreError: UiErrorState | null;
  loadMore: () => void;
  retryInitial: () => void;
  retryLoadMore: () => void;
  refresh: () => void;
  dismissRefreshError: () => void;
  resetFilters: () => void;
}

const OFFLINE_UPGRADEABLE_CODES = new Set<UiErrorState['code']>([
  'SERVER_UNREACHABLE',
  'TIMEOUT',
]);

const OFFLINE_ERROR_STATE: UiErrorState = {
  code: 'OFFLINE',
  message: STRINGS.errors.offline,
  isRetryable: true,
};

export function useBookSearch(): UseBookSearchResult {
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState<BookSortOption>(API_SORT_VALUES.POPULAR);
  const [language, setLanguage] = useState<string>(LANGUAGE_ALL_VALUE);

  const trimmedQuery = searchQuery.trim();
  const rawDebouncedQuery = useDebounce(
    trimmedQuery,
    SEARCH_CONFIG.DEBOUNCE_MS,
  );
  // Bypass debounce when clearing the query so resetting back to catalog feels instantaneous.
  const debouncedQuery = trimmedQuery === '' ? '' : rawDebouncedQuery;
  const isSearchingPending = trimmedQuery !== debouncedQuery;

  const [books, setBooks] = useState<Book[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    isCachedDeviceOffline(),
  );
  const [error, setError] = useState<UiErrorState | null>(null);
  const [refreshError, setRefreshError] = useState<UiErrorState | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<UiErrorState | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  // Monotonic sequence ID ensures outdated responses never overwrite newer queries.
  const requestSeqRef = useRef(0);
  // Synchronous lock prevents FlatList onEndReached from firing duplicate page fetches.
  const isFetchingMoreRef = useRef(false);
  const loadedPagesRef = useRef<Set<number>>(new Set());
  const seenIdsRef = useRef<Set<number>>(new Set());
  const booksRef = useRef<Book[]>([]);
  const activeSignatureRef = useRef<string | null>(null);
  const completedSignatureRef = useRef<string | null>(null);
  const abortedBeforeCompletionRef = useRef(false);
  const isLocalSortFallbackRef = useRef(false);
  const hasActiveFiltersRef = useRef(false);
  const errorCodeRef = useRef<UiErrorState['code'] | null>(null);
  const wasOfflineRef = useRef(false);
  const cacheRef = useRef<BookQueryCache | null>(null);
  if (!cacheRef.current) {
    cacheRef.current = createBookQueryCache();
  }
  const refreshRef = useRef<() => void>(() => {});
  const retryInitialRef = useRef<() => void>(() => {});
  const retryLoadMoreRef = useRef<() => void>(() => {});

  booksRef.current = books;
  errorCodeRef.current = error?.code ?? null;
  hasActiveFiltersRef.current =
    trimmedQuery.length > 0 ||
    sort !== API_SORT_VALUES.POPULAR ||
    language !== LANGUAGE_ALL_VALUE;

  const cancelInFlight = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const runInitialFetch = useCallback(
    async (
      query: string,
      activeSort: BookSortOption,
      activeLanguage: string,
      mode: 'initial' | 'refresh' | 'retry',
    ) => {
      cancelInFlight();
      requestSeqRef.current += 1;
      const currentSeq = requestSeqRef.current;
      const signature = buildBookSearchSignature(
        query,
        activeSort,
        activeLanguage,
      );

      isFetchingMoreRef.current = false;
      isLocalSortFallbackRef.current = false;
      setIsLoadingMore(false);
      setRefreshError(null);
      setLoadMoreError(null);
      setError(null);
      toast.hide('refresh-error');
      toast.hide('pagination-error');
      toast.hide('local-sort-fallback');

      if (mode === 'initial') {
        const cached = cacheRef.current?.get(signature);
        if (cached) {
          seenIdsRef.current = new Set(cached.seenIds);
          loadedPagesRef.current = new Set(cached.loadedPages);
          activeSignatureRef.current = signature;
          completedSignatureRef.current = signature;
          setBooks(cached.items);
          setTotalCount(cached.totalCount);
          setNextPage(cached.nextPage);
          setIsInitialLoading(false);
          setIsRefreshing(false);
          return;
        }
      }

      if (mode === 'refresh') {
        setIsRefreshing(true);
        if (booksRef.current.length === 0) {
          setIsInitialLoading(true);
        }
      } else {
        setBooks([]);
        setTotalCount(0);
        setNextPage(null);
        setIsInitialLoading(true);
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      activeSignatureRef.current = signature;

      try {
        const { search, ids } = parseBookSearchQuery(query);
        const isCombinedIdSort =
          activeSort !== API_SORT_VALUES.POPULAR &&
          (Boolean(search) ||
            Boolean(ids) ||
            activeLanguage !== LANGUAGE_ALL_VALUE);

        let page: BookPage;
        try {
          page = await fetchBooks({
            search,
            ids,
            page: SEARCH_CONFIG.INITIAL_PAGE,
            languages: activeLanguage,
            sort: activeSort,
            signal: controller.signal,
            ...(isCombinedIdSort
              ? {
                  timeoutMs: API_CONFIG.COMBINED_SORT_TIMEOUT_MS,
                  skipTransientRetry: true,
                }
              : {}),
          });
        } catch (primaryErr) {
          const canFallback =
            isCombinedIdSort &&
            !isAbortError(primaryErr) &&
            !controller.signal.aborted &&
            currentSeq === requestSeqRef.current &&
            primaryErr instanceof AppApiError &&
            (primaryErr.code === 'TIMEOUT' || primaryErr.code === 'SERVER');

          if (!canFallback) {
            throw primaryErr;
          }

          const fallbackPage = await fetchBooks({
            search,
            ids,
            page: SEARCH_CONFIG.INITIAL_PAGE,
            languages: activeLanguage,
            sort: API_SORT_VALUES.POPULAR,
            signal: controller.signal,
          });

          if (
            currentSeq !== requestSeqRef.current ||
            controller.signal.aborted
          ) {
            return;
          }

          isLocalSortFallbackRef.current = true;
          toast.warning(STRINGS.toast.messages.localSortFallback, {
            id: 'local-sort-fallback',
            title: STRINGS.toast.titles.warning,
          });

          page = {
            ...fallbackPage,
            items: sortBooksById(fallbackPage.items, activeSort),
          };
        }

        if (currentSeq !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        const nextSeenIds = new Set<number>();
        const uniqueItems = dedupeBooks(page.items, nextSeenIds);
        const initialLoadedPages = [SEARCH_CONFIG.INITIAL_PAGE];

        seenIdsRef.current = nextSeenIds;
        loadedPagesRef.current = new Set(initialLoadedPages);
        completedSignatureRef.current = signature;

        // Avoid caching degraded fallback sorts so retries can attempt true server ID sort.
        if (!isLocalSortFallbackRef.current) {
          cacheRef.current?.set(signature, {
            items: uniqueItems,
            totalCount: page.totalCount,
            nextPage: page.nextPage,
            loadedPages: initialLoadedPages,
            seenIds: Array.from(nextSeenIds),
            cachedAt: Date.now(),
          });
        }

        setBooks(uniqueItems);
        setTotalCount(page.totalCount);
        setNextPage(page.nextPage);
        setIsOffline(false);
        wasOfflineRef.current = false;
        if (mode === 'refresh') {
          toast.success(STRINGS.toast.messages.refreshSuccess, {
            id: 'catalog-refresh',
          });
        }
      } catch (err) {
        if (
          isAbortError(err) ||
          currentSeq !== requestSeqRef.current ||
          controller.signal.aborted
        ) {
          return;
        }
        const rawUiError = toUiErrorState(err, STRINGS.errors.unknown);
        const uiError =
          OFFLINE_UPGRADEABLE_CODES.has(rawUiError.code) &&
          isCachedDeviceOffline()
            ? OFFLINE_ERROR_STATE
            : rawUiError;
        if (uiError.code === 'OFFLINE') {
          wasOfflineRef.current = true;
          setIsOffline(true);
        }
        if (mode === 'refresh' && booksRef.current.length > 0) {
          setRefreshError(uiError);
          toast.error(uiError.message, {
            id: 'refresh-error',
            title: STRINGS.toast.titles.error,
            action: {
              label: STRINGS.states.loadMoreRetryCta,
              onPress: () => refreshRef.current(),
            },
          });
        } else {
          setError(uiError);
        }
      } finally {
        if (currentSeq === requestSeqRef.current) {
          setIsInitialLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [cancelInFlight],
  );

  // Immediately abort outdated requests when user input or filters diverge from active fetch.
  useEffect(() => {
    const targetSignature = buildBookSearchSignature(
      trimmedQuery,
      sort,
      language,
    );
    if (
      activeSignatureRef.current !== null &&
      activeSignatureRef.current !== targetSignature
    ) {
      const activeWasIncomplete =
        completedSignatureRef.current !== activeSignatureRef.current;
      cancelInFlight();
      requestSeqRef.current += 1;
      isFetchingMoreRef.current = false;
      isLocalSortFallbackRef.current = false;
      setIsLoadingMore(false);
      setRefreshError(null);
      setError(null);
      toast.hide('local-sort-fallback');
      activeSignatureRef.current = null;
      if (activeWasIncomplete) {
        abortedBeforeCompletionRef.current = true;
      }
    }
  }, [trimmedQuery, sort, language, cancelInFlight]);

  useEffect(() => {
    const debouncedSignature = buildBookSearchSignature(
      debouncedQuery,
      sort,
      language,
    );
    if (
      trimmedQuery === debouncedQuery &&
      activeSignatureRef.current !== debouncedSignature
    ) {
      if (
        completedSignatureRef.current !== debouncedSignature ||
        abortedBeforeCompletionRef.current
      ) {
        abortedBeforeCompletionRef.current = false;
        runInitialFetch(debouncedQuery, sort, language, 'initial');
      } else {
        // Restore signature if user reverted input before debounce fired and cached results remain valid.
        activeSignatureRef.current = debouncedSignature;
      }
    }
    // Trigger automatic initial fetch only when debounced query or filters settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, trimmedQuery, sort, language]);

  useEffect(() => {
    return subscribeToConnectivity(snapshot => {
      const wasOffline = wasOfflineRef.current;
      wasOfflineRef.current = snapshot.isOffline;
      setIsOffline(snapshot.isOffline);

      if (snapshot.isOffline) {
        if (
          errorCodeRef.current &&
          OFFLINE_UPGRADEABLE_CODES.has(errorCodeRef.current)
        ) {
          errorCodeRef.current = 'OFFLINE';
          setError(OFFLINE_ERROR_STATE);
        }
        setRefreshError(prev =>
          prev && OFFLINE_UPGRADEABLE_CODES.has(prev.code)
            ? OFFLINE_ERROR_STATE
            : prev,
        );
        setLoadMoreError(prev =>
          prev && OFFLINE_UPGRADEABLE_CODES.has(prev.code)
            ? OFFLINE_ERROR_STATE
            : prev,
        );
        return;
      }

      if (
        wasOffline &&
        snapshot.isOnline &&
        (errorCodeRef.current === 'OFFLINE' ||
          (errorCodeRef.current !== null &&
            OFFLINE_UPGRADEABLE_CODES.has(errorCodeRef.current)))
      ) {
        toast.info(STRINGS.toast.messages.backOnline, {
          id: 'back-online-recovery',
        });
        retryInitialRef.current();
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      cancelInFlight();
      requestSeqRef.current += 1;
    };
  }, [cancelInFlight]);

  const fetchNextPage = useCallback(
    async (ignorePreviousError: boolean) => {
      if (
        isInitialLoading ||
        isRefreshing ||
        isFetchingMoreRef.current ||
        nextPage === null ||
        loadedPagesRef.current.has(nextPage) ||
        (!ignorePreviousError && loadMoreError !== null)
      ) {
        return;
      }

      const targetPage = nextPage;
      const currentSeq = requestSeqRef.current;

      isFetchingMoreRef.current = true;
      setIsLoadingMore(true);
      setLoadMoreError(null);
      toast.hide('pagination-error');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const { search, ids } = parseBookSearchQuery(debouncedQuery);
        const page = await fetchBooks({
          search,
          ids,
          page: targetPage,
          languages: language,
          sort: isLocalSortFallbackRef.current
            ? API_SORT_VALUES.POPULAR
            : sort,
          signal: controller.signal,
        });

        if (currentSeq !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        loadedPagesRef.current.add(targetPage);
        const newUniqueItems = dedupeBooks(page.items, seenIdsRef.current);

        let nextBooks = booksRef.current;
        if (newUniqueItems.length > 0) {
          const combined = [...booksRef.current, ...newUniqueItems];
          nextBooks = isLocalSortFallbackRef.current
            ? sortBooksById(combined, sort)
            : combined;
          setBooks(nextBooks);
        }

        setTotalCount(page.totalCount);
        setNextPage(page.nextPage);
        setIsOffline(false);
        wasOfflineRef.current = false;

        if (!isLocalSortFallbackRef.current) {
          cacheRef.current?.set(
            buildBookSearchSignature(debouncedQuery, sort, language),
            {
              items: nextBooks,
              totalCount: page.totalCount,
              nextPage: page.nextPage,
              loadedPages: Array.from(loadedPagesRef.current),
              seenIds: Array.from(seenIdsRef.current),
              cachedAt: Date.now(),
            },
          );
        }
      } catch (err) {
        if (
          isAbortError(err) ||
          currentSeq !== requestSeqRef.current ||
          controller.signal.aborted
        ) {
          return;
        }
        const uiError = toUiErrorState(err, STRINGS.states.loadMoreError);
        if (uiError.code === 'OFFLINE') {
          wasOfflineRef.current = true;
          setIsOffline(true);
        }
        setLoadMoreError(uiError);
        toast.error(uiError.message, {
          id: 'pagination-error',
          title: STRINGS.toast.titles.error,
          action: {
            label: STRINGS.states.loadMoreRetryCta,
            onPress: () => retryLoadMoreRef.current(),
          },
        });
      } finally {
        if (currentSeq === requestSeqRef.current) {
          isFetchingMoreRef.current = false;
          setIsLoadingMore(false);
        }
      }
    },
    [
      debouncedQuery,
      isInitialLoading,
      isRefreshing,
      language,
      loadMoreError,
      nextPage,
      sort,
    ],
  );

  const loadMore = useCallback(() => {
    fetchNextPage(false);
  }, [fetchNextPage]);

  const retryLoadMore = useCallback(() => {
    fetchNextPage(true);
  }, [fetchNextPage]);

  const retryInitial = useCallback(() => {
    runInitialFetch(debouncedQuery, sort, language, 'retry');
  }, [debouncedQuery, language, runInitialFetch, sort]);

  const refresh = useCallback(() => {
    runInitialFetch(debouncedQuery, sort, language, 'refresh');
  }, [debouncedQuery, language, runInitialFetch, sort]);

  const dismissRefreshError = useCallback(() => {
    setRefreshError(null);
    toast.hide('refresh-error');
  }, []);

  const resetFilters = useCallback(() => {
    if (hasActiveFiltersRef.current) {
      toast.info(STRINGS.toast.messages.filtersReset, {
        id: 'filters-reset',
      });
    }
    setSearchQuery('');
    setSort(API_SORT_VALUES.POPULAR);
    setLanguage(LANGUAGE_ALL_VALUE);
  }, []);

  const applyFilters = useCallback((nextFilters: BookSearchFilters) => {
    setSort(nextFilters.sort);
    setLanguage(nextFilters.language);
  }, []);

  refreshRef.current = refresh;
  retryInitialRef.current = retryInitial;
  retryLoadMoreRef.current = retryLoadMore;

  return {
    searchQuery,
    setSearchQuery,
    sort,
    setSort,
    language,
    setLanguage,
    applyFilters,
    books,
    totalCount,
    hasNextPage: nextPage !== null,
    isInitialLoading,
    isRefreshing,
    isLoadingMore,
    isSearchingPending,
    isOffline,
    error,
    refreshError,
    loadMoreError,
    loadMore,
    retryInitial,
    retryLoadMore,
    refresh,
    dismissRefreshError,
    resetFilters,
  };
}
