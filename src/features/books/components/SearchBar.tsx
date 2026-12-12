import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { STRINGS } from '../../../constants';
import { borderWidth, colors, radius, spacing, typography } from '../../../theme';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  isSearching: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = React.memo(
  ({ value, onChangeText, isSearching }) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
      <View
        style={[styles.container, isFocused && styles.containerFocused]}
        testID="search-bar-container">
        <View style={styles.searchIcon} accessible={false}>
          <View style={styles.searchIconLens} />
          <View style={styles.searchIconHandle} />
        </View>

        <TextInput
          testID="book-search-input"
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={STRINGS.search.placeholder}
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="never"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onSubmitEditing={Keyboard.dismiss}
          accessibilityLabel={STRINGS.search.inputAccessibilityLabel}
        />

        {isSearching && (
          <ActivityIndicator
            testID="search-pending-indicator"
            size="small"
            color={colors.primary}
            style={styles.spinner}
            accessibilityLabel={STRINGS.search.searchingLabel}
          />
        )}

        {value.length > 0 && (
          <Pressable
            testID="clear-search-button"
            onPress={() => onChangeText('')}
            style={({ pressed }) => [
              styles.clearButton,
              pressed && styles.clearButtonPressed,
            ]}
            hitSlop={spacing.sm}
            accessibilityRole="button"
            accessibilityLabel={STRINGS.search.clearAccessibilityLabel}>
            <Text style={styles.clearButtonText}>×</Text>
          </Pressable>
        )}
      </View>
    );
  },
);

const ICON_LENS_SIZE = 13;
const ICON_BORDER_WIDTH = 2;
const CLEAR_BUTTON_SIZE = 24;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    borderWidth: borderWidth.hairline,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  containerFocused: {
    borderColor: colors.borderFocused,
    backgroundColor: colors.surface,
  },
  searchIcon: {
    width: 18,
    height: 18,
    marginRight: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIconLens: {
    width: ICON_LENS_SIZE,
    height: ICON_LENS_SIZE,
    borderRadius: ICON_LENS_SIZE / 2,
    borderWidth: ICON_BORDER_WIDTH,
    borderColor: colors.textMuted,
    position: 'absolute',
    top: 1,
    left: 1,
  },
  searchIconHandle: {
    width: 6,
    height: ICON_BORDER_WIDTH,
    backgroundColor: colors.textMuted,
    borderRadius: 1,
    position: 'absolute',
    bottom: 2,
    right: 1,
    transform: [{ rotate: '45deg' }],
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  spinner: {
    marginLeft: spacing.sm,
  },
  clearButton: {
    width: CLEAR_BUTTON_SIZE,
    height: CLEAR_BUTTON_SIZE,
    borderRadius: CLEAR_BUTTON_SIZE / 2,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  clearButtonPressed: {
    opacity: 0.75,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
