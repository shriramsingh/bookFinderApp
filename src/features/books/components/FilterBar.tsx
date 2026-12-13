import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  API_SORT_VALUES,
  BOOK_CARD_LAYOUT,
  BookSortOption,
  SORT_OPTIONS,
  STRINGS,
  TOPIC_ALL_VALUE,
} from '../../../constants';
import { formatLanguageName } from '../../../shared/utils/formatters';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';
import {
  normalizeTopicFilter,
  parseLanguageFilterList,
} from '../utils/bookSearchHelpers';

interface FilterBarProps {
  selectedSort: BookSortOption;
  selectedLanguage: string;
  selectedTopic?: string;
  onOpenFilters: () => void;
  onClearSort: () => void;
  onClearLanguage: () => void;
  onClearTopic?: () => void;
  onResetAll?: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = React.memo(
  ({
    selectedSort,
    selectedLanguage,
    selectedTopic = TOPIC_ALL_VALUE,
    onOpenFilters,
    onClearSort,
    onClearLanguage,
    onClearTopic,
    onResetAll,
  }) => {
    const selectedLanguageCodes = parseLanguageFilterList(selectedLanguage);
    const normalizedTopic = normalizeTopicFilter(selectedTopic);
    const hasCustomSort = selectedSort !== API_SORT_VALUES.POPULAR;
    const hasCustomLanguage = selectedLanguageCodes.length > 0;
    const hasCustomTopic = normalizedTopic !== TOPIC_ALL_VALUE;
    const activeCount =
      (hasCustomSort ? 1 : 0) +
      (hasCustomLanguage ? 1 : 0) +
      (hasCustomTopic ? 1 : 0);

    const activeSortOption = SORT_OPTIONS.find(
      option => option.value === selectedSort,
    );
    const sortLabel = activeSortOption?.label ?? STRINGS.filters.sort.popular;
    const languageLabel =
      selectedLanguageCodes.length <= 2
        ? selectedLanguageCodes.map(formatLanguageName).join(', ')
        : STRINGS.filters.languagesCountSummary(selectedLanguageCodes.length);
    const topicLabel =
      STRINGS.filters.topicLabels[normalizedTopic] ?? normalizedTopic;
    const hasSecondaryChips =
      hasCustomLanguage || (hasCustomTopic && Boolean(onClearTopic));

    return (
      <View style={styles.toolbar} testID="filter-toolbar">
        <View style={styles.controlsRow}>
          <View style={styles.controlsLeft}>
            <Pressable
              testID="open-filters-button"
              onPress={onOpenFilters}
              style={({ pressed }) => [
                styles.triggerPill,
                activeCount > 0 && styles.triggerPillActive,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button">
              <View style={styles.filterIcon} accessible={false}>
                <View
                  style={[
                    styles.filterIconLineTop,
                    activeCount > 0 && styles.filterIconLineActive,
                  ]}
                />
                <View
                  style={[
                    styles.filterIconLineMid,
                    activeCount > 0 && styles.filterIconLineActive,
                  ]}
                />
                <View
                  style={[
                    styles.filterIconLineBot,
                    activeCount > 0 && styles.filterIconLineActive,
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.triggerText,
                  activeCount > 0 && styles.triggerTextActive,
                ]}
                maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                {STRINGS.filters.filtersButtonLabel}
              </Text>
              {activeCount > 0 && (
                <View style={styles.countBadge} testID="active-filter-count">
                  <Text style={styles.countBadgeText}>{activeCount}</Text>
                </View>
              )}
            </Pressable>

            {hasCustomSort ? (
              <View style={styles.activeSortContainer}>
                <Pressable
                  testID="open-sort-button"
                  onPress={onOpenFilters}
                  style={({ pressed }) => [
                    styles.activeSortTrigger,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button">
                  <Text
                    style={styles.activeSortPrefix}
                    maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                    {STRINGS.filters.sortPrefixLabel}
                  </Text>
                  <Text
                    style={styles.activeChipText}
                    maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                    {sortLabel}
                  </Text>
                </Pressable>
                <View style={styles.splitDivider} />
                <Pressable
                  testID="active-sort-pill"
                  onPress={onClearSort}
                  style={({ pressed }) => [
                    styles.splitClearButton,
                    pressed && styles.pressed,
                  ]}
                  hitSlop={spacing.xs}
                  accessibilityRole="button"
                  accessibilityLabel={
                    STRINGS.filters.clearSortAccessibilityLabel
                  }>
                  <Text
                    style={styles.activeChipText}
                    maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                    ×
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                testID="open-sort-button"
                onPress={onOpenFilters}
                style={({ pressed }) => [
                  styles.triggerPill,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button">
                <Text
                  style={styles.triggerMutedPrefix}
                  maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                  {STRINGS.filters.sortPrefixLabel}
                </Text>
                <Text
                  style={styles.triggerText}
                  maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                  {`${sortLabel} ▾`}
                </Text>
              </Pressable>
            )}
          </View>

          {onResetAll && activeCount > 0 && (
            <Pressable
              testID="toolbar-reset-button"
              onPress={onResetAll}
              style={({ pressed }) => [
                styles.resetLink,
                pressed && styles.pressed,
              ]}
              hitSlop={spacing.xs}
              accessibilityRole="button">
              <Text
                style={styles.resetLinkText}
                maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                {STRINGS.filters.clearButtonLabel}
              </Text>
            </Pressable>
          )}
        </View>

        {hasSecondaryChips && (
          <View style={styles.activeChipsRow} testID="active-chips-row">
            {hasCustomLanguage && (
              <Pressable
                testID="active-language-pill"
                onPress={onClearLanguage}
                style={({ pressed }) => [
                  styles.activeChip,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  STRINGS.filters.clearLanguageAccessibilityLabel
                }>
                <Text
                  style={styles.activeChipText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                  {`${languageLabel} ×`}
                </Text>
              </Pressable>
            )}

            {hasCustomTopic && onClearTopic && (
              <Pressable
                testID="active-topic-pill"
                onPress={onClearTopic}
                style={({ pressed }) => [
                  styles.activeChip,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  STRINGS.filters.clearTopicAccessibilityLabel
                }>
                <Text
                  style={styles.activeChipText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                  {`${STRINGS.filters.topicChipPrefix} ${topicLabel} ×`}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  },
);

const PILL_MIN_HEIGHT = 36;
const ACTIVE_CHIP_MIN_HEIGHT = 32;
const INNER_SEGMENT_HEIGHT = 34;
const FILTER_ICON_WIDTH = 14;
const FILTER_ICON_HEIGHT = 12;
const FILTER_BAR_THICKNESS = 1.75;
const COUNT_BADGE_SIZE = 18;
const DIVIDER_HEIGHT = 16;

const styles = StyleSheet.create({
  toolbar: {
    gap: spacing.xs,
    paddingVertical: spacing.xxs,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  controlsLeft: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  activeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  triggerPill: {
    minHeight: PILL_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  triggerPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceAccent,
  },
  filterIcon: {
    width: FILTER_ICON_WIDTH,
    height: FILTER_ICON_HEIGHT,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterIconLineTop: {
    width: FILTER_ICON_WIDTH,
    height: FILTER_BAR_THICKNESS,
    borderRadius: 1,
    backgroundColor: colors.textSecondary,
  },
  filterIconLineMid: {
    width: 10,
    height: FILTER_BAR_THICKNESS,
    borderRadius: 1,
    backgroundColor: colors.textSecondary,
  },
  filterIconLineBot: {
    width: 6,
    height: FILTER_BAR_THICKNESS,
    borderRadius: 1,
    backgroundColor: colors.textSecondary,
  },
  filterIconLineActive: {
    backgroundColor: colors.primary,
  },
  triggerMutedPrefix: {
    ...typography.caption,
    color: colors.textMuted,
  },
  triggerText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  triggerTextActive: {
    color: colors.primary,
  },
  countBadge: {
    minWidth: COUNT_BADGE_SIZE,
    height: COUNT_BADGE_SIZE,
    borderRadius: COUNT_BADGE_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textOnAccent,
    lineHeight: 13,
  },
  activeChip: {
    minHeight: ACTIVE_CHIP_MIN_HEIGHT,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: borderWidth.hairline,
    borderColor: colors.primary,
  },
  activeSortContainer: {
    minHeight: PILL_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: borderWidth.hairline,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  activeSortTrigger: {
    minHeight: INNER_SEGMENT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    gap: spacing.xs,
  },
  activeSortPrefix: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '500',
  },
  splitDivider: {
    width: borderWidth.hairline,
    height: DIVIDER_HEIGHT,
    backgroundColor: colors.primary,
    opacity: 0.3,
  },
  splitClearButton: {
    minHeight: INNER_SEGMENT_HEIGHT,
    justifyContent: 'center',
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
  },
  activeChipText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  resetLink: {
    minHeight: PILL_MIN_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    flexShrink: 0,
  },
  resetLinkText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
