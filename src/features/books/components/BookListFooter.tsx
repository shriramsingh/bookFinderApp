import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { STRINGS } from '../../../constants';
import { UiErrorState } from '../../../services/api';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';

interface BookListFooterProps {
  isLoadingMore: boolean;
  loadMoreError: UiErrorState | null;
  hasNextPage: boolean;
  itemCount: number;
  onRetry: () => void;
}

export const BookListFooter: React.FC<BookListFooterProps> = React.memo(
  ({ isLoadingMore, loadMoreError, hasNextPage, itemCount, onRetry }) => {
    if (isLoadingMore) {
      return (
        <View style={styles.container} testID="footer-loading">
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>{STRINGS.states.loadingMore}</Text>
        </View>
      );
    }

    if (loadMoreError) {
      return (
        <View style={styles.errorContainer} testID="footer-error">
          <Text style={styles.errorText}>{loadMoreError.message}</Text>
          <Pressable
            testID="footer-retry-button"
            onPress={onRetry}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}
            accessibilityRole="button">
            <Text style={styles.retryText}>
              {STRINGS.states.loadMoreRetryCta}
            </Text>
          </Pressable>
        </View>
      );
    }

    if (!hasNextPage && itemCount > 0) {
      return (
        <View style={styles.container} testID="footer-end-of-list">
          <Text style={styles.endText}>
            {STRINGS.states.endOfList(itemCount)}
          </Text>
        </View>
      );
    }

    return null;
  },
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  endText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  errorContainer: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.errorSurface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.errorBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    flex: 1,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  retryButtonPressed: {
    opacity: 0.85,
  },
  retryText: {
    ...typography.caption,
    color: colors.textOnAccent,
    fontWeight: '700',
  },
});
