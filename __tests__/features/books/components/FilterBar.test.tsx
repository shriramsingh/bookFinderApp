import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { API_SORT_VALUES, LANGUAGE_ALL_VALUE } from '../../../../src/constants';
import { FilterBar } from '../../../../src/features/books/components/FilterBar';

describe('FilterBar', () => {
  it('renders default toolbar without active pills or reset action', () => {
    const onOpenFilters = jest.fn();

    const { getByTestId, getByText, queryByTestId } = render(
      <FilterBar
        selectedSort={API_SORT_VALUES.POPULAR}
        selectedLanguage={LANGUAGE_ALL_VALUE}
        onOpenFilters={onOpenFilters}
        onClearSort={jest.fn()}
        onClearLanguage={jest.fn()}
        onResetAll={jest.fn()}
      />,
    );

    expect(getByText('Popular ▾')).toBeTruthy();
    expect(queryByTestId('active-filter-count')).toBeNull();
    expect(queryByTestId('active-language-pill')).toBeNull();
    expect(queryByTestId('active-sort-pill')).toBeNull();
    expect(queryByTestId('toolbar-reset-button')).toBeNull();

    fireEvent.press(getByTestId('open-filters-button'));
    fireEvent.press(getByTestId('open-sort-button'));
    expect(onOpenFilters).toHaveBeenCalledTimes(2);
  });

  it('shows active count badge and unified split sort pill with full language name', () => {
    const onOpenFilters = jest.fn();
    const onClearSort = jest.fn();
    const onClearLanguage = jest.fn();
    const onResetAll = jest.fn();

    const { getByTestId, getByText } = render(
      <FilterBar
        selectedSort={API_SORT_VALUES.DESCENDING}
        selectedLanguage="fr"
        onOpenFilters={onOpenFilters}
        onClearSort={onClearSort}
        onClearLanguage={onClearLanguage}
        onResetAll={onResetAll}
      />,
    );

    expect(getByTestId('active-filter-count')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getByText('Sort:')).toBeTruthy();
    expect(getByText('ID ↓')).toBeTruthy();
    expect(getByText('French ×')).toBeTruthy();

    fireEvent.press(getByTestId('open-sort-button'));
    expect(onOpenFilters).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('active-language-pill'));
    expect(onClearLanguage).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('active-sort-pill'));
    expect(onClearSort).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('toolbar-reset-button'));
    expect(onResetAll).toHaveBeenCalledTimes(1);
  });
});
