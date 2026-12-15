import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioContext';
import { colors, flatStyle, iconSize, radius, spacing, touchTarget, typography } from '../theme/tokens';
import { FadeInView } from './FadeInView';

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface StickyMiniPlayerProps {
  onOpenTopic?: (topicId: string) => void;
  withBottomSafeArea?: boolean;
}

export const StickyMiniPlayer: React.FC<StickyMiniPlayerProps> = ({
  onOpenTopic,
  withBottomSafeArea = false,
}) => {
  const insets = useSafeAreaInsets();
  const {
    playbackMode,
    currentTopic,
    isPlaying,
    positionSec,
    durationSec,
    currentSectionIndex,
    totalSections,
    speed,
    togglePlayPause,
    seekBy,
    previousSection,
    nextSection,
    cycleSpeed,
    stopAudio,
  } = useAudioPlayer();

  if (!currentTopic || playbackMode === 'idle') return null;

  const isTts = playbackMode === 'tts';
  const ratio = isTts
    ? totalSections > 0
      ? Math.min(1, (currentSectionIndex + 1) / totalSections)
      : 0
    : durationSec > 0
    ? Math.min(1, positionSec / durationSec)
    : 0;

  const activeHeading =
    currentTopic.sections[currentSectionIndex]?.heading || currentTopic.title;
  const bottomPad = withBottomSafeArea ? insets.bottom : 0;

  return (
    <FadeInView triggerKey={currentTopic.id} distance={16} duration={220}>
      <View style={[styles.container, { paddingBottom: bottomPad }]}>
      {/* Seekbar / progress bar nyata 3dp di tepi atas */}
      <View style={styles.seekTrack}>
        <View style={[styles.seekFill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>

      <View style={styles.row}>
        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Jeda narasi' : 'Putar narasi'}
          hitSlop={touchTarget.hitSlop}
          style={({ pressed }) => [styles.playButton, pressed && styles.playButtonPressed]}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={iconSize.md}
            color={colors.text.inverse}
          />
        </Pressable>

        {isTts ? (
          <>
            <Pressable
              onPress={previousSection}
              disabled={currentSectionIndex <= 0}
              accessibilityRole="button"
              accessibilityLabel="Bagian sebelumnya"
              accessibilityState={{ disabled: currentSectionIndex <= 0 }}
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [
                styles.seekBtn,
                pressed && currentSectionIndex > 0 && styles.iconBtnPressed,
              ]}
            >
              <Ionicons
                name="play-skip-back"
                size={18}
                color={currentSectionIndex <= 0 ? colors.text.disabled : colors.accent.primary}
              />
            </Pressable>
            <Pressable
              onPress={nextSection}
              disabled={currentSectionIndex + 1 >= totalSections}
              accessibilityRole="button"
              accessibilityLabel="Bagian berikutnya"
              accessibilityState={{ disabled: currentSectionIndex + 1 >= totalSections }}
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [
                styles.seekBtn,
                pressed && currentSectionIndex + 1 < totalSections && styles.iconBtnPressed,
              ]}
            >
              <Ionicons
                name="play-skip-forward"
                size={18}
                color={
                  currentSectionIndex + 1 >= totalSections
                    ? colors.text.disabled
                    : colors.accent.primary
                }
              />
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              onPress={() => seekBy(-10)}
              accessibilityRole="button"
              accessibilityLabel="Mundur 10 detik"
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [styles.seekBtn, pressed && styles.iconBtnPressed]}
            >
              <Text style={styles.seekText}>-10s</Text>
            </Pressable>
            <Pressable
              onPress={() => seekBy(10)}
              accessibilityRole="button"
              accessibilityLabel="Maju 10 detik"
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [styles.seekBtn, pressed && styles.iconBtnPressed]}
            >
              <Text style={styles.seekText}>+10s</Text>
            </Pressable>
          </>
        )}

        <Pressable
          onPress={() => onOpenTopic?.(currentTopic.id)}
          style={({ pressed }) => [styles.info, pressed && styles.infoPressed]}
          accessibilityRole="button"
          accessibilityLabel={`Buka materi ${currentTopic.title}`}
        >
          <Text numberOfLines={1} style={styles.title}>
            {currentTopic.title}
          </Text>
          <Text numberOfLines={1} style={styles.timer}>
            {isTts
              ? `Bagian ${currentSectionIndex + 1}/${totalSections} • ${activeHeading}`
              : `${formatTime(positionSec)} / ${formatTime(durationSec)}`}
          </Text>
        </Pressable>

        <Pressable
          onPress={cycleSpeed}
          accessibilityRole="button"
          accessibilityLabel={`Kecepatan narasi ${speed}x, ketuk untuk ubah`}
          hitSlop={touchTarget.hitSlop}
          style={({ pressed }) => [styles.speedPill, pressed && styles.speedPillPressed]}
        >
          <Text style={styles.speedText}>{speed}x</Text>
        </Pressable>

        <Pressable
          onPress={stopAudio}
          accessibilityRole="button"
          accessibilityLabel="Tutup pemutar narasi"
          hitSlop={touchTarget.hitSlop}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.iconBtnPressed]}
        >
          <Ionicons name="close" size={18} color={colors.text.muted} />
        </Pressable>
      </View>
    </View>
    </FadeInView>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 68,
    backgroundColor: colors.bg.canvas,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
    ...flatStyle,
  },
  seekTrack: {
    height: 3,
    width: '100%',
    backgroundColor: colors.border.default,
  },
  seekFill: {
    height: 3,
    backgroundColor: colors.accent.primary,
  },
  row: {
    height: 65,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonPressed: {
    backgroundColor: colors.accent.pressed,
  },
  seekBtn: {
    minWidth: 36,
    height: 44,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: colors.accent.soft,
  },
  seekText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  info: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.button,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  infoPressed: {
    backgroundColor: colors.bg.surface,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
  },
  timer: {
    ...typography.caption,
    fontSize: 12,
  },
  speedPill: {
    paddingHorizontal: 10,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedPillPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  speedText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  closeBtn: {
    width: 36,
    height: 44,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
