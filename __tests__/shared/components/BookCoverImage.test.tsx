import React from 'react';
import { Image } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { STRINGS } from '../../../src/constants';
import { BookCoverImage } from '../../../src/shared/components/BookCoverImage';

describe('BookCoverImage', () => {
  it('renders fallback view when uri is null', () => {
    const { getByText } = render(
      <BookCoverImage uri={null} width={68} height={102} title="Test Book" />,
    );

    expect(getByText(STRINGS.book.coverFallbackLabel)).toBeTruthy();
  });

  it('switches to fallback view on image load error and resets when uri changes', () => {
    const { UNSAFE_getByType, getByText, queryByText, rerender } = render(
      <BookCoverImage
        uri="https://example.com/broken.jpg"
        width={68}
        height={102}
        title="Broken Cover"
      />,
    );

    const image = UNSAFE_getByType(Image);
    fireEvent(image, 'error');

    expect(getByText(STRINGS.book.coverFallbackLabel)).toBeTruthy();

    rerender(
      <BookCoverImage
        uri="https://example.com/valid.jpg"
        width={68}
        height={102}
        title="Valid Cover"
      />,
    );

    expect(queryByText(STRINGS.book.coverFallbackLabel)).toBeNull();
  });
});
