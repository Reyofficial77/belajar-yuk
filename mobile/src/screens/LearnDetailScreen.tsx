import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FadeInView } from '../components/FadeInView';
import { Header } from '../components/Header';
import { PracticeSection } from '../components/PracticeSection';
import { useAudioPlayer } from '../context/AudioContext';
import {
  getNextTopicInSubject,
  getQuizCountByTopic,
  getSubjectById,
  getTopicById,
  upsertTopicProgress,
} from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { downloadTopicAudio } from '../services/storage';
import {
  colors,
  iconSize,
  layout,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type { Subject, Topic, UserProgress } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'LearnDetail'>;

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LearnDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { topicId } = route.params;
  const {
    currentTopic,
    isPlaying,
    activeSectionId,
    startTopicAudio,
    playSection,
    togglePlayPause,
  } = useAudioPlayer();

  const [topic, setTopic] = useState<Topic | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [quizCount, setQuizCount] = useState<number>(0);
  const [nextTopic, setNextTopic] = useState<Topic | null>(null);
  const [downloadingAudio, setDownloadingAudio] = useState(false);

  const scrollViewRef = useRef<ScrollView | null>(null);
  const sectionOffsetsRef = useRef<Record<string, number>>({});
  const recordedSectionsRef = useRef<Set<string>>(new Set());

  const markSectionsRead = useCallback(
    async (sectionIds: string[]) => {
      if (!topic || sectionIds.length === 0) return;
      const missing = sectionIds.filter((id) => !recordedSectionsRef.current.has(id));
      if (missing.length === 0) return;
      for (const id of missing) {
        recordedSectionsRef.current.add(id);
      }
      const updated = await upsertTopicProgress(topic.id, {
        read_sections: missing,
      });
      setProgress(updated);
    },
    [topic]
  );

  const loadData = useCallback(async () => {
    sectionOffsetsRef.current = {};
    recordedSectionsRef.current = new Set();

    const t = await getTopicById(topicId);
    if (!t) return;
    setTopic(t);

    const initialSectionId = t.sections[0]?.id;
    const [sub, prog, qCount, nextTop] = await Promise.all([
      getSubjectById(t.subject_id),
      upsertTopicProgress(t.id, {
        last_read_at: new Date().toISOString(),
        read_sections: initialSectionId ? [initialSectionId] : undefined,
      }),
      getQuizCountByTopic(t.id),
      getNextTopicInSubject(t.subject_id, t.id),
    ]);

    for (const id of prog.read_sections) {
      recordedSectionsRef.current.add(id);
    }
    setSubject(sub);
    setProgress(prog);
    setQuizCount(qCount);
    setNextTopic(nextTop);
  }, [topicId]);

  useEffect(() => {
    loadData().catch(() => undefined);
    return () => {
      Speech.stop();
    };
  }, [loadData]);

  // Auto-scroll ke bagian aktif dan catat progres bagian yang sedang dibacakan
  useEffect(() => {
    if (!topic || currentTopic?.id !== topic.id || !activeSectionId) return;
    const y = sectionOffsetsRef.current[activeSectionId];
    if (typeof y === 'number') {
      scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
    }
    markSectionsRead([activeSectionId]).catch(() => undefined);
  }, [activeSectionId, currentTopic?.id, markSectionsRead, topic]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!topic) return;
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    const visibleBottom = contentOffset.y + layoutMeasurement.height;
    const newlyVisible: string[] = [];

    for (const sec of topic.sections) {
      const y = sectionOffsetsRef.current[sec.id];
      if (typeof y === 'number' && visibleBottom >= y + 36) {
        newlyVisible.push(sec.id);
      }
    }
    if (newlyVisible.length > 0) {
      markSectionsRead(newlyVisible).catch(() => undefined);
    }
  };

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
      read_sections: topic.sections.map((s) => s.id),
    });
    setProgress(updated);
  };

  const handleListen = async () => {
    if (!topic) return;
    if (currentTopic?.id === topic.id) {
      await togglePlayPause();
      return;
    }
    await startTopicAudio(topic, progress?.audio_local_uri, 0);
  };

  const handleDownloadAudio = async () => {
    if (!topic || !topic.audio_url) return;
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

  const handlePronounceVocab = (term: string, lang?: string) => {
    Speech.stop();
    Speech.speak(term, {
      language: lang || topic?.audio_lang || 'en-US',
      rate: 0.9,
    });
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

  const isThisTopicActive = currentTopic?.id === topic.id;
  const isThisTopicPlaying = isThisTopicActive && isPlaying;
  const hasRemoteAudioFile = Boolean(topic.audio_url && topic.audio_url.length > 0);

  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title="Detail Materi"
        onBack={() => navigation.goBack()}
        rightElement={
          <Pressable
            onPress={handleToggleBookmark}
            accessibilityRole="button"
            accessibilityLabel={progress?.is_bookmarked ? 'Hapus bookmark' : 'Simpan bookmark'}
            accessibilityState={{ selected: Boolean(progress?.is_bookmarked) }}
            hitSlop={touchTarget.hitSlop}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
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
        ref={scrollViewRef}
        onScroll={handleScroll}
        scrollEventThrottle={250}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 104 : 36 },
        ]}
      >
        <View style={styles.inner}>
          <FadeInView triggerKey={topic.id} delay={0} distance={10}>
            <View style={styles.badge}>
              <Text numberOfLines={1} style={styles.badgeText}>
                {subject?.title || 'Materi'}
              </Text>
            </View>

            <Text style={styles.title}>{topic.title}</Text>
            <Text style={styles.meta}>
              {topic.grade_label || topic.education_levels.join(', ')} • {topic.read_minutes} mnt baca •{' '}
              {topic.sections.length} bagian
            </Text>

            {/* Tombol Dengarkan Materi + Status / Unduh Audio Nyata */}
            <View style={styles.audioActionRow}>
              <Pressable
                onPress={handleListen}
                accessibilityRole="button"
                accessibilityLabel={
                  isThisTopicPlaying ? 'Jeda narasi materi' : 'Dengarkan narasi materi'
                }
                style={({ pressed }) => [
                  styles.listenBtn,
                  pressed && styles.listenBtnPressed,
                ]}
              >
                <Ionicons
                  name={isThisTopicPlaying ? 'pause-circle-outline' : 'volume-high-outline'}
                  size={iconSize.md}
                  color={colors.accent.primary}
                />
                <Text style={styles.listenBtnText}>
                  {isThisTopicPlaying
                    ? 'Jeda Narasi'
                    : isThisTopicActive
                    ? 'Lanjutkan Narasi'
                    : hasRemoteAudioFile
                    ? `Dengarkan Materi • ${formatDuration(topic.audio_duration)}`
                    : 'Dengarkan Narasi'}
                </Text>
              </Pressable>

              {hasRemoteAudioFile ? (
                <Pressable
                  onPress={handleDownloadAudio}
                  disabled={downloadingAudio}
                  accessibilityRole="button"
                  accessibilityLabel={
                    progress?.audio_local_uri ? 'Audio sudah tersimpan offline' : 'Unduh audio offline'
                  }
                  accessibilityState={{ disabled: downloadingAudio }}
                  hitSlop={touchTarget.hitSlop}
                  style={({ pressed }) => [
                    styles.downloadIconBtn,
                    pressed && styles.downloadBtnPressed,
                  ]}
                >
                  <Ionicons
                    name={progress?.audio_local_uri ? 'checkmark-done-outline' : 'download-outline'}
                    size={iconSize.md}
                    color={colors.accent.primary}
                  />
                </Pressable>
              ) : (
                <View style={styles.ttsBadge}>
                  <Ionicons name="mic-outline" size={iconSize.xs} color={colors.accent.primary} />
                  <Text numberOfLines={1} style={styles.ttsBadgeText}>
                    TTS Offline
                  </Text>
                </View>
              )}
            </View>
          </FadeInView>

          {/* Uraian Materi Terstruktur + Sorotan Tanpa Pergeseran Layout */}
          <View style={styles.sectionList}>
            {topic.sections.map((sec, idx) => {
              const highlighted = isThisTopicActive && activeSectionId === sec.id;
              return (
                <FadeInView
                  key={sec.id}
                  triggerKey={topic.id}
                  delay={Math.min(60 + idx * 45, 260)}
                  distance={12}
                >
                  <View
                    onLayout={(e) => {
                      sectionOffsetsRef.current[sec.id] = e.nativeEvent.layout.y;
                    }}
                    style={[styles.sectionBlock, highlighted && styles.sectionHighlighted]}
                  >
                    <View style={styles.sectionHeadRow}>
                      <Text style={styles.sectionHeading}>{sec.heading}</Text>
                      <Pressable
                        onPress={() => {
                          playSection(topic, idx, progress?.audio_local_uri).catch(() => undefined);
                          markSectionsRead([sec.id]).catch(() => undefined);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Dengarkan bagian ${sec.heading}`}
                        hitSlop={touchTarget.hitSlop}
                        style={({ pressed }) => [
                          styles.sectionPlayBtn,
                          pressed && styles.sectionPlayBtnPressed,
                        ]}
                      >
                        <Ionicons
                          name={highlighted && isPlaying ? 'volume-high' : 'volume-medium-outline'}
                          size={18}
                          color={colors.accent.primary}
                        />
                      </Pressable>
                    </View>
                    <Text style={styles.sectionBody}>{sec.body}</Text>
                  </View>
                </FadeInView>
              );
            })}
          </View>

          {/* Linimasa Khusus Sejarah */}
          {topic.timeline && topic.timeline.length > 0 ? (
            <FadeInView triggerKey={topic.id} delay={140} distance={12}>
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
            </FadeInView>
          ) : null}

          {/* Kosakata & Pelafalan Interaktif */}
          {topic.vocabulary && topic.vocabulary.length > 0 ? (
            <FadeInView triggerKey={topic.id} delay={160} distance={12}>
              <Card surface style={styles.extraCard}>
                <Text style={styles.extraTitle}>Kosakata & Pelafalan</Text>
                <View style={styles.vocabList}>
                  {topic.vocabulary.map((v, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.vocabRow,
                        idx === (topic.vocabulary?.length ?? 0) - 1 && styles.vocabRowLast,
                      ]}
                    >
                      <Pressable
                        onPress={() => handlePronounceVocab(v.term, v.lang)}
                        accessibilityRole="button"
                        accessibilityLabel={`Dengarkan pelafalan ${v.term}`}
                        hitSlop={touchTarget.hitSlop}
                        style={({ pressed }) => [
                          styles.vocabSpeakBtn,
                          pressed && styles.vocabSpeakBtnPressed,
                        ]}
                      >
                        <Ionicons name="volume-medium-outline" size={18} color={colors.accent.primary} />
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.vocabTerm}>{v.term}</Text>
                        <Text style={styles.vocabPron}>{v.pronunciation}</Text>
                      </View>
                      <Text style={styles.vocabMeaning}>{v.meaning}</Text>
                    </View>
                  ))}
                </View>
              </Card>
            </FadeInView>
          ) : null}

          {/* Latihan Soal Interaktif (Matematika, Fisika, Kimia, Ekonomi, Koding) */}
          {topic.practice_problems && topic.practice_problems.length > 0 ? (
            <PracticeSection
              problems={topic.practice_problems}
              onAllSolved={() => {
                if (!progress?.is_completed) {
                  handleToggleCompleted().catch(() => undefined);
                }
              }}
            />
          ) : null}

          {/* Aksi Akhir Materi */}
          <FadeInView triggerKey={topic.id} delay={180} distance={12}>
            <View style={styles.footerActions}>
              {quizCount > 0 ? (
                <Button
                  title={`Mulai Kuis Interaktif (${quizCount} Soal)`}
                  onPress={() => navigation.navigate('Quiz', { topicId: topic.id })}
                  leftIcon={
                    <Ionicons
                      name="help-circle-outline"
                      size={iconSize.md}
                      color={colors.text.inverse}
                    />
                  }
                />
              ) : null}

              <Button
                title={progress?.is_completed ? 'Materi Ditandai Selesai' : 'Tandai Materi Selesai'}
                variant={quizCount > 0 ? 'secondary' : 'primary'}
                onPress={handleToggleCompleted}
                leftIcon={
                  <Ionicons
                    name={progress?.is_completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
                    size={iconSize.md}
                    color={quizCount > 0 ? colors.accent.primary : colors.text.inverse}
                  />
                }
              />

              {nextTopic ? (
                <Pressable
                  onPress={() => navigation.replace('LearnDetail', { topicId: nextTopic.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`Materi berikutnya: ${nextTopic.title}`}
                  style={({ pressed }) => [styles.nextCard, pressed && styles.nextCardPressed]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nextCaption}>Materi Berikutnya</Text>
                    <Text style={styles.nextTitle}>{nextTopic.title}</Text>
                  </View>
                  <Ionicons
                    name="arrow-forward-circle-outline"
                    size={iconSize.lg}
                    color={colors.accent.primary}
                  />
                </Pressable>
              ) : null}
            </View>
          </FadeInView>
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
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: colors.accent.soft,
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
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: touchTarget.min,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1.5,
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
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtnPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  ttsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.accent.soft,
  },
  ttsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  sectionList: {
    gap: 12,
    marginBottom: 20,
  },
  sectionBlock: {
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sectionHighlighted: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.border.default,
  },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  sectionHeading: {
    ...typography.h3,
    flex: 1,
  },
  sectionPlayBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionPlayBtnPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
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
    gap: 4,
  },
  vocabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
  },
  vocabRowLast: {
    borderBottomWidth: 0,
  },
  vocabSpeakBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vocabSpeakBtnPressed: {
    borderColor: colors.accent.primary,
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
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    minHeight: 64,
  },
  nextCardPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  nextCaption: {
    ...typography.caption,
    color: colors.accent.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  nextTitle: {
    ...typography.label,
  },
});
