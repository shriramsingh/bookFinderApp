import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BOOK_CARD_LAYOUT,
  RESPONSIVE_LAYOUT,
  STRINGS,
  TOAST_CONFIG,
} from '../../constants';
import { borderWidth, colors, radius, spacing, typography } from '../../theme';
import { ToastItem, ToastPosition, ToastType } from './toast.types';
import { subscribeToToasts, toast } from './toastBus';

interface ToastVariantVisual {
  backgroundColor: string;
  borderColor: string;
  accentColor: string;
  defaultTitle: string;
}

const VARIANT_VISUALS: Record<ToastType, ToastVariantVisual> = {
  info: {
    backgroundColor: colors.infoSurface,
    borderColor: colors.infoBorder,
    accentColor: colors.info,
    defaultTitle: STRINGS.toast.titles.info,
  },
  success: {
    backgroundColor: colors.successSurface,
    borderColor: colors.successBorder,
    accentColor: colors.success,
    defaultTitle: STRINGS.toast.titles.success,
  },
  warning: {
    backgroundColor: colors.warningSurface,
    borderColor: colors.warningBorder,
    accentColor: colors.warning,
    defaultTitle: STRINGS.toast.titles.warning,
  },
  error: {
    backgroundColor: colors.errorSurface,
    borderColor: colors.errorBorder,
    accentColor: colors.error,
    defaultTitle: STRINGS.toast.titles.error,
  },
};

interface ToastBannerProps {
  item: ToastItem;
  position: ToastPosition;
  onDismiss: (id: string) => void;
}

const BANNER_SLIDE_OFFSET = 16;

const ToastBanner: React.FC<ToastBannerProps> = React.memo(
  ({ item, position, onDismiss }) => {
    const initialOffset =
      position === 'top' ? -BANNER_SLIDE_OFFSET : BANNER_SLIDE_OFFSET;
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(initialOffset)).current;

    useEffect(() => {
      const animation = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: TOAST_CONFIG.ANIMATION_DURATION_MS,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: TOAST_CONFIG.ANIMATION_DURATION_MS,
          useNativeDriver: true,
        }),
      ]);
      animation.start();

      return () => {
        animation.stop();
      };
    }, [opacity, translateY]);

    const visual = VARIANT_VISUALS[item.type];
    const resolvedTitle = item.title ?? visual.defaultTitle;

    return (
      <Animated.View
        testID={`toast-item-${item.type}`}
        accessibilityLiveRegion="polite"
        style={[
          styles.banner,
          {
            backgroundColor: visual.backgroundColor,
            borderColor: visual.borderColor,
            opacity,
            transform: [{ translateY }],
          },
        ]}>
        <View
          style={[styles.accentBar, { backgroundColor: visual.accentColor }]}
        />

        <View style={styles.textBlock}>
          <Text
            style={[styles.title, { color: visual.accentColor }]}
            numberOfLines={1}
            maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
            {resolvedTitle}
          </Text>
          <Text
            style={styles.message}
            numberOfLines={3}
            maxFontSizeMultiplier={BOOK_CARD_LAYOUT.MAX_FONT_SCALE}>
            {item.message}
          </Text>
        </View>

        {item.action && (
          <Pressable
            testID={`toast-action-${item.id}`}
            onPress={() => {
              item.action?.onPress();
              onDismiss(item.id);
            }}
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: visual.accentColor },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button">
            <Text style={styles.actionText}>{item.action.label}</Text>
          </Pressable>
        )}

        <Pressable
          testID={`toast-dismiss-${item.id}`}
          onPress={() => onDismiss(item.id)}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            styles.dismissButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={STRINGS.toast.dismissAccessibilityLabel}>
          <Text style={styles.dismissText}>×</Text>
        </Pressable>
      </Animated.View>
    );
  },
);

interface ToastHostProps {
  position?: ToastPosition;
}

export const ToastHost: React.FC<ToastHostProps> = ({ position = 'top' }) => {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<readonly ToastItem[]>([]);

  useEffect(() => {
    return subscribeToToasts(setItems);
  }, []);

  if (items.length === 0) {
    return null;
  }

  const verticalStyle =
    position === 'top'
      ? { top: insets.top + spacing.sm }
      : { bottom: Math.max(insets.bottom, spacing.md) + spacing.sm };

  return (
    <View
      pointerEvents="box-none"
      testID="toast-host"
      style={[
        styles.host,
        verticalStyle,
        {
          left: Math.max(spacing.lg, insets.left),
          right: Math.max(spacing.lg, insets.right),
        },
      ]}>
      {items.map(item => (
        <ToastBanner
          key={item.id}
          item={item}
          position={position}
          onDismiss={toast.hide}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 999,
    gap: spacing.xs,
    alignItems: 'center',
  },
  banner: {
    width: '100%',
    maxWidth: RESPONSIVE_LAYOUT.TOAST_MAX_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    ...Platform.select({
      ios: {
        shadowColor: colors.textPrimary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: radius.pill,
  },
  textBlock: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    ...typography.caption,
    fontWeight: '700',
  },
  message: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  actionButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  actionText: {
    ...typography.caption,
    color: colors.textOnAccent,
    fontWeight: '600',
  },
  dismissButton: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.78,
  },
});
