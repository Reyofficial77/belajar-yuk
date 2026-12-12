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

export const StickyMiniPlayer: React.FC = () => {
  const {
    currentTopic,
    isPlaying,
    positionSec,
    durationSec,
    speed,
    togglePlayPause,
    seekBy,
    cycleSpeed,
    stopAudio,
  } = useAudioPlayer();

  if (!currentTopic) return null;

  const ratio = durationSec > 0 ? Math.min(1, positionSec / durationSec) : 0;

  return (
    <View style={styles.container}>
      {/* Seekbar tipis 3dp di tepi atas */}
      <View style={styles.seekTrack}>
        <View style={[styles.seekFill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>

      <View style={styles.row}>
        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Jeda audio' : 'Putar audio'}
          style={styles.playButton}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={20}
            color={colors.text.inverse}
          />
        </Pressable>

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

        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.title}>
            {currentTopic.title}
          </Text>
          <Text style={styles.timer}>
            {formatTime(positionSec)} / {formatTime(durationSec)}
          </Text>
        </View>

        <Pressable
          onPress={cycleSpeed}
          accessibilityRole="button"
          accessibilityLabel="Ubah kecepatan audio"
          style={styles.speedPill}
        >
          <Text style={styles.speedText}>{speed}x</Text>
        </Pressable>

        <Pressable
          onPress={stopAudio}
          accessibilityRole="button"
          accessibilityLabel="Tutup pemutar audio"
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
    minWidth: 36,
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
