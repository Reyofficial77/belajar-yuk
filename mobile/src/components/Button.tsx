import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { colors, flatStyle, radius, touchTarget, typography } from '../theme/tokens';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  leftIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  leftIcon,
}) => {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        pressed && !isDisabled && variant === 'primary' && styles.primaryPressed,
        pressed && !isDisabled && variant === 'secondary' && styles.secondaryPressed,
        pressed && !isDisabled && variant === 'ghost' && styles.secondaryPressed,
        pressed && !isDisabled && variant === 'danger' && styles.dangerPressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === 'primary'
              ? colors.text.inverse
              : variant === 'danger'
              ? colors.status.error
              : colors.accent.primary
          }
        />
      ) : (
        <>
          {leftIcon}
          <Text
            style={[
              styles.label,
              variant === 'primary' && styles.primaryLabel,
              variant === 'secondary' && styles.secondaryLabel,
              variant === 'ghost' && styles.secondaryLabel,
              variant === 'danger' && styles.dangerLabel,
              isDisabled && styles.disabledLabel,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget.min,
    borderRadius: radius.button,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...flatStyle,
  },
  primary: {
    backgroundColor: colors.accent.primary,
  },
  primaryPressed: {
    backgroundColor: colors.accent.pressed,
  },
  secondary: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1.5,
    borderColor: colors.accent.primary,
  },
  secondaryPressed: {
    backgroundColor: colors.accent.soft,
  },
  ghost: {
    backgroundColor: 'transparent',
    minHeight: touchTarget.min,
  },
  danger: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1.5,
    borderColor: colors.status.error,
  },
  dangerPressed: {
    backgroundColor: colors.status.errorBg,
  },
  disabled: {
    backgroundColor: colors.border.default,
    borderColor: colors.border.default,
  },
  label: {
    ...typography.label,
    flexShrink: 1,
    textAlign: 'center',
  },
  primaryLabel: {
    color: colors.text.inverse,
  },
  secondaryLabel: {
    color: colors.accent.primary,
  },
  dangerLabel: {
    color: colors.status.error,
  },
  disabledLabel: {
    color: colors.text.disabled,
  },
});
