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
import { colors, radius, spacing, typography } from '../theme/tokens';
import type { Subject, Topic, UserProgress } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SubjectDetail'>;

export const SubjectDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { subjectId, pillar, title } = route.params;
  const { profile } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Array<{ topic: Topic; progress: UserProgress }>>([]);

  const loadTopicsForSubject = useCallback(async (sub: Subject) => {
    setSelectedSubject(sub);
    const list = await getTopicsBySubject(sub.id);
    const enriched = await Promise.all(
      list.map(async (t) => ({
        topic: t,
        progress: await getTopicProgress(t.id),
      }))
    );
    setTopics(enriched);
  }, []);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        if (subjectId) {
          const sub = await getSubjectById(subjectId);
          if (sub) {
            setSubjects([sub]);
            await loadTopicsForSubject(sub);
          }
          return;
        }
        const subs = await getSubjectsByPillar(pillar, profile?.education_level);
        setSubjects(subs);
        if (subs.length > 0) {
          await loadTopicsForSubject(subs[0]);
        }
      }
      load().catch(() => undefined);
    }, [loadTopicsForSubject, pillar, profile?.education_level, subjectId])
  );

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
                  onPress={() => loadTopicsForSubject(sub)}
                  style={[styles.subPill, active && styles.subPillActive]}
                >
                  <Text style={[styles.subPillText, active && styles.subPillTextActive]}>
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
          </View>
        ) : null}

        <View style={styles.topicList}>
          {topics.map(({ topic, progress }, index) => (
            <Pressable
              key={topic.id}
              onPress={() => navigation.navigate('LearnDetail', { topicId: topic.id })}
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
                  <Text style={styles.metaText}>{topic.read_minutes} mnt baca</Text>
                  {progress.is_completed ? (
                    <View style={styles.doneBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.status.success} />
                      <Text style={styles.doneText}>Selesai</Text>
                    </View>
                  ) : null}
                  {progress.quiz_best_score > 0 ? (
                    <Text style={styles.scoreText}>Skor Kuis: {progress.quiz_best_score}%</Text>
                  ) : null}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
            </Pressable>
          ))}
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
  subTabs: {
    gap: 8,
    paddingBottom: 16,
  },
  subPill: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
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
