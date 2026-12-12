import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, flatStyle, radius, spacing } from '../theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  surface?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, style, surface = false }) => {
  return (
    <View
      style={[
        styles.card,
        surface && styles.surface,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
    ...flatStyle,
  },
  surface: {
    backgroundColor: colors.bg.surface,
  },
});
