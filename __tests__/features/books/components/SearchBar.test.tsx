import React from 'react';
import { Keyboard } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { STRINGS } from '../../../../src/constants';
import { SearchBar } from '../../../../src/features/books/components/SearchBar';

describe('SearchBar', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders placeholder, emits text changes, and hides clear button when empty', () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText, queryByTestId } = render(
      <SearchBar value="" onChangeText={onChangeText} isSearching={false} />,
    );

    const input = getByPlaceholderText(STRINGS.search.placeholder);
    fireEvent.changeText(input, 'sherlock');

    expect(onChangeText).toHaveBeenCalledWith('sherlock');
    expect(queryByTestId('clear-search-button')).toBeNull();
    expect(queryByTestId('search-pending-indicator')).toBeNull();
  });

  it('shows clear button and searching indicator when active and clears on press', () => {
    const dismissSpy = jest.spyOn(Keyboard, 'dismiss');
    const onChangeText = jest.fn();
    const { getByPlaceholderText, getByTestId } = render(
      <SearchBar value="holmes" onChangeText={onChangeText} isSearching={true} />,
    );

    expect(getByTestId('search-pending-indicator')).toBeTruthy();
    fireEvent(getByPlaceholderText(STRINGS.search.placeholder), 'submitEditing');
    expect(dismissSpy).toHaveBeenCalledTimes(1);

    fireEvent.press(getByTestId('clear-search-button'));
    expect(onChangeText).toHaveBeenCalledWith('');
  });
});
