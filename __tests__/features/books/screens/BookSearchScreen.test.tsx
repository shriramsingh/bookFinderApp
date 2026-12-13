import React from 'react';
import { Dimensions, FlatList } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import {
  LANGUAGE_ALL_VALUE,
  SEARCH_CONFIG,
  STRINGS,
} from '../../../../src/constants';
import * as booksApi from '../../../../src/features/books/api/booksApi';
import { BookSearchScreen } from '../../../../src/features/books/screens/BookSearchScreen';
import { BookPage, BooksQueryParams } from '../../../../src/features/books/types/book.types';
import { mapBookDtoToBook } from '../../../../src/features/books/utils/bookMapper';
import { AppApiError } from '../../../../src/services/api';
import { resetNetworkStatusForTests } from '../../../../src/services/network';
import { toast } from '../../../../src/shared/toast';
import { prideBookDto, sherlockBookDto } from '../../../fixtures/bookFixtures';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.setTimeout(30000);

const pride = mapBookDtoToBook(prideBookDto);
const sherlock = mapBookDtoToBook(sherlockBookDto);

describe('BookSearchScreen', () => {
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

  it('supports debounced search, pagination retry, and cached empty-state reset', async () => {
    fetchBooksSpy
      // 1. Initial popular catalog (page 1)
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: 2,
        totalCount: 2,
      })
      // 2. Page 2 fails -> footer inline retry preserves page 1
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER_UNREACHABLE',
          message: STRINGS.errors.serverUnreachable,
          isRetryable: true,
        }),
      )
      // 3. Footer Retry succeeds with page 2 -> end of list
      .mockResolvedValueOnce({
        items: [sherlock],
        nextPage: null,
        totalCount: 2,
      })
      // 4. Search "no-such-book" -> empty result
      .mockResolvedValueOnce({
        items: [],
        nextPage: null,
        totalCount: 0,
      });

    const { getByTestId, getByText } = render(<BookSearchScreen />);

    expect(getByTestId('state-initial-loading')).toBeTruthy();

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    // Scroll to end -> page 2 fails inline
    await act(async () => {
      fireEvent(getByTestId('books-flatlist'), 'endReached');
    });

    await waitFor(() => {
      expect(getByTestId('footer-error')).toBeTruthy();
    });
    expect(getByText('Pride and Prejudice')).toBeTruthy();

    // Retry from footer -> appends page 2 and shows end-of-list state
    await act(async () => {
      fireEvent.press(getByTestId('footer-retry-button'));
    });

    await waitFor(() => {
      expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
      expect(getByTestId('footer-end-of-list')).toBeTruthy();
    });

    // Search returns empty state -> Reset Search & Filters restores catalog
    act(() => {
      fireEvent.changeText(getByTestId('book-search-input'), 'no-such-book');
    });

    await act(async () => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(getByTestId('state-empty')).toBeTruthy();
      expect(
        getByText(STRINGS.states.emptyForQuery('no-such-book')),
      ).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('empty-reset-button'));
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
      expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
    });
  });

  it('applies sort and language filters via modal and clears removable pills', async () => {
    fetchBooksSpy.mockResolvedValue({
      items: [pride],
      nextPage: null,
      totalCount: 1,
    });

    const { getByTestId, getByText, queryByTestId } = render(
      <BookSearchScreen />,
    );

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    fireEvent.press(getByTestId('open-filters-button'));
    expect(getByTestId('filter-sort-modal')).toBeTruthy();

    fireEvent.press(getByTestId('sort-chip-ascending'));
    fireEvent.press(getByTestId('language-chip-fr'));

    await act(async () => {
      fireEvent.press(getByTestId('filter-apply-button'));
    });

    await waitFor(() => {
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ languages: 'fr', sort: 'ascending' }),
      );
      expect(getByText('French ×')).toBeTruthy();
      expect(getByText('ID ↑')).toBeTruthy();
      expect(getByTestId('active-sort-pill')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('active-language-pill'));
    });

    await waitFor(() => {
      expect(queryByTestId('active-language-pill')).toBeNull();
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          languages: LANGUAGE_ALL_VALUE,
          sort: 'ascending',
        }),
      );
    });
  });

  it('allows resetting filters from context-aware server error screen back to cached catalog', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER',
          status: 503,
          message: STRINGS.errors.server(503),
          isRetryable: true,
        }),
      );

    const { getByTestId, getByText } = render(<BookSearchScreen />);

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    fireEvent.press(getByTestId('open-sort-button'));
    fireEvent.press(getByTestId('sort-chip-ascending'));

    await act(async () => {
      fireEvent.press(getByTestId('filter-apply-button'));
    });

    await waitFor(() => {
      expect(getByTestId('state-error')).toBeTruthy();
      expect(getByText(STRINGS.states.errorHeadings.SERVER)).toBeTruthy();
      expect(getByTestId('error-reset-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('error-reset-button'));
    });

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });
  });

  it('displays OFFLINE context heading and retries cleanly on initial network loss', async () => {
    fetchBooksSpy
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'OFFLINE',
          message: STRINGS.errors.offline,
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [sherlock],
        nextPage: null,
        totalCount: 1,
      });

    const { getByTestId, getByText, queryByTestId } = render(
      <BookSearchScreen />,
    );

    await waitFor(() => {
      expect(getByTestId('state-error')).toBeTruthy();
      expect(getByTestId('offline-status-pill')).toBeTruthy();
      expect(getByText(STRINGS.states.errorHeadings.OFFLINE)).toBeTruthy();
      expect(getByText(STRINGS.errors.offline)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('initial-retry-button'));
    });

    await waitFor(() => {
      expect(queryByTestId('offline-status-pill')).toBeNull();
      expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
    });
  });

  it('shows dismissible top refresh error banner with retry when pull-to-refresh fails', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER_UNREACHABLE',
          message: 'Refresh network down',
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [pride, sherlock],
        nextPage: null,
        totalCount: 2,
      });

    const { getByTestId, getByText, queryByTestId } = render(<BookSearchScreen />);

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    await act(async () => {
      getByTestId('books-flatlist').props.refreshControl.props.onRefresh();
    });

    await waitFor(() => {
      expect(getByTestId('refresh-error-banner')).toBeTruthy();
      expect(getByText('Refresh network down')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('refresh-retry-button'));
    });

    await waitFor(() => {
      expect(queryByTestId('refresh-error-banner')).toBeNull();
      expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
    });
  });

  it('shows Try Again instead of Reset on empty default-filter state', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [],
        nextPage: null,
        totalCount: 0,
      })
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: null,
        totalCount: 1,
      });

    const { getByTestId, getByText, queryByTestId } = render(<BookSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('state-empty')).toBeTruthy();
      expect(getByTestId('empty-retry-button')).toBeTruthy();
      expect(queryByTestId('empty-reset-button')).toBeNull();
    });

    await act(async () => {
      fireEvent.press(getByTestId('empty-retry-button'));
    });

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });
  });

  it('applies multi-select languages and topic filters and renders deduped results summary', async () => {
    const alternatePride = { ...pride, id: 42671 };
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [pride, alternatePride],
        nextPage: null,
        totalCount: 2,
      })
      .mockResolvedValue({
        items: [sherlock],
        nextPage: null,
        totalCount: 1,
      });

    const { getByTestId, getByText, queryByTestId } = render(
      <BookSearchScreen />,
    );

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
      expect(
        getByText('Showing 1 of 2 books (1 duplicate entry hidden)'),
      ).toBeTruthy();
    });

    fireEvent.press(getByTestId('open-filters-button'));
    fireEvent.press(getByTestId('language-chip-en'));
    fireEvent.press(getByTestId('language-chip-fr'));
    fireEvent.press(getByTestId('topic-chip-children'));

    await act(async () => {
      fireEvent.press(getByTestId('filter-apply-button'));
    });

    await waitFor(() => {
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          languages: 'en,fr',
          topic: 'children',
        }),
      );
      expect(getByText('English, French ×')).toBeTruthy();
      expect(getByText('Topic: Children ×')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('active-topic-pill'));
    });

    await waitFor(() => {
      expect(queryByTestId('active-topic-pill')).toBeNull();
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          languages: 'en,fr',
          topic: undefined,
        }),
      );
    });
  });

  it('clears slow toolbar filters while keeping active search query from error state', async () => {
    fetchBooksSpy
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: null,
        totalCount: 1,
      })
      .mockResolvedValueOnce({
        items: [pride],
        nextPage: null,
        totalCount: 1,
      })
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER',
          status: 503,
          message: STRINGS.errors.server(503),
          isRetryable: true,
        }),
      )
      .mockRejectedValueOnce(
        new AppApiError({
          code: 'SERVER',
          status: 503,
          message: STRINGS.errors.server(503),
          isRetryable: true,
        }),
      )
      .mockResolvedValueOnce({
        items: [sherlock],
        nextPage: null,
        totalCount: 1,
      });

    const { getByTestId, getByText } = render(<BookSearchScreen />);

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    fireEvent.press(getByTestId('open-filters-button'));
    fireEvent.press(getByTestId('topic-chip-children'));
    await act(async () => {
      fireEvent.press(getByTestId('filter-apply-button'));
    });

    act(() => {
      fireEvent.changeText(getByTestId('book-search-input'), 'sherlock');
    });
    await act(async () => {
      jest.advanceTimersByTime(SEARCH_CONFIG.DEBOUNCE_MS);
    });

    await waitFor(() => {
      expect(getByTestId('clear-filters-only-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('clear-filters-only-button'));
    });

    await waitFor(() => {
      expect(fetchBooksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'sherlock',
          topic: undefined,
        }),
      );
      expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
    });
  });

  it('switches FlatList to 2-column grid on tablet/landscape viewports', async () => {
    const originalWindow = Dimensions.get('window');
    Dimensions.set({
      window: { width: 768, height: 1024, scale: 2, fontScale: 1 },
    });

    fetchBooksSpy.mockResolvedValueOnce({
      items: [pride, sherlock],
      nextPage: null,
      totalCount: 2,
    });

    const { UNSAFE_getByType, getByText } = render(<BookSearchScreen />);

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    expect(UNSAFE_getByType(FlatList).props.numColumns).toBe(2);
    await act(async () => {
      Dimensions.set({ window: originalWindow });
    });
  });
});
