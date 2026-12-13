import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  API_SORT_VALUES,
  BOOK_CARD_LAYOUT,
  BookSortOption,
  LANGUAGE_ALL_VALUE,
  LANGUAGE_OPTIONS,
  SORT_OPTIONS,
  STRINGS,
  TOPIC_ALL_VALUE,
  TOPIC_OPTIONS,
} from '../../../constants';
import { BottomSheetModal } from '../../../shared/components/BottomSheetModal';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';
import { BookSearchFilters } from '../hooks/useBookSearch';
import {
  normalizeLanguageFilter,
  normalizeTopicFilter,
  parseLanguageFilterList,
  toggleLanguageFilterValue,
} from '../utils/bookSearchHelpers';

interface FilterSortModalProps {
  visible: boolean;
  selectedSort: BookSortOption;
  selectedLanguage: string;
  selectedTopic?: string;
  onApply: (filters: BookSearchFilters) => void;
  onClose: () => void;
}

const RADIO_OUTER_SIZE = 20;
const RADIO_INNER_SIZE = 10;

export const FilterSortModal: React.FC<FilterSortModalProps> = React.memo(
  ({
    visible,
    selectedSort,
    selectedLanguage,
    selectedTopic = TOPIC_ALL_VALUE,
    onApply,
    onClose,
  }) => {
    const [draftSort, setDraftSort] = useState<BookSortOption>(selectedSort);
    const [draftLanguage, setDraftLanguage] = useState<string>(
      normalizeLanguageFilter(selectedLanguage),
    );
    const [draftTopic, setDraftTopic] = useState<string>(
      normalizeTopicFilter(selectedTopic),
    );

    useEffect(() => {
      if (visible) {
        setDraftSort(selectedSort);
        setDraftLanguage(normalizeLanguageFilter(selectedLanguage));
        setDraftTopic(normalizeTopicFilter(selectedTopic));
      }
    }, [visible, selectedSort, selectedLanguage, selectedTopic]);

    const selectedLanguageCodes = parseLanguageFilterList(draftLanguage);
    const hasDraftFilters =
      draftSort !== API_SORT_VALUES.POPULAR ||
      selectedLanguageCodes.length > 0 ||
      draftTopic !== TOPIC_ALL_VALUE;

    const handleToggleLanguage = (value: string) => {
      setDraftLanguage(prev => toggleLanguageFilterValue(prev, value));
    };

    const handleResetAll = () => {
      onApply({
        sort: API_SORT_VALUES.POPULAR,
        language: LANGUAGE_ALL_VALUE,
        topic: TOPIC_ALL_VALUE,
      });
      onClose();
    };

    const handleApply = () => {
      onApply({
        sort: draftSort,
        language: normalizeLanguageFilter(draftLanguage),
        topic: normalizeTopicFilter(draftTopic),
      });
      onClose();
    };

    return (
      <BottomSheetModal
        visible={visible}
        onClose={onClose}
        testID="filter-sort-modal"
        closeButtonTestID="close-filter-modal-button"
        closeAccessibilityLabel={STRINGS.filters.closeAccessibilityLabel}
        headerTitle={STRINGS.filters.modalTitle}
        fillHeight>
        {visible && (
          <>
            <ScrollView
              style={styles.scrollArea}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {STRINGS.filters.sortSectionTitle}
                </Text>
                <View style={styles.radioList}>
                  {SORT_OPTIONS.map(option => {
                    const active = option.value === draftSort;
                    return (
                      <Pressable
                        key={option.value}
                        testID={`sort-chip-${option.value}`}
                        onPress={() => setDraftSort(option.value)}
                        style={({ pressed }) => [
                          styles.radioCard,
                          active && styles.radioCardActive,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}>
                        <View style={styles.radioTextGroup}>
                          <Text
                            style={[
                              styles.radioLabel,
                              active && styles.radioLabelActive,
                            ]}
                            maxFontSizeMultiplier={
                              BOOK_CARD_LAYOUT.MAX_FONT_SCALE
                            }>
                            {option.fullLabel}
                          </Text>
                          <Text
                            style={styles.radioDescription}
                            maxFontSizeMultiplier={
                              BOOK_CARD_LAYOUT.MAX_FONT_SCALE
                            }>
                            {option.description}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.radioOuter,
                            active && styles.radioOuterActive,
                          ]}>
                          {active && <View style={styles.radioInner} />}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {STRINGS.filters.languageSectionTitle}
                </Text>
                <View style={styles.chipGrid}>
                  {LANGUAGE_OPTIONS.map(option => {
                    const active =
                      option.value === LANGUAGE_ALL_VALUE
                        ? selectedLanguageCodes.length === 0
                        : selectedLanguageCodes.includes(option.value);
                    return (
                      <Pressable
                        key={option.value}
                        testID={`language-chip-${option.value}`}
                        onPress={() => handleToggleLanguage(option.value)}
                        style={({ pressed }) => [
                          styles.chip,
                          active && styles.chipActive,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                          maxFontSizeMultiplier={
                            BOOK_CARD_LAYOUT.MAX_FONT_SCALE
                          }>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {STRINGS.filters.topicSectionTitle}
                </Text>
                <View style={styles.chipGrid}>
                  {TOPIC_OPTIONS.map(option => {
                    const active = option.value === draftTopic;
                    const chipKey = option.value || 'all';
                    return (
                      <Pressable
                        key={chipKey}
                        testID={`topic-chip-${chipKey}`}
                        onPress={() => setDraftTopic(option.value)}
                        style={({ pressed }) => [
                          styles.chip,
                          active && styles.chipActive,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                          maxFontSizeMultiplier={
                            BOOK_CARD_LAYOUT.MAX_FONT_SCALE
                          }>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                testID="filter-reset-button"
                onPress={handleResetAll}
                disabled={!hasDraftFilters}
                style={({ pressed }) => [
                  styles.resetButton,
                  !hasDraftFilters && styles.resetButtonDisabled,
                  pressed && hasDraftFilters && styles.pressed,
                ]}
                accessibilityRole="button">
                <Text
                  style={[
                    styles.resetButtonText,
                    !hasDraftFilters && styles.resetButtonTextDisabled,
                  ]}>
                  {STRINGS.filters.resetSheetCta}
                </Text>
              </Pressable>

              <Pressable
                testID="filter-apply-button"
                onPress={handleApply}
                style={({ pressed }) => [
                  styles.applyButton,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button">
                <Text style={styles.applyButtonText}>
                  {STRINGS.filters.applySheetCta}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </BottomSheetModal>
    );
  },
);

const styles = StyleSheet.create({
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  radioList: {
    gap: spacing.sm,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  radioCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceAccent,
  },
  radioTextGroup: {
    flex: 1,
    gap: spacing.xxs,
  },
  radioLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  radioLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  radioDescription: {
    ...typography.caption,
    color: colors.textMuted,
  },
  radioOuter: {
    width: RADIO_OUTER_SIZE,
    height: RADIO_OUTER_SIZE,
    borderRadius: RADIO_OUTER_SIZE / 2,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: RADIO_INNER_SIZE,
    height: RADIO_INNER_SIZE,
    borderRadius: RADIO_INNER_SIZE / 2,
    backgroundColor: colors.primary,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  footer: {
    flexShrink: 0,
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: borderWidth.hairline,
    borderTopColor: colors.border,
  },
  resetButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  resetButtonDisabled: {
    opacity: 0.45,
  },
  resetButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },
  resetButtonTextDisabled: {
    color: colors.textMuted,
  },
  applyButton: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  applyButtonText: {
    ...typography.button,
    color: colors.textOnAccent,
  },
  pressed: {
    opacity: 0.82,
  },
});
