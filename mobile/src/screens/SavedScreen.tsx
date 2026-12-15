import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { FadeInView } from '../components/FadeInView';
import { useAudioPlayer } from '../context/AudioContext';
import { getSavedSummary, upsertTopicProgress } from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { deleteOfflineAudio } from '../services/storage';
import {
  colors,
  iconSize,
  layout,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type { Topic, UserProgress } from '../types';

type SavedRow = { topic: Topic; subjectTitle: string; progress: UserProgress };

export const SavedScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { currentTopic } = useAudioPlayer();

  const [tab, setTab] = useState<'bookmark' | 'recent' | 'audio'>('bookmark');
  const [bookmarked, setBookmarked] = useState<SavedRow[]>([]);
  const [recent, setRecent] = useState<SavedRow[]>([]);
  const [offlineAudio, setOfflineAudio] = useState<SavedRow[]>([]);
  const [stats, setStats] = useState({
    completedCount: 0,
    totalTopics: 0,
    avgQuizScore: 0,
  });

  const loadSummary = useCallback(async () => {
    const data = await getSavedSummary();
    setBookmarked(data.bookmarked);
    setRecent(data.recent);
    setOfflineAudio(data.offlineAudio);
    setStats(data.stats);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSummary().catch(() => undefined);
    }, [loadSummary])
  );

  const handleDeleteAudio = async (row: SavedRow) => {
    if (!row.progress.audio_local_uri) return;
    await deleteOfflineAudio(row.progress.audio_local_uri);
    await upsertTopicProgress(row.topic.id, { audio_local_uri: null });
    await loadSummary();
  };

  const activeList =
    tab === 'bookmark' ? bookmarked : tab === 'recent' ? recent : offlineAudio;
  const emptyIcon: keyof typeof Ionicons.glyphMap =
    tab === 'bookmark'
      ? 'bookmark-outline'
      : tab === 'recent'
      ? 'time-outline'
      : 'headset-outline';

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <View style={styles.inner}>
          <FadeInView delay={0} distance={10}>
            <Text style={styles.title}>Tersimpan & Progres</Text>
            <Text style={styles.subtitle}>Statistik belajar lokal di perangkat Anda</Text>
          </FadeInView>

          {/* Statistik Ringkas */}
          <FadeInView delay={60} distance={12}>
            <Card style={styles.statsCard}>
              <View style={styles.statRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>
                    {stats.completedCount}/{stats.totalTopics}
                  </Text>
                  <Text style={styles.statLabel}>Materi Selesai</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>{stats.avgQuizScore}%</Text>
                  <Text style={styles.statLabel}>Rata-rata Kuis</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statItem}>
                  <Text style={styles.statNum}>{bookmarked.length}</Text>
                  <Text style={styles.statLabel}>Bookmark</Text>
                </View>
              </View>
            </Card>
          </FadeInView>

          {/* Segment Tabs */}
          <View accessibilityRole="tablist" style={styles.segmentRow}>
            {[
              { id: 'bookmark', label: 'Bookmark' },
              { id: 'recent', label: 'Riwayat' },
              { id: 'audio', label: 'Audio Offline' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id as 'bookmark' | 'recent' | 'audio')}
                  accessibilityRole="tab"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.segBtn,
                    active && styles.segBtnActive,
                    pressed && !active && styles.segBtnPressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.segText, active && styles.segTextActive]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeList.length === 0 ? (
            <FadeInView triggerKey={tab} distance={10} duration={220}>
              <Card surface style={styles.emptyCard}>
                <Ionicons name={emptyIcon} size={28} color={colors.text.muted} />
                <Text style={styles.emptyText}>
                  {tab === 'bookmark'
                    ? 'Belum ada materi yang di-bookmark.'
                    : tab === 'recent'
                    ? 'Belum ada riwayat baca. Buka materi dari Beranda untuk mulai!'
                    : 'Belum ada file audio terunduh khusus. Narasi TTS offline tetap tersedia di setiap materi.'}
                </Text>
              </Card>
            </FadeInView>
          ) : (
            <View style={styles.list}>
              {activeList.map((row, idx) => (
                <FadeInView
                  key={row.topic.id}
                  triggerKey={tab}
                  delay={Math.min(idx * 45, 240)}
                  distance={12}
                >
                  <Pressable
                    onPress={() =>
                      navigation.navigate('LearnDetail', { topicId: row.topic.id })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`${row.topic.title}, ${row.subjectTitle}`}
                    style={({ pressed }) => [styles.itemCard, pressed && styles.itemCardPressed]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemSub}>{row.subjectTitle}</Text>
                      <Text style={styles.itemTitle}>{row.topic.title}</Text>
                      <View style={styles.itemMetaRow}>
                        <Ionicons
                          name={row.progress.is_completed ? 'checkmark-circle' : 'book-outline'}
                          size={iconSize.xs}
                          color={
                            row.progress.is_completed ? colors.status.success : colors.text.muted
                          }
                        />
                        <Text
                          style={[
                            styles.itemMeta,
                            row.progress.is_completed && styles.itemMetaDone,
                          ]}
                        >
                          {row.progress.is_completed ? 'Selesai' : 'Sedang dipelajari'}
                          {row.progress.quiz_best_score > 0
                            ? ` • Skor Kuis ${row.progress.quiz_best_score}%`
                            : ''}
                        </Text>
                      </View>
                    </View>

                    {tab === 'audio' ? (
                      <Pressable
                        onPress={() => handleDeleteAudio(row)}
                        accessibilityRole="button"
                        accessibilityLabel={`Hapus audio offline ${row.topic.title}`}
                        hitSlop={touchTarget.hitSlop}
                        style={({ pressed }) => [
                          styles.trashBtn,
                          pressed && styles.trashBtnPressed,
                        ]}
                      >
                        <Ionicons name="trash-outline" size={iconSize.md} color={colors.status.error} />
                      </Pressable>
                    ) : (
                      <Ionicons name="chevron-forward" size={iconSize.md} color={colors.text.muted} />
                    )}
                  </Pressable>
                </FadeInView>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
  },
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.lg,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
    marginBottom: 18,
  },
  statsCard: {
    marginBottom: 18,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  statLabel: {
    ...typography.caption,
    marginTop: 4,
    textAlign: 'center',
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border.default,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.button,
    padding: 4,
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segBtnPressed: {
    backgroundColor: colors.accent.soft,
  },
  segBtnActive: {
    backgroundColor: colors.bg.canvas,
    borderColor: colors.border.default,
  },
  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.muted,
  },
  segTextActive: {
    color: colors.accent.primary,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  emptyText: {
    ...typography.caption,
    textAlign: 'center',
  },
  list: {
    gap: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  itemCardPressed: {
    backgroundColor: colors.bg.surface,
  },
  itemSub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
    marginBottom: 2,
  },
  itemTitle: {
    ...typography.h3,
    fontSize: 16,
    marginBottom: 4,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemMeta: {
    ...typography.caption,
  },
  itemMetaDone: {
    color: colors.status.success,
    fontWeight: '600',
  },
  trashBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashBtnPressed: {
    backgroundColor: colors.status.errorBg,
  },
});
