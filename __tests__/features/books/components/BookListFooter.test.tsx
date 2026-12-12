import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { STRINGS } from '../../../../src/constants';
import { BookListFooter } from '../../../../src/features/books/components/BookListFooter';

describe('BookListFooter', () => {
  it('renders loading indicator when loading more', () => {
    const { getByTestId, getByText } = render(
      <BookListFooter
        isLoadingMore={true}
        loadMoreError={null}
        hasNextPage={true}
        itemCount={32}
        onRetry={jest.fn()}
      />,
    );

    expect(getByTestId('footer-loading')).toBeTruthy();
    expect(getByText(STRINGS.states.loadingMore)).toBeTruthy();
  });

  it('renders inline retry button when loadMoreError is present', () => {
    const onRetry = jest.fn();
    const { getByTestId, getByText } = render(
      <BookListFooter
        isLoadingMore={false}
        loadMoreError={{
          code: 'TIMEOUT',
          message: 'Page 2 timeout',
          isRetryable: true,
        }}
        hasNextPage={true}
        itemCount={32}
        onRetry={onRetry}
      />,
    );

    expect(getByTestId('footer-error')).toBeTruthy();
    expect(getByText('Page 2 timeout')).toBeTruthy();

    fireEvent.press(getByTestId('footer-retry-button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders end-of-list indicator when no next page remains', () => {
    const { getByTestId, getByText } = render(
      <BookListFooter
        isLoadingMore={false}
        loadMoreError={null}
        hasNextPage={false}
        itemCount={20}
        onRetry={jest.fn()}
      />,
    );

    expect(getByTestId('footer-end-of-list')).toBeTruthy();
    expect(getByText(STRINGS.states.endOfList(20))).toBeTruthy();
  });

  it('renders nothing while idle with more pages remaining', () => {
    const { toJSON } = render(
      <BookListFooter
        isLoadingMore={false}
        loadMoreError={null}
        hasNextPage={true}
        itemCount={32}
        onRetry={jest.fn()}
      />,
    );

    expect(toJSON()).toBeNull();
  });
});
