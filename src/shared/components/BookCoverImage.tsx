import React, { useCallback, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { STRINGS } from '../../constants';
import { borderWidth, colors, radius, spacing, typography } from '../../theme';

interface BookCoverImageProps {
  uri: string | null;
  width: number;
  height: number;
  title: string;
}

export const BookCoverImage: React.FC<BookCoverImageProps> = React.memo(
  ({ uri, width, height, title }) => {
    const [trackedUri, setTrackedUri] = useState(uri);
    const [hasError, setHasError] = useState(false);
    const [isLoading, setIsLoading] = useState(Boolean(uri));

    // Reset loading/error state synchronously during render when recycled row URI changes.
    if (uri !== trackedUri) {
      setTrackedUri(uri);
      setHasError(false);
      setIsLoading(Boolean(uri));
    }

    const sizeStyle = useMemo(() => ({ width, height }), [width, height]);

    const handleLoadEnd = useCallback(() => {
      setIsLoading(false);
    }, []);

    const handleError = useCallback(() => {
      setIsLoading(false);
      setHasError(true);
    }, []);

    if (!uri || hasError) {
      return (
        <View
          style={[styles.fallback, sizeStyle]}
          accessibilityLabel={`${title} ${STRINGS.book.coverFallbackLabel}`}>
          <Text style={styles.fallbackText} numberOfLines={2}>
            {STRINGS.book.coverFallbackLabel}
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.container, sizeStyle]}>
        {isLoading && <View style={[styles.placeholder, sizeStyle]} />}
        <Image
          source={{ uri }}
          style={[styles.image, sizeStyle]}
          resizeMode="cover"
          accessibilityLabel={title}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.placeholder,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
  },
  placeholder: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.placeholder,
  },
  image: {
    borderRadius: radius.sm,
  },
  fallback: {
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
  },
  fallbackText: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
