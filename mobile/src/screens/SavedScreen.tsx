import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { useAudioPlayer } from '../context/AudioContext';
import { getSavedSummary, upsertTopicProgress } from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { deleteOfflineAudio } from '../services/storage';
import { colors, radius, spacing, typography } from '../theme/tokens';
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

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <Text style={styles.title}>Tersimpan & Progres</Text>
        <Text style={styles.subtitle}>Statistik belajar lokal di perangkat Anda</Text>

        {/* Statistik Ringkas */}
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

        {/* Segment Tabs */}
        <View style={styles.segmentRow}>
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
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeList.length === 0 ? (
          <Card surface style={styles.emptyCard}>
            <Ionicons name="bookmark-outline" size={28} color={colors.text.muted} />
            <Text style={styles.emptyText}>
              {tab === 'bookmark'
                ? 'Belum ada materi yang di-bookmark.'
                : tab === 'recent'
                ? 'Belum ada riwayat baca. Buka materi dari Beranda untuk mulai!'
                : 'Belum ada file audio terunduh khusus. Narasi offline tetap aktif di setiap materi.'}
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {activeList.map((row) => (
              <Pressable
                key={row.topic.id}
                onPress={() =>
                  navigation.navigate('LearnDetail', { topicId: row.topic.id })
                }
                style={styles.itemCard}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemSub}>{row.subjectTitle}</Text>
                  <Text style={styles.itemTitle}>{row.topic.title}</Text>
                  <Text style={styles.itemMeta}>
                    {row.progress.is_completed ? 'Selesai' : 'Sedang dipelajari'}
                    {row.progress.quiz_best_score > 0
                      ? ` • Skor Kuis ${row.progress.quiz_best_score}%`
                      : ''}
                  </Text>
                </View>

                {tab === 'audio' ? (
                  <Pressable
                    onPress={() => handleDeleteAudio(row)}
                    hitSlop={8}
                    style={styles.trashBtn}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.status.error} />
                  </Pressable>
                ) : (
                  <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
                )}
              </Pressable>
            ))}
          </View>
        )}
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
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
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
  itemMeta: {
    ...typography.caption,
  },
  trashBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
