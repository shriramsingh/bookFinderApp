import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { STRINGS } from '../../../../src/constants';
import { BookCard } from '../../../../src/features/books/components/BookCard';
import { sampleBook } from '../../../fixtures/bookFixtures';

describe('BookCard', () => {
  it('renders book title, author, language badges, and formatted download count', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <BookCard book={sampleBook} onPress={onPress} />,
    );

    expect(getByText('The Adventures of Sherlock Holmes')).toBeTruthy();
    expect(getByText('Arthur Conan Doyle')).toBeTruthy();
    expect(getByText('EN')).toBeTruthy();
    expect(getByText(`${STRINGS.book.idPrefix}${sampleBook.id}`)).toBeTruthy();
    expect(getByText(`96,353 ${STRINGS.book.downloadsLabel}`)).toBeTruthy();
  });

  it('shows cover fallback when coverUrl is null and caps overflow languages', () => {
    const onPress = jest.fn();
    const multiLangBook = {
      ...sampleBook,
      coverUrl: null,
      languages: ['EN', 'FR', 'DE', 'ES', 'IT'],
    };

    const { getByText } = render(
      <BookCard book={multiLangBook} onPress={onPress} />,
    );

    expect(getByText(STRINGS.book.coverFallbackLabel)).toBeTruthy();
    expect(getByText('+2')).toBeTruthy();
  });

  it('limits badges tighter on compact narrow viewports', () => {
    const multiLangBook = {
      ...sampleBook,
      languages: ['EN', 'FR', 'DE', 'ES', 'IT'],
    };

    const { getByText } = render(
      <BookCard
        book={multiLangBook}
        onPress={jest.fn()}
        isCompact
        cardWidth={296}
      />,
    );

    expect(getByText('+3')).toBeTruthy();
  });

  it('invokes onPress with the book when tapped', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <BookCard book={sampleBook} onPress={onPress} />,
    );

    fireEvent.press(getByTestId(`book-card-${sampleBook.id}`));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith(sampleBook);
  });
});
