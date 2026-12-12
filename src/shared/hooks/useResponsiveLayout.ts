import { useWindowDimensions } from 'react-native';
import { RESPONSIVE_LAYOUT } from '../../constants';

export interface ResponsiveLayoutInfo {
  width: number;
  height: number;
  isCompact: boolean;
  isTablet: boolean;
  isLandscape: boolean;
}

export function useResponsiveLayout(): ResponsiveLayoutInfo {
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;
  const isTablet = width >= RESPONSIVE_LAYOUT.TABLET_MIN_WIDTH;
  const isCompact = width < RESPONSIVE_LAYOUT.COMPACT_SCREEN_WIDTH;

  return {
    width,
    height,
    isCompact,
    isTablet,
    isLandscape,
  };
}
