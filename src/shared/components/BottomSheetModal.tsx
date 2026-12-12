import React, { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  children: ReactNode;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = React.memo(
  ({
    visible,
    onClose,
    testID,
    closeButtonTestID,
    closeAccessibilityLabel,
    headerTitle,
    headerLeft,
    children,
  }) => {
    const insets = useSafeAreaInsets();
    const { isLandscape, isTablet } = useResponsiveLayout();

    // Responsive maxHeight ensures landscape phones and tablets can scroll content comfortably.
    const sheetMaxHeight = isLandscape ? ('92%' as const) : ('85%' as const);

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
        onRequestClose={onClose}>
        {visible && (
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
                  maxHeight: sheetMaxHeight,
                  paddingBottom: Math.max(insets.bottom, spacing.lg),
                },
                (isTablet || isLandscape) && styles.sheetConstrained,
              ]}>
              <View style={styles.sheetHeader}>
                {headerLeft ?? (
                  <Text style={styles.sheetTitle}>{headerTitle}</Text>
                )}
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
