import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react-native';
import { App } from '../src/App';
import { SEARCH_CONFIG, STRINGS } from '../src/constants';
import * as booksApi from '../src/features/books/api/booksApi';
import { mapBookDtoToBook } from '../src/features/books/utils/bookMapper';
import { toast } from '../src/shared/toast';
import { prideBookDto, sherlockBookDto } from './fixtures/bookFixtures';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.setTimeout(30000);

describe('App integration', () => {
  afterEach(() => {
    cleanup();
    toast.clear();
    jest.restoreAllMocks();
  });

  it('renders BookSearchScreen, loads books, displays global toasts, and opens/closes book detail modal on press', async () => {
    const pride = mapBookDtoToBook(prideBookDto);
    const sherlock = mapBookDtoToBook(sherlockBookDto);

    jest.spyOn(booksApi, 'fetchBooks').mockResolvedValue({
      items: [pride, sherlock],
      nextPage: null,
      totalCount: 2,
    });

    const { getByText, getByTestId, queryByTestId } = render(<App />);

    expect(getByText(STRINGS.app.title)).toBeTruthy();

    await waitFor(() => {
      expect(getByText('Pride and Prejudice')).toBeTruthy();
    });

    await act(async () => {
      await new Promise<void>(resolve =>
        setTimeout(resolve, SEARCH_CONFIG.DEBOUNCE_MS + 50),
      );
    });

    act(() => {
      toast.info('Test global notice');
    });
    expect(getByTestId('toast-item-info')).toBeTruthy();
    expect(getByText('Test global notice')).toBeTruthy();

    expect(queryByTestId('book-detail-modal')).toBeNull();

    fireEvent.press(getByTestId(`book-card-${sherlock.id}`));
    expect(getByTestId('book-detail-modal')).toBeTruthy();
    expect(
      getByText(`${STRINGS.detailModal.gutenbergIdTitle} #${sherlock.id}`),
    ).toBeTruthy();

    fireEvent.press(getByTestId('close-detail-modal-button'));
    expect(queryByTestId('book-detail-modal')).toBeNull();
  });
});
