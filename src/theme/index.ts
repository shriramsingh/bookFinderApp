import { colors } from './colors';
import { borderWidth, radius, spacing } from './spacing';
import { typography } from './typography';

export const theme = {
  colors,
  spacing,
  radius,
  borderWidth,
  typography,
} as const;

export { colors, spacing, radius, borderWidth, typography };
