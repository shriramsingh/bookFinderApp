import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import {
  API_SORT_VALUES,
  LANGUAGE_ALL_VALUE,
  STRINGS,
  TOPIC_ALL_VALUE,
} from '../../../../src/constants';
import { FilterSortModal } from '../../../../src/features/books/components/FilterSortModal';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

describe('FilterSortModal', () => {
  it('does not render sheet content when visible is false', () => {
    const { queryByTestId } = render(
      <FilterSortModal
        visible={false}
        selectedSort={API_SORT_VALUES.POPULAR}
        selectedLanguage={LANGUAGE_ALL_VALUE}
        onApply={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(queryByTestId('filter-sort-modal')).toBeNull();
  });

  it('batches sort, multi-select languages, and topic selections on confirm', () => {
    const onApply = jest.fn();
    const onClose = jest.fn();

    const { getByTestId, getByText } = render(
      <FilterSortModal
        visible
        selectedSort={API_SORT_VALUES.POPULAR}
        selectedLanguage={LANGUAGE_ALL_VALUE}
        selectedTopic={TOPIC_ALL_VALUE}
        onApply={onApply}
        onClose={onClose}
      />,
    );

    expect(getByTestId('filter-sort-modal')).toBeTruthy();
    expect(getByText(STRINGS.filters.languages.en)).toBeTruthy();
    expect(getByText(STRINGS.filters.topics.children)).toBeTruthy();

    fireEvent.press(getByTestId('sort-chip-descending'));
    fireEvent.press(getByTestId('language-chip-fr'));
    fireEvent.press(getByTestId('language-chip-en'));
    fireEvent.press(getByTestId('topic-chip-children'));

    expect(onApply).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('filter-apply-button'));
    expect(onApply).toHaveBeenCalledWith({
      sort: API_SORT_VALUES.DESCENDING,
      language: 'en,fr',
      topic: 'children',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('resets filters and closes without applying uncommitted close', () => {
    const onApply = jest.fn();
    const onClose = jest.fn();

    const { getByTestId, rerender } = render(
      <FilterSortModal
        visible
        selectedSort={API_SORT_VALUES.ASCENDING}
        selectedLanguage="de"
        selectedTopic="history"
        onApply={onApply}
        onClose={onClose}
      />,
    );

    fireEvent.press(getByTestId('language-chip-it'));
    fireEvent.press(getByTestId('close-filter-modal-button'));
    expect(onApply).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <FilterSortModal
        visible
        selectedSort={API_SORT_VALUES.ASCENDING}
        selectedLanguage="de"
        selectedTopic="history"
        onApply={onApply}
        onClose={onClose}
      />,
    );

    fireEvent.press(getByTestId('filter-reset-button'));
    expect(onApply).toHaveBeenCalledWith({
      sort: API_SORT_VALUES.POPULAR,
      language: LANGUAGE_ALL_VALUE,
      topic: TOPIC_ALL_VALUE,
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
