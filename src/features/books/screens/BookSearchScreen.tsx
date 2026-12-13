import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  LayoutChangeEvent,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  API_SORT_VALUES,
  BOOK_CARD_LAYOUT,
  FLATLIST_CONFIG,
  LANGUAGE_ALL_VALUE,
  RESPONSIVE_LAYOUT,
  STRINGS,
  TOPIC_ALL_VALUE,
} from '../../../constants';
import { useResponsiveLayout } from '../../../shared/hooks/useResponsiveLayout';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';
import { BookCard } from '../components/BookCard';
import { BookDetailModal } from '../components/BookDetailModal';
import { BookListFooter } from '../components/BookListFooter';
import { FilterBar } from '../components/FilterBar';
import { FilterSortModal } from '../components/FilterSortModal';
import { ListStateView } from '../components/ListStateView';
import { SearchBar } from '../components/SearchBar';
import { BookSearchFilters, useBookSearch } from '../hooks/useBookSearch';
import { Book } from '../types/book.types';

const OFFLINE_DOT_SIZE = 6;

const ItemSeparator = () => <View style={styles.separator} />;

export const BookSearchScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { width, isCompact, isTablet } = useResponsiveLayout();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [keyboardPadding, setKeyboardPadding] = useState(0);

  const keyboardHeightRef = useRef(0);
  const containerHeightRef = useRef(0);
  const maxContainerHeightRef = useRef(0);
  const lastWidthRef = useRef(width);

  const syncKeyboardPadding = useCallback((nextKeyboardHeight: number) => {
    if (nextKeyboardHeight <= 0) {
      setKeyboardPadding(0);
      return;
    }

    // When adjustResize does not shrink the window (e.g. Android edge-to-edge or iOS),
    // apply explicit bottom padding so loading/empty/error controls stay above the keyboard.
    const heightShrink = Math.max(
      0,
      maxContainerHeightRef.current - containerHeightRef.current,
    );
    setKeyboardPadding(
      heightShrink < nextKeyboardHeight * 0.5 ? nextKeyboardHeight : 0,
    );
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, event => {
      const nextHeight = event.endCoordinates?.height ?? 0;
      keyboardHeightRef.current = nextHeight;
      syncKeyboardPadding(nextHeight);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      setKeyboardPadding(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [syncKeyboardPadding]);

  const handleScreenLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height: nextHeight, width: nextWidth } = event.nativeEvent.layout;
      containerHeightRef.current = nextHeight;

      if (nextWidth !== lastWidthRef.current) {
        lastWidthRef.current = nextWidth;
        maxContainerHeightRef.current = nextHeight;
      } else if (
        keyboardHeightRef.current === 0 ||
        nextHeight > maxContainerHeightRef.current
      ) {
        maxContainerHeightRef.current = nextHeight;
      }

      if (keyboardHeightRef.current > 0) {
        syncKeyboardPadding(keyboardHeightRef.current);
      }
    },
    [syncKeyboardPadding],
  );

  const {
    searchQuery,
    setSearchQuery,
    sort,
    language,
    topic,
    applyFilters,
    books,
    totalCount,
    duplicatesRemoved,
    hasNextPage,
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
  } = useBookSearch();

  const handleOpenFilters = useCallback(() => {
    Keyboard.dismiss();
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilters = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleApplyFilters = useCallback(
    (nextFilters: BookSearchFilters) => {
      Keyboard.dismiss();
      applyFilters(nextFilters);
    },
    [applyFilters],
  );

  const handleClearSort = useCallback(() => {
    Keyboard.dismiss();
    applyFilters({ sort: API_SORT_VALUES.POPULAR, language, topic });
  }, [applyFilters, language, topic]);

  const handleClearLanguage = useCallback(() => {
    Keyboard.dismiss();
    applyFilters({ sort, language: LANGUAGE_ALL_VALUE, topic });
  }, [applyFilters, sort, topic]);

  const handleClearTopic = useCallback(() => {
    Keyboard.dismiss();
    applyFilters({ sort, language, topic: TOPIC_ALL_VALUE });
  }, [applyFilters, language, sort]);

  const handleResetToolbarFilters = useCallback(() => {
    Keyboard.dismiss();
    applyFilters({
      sort: API_SORT_VALUES.POPULAR,
      language: LANGUAGE_ALL_VALUE,
      topic: TOPIC_ALL_VALUE,
    });
  }, [applyFilters]);

  const handleRetryInitial = useCallback(() => {
    Keyboard.dismiss();
    retryInitial();
  }, [retryInitial]);

  const handleResetFilters = useCallback(() => {
    Keyboard.dismiss();
    resetFilters();
  }, [resetFilters]);

  const handleSelectBook = useCallback((book: Book) => {
    Keyboard.dismiss();
    setSelectedBook(book);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedBook(null);
  }, []);

  const keyExtractor = useCallback((item: Book) => String(item.id), []);

  const horizontalPadding = isCompact ? spacing.md : spacing.lg;
  const availableWidth = Math.max(0, width - insets.left - insets.right);
  const useTwoColumns =
    availableWidth >= RESPONSIVE_LAYOUT.TABLET_MIN_WIDTH && isTablet;
  const numColumns = useTwoColumns ? 2 : 1;
  const effectiveContainerWidth = Math.min(
    availableWidth,
    RESPONSIVE_LAYOUT.CONTENT_MAX_WIDTH,
  );
  const gridCardWidth = useTwoColumns
    ? (effectiveContainerWidth - horizontalPadding * 2 - spacing.md) / 2
    : undefined;

  const renderItem = useCallback(
    ({ item }: { item: Book }) => (
      <BookCard
        book={item}
        onPress={handleSelectBook}
        isCompact={isCompact}
        cardWidth={gridCardWidth}
      />
    ),
    [gridCardWidth, handleSelectBook, isCompact],
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<Book> | null | undefined, index: number) => ({
      length: BOOK_CARD_LAYOUT.CARD_HEIGHT,
      offset: BOOK_CARD_LAYOUT.ITEM_STRIDE * index,
      index,
    }),
    [],
  );

  const hasSearchQuery = searchQuery.trim().length > 0;
  const hasToolbarFilters =
    sort !== API_SORT_VALUES.POPULAR ||
    language !== LANGUAGE_ALL_VALUE ||
    topic !== TOPIC_ALL_VALUE;
  const hasActiveFilters = hasSearchQuery || hasToolbarFilters;
  const clearFiltersOnlyHandler =
    hasSearchQuery && hasToolbarFilters ? handleResetToolbarFilters : undefined;

  const renderEmptyComponent = useCallback(() => {
    if (isInitialLoading) {
      return null;
    }

    if (error) {
      return (
        <ListStateView
          variant="error"
          query={searchQuery}
          error={error}
          onRetry={handleRetryInitial}
          onClearFiltersOnly={clearFiltersOnlyHandler}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
        />
      );
    }

    return (
      <ListStateView
        variant="empty"
        query={searchQuery}
        onRetry={!hasActiveFilters ? handleRetryInitial : undefined}
        onClearFiltersOnly={clearFiltersOnlyHandler}
        onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
      />
    );
  }, [
    clearFiltersOnlyHandler,
    error,
    handleResetFilters,
    handleRetryInitial,
    hasActiveFilters,
    isInitialLoading,
    searchQuery,
  ]);

  const renderFooter = useCallback(
    () => (
      <BookListFooter
        isLoadingMore={isLoadingMore}
        loadMoreError={loadMoreError}
        hasNextPage={hasNextPage}
        itemCount={books.length}
        onRetry={retryLoadMore}
      />
    ),
    [books.length, hasNextPage, isLoadingMore, loadMoreError, retryLoadMore],
  );

  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top']}
      onLayout={handleScreenLayout}>
      <View
        style={[
          styles.header,
          {
            paddingLeft: horizontalPadding + insets.left,
            paddingRight: horizontalPadding + insets.right,
          },
        ]}>
        <View style={styles.responsiveContainer}>
          <View style={styles.brandRow}>
            <View style={styles.brandTextBlock}>
              <Text
                style={styles.appTitle}
                maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                {STRINGS.app.title}
              </Text>
              <Text
                style={styles.appSubtitle}
                maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}
                numberOfLines={1}>
                {STRINGS.app.subtitle}
              </Text>
            </View>

            {isOffline && (
              <View style={styles.offlinePill} testID="offline-status-pill">
                <View style={styles.offlineDot} />
                <Text
                  style={styles.offlinePillText}
                  maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                  {STRINGS.app.offlineBadge}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.controlsGroup}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              isSearching={isSearchingPending || isInitialLoading}
            />

            <FilterBar
              selectedSort={sort}
              selectedLanguage={language}
              selectedTopic={topic}
              onOpenFilters={handleOpenFilters}
              onClearSort={handleClearSort}
              onClearLanguage={handleClearLanguage}
              onClearTopic={handleClearTopic}
              onResetAll={handleResetToolbarFilters}
            />
          </View>
        </View>
      </View>

      <View
        style={[
          styles.body,
          {
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
          keyboardPadding > 0 && { paddingBottom: keyboardPadding },
        ]}>
        <View style={styles.bodyInner}>
          {!isInitialLoading && !error && books.length > 0 && (
            <Text
              style={[
                styles.resultsSummary,
                { paddingHorizontal: horizontalPadding },
              ]}
              testID="results-summary">
              {STRINGS.results.summary(
                books.length,
                totalCount,
                searchQuery,
                duplicatesRemoved,
              )}
            </Text>
          )}

          {refreshError && books.length > 0 && (
            <View
              style={[
                styles.refreshErrorBanner,
                { marginHorizontal: horizontalPadding },
              ]}
              testID="refresh-error-banner">
              <Text style={styles.refreshErrorText}>{refreshError.message}</Text>
              <View style={styles.refreshErrorActions}>
                <Pressable
                  testID="refresh-retry-button"
                  onPress={refresh}
                  style={({ pressed }) => [
                    styles.refreshRetryButton,
                    pressed && styles.buttonPressed,
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.refreshRetryText}>
                    {STRINGS.states.loadMoreRetryCta}
                  </Text>
                </Pressable>
                <Pressable
                  testID="refresh-dismiss-button"
                  onPress={dismissRefreshError}
                  style={({ pressed }) => [
                    styles.refreshDismissButton,
                    pressed && styles.buttonPressed,
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.refreshDismissText}>
                    {STRINGS.states.dismissLabel}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {(isInitialLoading || isSearchingPending) && books.length === 0 ? (
            <ListStateView variant="loading" />
          ) : (
              <FlatList
              key={`books-cols-${numColumns}`}
              testID="books-flatlist"
              data={books}
              numColumns={numColumns}
              columnWrapperStyle={useTwoColumns ? styles.gridRow : undefined}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              getItemLayout={getItemLayout}
              ItemSeparatorComponent={ItemSeparator}
              ListEmptyComponent={renderEmptyComponent}
              ListFooterComponent={renderFooter}
              onEndReached={loadMore}
              onEndReachedThreshold={FLATLIST_CONFIG.END_REACHED_THRESHOLD}
              initialNumToRender={FLATLIST_CONFIG.INITIAL_NUM_TO_RENDER}
              maxToRenderPerBatch={FLATLIST_CONFIG.MAX_TO_RENDER_PER_BATCH}
              windowSize={FLATLIST_CONFIG.WINDOW_SIZE}
              removeClippedSubviews={Platform.OS === 'android'}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={refresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              }
              contentContainerStyle={[
                styles.listContent,
                {
                  paddingHorizontal: horizontalPadding,
                  paddingBottom: Math.max(insets.bottom, spacing.lg),
                },
                books.length === 0 && styles.emptyListContent,
              ]}
            />
          )}
        </View>
      </View>

      <FilterSortModal
        visible={isFilterModalOpen}
        selectedSort={sort}
        selectedLanguage={language}
        selectedTopic={topic}
        onApply={handleApplyFilters}
        onClose={handleCloseFilters}
      />

      <BookDetailModal book={selectedBook} onClose={handleCloseModal} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: borderWidth.hairline,
    borderBottomColor: colors.border,
  },
  responsiveContainer: {
    width: '100%',
    maxWidth: RESPONSIVE_LAYOUT.CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  brandTextBlock: {
    flex: 1,
    gap: spacing.xxs,
  },
  appTitle: {
    ...typography.screenTitle,
    color: colors.textPrimary,
  },
  appSubtitle: {
    ...typography.screenSubtitle,
    color: colors.textMuted,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.warningSurface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.warningBorder,
  },
  offlineDot: {
    width: OFFLINE_DOT_SIZE,
    height: OFFLINE_DOT_SIZE,
    borderRadius: OFFLINE_DOT_SIZE / 2,
    backgroundColor: colors.warning,
  },
  offlinePillText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
  },
  controlsGroup: {
    gap: spacing.sm,
  },
  body: {
    flex: 1,
  },
  bodyInner: {
    flex: 1,
    width: '100%',
    maxWidth: RESPONSIVE_LAYOUT.CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  refreshErrorBanner: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.errorSurface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.errorBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  refreshErrorText: {
    ...typography.caption,
    color: colors.error,
    flex: 1,
  },
  refreshErrorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  refreshRetryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  refreshRetryText: {
    ...typography.caption,
    color: colors.textOnAccent,
    fontWeight: '600',
  },
  refreshDismissButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  refreshDismissText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  resultsSummary: {
    ...typography.caption,
    color: colors.textMuted,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  listContent: {
    paddingTop: spacing.sm,
  },
  gridRow: {
    gap: spacing.md,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  separator: {
    height: BOOK_CARD_LAYOUT.CARD_GAP,
  },
});
