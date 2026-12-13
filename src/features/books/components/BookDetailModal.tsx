import React, { useCallback } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BOOK_CARD_LAYOUT,
  RESPONSIVE_LAYOUT,
  STRINGS,
} from '../../../constants';
import { useResponsiveLayout } from '../../../shared/hooks/useResponsiveLayout';
import { BookCoverImage } from '../../../shared/components/BookCoverImage';
import { BottomSheetModal } from '../../../shared/components/BottomSheetModal';
import { formatLanguageWithCode } from '../../../shared/utils/formatters';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';
import { Book } from '../types/book.types';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
}

const STAT_MIN_WIDTH = 132;

export const BookDetailModal: React.FC<BookDetailModalProps> = React.memo(
  ({ book, onClose }) => {
    const { isCompact, isLandscape, isTablet } = useResponsiveLayout();

    const handleOpenUrl = useCallback(async (url: string) => {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
        } else {
          Alert.alert(
            STRINGS.detailModal.openLinkErrorTitle,
            STRINGS.detailModal.openLinkErrorMessage,
          );
        }
      } catch {
        Alert.alert(
          STRINGS.detailModal.openLinkErrorTitle,
          STRINGS.detailModal.openLinkErrorMessage,
        );
      }
    }, []);

    const coverWidth =
      isCompact || isLandscape
        ? RESPONSIVE_LAYOUT.COMPACT_MODAL_COVER_WIDTH
        : BOOK_CARD_LAYOUT.MODAL_COVER_WIDTH;
    const coverHeight =
      isCompact || isLandscape
        ? RESPONSIVE_LAYOUT.COMPACT_MODAL_COVER_HEIGHT
        : BOOK_CARD_LAYOUT.MODAL_COVER_HEIGHT;
    const useRowActions =
      (isTablet || isLandscape) &&
      Boolean(book?.htmlReaderUrl) &&
      Boolean(book?.epubUrl);

    return (
      <BottomSheetModal
        visible={book !== null}
        onClose={onClose}
        testID="book-detail-modal"
        closeButtonTestID="close-detail-modal-button"
        closeAccessibilityLabel={STRINGS.detailModal.closeAccessibilityLabel}
        headerLeft={
          book ? (
            <Text style={styles.gutenbergTag}>
              {`${STRINGS.detailModal.gutenbergIdTitle} #${book.id}`}
            </Text>
          ) : undefined
        }>
        {book && (
          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            <View style={styles.heroRow}>
              <BookCoverImage
                uri={book.coverUrl}
                width={coverWidth}
                height={coverHeight}
                title={book.title}
              />
              <View style={styles.heroMeta}>
                <Text style={styles.title}>{book.title}</Text>
                <Text style={styles.sectionLabel}>
                  {STRINGS.detailModal.authorsTitle}
                </Text>
                {book.authorDetails.map((author, index) => (
                  <Text key={`${author}-${index}`} style={styles.authorText}>
                    {author}
                  </Text>
                ))}
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.sectionLabel}>
                  {STRINGS.detailModal.languagesTitle}
                </Text>
                <View style={styles.badgesWrap}>
                  {book.languages.map(lang => (
                    <View key={lang} style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {formatLanguageWithCode(lang)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.sectionLabel}>
                  {STRINGS.detailModal.downloadsTitle}
                </Text>
                <Text style={styles.statValue}>
                  {book.downloadCountFormatted}
                </Text>
              </View>
            </View>

            {book.subjects && book.subjects.length > 0 && (
              <View style={styles.subjectsBox} testID="book-detail-subjects">
                <Text style={styles.sectionLabel}>
                  {STRINGS.detailModal.subjectsTitle}
                </Text>
                <View style={styles.badgesWrap}>
                  {book.subjects.map(subject => (
                    <View key={subject} style={styles.subjectTag}>
                      <Text style={styles.subjectTagText}>{subject}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={[styles.actions, useRowActions && styles.actionsRow]}>
              {book.htmlReaderUrl && (
                <Pressable
                  testID="read-online-button"
                  onPress={() => handleOpenUrl(book.htmlReaderUrl!)}
                  style={({ pressed }) => [
                    styles.primaryAction,
                    useRowActions && styles.actionHalf,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.primaryActionText}>
                    {STRINGS.detailModal.readOnlineCta}
                  </Text>
                </Pressable>
              )}

              {book.epubUrl && (
                <Pressable
                  testID="download-epub-button"
                  onPress={() => handleOpenUrl(book.epubUrl!)}
                  style={({ pressed }) => [
                    styles.secondaryAction,
                    useRowActions && styles.actionHalf,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.secondaryActionText}>
                    {STRINGS.detailModal.downloadEpubCta}
                  </Text>
                </Pressable>
              )}

              {!book.htmlReaderUrl && !book.epubUrl && (
                <Text style={styles.noFormatText}>
                  {STRINGS.detailModal.noReaderLink}
                </Text>
              )}
            </View>
          </ScrollView>
        )}
      </BottomSheetModal>
    );
  },
);

const styles = StyleSheet.create({
  gutenbergTag: {
    ...typography.caption,
    color: colors.textMuted,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  heroMeta: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.modalTitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  authorText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statBox: {
    flex: 1,
    minWidth: STAT_MIN_WIDTH,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badge: {
    backgroundColor: colors.surfaceAccent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  badgeText: {
    ...typography.badge,
    color: colors.primary,
  },
  statValue: {
    ...typography.cardTitle,
    color: colors.textPrimary,
  },
  subjectsBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  subjectTag: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  subjectTagText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  actions: {
    gap: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionHalf: {
    flex: 1,
  },
  primaryAction: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryActionText: {
    ...typography.button,
    color: colors.textOnAccent,
  },
  secondaryAction: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryActionText: {
    ...typography.button,
    color: colors.primary,
  },
  noFormatText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
