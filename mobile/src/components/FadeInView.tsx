import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius } from '../theme/tokens';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  triggerKey?: string | number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Komponen animasi Fade-In & Fade-Up ringan berbasis Animated API native driver,
 * menghormati pengaturan aksesibilitas Reduce Motion perangkat.
 */
export const FadeInView: React.FC<FadeInViewProps> = ({
  children,
  delay = 0,
  duration = 280,
  distance = 14,
  triggerKey,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (cancelled) return;
        if (reduced) {
          opacity.setValue(1);
          translateY.setValue(0);
          return;
        }
        opacity.setValue(0);
        translateY.setValue(distance);
        animation = Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration,
            delay,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration,
            delay,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]);
        animation.start();
      })
      .catch(() => {
        opacity.setValue(1);
        translateY.setValue(0);
      });

    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [delay, distance, duration, opacity, translateY, triggerKey]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

interface AnimatedProgressBarProps {
  progress: number; // 0..100
  height?: number;
  trackColor?: string;
  fillColor?: string;
  style?: StyleProp<ViewStyle>;
}

export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  progress,
  height = 8,
  trackColor = colors.bg.surface,
  fillColor = colors.accent.primary,
  style,
}) => {
  const clamped = Math.max(0, Math.min(100, progress));
  const widthAnim = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: clamped,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, widthAnim]);

  const widthInterpolated = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: trackColor, borderRadius: radius.pill },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            width: widthInterpolated,
            backgroundColor: fillColor,
            borderRadius: radius.pill,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
