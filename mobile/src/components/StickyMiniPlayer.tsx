import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioContext';
import { colors, flatStyle, radius, spacing, typography } from '../theme/tokens';

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface StickyMiniPlayerProps {
  onOpenTopic?: (topicId: string) => void;
}

export const StickyMiniPlayer: React.FC<StickyMiniPlayerProps> = ({ onOpenTopic }) => {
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

  return (
    <View style={styles.container}>
      {/* Seekbar / progress bar nyata 3dp di tepi atas */}
      <View style={styles.seekTrack}>
        <View style={[styles.seekFill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>

      <View style={styles.row}>
        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Jeda narasi' : 'Putar narasi'}
          style={styles.playButton}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={20}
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
              style={styles.seekBtn}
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
              style={styles.seekBtn}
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
              style={styles.seekBtn}
            >
              <Text style={styles.seekText}>-10s</Text>
            </Pressable>
            <Pressable
              onPress={() => seekBy(10)}
              accessibilityRole="button"
              accessibilityLabel="Maju 10 detik"
              style={styles.seekBtn}
            >
              <Text style={styles.seekText}>+10s</Text>
            </Pressable>
          </>
        )}

        <Pressable
          onPress={() => onOpenTopic?.(currentTopic.id)}
          style={styles.info}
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
          accessibilityLabel="Ubah kecepatan narasi"
          style={styles.speedPill}
        >
          <Text style={styles.speedText}>{speed}x</Text>
        </Pressable>

        <Pressable
          onPress={stopAudio}
          accessibilityRole="button"
          accessibilityLabel="Tutup pemutar narasi"
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={18} color={colors.text.muted} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 68,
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
    flex: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seekBtn: {
    minWidth: 34,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seekText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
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
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  closeBtn: {
    width: 32,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
