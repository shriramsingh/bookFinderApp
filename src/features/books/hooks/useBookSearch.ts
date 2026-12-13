import { useCallback, useEffect, useRef, useState } from 'react';
import {
  API_CONFIG,
  API_SORT_VALUES,
  BookSortOption,
  LANGUAGE_ALL_VALUE,
  PAGINATION_CONFIG,
  SEARCH_CONFIG,
  STRINGS,
  TOPIC_ALL_VALUE,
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
  applyLocalFallbackFilters,
  buildBookSearchSignature,
  buildBookWorkKey,
  dedupeBooks,
  normalizeLanguageFilter,
  normalizeTopicFilter,
  parseBookSearchQuery,
  resolveQueryFallbackPlan,
  sortBooksById,
} from '../utils/bookSearchHelpers';

export interface BookSearchFilters {
  sort: BookSortOption;
  language: string;
  topic?: string;
}

export interface UseBookSearchResult {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  sort: BookSortOption;
  setSort: (value: BookSortOption) => void;
  language: string;
  setLanguage: (value: string) => void;
  topic: string;
  setTopic: (value: string) => void;
  applyFilters: (filters: BookSearchFilters) => void;
  clearToolbarFilters: () => void;
  books: Book[];
  totalCount: number;
  duplicatesRemoved: number;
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
  const [rawLanguage, setRawLanguage] = useState<string>(LANGUAGE_ALL_VALUE);
  const [rawTopic, setRawTopic] = useState<string>(TOPIC_ALL_VALUE);

  const language = normalizeLanguageFilter(rawLanguage);
  const topic = normalizeTopicFilter(rawTopic);

  const setLanguage = useCallback((value: string) => {
    setRawLanguage(normalizeLanguageFilter(value));
  }, []);

  const setTopic = useCallback((value: string) => {
    setRawTopic(normalizeTopicFilter(value));
  }, []);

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
  const [duplicatesRemoved, setDuplicatesRemoved] = useState(0);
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
  const seenWorkKeysRef = useRef<Set<string>>(new Set());
  const duplicatesRemovedRef = useRef(0);
  const booksRef = useRef<Book[]>([]);
  const totalCountRef = useRef(0);
  const activeSignatureRef = useRef<string | null>(null);
  const completedSignatureRef = useRef<string | null>(null);
  const abortedBeforeCompletionRef = useRef(false);
  const isLocalSortFallbackRef = useRef(false);
  const isLocalLanguageFallbackRef = useRef(false);
  const isLocalTopicFallbackRef = useRef(false);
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
  totalCountRef.current = totalCount;
  errorCodeRef.current = error?.code ?? null;
  hasActiveFiltersRef.current =
    trimmedQuery.length > 0 ||
    sort !== API_SORT_VALUES.POPULAR ||
    language !== LANGUAGE_ALL_VALUE ||
    topic !== TOPIC_ALL_VALUE;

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
      activeTopic: string,
      mode: 'initial' | 'refresh' | 'retry',
    ) => {
      cancelInFlight();
      requestSeqRef.current += 1;
      const currentSeq = requestSeqRef.current;
      const normalizedLang = normalizeLanguageFilter(activeLanguage);
      const normalizedTopic = normalizeTopicFilter(activeTopic);
      const signature = buildBookSearchSignature(
        query,
        activeSort,
        normalizedLang,
        normalizedTopic,
      );

      isFetchingMoreRef.current = false;
      isLocalSortFallbackRef.current = false;
      isLocalLanguageFallbackRef.current = false;
      isLocalTopicFallbackRef.current = false;
      setIsLoadingMore(false);
      setRefreshError(null);
      setLoadMoreError(null);
      setError(null);
      toast.hide('refresh-error');
      toast.hide('pagination-error');
      toast.hide('local-sort-fallback');
      toast.hide('local-filter-fallback');

      if (mode === 'initial') {
        const cached = cacheRef.current?.get(signature);
        if (cached) {
          seenIdsRef.current = new Set(cached.seenIds);
          seenWorkKeysRef.current = new Set(
            cached.seenWorkKeys ?? cached.items.map(buildBookWorkKey),
          );
          const restoredDuplicates = cached.duplicatesRemoved ?? 0;
          duplicatesRemovedRef.current = restoredDuplicates;
          loadedPagesRef.current = new Set(cached.loadedPages);
          activeSignatureRef.current = signature;
          completedSignatureRef.current = signature;
          setBooks(cached.items);
          setTotalCount(cached.totalCount);
          setDuplicatesRemoved(restoredDuplicates);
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
        duplicatesRemovedRef.current = 0;
        setBooks([]);
        setTotalCount(0);
        setDuplicatesRemoved(0);
        setNextPage(null);
        setIsInitialLoading(true);
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      activeSignatureRef.current = signature;

      try {
        const { search, ids } = parseBookSearchQuery(query);
        const hasQuery = Boolean(search) || Boolean(ids);
        const hasLanguageFilter = normalizedLang !== LANGUAGE_ALL_VALUE;
        const hasTopicFilter = Boolean(normalizedTopic);
        const fallbackPlan = resolveQueryFallbackPlan({
          hasQuery,
          hasLanguageFilter,
          hasTopicFilter,
          sort: activeSort,
        });

        let page: BookPage;
        const initialLoadedPages: number[] = [SEARCH_CONFIG.INITIAL_PAGE];
        try {
          page = await fetchBooks({
            search,
            ids,
            page: SEARCH_CONFIG.INITIAL_PAGE,
            languages: normalizedLang,
            topic: normalizedTopic || undefined,
            sort: activeSort,
            signal: controller.signal,
            ...(fallbackPlan.useFastCombinedBudget
              ? {
                  timeoutMs: API_CONFIG.COMBINED_SORT_TIMEOUT_MS,
                  skipTransientRetry: true,
                }
              : {}),
          });
        } catch (primaryErr) {
          const canFallback =
            fallbackPlan.useFastCombinedBudget &&
            !isAbortError(primaryErr) &&
            !controller.signal.aborted &&
            currentSeq === requestSeqRef.current &&
            primaryErr instanceof AppApiError &&
            (primaryErr.code === 'TIMEOUT' || primaryErr.code === 'SERVER');

          if (!canFallback) {
            throw primaryErr;
          }

          if (
            fallbackPlan.omitLanguagesOnFallback ||
            fallbackPlan.omitTopicOnFallback
          ) {
            isLocalLanguageFallbackRef.current =
              fallbackPlan.omitLanguagesOnFallback;
            isLocalTopicFallbackRef.current = fallbackPlan.omitTopicOnFallback;
            isLocalSortFallbackRef.current = fallbackPlan.omitSortOnFallback;

            let cursorFallbackPage: number | null = SEARCH_CONFIG.INITIAL_PAGE;
            let emptySkips = 0;
            let collectedFallbackItems: Book[] = [];
            let lastFallbackPage: BookPage | null = null;

            while (cursorFallbackPage !== null) {
              const fallbackPage = await fetchBooks({
                search,
                ids,
                page: cursorFallbackPage,
                languages: fallbackPlan.omitLanguagesOnFallback
                  ? LANGUAGE_ALL_VALUE
                  : normalizedLang,
                topic: fallbackPlan.omitTopicOnFallback
                  ? undefined
                  : normalizedTopic || undefined,
                sort: API_SORT_VALUES.POPULAR,
                signal: controller.signal,
              });

              if (
                currentSeq !== requestSeqRef.current ||
                controller.signal.aborted
              ) {
                return;
              }

              if (cursorFallbackPage !== SEARCH_CONFIG.INITIAL_PAGE) {
                initialLoadedPages.push(cursorFallbackPage);
              }
              lastFallbackPage = fallbackPage;
              const matched = applyLocalFallbackFilters(fallbackPage.items, {
                language: normalizedLang,
                topic: normalizedTopic,
                filterLanguages: fallbackPlan.omitLanguagesOnFallback,
                filterTopic: fallbackPlan.omitTopicOnFallback,
              });
              if (matched.length > 0) {
                collectedFallbackItems = [
                  ...collectedFallbackItems,
                  ...matched,
                ];
              }
              cursorFallbackPage = fallbackPage.nextPage;

              if (
                matched.length > 0 ||
                cursorFallbackPage === null ||
                emptySkips >= PAGINATION_CONFIG.MAX_EMPTY_DEDUPE_PAGES
              ) {
                break;
              }
              emptySkips += 1;
            }

            toast.warning(STRINGS.toast.messages.localFilterFallback, {
              id: 'local-filter-fallback',
              title: STRINGS.toast.titles.warning,
            });

            const finalItems = isLocalSortFallbackRef.current
              ? sortBooksById(collectedFallbackItems, activeSort)
              : collectedFallbackItems;

            page = {
              items: finalItems,
              nextPage: cursorFallbackPage,
              totalCount:
                cursorFallbackPage === null
                  ? finalItems.length
                  : (lastFallbackPage?.totalCount ?? finalItems.length),
            };
          } else {
            const fallbackPage = await fetchBooks({
              search,
              ids,
              page: SEARCH_CONFIG.INITIAL_PAGE,
              languages: normalizedLang,
              topic: normalizedTopic || undefined,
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
        }

        if (currentSeq !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        const nextSeenIds = new Set<number>();
        const nextSeenWorkKeys = ids ? undefined : new Set<string>();
        const uniqueItems = dedupeBooks(
          page.items,
          nextSeenIds,
          nextSeenWorkKeys,
        );
        const initialDuplicatesRemoved = page.items.length - uniqueItems.length;

        seenIdsRef.current = nextSeenIds;
        seenWorkKeysRef.current = nextSeenWorkKeys ?? new Set<string>();
        duplicatesRemovedRef.current = initialDuplicatesRemoved;
        loadedPagesRef.current = new Set(initialLoadedPages);
        completedSignatureRef.current = signature;

        const hasLocalFilterFallback =
          isLocalLanguageFallbackRef.current || isLocalTopicFallbackRef.current;

        // Avoid caching degraded fallback results so retries can attempt canonical server queries.
        if (!isLocalSortFallbackRef.current && !hasLocalFilterFallback) {
          cacheRef.current?.set(signature, {
            items: uniqueItems,
            totalCount: page.totalCount,
            nextPage: page.nextPage,
            loadedPages: initialLoadedPages,
            seenIds: Array.from(nextSeenIds),
            seenWorkKeys: nextSeenWorkKeys
              ? Array.from(nextSeenWorkKeys)
              : undefined,
            duplicatesRemoved: initialDuplicatesRemoved,
            cachedAt: Date.now(),
          });
        }

        const resolvedTotalCount =
          hasLocalFilterFallback && page.nextPage === null
            ? uniqueItems.length
            : page.totalCount;

        setBooks(uniqueItems);
        setTotalCount(resolvedTotalCount);
        setDuplicatesRemoved(initialDuplicatesRemoved);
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
      topic,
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
      isLocalLanguageFallbackRef.current = false;
      isLocalTopicFallbackRef.current = false;
      setIsLoadingMore(false);
      setRefreshError(null);
      setError(null);
      toast.hide('local-sort-fallback');
      toast.hide('local-filter-fallback');
      activeSignatureRef.current = null;
      if (activeWasIncomplete) {
        abortedBeforeCompletionRef.current = true;
      }
    }
  }, [trimmedQuery, sort, language, topic, cancelInFlight]);

  useEffect(() => {
    const debouncedSignature = buildBookSearchSignature(
      debouncedQuery,
      sort,
      language,
      topic,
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
        runInitialFetch(debouncedQuery, sort, language, topic, 'initial');
      } else {
        // Restore signature if user reverted input before debounce fired and cached results remain valid.
        activeSignatureRef.current = debouncedSignature;
      }
    }
    // Trigger automatic initial fetch only when debounced query or filters settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, trimmedQuery, sort, language, topic]);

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

      const currentSeq = requestSeqRef.current;
      const targetPage = nextPage;

      isFetchingMoreRef.current = true;
      setIsLoadingMore(true);
      setLoadMoreError(null);
      toast.hide('pagination-error');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      let cursorPage: number | null = targetPage;
      let lastCompletedNextPage: number | null = targetPage;
      let accumulatedNewItems: Book[] = [];
      let pageDuplicatesRemoved = 0;
      let latestTotalCount = totalCountRef.current;

      try {
        const { search, ids } = parseBookSearchQuery(debouncedQuery);
        let emptySkips = 0;

        while (cursorPage !== null) {
          if (loadedPagesRef.current.has(cursorPage)) {
            cursorPage = null;
            break;
          }

          const page = await fetchBooks({
            search,
            ids,
            page: cursorPage,
            languages: isLocalLanguageFallbackRef.current
              ? LANGUAGE_ALL_VALUE
              : language,
            topic: isLocalTopicFallbackRef.current
              ? undefined
              : topic || undefined,
            sort: isLocalSortFallbackRef.current
              ? API_SORT_VALUES.POPULAR
              : sort,
            signal: controller.signal,
          });

          if (
            currentSeq !== requestSeqRef.current ||
            controller.signal.aborted
          ) {
            return;
          }

          loadedPagesRef.current.add(cursorPage);
          latestTotalCount = page.totalCount;
          lastCompletedNextPage = page.nextPage;

          const locallyFilteredItems = applyLocalFallbackFilters(page.items, {
            language,
            topic,
            filterLanguages: isLocalLanguageFallbackRef.current,
            filterTopic: isLocalTopicFallbackRef.current,
          });
          const pageWorkKeys = ids ? undefined : seenWorkKeysRef.current;
          const uniqueFromPage = dedupeBooks(
            locallyFilteredItems,
            seenIdsRef.current,
            pageWorkKeys,
          );
          pageDuplicatesRemoved +=
            locallyFilteredItems.length - uniqueFromPage.length;
          if (uniqueFromPage.length > 0) {
            accumulatedNewItems = [...accumulatedNewItems, ...uniqueFromPage];
          }
          cursorPage = page.nextPage;

          if (
            uniqueFromPage.length > 0 ||
            cursorPage === null ||
            emptySkips >= PAGINATION_CONFIG.MAX_EMPTY_DEDUPE_PAGES
          ) {
            break;
          }
          emptySkips += 1;
        }

        let nextBooks = booksRef.current;
        if (accumulatedNewItems.length > 0) {
          const combined = [...booksRef.current, ...accumulatedNewItems];
          nextBooks = isLocalSortFallbackRef.current
            ? sortBooksById(combined, sort)
            : combined;
          setBooks(nextBooks);
        }

        const nextDuplicatesRemoved =
          duplicatesRemovedRef.current + pageDuplicatesRemoved;
        duplicatesRemovedRef.current = nextDuplicatesRemoved;
        if (pageDuplicatesRemoved > 0) {
          setDuplicatesRemoved(nextDuplicatesRemoved);
        }

        const hasLocalFilterFallback =
          isLocalLanguageFallbackRef.current || isLocalTopicFallbackRef.current;
        const resolvedTotalCount =
          hasLocalFilterFallback && cursorPage === null
            ? nextBooks.length
            : latestTotalCount;

        setTotalCount(resolvedTotalCount);
        setNextPage(cursorPage);
        setIsOffline(false);
        wasOfflineRef.current = false;

        if (!isLocalSortFallbackRef.current && !hasLocalFilterFallback) {
          cacheRef.current?.set(
            buildBookSearchSignature(debouncedQuery, sort, language, topic),
            {
              items: nextBooks,
              totalCount: resolvedTotalCount,
              nextPage: cursorPage,
              loadedPages: Array.from(loadedPagesRef.current),
              seenIds: Array.from(seenIdsRef.current),
              seenWorkKeys: ids
                ? undefined
                : Array.from(seenWorkKeysRef.current),
              duplicatesRemoved: nextDuplicatesRemoved,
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
        // Preserve progress if an earlier skipped page succeeded before a later page failed.
        if (lastCompletedNextPage !== targetPage) {
          const partialDuplicatesRemoved =
            duplicatesRemovedRef.current + pageDuplicatesRemoved;
          duplicatesRemovedRef.current = partialDuplicatesRemoved;
          if (pageDuplicatesRemoved > 0) {
            setDuplicatesRemoved(partialDuplicatesRemoved);
          }
          setTotalCount(latestTotalCount);
          setNextPage(lastCompletedNextPage);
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
      topic,
    ],
  );

  const loadMore = useCallback(() => {
    fetchNextPage(false);
  }, [fetchNextPage]);

  const retryLoadMore = useCallback(() => {
    fetchNextPage(true);
  }, [fetchNextPage]);

  const retryInitial = useCallback(() => {
    runInitialFetch(debouncedQuery, sort, language, topic, 'retry');
  }, [debouncedQuery, language, runInitialFetch, sort, topic]);

  const refresh = useCallback(() => {
    runInitialFetch(debouncedQuery, sort, language, topic, 'refresh');
  }, [debouncedQuery, language, runInitialFetch, sort, topic]);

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
    setRawLanguage(LANGUAGE_ALL_VALUE);
    setRawTopic(TOPIC_ALL_VALUE);
  }, []);

  const applyFilters = useCallback((nextFilters: BookSearchFilters) => {
    setSort(nextFilters.sort);
    setRawLanguage(normalizeLanguageFilter(nextFilters.language));
    if (nextFilters.topic !== undefined) {
      setRawTopic(normalizeTopicFilter(nextFilters.topic));
    }
  }, []);

  const clearToolbarFilters = useCallback(() => {
    setSort(API_SORT_VALUES.POPULAR);
    setRawLanguage(LANGUAGE_ALL_VALUE);
    setRawTopic(TOPIC_ALL_VALUE);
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
    topic,
    setTopic,
    applyFilters,
    clearToolbarFilters,
    books,
    totalCount,
    duplicatesRemoved,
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
