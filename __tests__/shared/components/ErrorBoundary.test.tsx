import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { STRINGS } from '../../../src/constants';
import { ErrorBoundary } from '../../../src/shared/components/ErrorBoundary';

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Boom');
  }
  return <Text>Recovered Content</Text>;
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('catches render errors and resets back to children on button press', () => {
    jest.spyOn(console, 'error').mockImplementation(jest.fn());

    const { getByText, rerender } = render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(getByText(STRINGS.states.errorBoundaryTitle)).toBeTruthy();

    rerender(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    fireEvent.press(getByText(STRINGS.states.errorBoundaryResetCta));
    expect(getByText('Recovered Content')).toBeTruthy();
  });
});
