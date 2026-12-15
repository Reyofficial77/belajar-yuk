import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { AnimatedProgressBar, FadeInView } from '../components/FadeInView';
import { Header } from '../components/Header';
import { useAudioPlayer } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import {
  getSubjectById,
  getSubjectsByPillar,
  getTopicProgress,
  getTopicsBySubject,
} from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { colors, iconSize, layout, radius, spacing, typography } from '../theme/tokens';
import type { Subject, Topic, UserProgress } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SubjectDetail'>;
type FilterMode = 'grade' | 'level' | 'all';

function getActivityTag(topic: Topic): string {
  const hasPractice = Boolean(topic.practice_problems && topic.practice_problems.length > 0);
  if (hasPractice && topic.has_quiz) return 'Latihan & Kuis';
  if (hasPractice) return `Latihan (${topic.practice_problems?.length})`;
  if (topic.has_quiz) return 'Kuis';
  return 'Bacaan';
}

export const SubjectDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { subjectId, pillar, title } = route.params;
  const { profile } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Array<{ topic: Topic; progress: UserProgress }>>([]);
  const [filterMode, setFilterMode] = useState<FilterMode>(
    profile?.education_level ? 'level' : 'all'
  );

  const resolveFilterParams = useCallback(
    (mode: FilterMode) => {
      if (mode === 'grade' && profile?.education_level) {
        return { level: profile.education_level, grade: profile.grade || null };
      }
      if (mode === 'level' && profile?.education_level) {
        return { level: profile.education_level, grade: null };
      }
      return { level: undefined, grade: null };
    },
    [profile?.education_level, profile?.grade]
  );

  const loadTopicsForSubject = useCallback(
    async (sub: Subject, mode: FilterMode) => {
      setSelectedSubject(sub);
      const { level, grade } = resolveFilterParams(mode);
      const list = await getTopicsBySubject(sub.id, level, grade);
      const enriched = await Promise.all(
        list.map(async (t) => ({
          topic: t,
          progress: await getTopicProgress(t.id),
        }))
      );
      setTopics(enriched);
    },
    [resolveFilterParams]
  );

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const { level, grade } = resolveFilterParams(filterMode);
        if (subjectId) {
          const sub = await getSubjectById(subjectId);
          if (sub) {
            setSubjects([sub]);
            await loadTopicsForSubject(sub, filterMode);
          }
          return;
        }
        const subs = await getSubjectsByPillar(pillar, level, grade);
        setSubjects(subs);
        if (subs.length > 0) {
          const stillExists = subs.find((s) => s.id === selectedSubject?.id);
          await loadTopicsForSubject(stillExists || subs[0], filterMode);
        } else {
          setSelectedSubject(null);
          setTopics([]);
        }
      }
      load().catch(() => undefined);
    }, [
      filterMode,
      loadTopicsForSubject,
      pillar,
      resolveFilterParams,
      selectedSubject?.id,
      subjectId,
    ])
  );

  const completedInSubject = topics.filter((t) => t.progress.is_completed).length;
  const completionPct =
    topics.length > 0 ? Math.round((completedInSubject / topics.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <Header
        title={title || selectedSubject?.title || 'Daftar Bab'}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <View style={styles.inner}>
          {profile?.education_level ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.levelFilterRow}
            >
              {profile.grade ? (
                <Pressable
                  onPress={() => setFilterMode('grade')}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter kelas ${profile.grade}`}
                  accessibilityState={{ selected: filterMode === 'grade' }}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  style={({ pressed }) => [
                    styles.levelToggle,
                    filterMode === 'grade' && styles.levelToggleActive,
                    pressed && filterMode !== 'grade' && styles.pillPressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.levelToggleText,
                      filterMode === 'grade' && styles.levelToggleTextActive,
                    ]}
                  >
                    {profile.grade} ({profile.education_level})
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setFilterMode('level')}
                accessibilityRole="button"
                accessibilityLabel={`Filter jenjang ${profile.education_level}`}
                accessibilityState={{ selected: filterMode === 'level' }}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                style={({ pressed }) => [
                  styles.levelToggle,
                  filterMode === 'level' && styles.levelToggleActive,
                  pressed && filterMode !== 'level' && styles.pillPressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.levelToggleText,
                    filterMode === 'level' && styles.levelToggleTextActive,
                  ]}
                >
                  Jenjang {profile.education_level}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFilterMode('all')}
                accessibilityRole="button"
                accessibilityLabel="Tampilkan semua jenjang"
                accessibilityState={{ selected: filterMode === 'all' }}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                style={({ pressed }) => [
                  styles.levelToggle,
                  filterMode === 'all' && styles.levelToggleActive,
                  pressed && filterMode !== 'all' && styles.pillPressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.levelToggleText,
                    filterMode === 'all' && styles.levelToggleTextActive,
                  ]}
                >
                  Semua Jenjang
                </Text>
              </Pressable>
            </ScrollView>
          ) : null}

          {subjects.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subTabs}
            >
              {subjects.map((sub) => {
                const active = sub.id === selectedSubject?.id;
                return (
                  <Pressable
                    key={sub.id}
                    onPress={() => loadTopicsForSubject(sub, filterMode)}
                    accessibilityRole="button"
                    accessibilityLabel={sub.title}
                    accessibilityState={{ selected: active }}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    style={({ pressed }) => [
                      styles.subPill,
                      active && styles.subPillActive,
                      pressed && !active && styles.pillPressed,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.subPillText, active && styles.subPillTextActive]}
                    >
                      {sub.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {selectedSubject ? (
            <FadeInView
              triggerKey={`${selectedSubject.id}-${filterMode}`}
              distance={10}
              duration={220}
            >
              <View style={styles.subjectBanner}>
                <Text style={styles.subjectTitle}>{selectedSubject.title}</Text>
                <Text style={styles.subjectSub}>{selectedSubject.subtitle}</Text>
                <View style={styles.progressWrap}>
                  <AnimatedProgressBar
                    progress={completionPct}
                    height={6}
                    trackColor={colors.bg.canvas}
                  />
                  <Text style={styles.progressCaption}>
                    {completedInSubject} dari {topics.length} materi selesai ({completionPct}%)
                  </Text>
                </View>
              </View>
            </FadeInView>
          ) : null}

          {topics.length === 0 ? (
            <FadeInView distance={10} duration={220}>
              <Card surface style={styles.emptyBox}>
                <Ionicons name="school-outline" size={28} color={colors.text.muted} />
                <Text style={styles.emptyTitle}>
                  Belum ada materi khusus untuk filter ini
                </Text>
                <Text style={styles.emptySub}>
                  Beberapa mata pelajaran baru tersedia untuk jenjang atau kelas lainnya.
                  Kamu tetap bisa menjelajahi seluruh jenjang kapan saja.
                </Text>
                {filterMode !== 'all' ? (
                  <Button
                    title={
                      filterMode === 'grade' && profile?.education_level
                        ? `Lihat Jenjang ${profile.education_level}`
                        : 'Tampilkan Semua Jenjang'
                    }
                    variant="secondary"
                    onPress={() =>
                      setFilterMode(filterMode === 'grade' ? 'level' : 'all')
                    }
                  />
                ) : null}
              </Card>
            </FadeInView>
          ) : (
            <View style={styles.topicList}>
              {topics.map(({ topic, progress }, index) => (
                <FadeInView
                  key={topic.id}
                  triggerKey={`${selectedSubject?.id}-${filterMode}-${topic.id}`}
                  delay={Math.min(index * 45, 240)}
                  distance={12}
                >
                  <Pressable
                    onPress={() => navigation.navigate('LearnDetail', { topicId: topic.id })}
                    accessibilityRole="button"
                    accessibilityLabel={`Bab ${index + 1}: ${topic.title}`}
                    style={({ pressed }) => [styles.topicCard, pressed && styles.topicCardPressed]}
                  >
                    <View style={styles.topicNum}>
                      <Text style={styles.topicNumText}>{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.topicTitle}>{topic.title}</Text>
                      <Text numberOfLines={2} style={styles.topicSummary}>
                        {topic.summary}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text style={styles.metaText}>
                          {topic.read_minutes} mnt • {topic.sections.length} bagian
                        </Text>
                        <View style={styles.activityBadge}>
                          <Text style={styles.activityText}>{getActivityTag(topic)}</Text>
                        </View>
                        <Text style={styles.metaText}>{topic.grade_label}</Text>
                        {progress.is_completed ? (
                          <View style={styles.doneBadge}>
                            <Ionicons
                              name="checkmark-circle"
                              size={iconSize.xs}
                              color={colors.status.success}
                            />
                            <Text style={styles.doneText}>Selesai</Text>
                          </View>
                        ) : null}
                        {topic.has_quiz && progress.quiz_best_score > 0 ? (
                          <Text style={styles.scoreText}>Kuis: {progress.quiz_best_score}%</Text>
                        ) : null}
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={iconSize.md} color={colors.text.muted} />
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
  levelFilterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  levelToggle: {
    minHeight: 42,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  levelToggleActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  pillPressed: {
    backgroundColor: colors.accent.soft,
  },
  levelToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  levelToggleTextActive: {
    color: colors.accent.primary,
  },
  subTabs: {
    gap: 8,
    paddingBottom: 16,
  },
  subPill: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subPillActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  subPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  subPillTextActive: {
    color: colors.accent.primary,
  },
  subjectBanner: {
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  subjectTitle: {
    ...typography.h2,
    marginBottom: 4,
  },
  subjectSub: {
    ...typography.caption,
  },
  progressWrap: {
    marginTop: 12,
    gap: 6,
  },
  progressCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  emptyBox: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  emptyTitle: {
    ...typography.h3,
    textAlign: 'center',
  },
  emptySub: {
    ...typography.caption,
    textAlign: 'center',
    lineHeight: 19,
  },
  topicList: {
    gap: spacing.md,
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  topicCardPressed: {
    backgroundColor: colors.bg.surface,
  },
  topicNum: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accent.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicNumText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  topicTitle: {
    ...typography.h3,
    fontSize: 16,
    marginBottom: 4,
  },
  topicSummary: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    ...typography.caption,
  },
  activityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  activityText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  doneText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.status.success,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
});
