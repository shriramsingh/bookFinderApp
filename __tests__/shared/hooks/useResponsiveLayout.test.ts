import { Dimensions } from 'react-native';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import { useResponsiveLayout } from '../../../src/shared/hooks/useResponsiveLayout';

describe('useResponsiveLayout', () => {
  const originalWindow = Dimensions.get('window');

  afterEach(() => {
    cleanup();
    act(() => {
      Dimensions.set({ window: originalWindow });
    });
    jest.restoreAllMocks();
  });

  it('detects compact narrow phone dimensions', () => {
    Dimensions.set({
      window: { width: 320, height: 568, scale: 2, fontScale: 1 },
    });

    const { result } = renderHook(() => useResponsiveLayout());
    expect(result.current.isCompact).toBe(true);
    expect(result.current.isTablet).toBe(false);
    expect(result.current.isLandscape).toBe(false);
  });

  it('detects standard portrait phone dimensions', () => {
    Dimensions.set({
      window: { width: 390, height: 844, scale: 3, fontScale: 1 },
    });

    const { result } = renderHook(() => useResponsiveLayout());
    expect(result.current.isCompact).toBe(false);
    expect(result.current.isTablet).toBe(false);
    expect(result.current.isLandscape).toBe(false);
  });

  it('detects landscape phone and tablet breakpoints', () => {
    Dimensions.set({
      window: { width: 844, height: 390, scale: 3, fontScale: 1 },
    });

    const { result } = renderHook(() => useResponsiveLayout());
    expect(result.current.isCompact).toBe(false);
    expect(result.current.isTablet).toBe(true);
    expect(result.current.isLandscape).toBe(true);
  });
});
