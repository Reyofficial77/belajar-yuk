import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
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

export const SubjectDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { subjectId, pillar, title } = route.params;
  const { profile } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Array<{ topic: Topic; progress: UserProgress }>>([]);
  const [filterByMyLevel, setFilterByMyLevel] = useState(false);

  const loadTopicsForSubject = useCallback(
    async (sub: Subject, onlyMyLevel: boolean) => {
      setSelectedSubject(sub);
      const list = await getTopicsBySubject(
        sub.id,
        onlyMyLevel ? profile?.education_level : undefined
      );
      const finalList = list.length > 0 ? list : await getTopicsBySubject(sub.id);
      const enriched = await Promise.all(
        finalList.map(async (t) => ({
          topic: t,
          progress: await getTopicProgress(t.id),
        }))
      );
      setTopics(enriched);
    },
    [profile?.education_level]
  );

  useFocusEffect(
    useCallback(() => {
      async function load() {
        if (subjectId) {
          const sub = await getSubjectById(subjectId);
          if (sub) {
            setSubjects([sub]);
            await loadTopicsForSubject(sub, filterByMyLevel);
          }
          return;
        }
        const subs = await getSubjectsByPillar(
          pillar,
          filterByMyLevel ? profile?.education_level : undefined
        );
        setSubjects(subs);
        if (subs.length > 0) {
          const stillExists = subs.find((s) => s.id === selectedSubject?.id);
          await loadTopicsForSubject(stillExists || subs[0], filterByMyLevel);
        } else {
          setSelectedSubject(null);
          setTopics([]);
        }
      }
      load().catch(() => undefined);
    }, [
      filterByMyLevel,
      loadTopicsForSubject,
      pillar,
      profile?.education_level,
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
            <View style={styles.levelFilterRow}>
              <Pressable
                onPress={() => setFilterByMyLevel(false)}
                accessibilityRole="button"
                accessibilityLabel="Tampilkan semua jenjang"
                accessibilityState={{ selected: !filterByMyLevel }}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                style={({ pressed }) => [
                  styles.levelToggle,
                  !filterByMyLevel && styles.levelToggleActive,
                  pressed && filterByMyLevel && styles.pillPressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.levelToggleText,
                    !filterByMyLevel && styles.levelToggleTextActive,
                  ]}
                >
                  Semua Jenjang
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterByMyLevel(true)}
                accessibilityRole="button"
                accessibilityLabel={`Filter jenjang ${profile.education_level}`}
                accessibilityState={{ selected: filterByMyLevel }}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                style={({ pressed }) => [
                  styles.levelToggle,
                  filterByMyLevel && styles.levelToggleActive,
                  pressed && !filterByMyLevel && styles.pillPressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.levelToggleText,
                    filterByMyLevel && styles.levelToggleTextActive,
                  ]}
                >
                  Sesuai Jenjang ({profile.education_level})
                </Text>
              </Pressable>
            </View>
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
                    onPress={() => loadTopicsForSubject(sub, filterByMyLevel)}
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
            <View style={styles.subjectBanner}>
              <Text style={styles.subjectTitle}>{selectedSubject.title}</Text>
              <Text style={styles.subjectSub}>{selectedSubject.subtitle}</Text>
              <View style={styles.progressWrap}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${completionPct}%` }]} />
                </View>
                <Text style={styles.progressCaption}>
                  {completedInSubject} dari {topics.length} materi selesai ({completionPct}%)
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.topicList}>
            {topics.map(({ topic, progress }, index) => (
              <Pressable
                key={topic.id}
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
                    <Text style={styles.metaText}>{topic.education_levels.join(', ')}</Text>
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
                    {progress.quiz_best_score > 0 ? (
                      <Text style={styles.scoreText}>Skor Kuis: {progress.quiz_best_score}%</Text>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={iconSize.md} color={colors.text.muted} />
              </Pressable>
            ))}
          </View>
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
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  levelToggle: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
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
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: radius.pill,
  },
  progressCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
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
    gap: 10,
  },
  metaText: {
    ...typography.caption,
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
