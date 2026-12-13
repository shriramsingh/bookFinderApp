import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SEARCH_CONFIG, STRINGS } from '../../../constants';
import { ApiErrorCode, UiErrorState } from '../../../services/api';
import {
  isNumericIdsQuery,
  normalizeNumericIds,
} from '../../../shared/utils/formatters';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';

type StateVariant = 'loading' | 'empty' | 'error';

interface ListStateViewProps {
  variant: StateVariant;
  query?: string;
  error?: UiErrorState | null;
  onRetry?: () => void;
  onClearFiltersOnly?: () => void;
  onResetFilters?: () => void;
}

type StatusTone = 'error' | 'warning' | 'info';

interface ErrorVisualMeta {
  heading: string;
  badgeSymbol: string;
  tone: StatusTone;
}

const TONE_COLORS: Record<
  StatusTone,
  { backgroundColor: string; borderColor: string; textColor: string }
> = {
  error: {
    backgroundColor: colors.errorSurface,
    borderColor: colors.errorBorder,
    textColor: colors.error,
  },
  warning: {
    backgroundColor: colors.warningSurface,
    borderColor: colors.warningBorder,
    textColor: colors.warning,
  },
  info: {
    backgroundColor: colors.infoSurface,
    borderColor: colors.infoBorder,
    textColor: colors.info,
  },
};

const ERROR_VISUAL_MAP: Record<
  Exclude<ApiErrorCode, 'ABORTED'>,
  ErrorVisualMeta
> = {
  OFFLINE: {
    heading: STRINGS.states.errorHeadings.OFFLINE,
    badgeSymbol: '!',
    tone: 'warning',
  },
  SERVER_UNREACHABLE: {
    heading: STRINGS.states.errorHeadings.SERVER_UNREACHABLE,
    badgeSymbol: '!',
    tone: 'warning',
  },
  TIMEOUT: {
    heading: STRINGS.states.errorHeadings.TIMEOUT,
    badgeSymbol: '!',
    tone: 'warning',
  },
  RATE_LIMITED: {
    heading: STRINGS.states.errorHeadings.RATE_LIMITED,
    badgeSymbol: '!',
    tone: 'warning',
  },
  SERVER: {
    heading: STRINGS.states.errorHeadings.SERVER,
    badgeSymbol: '!',
    tone: 'error',
  },
  NOT_FOUND: {
    heading: STRINGS.states.errorHeadings.NOT_FOUND,
    badgeSymbol: '?',
    tone: 'info',
  },
  CLIENT: {
    heading: STRINGS.states.errorHeadings.CLIENT,
    badgeSymbol: '!',
    tone: 'warning',
  },
  UNKNOWN: {
    heading: STRINGS.states.errorHeadings.UNKNOWN,
    badgeSymbol: '!',
    tone: 'error',
  },
};

function getEmptySubtitle(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) {
    return STRINGS.states.emptyDefaultSubtitle;
  }
  if (isNumericIdsQuery(trimmed)) {
    return STRINGS.states.emptyForIds(normalizeNumericIds(trimmed));
  }
  return STRINGS.states.emptyForQuery(trimmed);
}

export const ListStateView: React.FC<ListStateViewProps> = React.memo(
  ({
    variant,
    query = '',
    error,
    onRetry,
    onClearFiltersOnly,
    onResetFilters,
  }) => {
    const [slowStage, setSlowStage] = useState<0 | 1 | 2>(0);

    const renderActionButtons = (
      retryTestID: string,
      resetTestID: string,
      canRetry: boolean,
    ) => (
      <>
        {canRetry && onRetry && (
          <Pressable
            testID={retryTestID}
            onPress={onRetry}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button">
            <Text style={styles.primaryButtonText}>
              {STRINGS.states.retryCta}
            </Text>
          </Pressable>
        )}
        {onClearFiltersOnly && (
          <Pressable
            testID="clear-filters-only-button"
            onPress={onClearFiltersOnly}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button">
            <Text style={styles.secondaryButtonText}>
              {STRINGS.states.clearFiltersOnlyCta}
            </Text>
          </Pressable>
        )}
        {onResetFilters && (
          <Pressable
            testID={resetTestID}
            onPress={onResetFilters}
            style={({ pressed }) => [
              onClearFiltersOnly ? styles.tertiaryLink : styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button">
            <Text
              style={
                onClearFiltersOnly
                  ? styles.tertiaryLinkText
                  : styles.secondaryButtonText
              }>
              {STRINGS.states.resetFiltersCta}
            </Text>
          </Pressable>
        )}
      </>
    );

    useEffect(() => {
      if (variant !== 'loading') {
        setSlowStage(0);
        return;
      }

      setSlowStage(0);
      const hintTimer = setTimeout(() => {
        setSlowStage(1);
      }, SEARCH_CONFIG.SLOW_LOADING_HINT_MS);
      const secondaryHintTimer = setTimeout(() => {
        setSlowStage(2);
      }, SEARCH_CONFIG.SLOW_LOADING_SECONDARY_HINT_MS);

      return () => {
        clearTimeout(hintTimer);
        clearTimeout(secondaryHintTimer);
      };
    }, [variant]);

    if (variant === 'loading') {
      return (
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.inner} testID="state-initial-loading">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.title}>{STRINGS.states.loadingTitle}</Text>
            <Text style={styles.subtitle}>{STRINGS.states.loadingSubtitle}</Text>
            {slowStage > 0 && (
              <Text style={styles.slowHint} testID="loading-slow-hint">
                {slowStage === 2
                  ? STRINGS.states.verySlowLoadingHint
                  : STRINGS.states.slowLoadingHint}
              </Text>
            )}
          </View>
        </ScrollView>
      );
    }

    if (variant === 'error') {
      const errorCode =
        error?.code && error.code !== 'ABORTED' ? error.code : 'UNKNOWN';
      const meta = ERROR_VISUAL_MAP[errorCode];
      const subtitle =
        errorCode === 'NOT_FOUND' && query.trim().length > 0
          ? getEmptySubtitle(query)
          : error?.message || STRINGS.errors.unknown;
      const canRetry = Boolean(onRetry && (error?.isRetryable ?? true));

      const toneStyle = TONE_COLORS[meta.tone];

      return (
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.inner} testID="state-error">
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: toneStyle.backgroundColor,
                  borderColor: toneStyle.borderColor,
                },
              ]}>
              <Text
                style={[styles.statusBadgeText, { color: toneStyle.textColor }]}>
                {meta.badgeSymbol}
              </Text>
            </View>
            <Text style={styles.title} testID="state-error-title">
              {meta.heading}
            </Text>
            <Text style={styles.subtitle} testID="state-error-message">
              {subtitle}
            </Text>
            {renderActionButtons(
              'initial-retry-button',
              'error-reset-button',
              canRetry,
            )}
          </View>
        </ScrollView>
      );
    }

    const subtitle = getEmptySubtitle(query);

    return (
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner} testID="state-empty">
          <Text style={styles.title}>{STRINGS.states.emptyTitle}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {renderActionButtons(
            'empty-retry-button',
            'empty-reset-button',
            Boolean(onRetry),
          )}
        </View>
      </ScrollView>
    );
  },
);

const ERROR_BADGE_SIZE = 44;

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  inner: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusBadge: {
    width: ERROR_BADGE_SIZE,
    height: ERROR_BADGE_SIZE,
    borderRadius: ERROR_BADGE_SIZE / 2,
    borderWidth: borderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  statusBadgeText: {
    fontSize: 22,
    fontWeight: '700',
  },
  title: {
    ...typography.cardTitle,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  slowHint: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    maxWidth: 300,
  },
  primaryButton: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.textOnAccent,
  },
  secondaryButton: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  secondaryButtonText: {
    ...typography.button,
    color: colors.primary,
  },
  tertiaryLink: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  tertiaryLinkText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
