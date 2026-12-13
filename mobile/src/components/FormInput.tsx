import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, iconSize, radius, spacing, touchTarget, typography } from '../theme/tokens';

interface FormInputProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
  isPassword?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export const FormInput = forwardRef<TextInput, FormInputProps>(
  (
    {
      label,
      error,
      helperText,
      isPassword = false,
      leftIcon,
      onFocus,
      onBlur,
      style,
      secureTextEntry,
      ...rest
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const hasError = Boolean(error && error.length > 0);

    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>{label}</Text>
        <View
          style={[
            styles.inputWrap,
            focused && styles.inputWrapFocused,
            hasError && styles.inputWrapError,
          ]}
        >
          {leftIcon ? (
            <Ionicons
              name={leftIcon}
              size={iconSize.md}
              color={focused ? colors.accent.primary : colors.text.muted}
              style={styles.leftIcon}
            />
          ) : null}

          <TextInput
            ref={ref}
            accessibilityLabel={label}
            placeholderTextColor={colors.text.muted}
            secureTextEntry={isPassword ? !showPassword : secureTextEntry}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[styles.input, style]}
            {...rest}
          />

          {isPassword ? (
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
              }
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [styles.eyeBtn, pressed && styles.eyeBtnPressed]}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={iconSize.md}
                color={colors.text.muted}
              />
            </Pressable>
          ) : null}
        </View>

        {hasError ? (
          <View accessibilityRole="alert" style={styles.errorRow}>
            <Ionicons name="alert-circle-outline" size={iconSize.xs} color={colors.status.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : helperText ? (
          <Text style={styles.helperText}>{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

FormInput.displayName = 'FormInput';

const styles = StyleSheet.create({
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  inputWrap: {
    minHeight: touchTarget.min,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    backgroundColor: colors.bg.canvas,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
  },
  inputWrapFocused: {
    borderColor: colors.accent.primary,
  },
  inputWrapError: {
    borderColor: colors.border.error,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    color: colors.text.primary,
    paddingVertical: 8,
  },
  eyeBtn: {
    width: touchTarget.min,
    height: 44,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeBtnPressed: {
    backgroundColor: colors.bg.surface,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: colors.status.error,
  },
  helperText: {
    ...typography.caption,
    marginTop: 6,
  },
});
