import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SEARCH_CONFIG, STRINGS } from '../../../../src/constants';
import { ListStateView } from '../../../../src/features/books/components/ListStateView';

describe('ListStateView', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders initial loading view and slow-loading hint after threshold', () => {
    jest.useFakeTimers();

    const { getByTestId, getByText, queryByTestId } = render(
      <ListStateView variant="loading" />,
    );

    expect(getByTestId('state-initial-loading')).toBeTruthy();
    expect(getByText(STRINGS.states.loadingTitle)).toBeTruthy();
    expect(queryByTestId('loading-slow-hint')).toBeNull();

    act(() => {
      jest.advanceTimersByTime(SEARCH_CONFIG.SLOW_LOADING_HINT_MS);
    });

    expect(getByTestId('loading-slow-hint')).toBeTruthy();
    expect(getByText(STRINGS.states.slowLoadingHint)).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(
        SEARCH_CONFIG.SLOW_LOADING_SECONDARY_HINT_MS -
          SEARCH_CONFIG.SLOW_LOADING_HINT_MS,
      );
    });

    expect(getByText(STRINGS.states.verySlowLoadingHint)).toBeTruthy();
  });

  it('renders query-aware and ID-aware empty state and triggers reset callback', () => {
    const onResetFilters = jest.fn();
    const { getByTestId, getByText, rerender } = render(
      <ListStateView
        variant="empty"
        query="unknownbookxyz"
        onResetFilters={onResetFilters}
      />,
    );

    expect(getByTestId('state-empty')).toBeTruthy();
    expect(
      getByText(STRINGS.states.emptyForQuery('unknownbookxyz')),
    ).toBeTruthy();

    fireEvent.press(getByTestId('empty-reset-button'));
    expect(onResetFilters).toHaveBeenCalledTimes(1);

    rerender(
      <ListStateView
        variant="empty"
        query="999999"
        onResetFilters={onResetFilters}
      />,
    );
    expect(getByText(STRINGS.states.emptyForIds('999999'))).toBeTruthy();
  });

  it('renders context-aware headings and actions for OFFLINE, SERVER_UNREACHABLE, and NOT_FOUND', () => {
    const onRetry = jest.fn();
    const onResetFilters = jest.fn();
    const { getByTestId, getByText, queryByTestId, rerender } = render(
      <ListStateView
        variant="error"
        error={{
          code: 'OFFLINE',
          message: STRINGS.errors.offline,
          isRetryable: true,
        }}
        onRetry={onRetry}
        onResetFilters={onResetFilters}
      />,
    );

    expect(getByTestId('state-error')).toBeTruthy();
    expect(getByText(STRINGS.states.errorHeadings.OFFLINE)).toBeTruthy();
    expect(getByText(STRINGS.errors.offline)).toBeTruthy();

    fireEvent.press(getByTestId('initial-retry-button'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('error-reset-button'));
    expect(onResetFilters).toHaveBeenCalledTimes(1);

    rerender(
      <ListStateView
        variant="error"
        error={{
          code: 'SERVER_UNREACHABLE',
          message: STRINGS.errors.serverUnreachable,
          isRetryable: true,
        }}
        onRetry={onRetry}
      />,
    );
    expect(getByText(STRINGS.states.errorHeadings.SERVER_UNREACHABLE)).toBeTruthy();
    expect(getByText(STRINGS.errors.serverUnreachable)).toBeTruthy();

    rerender(
      <ListStateView
        variant="error"
        query="missing-title"
        error={{
          code: 'NOT_FOUND',
          message: STRINGS.errors.notFound,
          isRetryable: false,
        }}
        onRetry={onRetry}
        onResetFilters={onResetFilters}
      />,
    );
    expect(getByText(STRINGS.states.errorHeadings.NOT_FOUND)).toBeTruthy();
    expect(getByText(STRINGS.states.emptyForQuery('missing-title'))).toBeTruthy();
    expect(queryByTestId('initial-retry-button')).toBeNull();

    const onClearFiltersOnly = jest.fn();
    rerender(
      <ListStateView
        variant="error"
        query="alice"
        error={{
          code: 'SERVER',
          status: 503,
          message: STRINGS.errors.server(503),
          isRetryable: true,
        }}
        onRetry={onRetry}
        onClearFiltersOnly={onClearFiltersOnly}
        onResetFilters={onResetFilters}
      />,
    );

    fireEvent.press(getByTestId('clear-filters-only-button'));
    expect(onClearFiltersOnly).toHaveBeenCalledTimes(1);
    expect(getByTestId('error-reset-button')).toBeTruthy();
  });
});
