import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Header } from '../components/Header';
import { useAudioPlayer } from '../context/AudioContext';
import {
  getSubjectById,
  getTopicById,
  getTopicProgress,
  upsertTopicProgress,
} from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { downloadTopicAudio } from '../services/storage';
import { colors, radius, spacing, typography } from '../theme/tokens';
import type { Subject, Topic, UserProgress } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'LearnDetail'>;

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LearnDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { topicId } = route.params;
  const { currentTopic, activeSectionId, startTopicAudio } = useAudioPlayer();

  const [topic, setTopic] = useState<Topic | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [downloadingAudio, setDownloadingAudio] = useState(false);

  const loadData = useCallback(async () => {
    const t = await getTopicById(topicId);
    if (!t) return;
    setTopic(t);
    const [sub, prog] = await Promise.all([
      getSubjectById(t.subject_id),
      upsertTopicProgress(t.id, { last_read_at: new Date().toISOString() }),
    ]);
    setSubject(sub);
    setProgress(prog);
  }, [topicId]);

  useEffect(() => {
    loadData().catch(() => undefined);
  }, [loadData]);

  const handleToggleBookmark = async () => {
    if (!topic || !progress) return;
    const updated = await upsertTopicProgress(topic.id, {
      is_bookmarked: !progress.is_bookmarked,
    });
    setProgress(updated);
  };

  const handleToggleCompleted = async () => {
    if (!topic || !progress) return;
    const updated = await upsertTopicProgress(topic.id, {
      is_completed: !progress.is_completed,
    });
    setProgress(updated);
  };

  const handleListen = async () => {
    if (!topic) return;
    await startTopicAudio(topic, progress?.audio_local_uri);
  };

  const handleDownloadAudio = async () => {
    if (!topic) return;
    if (!topic.audio_url) {
      Alert.alert(
        'Audio Offline Siap',
        'Topik ini menggunakan narasi suara bawaan perangkat sehingga sudah dapat didengarkan 100% offline tanpa unduhan tambahan.'
      );
      return;
    }
    setDownloadingAudio(true);
    try {
      const localUri = await downloadTopicAudio(topic.id, topic.audio_url);
      const updated = await upsertTopicProgress(topic.id, { audio_local_uri: localUri });
      setProgress(updated);
      Alert.alert('Tersimpan Offline', 'File audio berhasil disimpan di perangkat Anda.');
    } catch {
      Alert.alert(
        'Gagal Mengunduh',
        'Pastikan perangkat terhubung ke internet untuk mengunduh file audio.'
      );
    } finally {
      setDownloadingAudio(false);
    }
  };

  if (!topic) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header title="Detail Materi" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={styles.meta}>Memuat materi...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isThisTopicPlaying = currentTopic?.id === topic.id;

  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Detail Artikel"
        onBack={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={handleToggleBookmark}
            accessibilityRole="button"
            accessibilityLabel="Simpan bookmark"
            style={styles.iconBtn}
          >
            <Ionicons
              name={progress?.is_bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={22}
              color={colors.accent.primary}
            />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 104 : 36 },
        ]}
      >
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{subject?.title || 'Materi'}</Text>
        </View>

        <Text style={styles.title}>{topic.title}</Text>
        <Text style={styles.meta}>
          Tim Kurasi Edukasi • {topic.read_minutes} mnt baca
        </Text>

        {/* Tombol Dengarkan Materi & Simpan Offline */}
        <View style={styles.audioActionRow}>
          <Pressable
            onPress={handleListen}
            style={({ pressed }) => [
              styles.listenBtn,
              pressed && styles.listenBtnPressed,
            ]}
          >
            <Ionicons name="volume-high-outline" size={18} color={colors.accent.primary} />
            <Text style={styles.listenBtnText}>
              Dengarkan Materi • {formatDuration(topic.audio_duration)}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleDownloadAudio}
            disabled={downloadingAudio}
            accessibilityRole="button"
            accessibilityLabel="Simpan audio offline"
            style={styles.downloadIconBtn}
          >
            <Ionicons
              name={progress?.audio_local_uri ? 'checkmark-done-outline' : 'download-outline'}
              size={20}
              color={colors.accent.primary}
            />
          </Pressable>
        </View>

        {/* Uraian Materi Terstruktur + Sorotan Paragraf Aktif */}
        <View style={styles.sectionList}>
          {topic.sections.map((sec) => {
            const highlighted = isThisTopicPlaying && activeSectionId === sec.id;
            return (
              <View
                key={sec.id}
                style={[styles.sectionBlock, highlighted && styles.sectionHighlighted]}
              >
                <Text style={styles.sectionHeading}>{sec.heading}</Text>
                <Text style={styles.sectionBody}>{sec.body}</Text>
              </View>
            );
          })}
        </View>

        {/* Linimasa Khusus Sejarah */}
        {topic.timeline && topic.timeline.length > 0 ? (
          <Card surface style={styles.extraCard}>
            <Text style={styles.extraTitle}>Linimasa Kronologis</Text>
            <View style={styles.timelineList}>
              {topic.timeline.map((item, idx) => (
                <View key={idx} style={styles.timelineItem}>
                  <View style={styles.timelineDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineYear}>{item.year}</Text>
                    <Text style={styles.timelineEvent}>{item.event}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Kosakata Khusus Bahasa */}
        {topic.vocabulary && topic.vocabulary.length > 0 ? (
          <Card surface style={styles.extraCard}>
            <Text style={styles.extraTitle}>Kosakata & Pelafalan</Text>
            <View style={styles.vocabList}>
              {topic.vocabulary.map((v, idx) => (
                <View key={idx} style={styles.vocabRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.vocabTerm}>{v.term}</Text>
                    <Text style={styles.vocabPron}>{v.pronunciation}</Text>
                  </View>
                  <Text style={styles.vocabMeaning}>{v.meaning}</Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Aksi Akhir Materi */}
        <View style={styles.footerActions}>
          <Button
            title="Mulai Kuis Interaktif"
            onPress={() => navigation.navigate('Quiz', { topicId: topic.id })}
            leftIcon={<Ionicons name="help-circle-outline" size={20} color={colors.text.inverse} />}
          />

          <Button
            title={progress?.is_completed ? 'Materi Ditandai Selesai' : 'Tandai Materi Selesai'}
            variant="secondary"
            onPress={handleToggleCompleted}
            leftIcon={
              <Ionicons
                name={progress?.is_completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
                size={20}
                color={colors.accent.primary}
              />
            }
          />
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.lg,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  title: {
    ...typography.h1,
    marginBottom: 6,
  },
  meta: {
    ...typography.caption,
    marginBottom: 16,
  },
  audioActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.canvas,
  },
  listenBtnPressed: {
    backgroundColor: colors.accent.soft,
  },
  listenBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  downloadIconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionList: {
    gap: 16,
    marginBottom: 20,
  },
  sectionBlock: {
    padding: 4,
    borderRadius: radius.button,
  },
  sectionHighlighted: {
    backgroundColor: colors.accent.soft,
    padding: 12,
  },
  sectionHeading: {
    ...typography.h3,
    marginBottom: 6,
  },
  sectionBody: {
    ...typography.body,
    color: colors.text.primary,
  },
  extraCard: {
    marginBottom: 20,
  },
  extraTitle: {
    ...typography.h3,
    marginBottom: 12,
  },
  timelineList: {
    gap: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent.primary,
    marginTop: 6,
  },
  timelineYear: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent.primary,
    marginBottom: 2,
  },
  timelineEvent: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
  },
  vocabList: {
    gap: 10,
  },
  vocabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
  },
  vocabTerm: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text.primary,
  },
  vocabPron: {
    ...typography.caption,
  },
  vocabMeaning: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.accent.primary,
    textAlign: 'right',
    flexShrink: 1,
  },
  footerActions: {
    gap: 12,
    marginTop: 8,
  },
});
