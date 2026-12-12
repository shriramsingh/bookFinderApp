import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BOOK_CARD_LAYOUT,
  RESPONSIVE_LAYOUT,
  STRINGS,
} from '../../../constants';
import { BookCoverImage } from '../../../shared/components/BookCoverImage';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';
import { Book } from '../types/book.types';

interface BookCardProps {
  book: Book;
  onPress: (book: Book) => void;
  isCompact?: boolean;
  cardWidth?: number;
}

export const BookCard: React.FC<BookCardProps> = React.memo(
  ({ book, onPress, isCompact = false, cardWidth }) => {
    const maxLanguages = isCompact
      ? RESPONSIVE_LAYOUT.COMPACT_MAX_LANGUAGE_BADGES
      : BOOK_CARD_LAYOUT.MAX_LANGUAGE_BADGES;
    const coverWidth = isCompact
      ? RESPONSIVE_LAYOUT.COMPACT_COVER_WIDTH
      : BOOK_CARD_LAYOUT.COVER_WIDTH;
    const coverHeight = isCompact
      ? RESPONSIVE_LAYOUT.COMPACT_COVER_HEIGHT
      : BOOK_CARD_LAYOUT.COVER_HEIGHT;

    const visibleLanguages = book.languages.slice(0, maxLanguages);
    const overflowCount = book.languages.length - visibleLanguages.length;

    const handlePress = useCallback(() => {
      onPress(book);
    }, [book, onPress]);

    return (
      <Pressable
        testID={`book-card-${book.id}`}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.card,
          isCompact && styles.cardCompact,
          cardWidth !== undefined && { width: cardWidth },
          pressed && styles.cardPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${book.title}, ${book.authorDisplay}`}
        accessibilityHint={STRINGS.book.cardAccessibilityHint}>
        <BookCoverImage
          uri={book.coverUrl}
          width={coverWidth}
          height={coverHeight}
          title={book.title}
        />

        <View style={[styles.content, { height: coverHeight }]}>
          <View style={styles.headerBlock}>
            <Text
              style={styles.title}
              numberOfLines={BOOK_CARD_LAYOUT.TITLE_MAX_LINES}
              maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}
              ellipsizeMode="tail">
              {book.title}
            </Text>
            <Text
              style={styles.author}
              numberOfLines={BOOK_CARD_LAYOUT.AUTHOR_MAX_LINES}
              maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}
              ellipsizeMode="tail">
              {book.authorDisplay}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              <View style={styles.languagesRow}>
                {visibleLanguages.map(lang => (
                  <View key={lang} style={styles.languageBadge}>
                    <Text
                      style={styles.languageText}
                      maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                      {lang}
                    </Text>
                  </View>
                ))}
                {overflowCount > 0 && (
                  <View style={styles.languageBadge}>
                    <Text
                      style={styles.languageText}
                      maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
                      {`${STRINGS.book.moreLanguagesPrefix}${overflowCount}`}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                style={styles.idText}
                numberOfLines={1}
                maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}
                testID={`book-card-id-${book.id}`}>
                {`${STRINGS.book.idPrefix}${book.id}`}
              </Text>
            </View>

            <Text
              style={styles.downloads}
              numberOfLines={1}
              maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
              {`${book.downloadCountFormatted} ${STRINGS.book.downloadsLabel}`}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    height: BOOK_CARD_LAYOUT.CARD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardCompact: {
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
  },
  cardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headerBlock: {
    gap: spacing.xs,
  },
  title: {
    ...typography.cardTitle,
    color: colors.textPrimary,
  },
  author: {
    ...typography.body,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
    overflow: 'hidden',
  },
  languagesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  languageBadge: {
    backgroundColor: colors.surfaceAccent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  languageText: {
    ...typography.badge,
    color: colors.primary,
  },
  idText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  downloads: {
    ...typography.caption,
    color: colors.textMuted,
    flexShrink: 0,
    textAlign: 'right',
  },
});
