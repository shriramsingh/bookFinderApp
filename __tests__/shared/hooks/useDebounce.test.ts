import { act, renderHook } from '@testing-library/react-native';
import { useDebounce } from '../../../src/shared/hooks/useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns the initial value immediately and debounces updates', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }: { value: string; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 400 } },
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'sh', delay: 400 });
    rerender({ value: 'sher', delay: 400 });
    rerender({ value: 'sherlock', delay: 400 });

    act(() => {
      jest.advanceTimersByTime(399);
    });
    expect(result.current).toBe('initial');

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe('sherlock');
  });
});
