import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { TOAST_CONFIG } from '../../../src/constants';
import { ToastHost, toast } from '../../../src/shared/toast';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

describe('ToastHost', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    toast.clear();
  });

  afterEach(() => {
    toast.clear();
    jest.useRealTimers();
  });

  it('renders variants cleanly, supports action callbacks, and dismisses on close', () => {
    const onRetry = jest.fn();
    const { getByTestId, getByText, queryByTestId } = render(<ToastHost />);

    expect(queryByTestId('toast-host')).toBeNull();

    act(() => {
      toast.error('Request failed', {
        id: 'err-1',
        title: 'Server Error',
        action: {
          label: 'Retry',
          onPress: onRetry,
        },
      });
    });

    expect(getByTestId('toast-host')).toBeTruthy();
    expect(getByTestId('toast-item-error')).toBeTruthy();
    expect(getByText('Server Error')).toBeTruthy();
    expect(getByText('Request failed')).toBeTruthy();

    fireEvent.press(getByTestId('toast-action-err-1'));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(queryByTestId('toast-host')).toBeNull();

    act(() => {
      toast.success('Catalog refreshed', { id: 'ok-1' });
    });
    expect(getByTestId('toast-item-success')).toBeTruthy();

    fireEvent.press(getByTestId('toast-dismiss-ok-1'));
    expect(queryByTestId('toast-host')).toBeNull();
  });

  it('auto-dismisses rendered toasts after configured timeout', () => {
    const { queryByTestId } = render(<ToastHost position="bottom" />);

    act(() => {
      toast.warning('Retrying request');
    });
    expect(queryByTestId('toast-item-warning')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(TOAST_CONFIG.DEFAULT_DURATION_MS);
    });
    expect(queryByTestId('toast-host')).toBeNull();
  });
});
