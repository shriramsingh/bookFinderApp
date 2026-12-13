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
    expect(queryByTestId('active-chips-row')).toBeNull();
    expect(queryByTestId('active-language-pill')).toBeNull();
    expect(queryByTestId('active-sort-pill')).toBeNull();
    expect(queryByTestId('toolbar-reset-button')).toBeNull();

    fireEvent.press(getByTestId('open-filters-button'));
    fireEvent.press(getByTestId('open-sort-button'));
    expect(onOpenFilters).toHaveBeenCalledTimes(2);
  });

  it('shows active count badge, unified split sort pill, multi-language summary, and topic pill', () => {
    const onOpenFilters = jest.fn();
    const onClearSort = jest.fn();
    const onClearLanguage = jest.fn();
    const onClearTopic = jest.fn();
    const onResetAll = jest.fn();

    const { getByTestId, getByText, rerender } = render(
      <FilterBar
        selectedSort={API_SORT_VALUES.DESCENDING}
        selectedLanguage="fr,en"
        selectedTopic="children"
        onOpenFilters={onOpenFilters}
        onClearSort={onClearSort}
        onClearLanguage={onClearLanguage}
        onClearTopic={onClearTopic}
        onResetAll={onResetAll}
      />,
    );

    expect(getByTestId('active-filter-count')).toBeTruthy();
    expect(getByTestId('active-chips-row')).toBeTruthy();
    expect(getByText('3')).toBeTruthy();
    expect(getByText('Sort:')).toBeTruthy();
    expect(getByText('ID ↓')).toBeTruthy();
    expect(getByText('English, French ×')).toBeTruthy();
    expect(getByText('Topic: Children ×')).toBeTruthy();

    fireEvent.press(getByTestId('open-sort-button'));
    expect(onOpenFilters).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('active-language-pill'));
    expect(onClearLanguage).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('active-topic-pill'));
    expect(onClearTopic).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('active-sort-pill'));
    expect(onClearSort).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('toolbar-reset-button'));
    expect(onResetAll).toHaveBeenCalledTimes(1);

    rerender(
      <FilterBar
        selectedSort={API_SORT_VALUES.POPULAR}
        selectedLanguage="de,en,fr"
        onOpenFilters={onOpenFilters}
        onClearSort={onClearSort}
        onClearLanguage={onClearLanguage}
      />,
    );
    expect(getByText('3 Languages ×')).toBeTruthy();
  });
});
