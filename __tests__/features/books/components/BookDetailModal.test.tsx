import React from 'react';
import { Alert, Linking } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { STRINGS } from '../../../../src/constants';
import { BookDetailModal } from '../../../../src/features/books/components/BookDetailModal';
import { sampleBook } from '../../../fixtures/bookFixtures';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

describe('BookDetailModal', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not render sheet content when book is null', () => {
    const { queryByTestId } = render(
      <BookDetailModal book={null} onClose={jest.fn()} />,
    );

    expect(queryByTestId('book-detail-modal')).toBeNull();
  });

  it('renders book metadata, subjects, and opens reader/EPUB URLs via Linking', async () => {
    const canOpenSpy = jest
      .spyOn(Linking, 'canOpenURL')
      .mockResolvedValue(true);
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onClose = jest.fn();

    const bookWithSubjects = {
      ...sampleBook,
      subjects: ['Detective fiction', 'London -- Fiction'],
    };

    const { getByTestId, getByText } = render(
      <BookDetailModal book={bookWithSubjects} onClose={onClose} />,
    );

    expect(getByTestId('book-detail-modal')).toBeTruthy();
    expect(getByText('Arthur Conan Doyle (1859–1930)')).toBeTruthy();
    expect(getByText('English (EN)')).toBeTruthy();
    expect(getByText('96,353')).toBeTruthy();
    expect(getByTestId('book-detail-subjects')).toBeTruthy();
    expect(getByText('Detective fiction')).toBeTruthy();

    fireEvent.press(getByTestId('read-online-button'));
    await waitFor(() => {
      expect(canOpenSpy).toHaveBeenCalledWith(sampleBook.htmlReaderUrl);
      expect(openSpy).toHaveBeenCalledWith(sampleBook.htmlReaderUrl);
    });

    fireEvent.press(getByTestId('download-epub-button'));
    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(sampleBook.epubUrl);
    });

    fireEvent.press(getByTestId('close-detail-modal-button'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows fallback message when no formats exist and alerts if URL cannot be opened', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    const noLinksBook = {
      ...sampleBook,
      htmlReaderUrl: null,
      epubUrl: null,
    };

    const { getByText, rerender, getByTestId } = render(
      <BookDetailModal book={noLinksBook} onClose={jest.fn()} />,
    );

    expect(getByText(STRINGS.detailModal.noReaderLink)).toBeTruthy();

    rerender(<BookDetailModal book={sampleBook} onClose={jest.fn()} />);
    fireEvent.press(getByTestId('read-online-button'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        STRINGS.detailModal.openLinkErrorTitle,
        STRINGS.detailModal.openLinkErrorMessage,
      );
    });
  });
});
