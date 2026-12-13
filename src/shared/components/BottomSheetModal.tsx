import React, { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { RESPONSIVE_LAYOUT, STRINGS } from '../../constants';
import { borderWidth, colors, radius, spacing, typography } from '../../theme';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  testID: string;
  closeButtonTestID: string;
  closeAccessibilityLabel: string;
  headerTitle?: string;
  headerLeft?: ReactNode;
  fillHeight?: boolean;
  children: ReactNode;
}

const PORTRAIT_MAX_HEIGHT_RATIO = 0.85;
const LANDSCAPE_MAX_HEIGHT_RATIO = 0.92;

const BottomSheetContent: React.FC<Omit<BottomSheetModalProps, 'visible'>> = ({
  onClose,
  testID,
  closeButtonTestID,
  closeAccessibilityLabel,
  headerTitle,
  headerLeft,
  fillHeight = false,
  children,
}) => {
  // Read insets from the Modal's own SafeAreaProvider so Android edge-to-edge Dialog
  // windows include the system navigation bar inset instead of inheriting the Activity's 0 inset.
  const insets = useSafeAreaInsets();
  const { height, isLandscape, isTablet } = useResponsiveLayout();

  const ratio = isLandscape
    ? LANDSCAPE_MAX_HEIGHT_RATIO
    : PORTRAIT_MAX_HEIGHT_RATIO;
  const bottomInsetPadding = Math.max(insets.bottom, spacing.lg);
  const maxAvailableSheetHeight = Math.round(height * ratio) + insets.bottom;
  const constrainedHeight = fillHeight
    ? Math.min(
        maxAvailableSheetHeight,
        RESPONSIVE_LAYOUT.FILTER_MODAL_MAX_HEIGHT + bottomInsetPadding,
      )
    : undefined;

  return (
    <View
      style={[
        styles.backdrop,
        (isTablet || isLandscape) && styles.backdropCentered,
      ]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={closeAccessibilityLabel}
      />
      <View
        testID={testID}
        style={[
          styles.sheet,
          {
            maxHeight: maxAvailableSheetHeight,
            ...(constrainedHeight !== undefined
              ? { height: constrainedHeight }
              : {}),
            paddingBottom: bottomInsetPadding,
            paddingLeft: Math.max(spacing.lg, insets.left),
            paddingRight: Math.max(spacing.lg, insets.right),
          },
          (isTablet || isLandscape) && styles.sheetConstrained,
        ]}>
        <View style={styles.sheetHeader}>
          {headerLeft ?? <Text style={styles.sheetTitle}>{headerTitle}</Text>}
          <Pressable
            testID={closeButtonTestID}
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={closeAccessibilityLabel}>
            <Text style={styles.closeText}>
              {STRINGS.detailModal.closeLabel}
            </Text>
          </Pressable>
        </View>

        {children}
      </View>
    </View>
  );
};

export const BottomSheetModal: React.FC<BottomSheetModalProps> = React.memo(
  ({ visible, children, ...rest }) => {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent
        supportedOrientations={[
          'portrait',
          'portrait-upside-down',
          'landscape',
          'landscape-left',
          'landscape-right',
        ]}
        onRequestClose={rest.onClose}>
        {visible && (
          <SafeAreaProvider>
            <BottomSheetContent {...rest}>{children}</BottomSheetContent>
          </SafeAreaProvider>
        )}
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  sheetConstrained: {
    maxWidth: RESPONSIVE_LAYOUT.MODAL_MAX_WIDTH,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    borderBottomWidth: borderWidth.hairline,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    ...typography.modalTitle,
    color: colors.textPrimary,
  },
  closeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  closeText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
