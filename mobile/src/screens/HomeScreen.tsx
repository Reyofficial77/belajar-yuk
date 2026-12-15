import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { AnimatedProgressBar, FadeInView } from '../components/FadeInView';
import { useAudioPlayer } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import {
  getCatalogCounts,
  getLastReadTopic,
  getPillarStats,
  getRecommendedTopic,
} from '../db/database';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
  colors,
  iconSize,
  layout,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type {
  CatalogCounts,
  PillarStat,
  PillarType,
  Subject,
  Topic,
  UserProgress,
} from '../types';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Beranda'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const PILLAR_META: Array<{
  id: PillarType;
  title: string;
  subtitle: string;
  unitLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    id: 'bahasa',
    title: 'Bahasa',
    subtitle: 'Indonesia, Inggris, Jepang, Arab, Mandarin & Daerah',
    unitLabel: 'bahasa',
    icon: 'language-outline',
  },
  {
    id: 'mapel',
    title: 'Mata Pelajaran',
    subtitle: 'Kurikulum Merdeka 2025–2026 termasuk Koding & KA',
    unitLabel: 'mapel',
    icon: 'book-outline',
  },
  {
    id: 'sejarah',
    title: 'Sejarah',
    subtitle: 'Nusantara, Pergerakan, Modern & Sejarah Dunia',
    unitLabel: 'periode',
    icon: 'library-outline',
  },
];

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { profile } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [lastRead, setLastRead] = useState<{
    topic: Topic;
    subject: Subject;
    progress: UserProgress;
  } | null>(null);
  const [recommended, setRecommended] = useState<{
    topic: Topic;
    subject: Subject;
  } | null>(null);
  const [pillarStats, setPillarStats] = useState<PillarStat[]>([]);
  const [counts, setCounts] = useState<CatalogCounts>({
    subjects: 0,
    topics: 0,
    quizzes: 0,
    practiceProblems: 0,
  });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getLastReadTopic(),
        getRecommendedTopic(profile?.education_level, profile?.grade),
        getPillarStats(profile?.education_level, profile?.grade),
        getCatalogCounts(),
      ])
        .then(([lr, rec, stats, c]) => {
          if (!active) return;
          setLastRead(lr);
          setRecommended(rec);
          setPillarStats(stats);
          setCounts(c);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [profile?.education_level, profile?.grade])
  );

  // Hitung progres nyata berdasarkan bagian terbaca & skor kuis dari SQLite
  const totalSections = lastRead?.topic.sections.length || 0;
  const readCount = lastRead
    ? lastRead.progress.read_sections.filter((id) =>
        lastRead.topic.sections.some((s) => s.id === id)
      ).length
    : 0;
  const quizScore = lastRead?.progress.quiz_best_score || 0;

  let progressPct = 0;
  let progressLabel = '';
  if (lastRead) {
    if (lastRead.progress.is_completed) {
      progressPct = 100;
      progressLabel =
        lastRead.topic.has_quiz && quizScore > 0 ? `Selesai • Kuis ${quizScore}%` : 'Selesai';
    } else if (!lastRead.topic.has_quiz) {
      const readRatio = totalSections > 0 ? readCount / totalSections : 0;
      progressPct = Math.min(99, Math.round(readRatio * 100));
      progressLabel = `${readCount}/${totalSections} bagian dibaca`;
    } else {
      const readRatio = totalSections > 0 ? readCount / totalSections : 0;
      const readScore = Math.round(readRatio * 70);
      const quizPart = Math.round((quizScore / 100) * 30);
      progressPct = Math.min(99, readScore + quizPart);
      if (quizScore > 0) {
        progressLabel = `${readCount}/${totalSections} bagian • Kuis ${quizScore}%`;
      } else {
        progressLabel = `${readCount}/${totalSections} bagian dibaca`;
      }
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <View style={styles.inner}>
          {/* Header Sapaan & Badge Katalog Offline Nyata */}
          <FadeInView delay={0} distance={10}>
            <View style={styles.topRow}>
              <Pressable
                onPress={() => navigation.navigate('EditProfile')}
                accessibilityRole="button"
                accessibilityLabel={`Edit profil ${profile?.name || 'Pelajar'}`}
                style={({ pressed }) => [styles.userGreeting, pressed && styles.pressedSoft]}
              >
                <Avatar
                  type={profile?.avatar_type || 'preset'}
                  uri={profile?.avatar_uri || 'male_1'}
                  size={46}
                />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={styles.greetingTitle}>
                    Halo, {profile?.name || 'Pelajar'}!
                  </Text>
                  <Text numberOfLines={1} style={styles.greetingSub}>
                    {profile?.education_level || 'SMP'}
                    {profile?.grade ? ` • ${profile.grade}` : ''} • Siap belajar
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => navigation.navigate('Pengaturan')}
                accessibilityRole="button"
                accessibilityLabel={`Status offline, ${counts.topics} materi tersedia`}
                hitSlop={touchTarget.hitSlop}
                style={({ pressed }) => [
                  styles.offlineBadge,
                  pressed && styles.offlineBadgePressed,
                ]}
              >
                <Ionicons name="cloud-done-outline" size={iconSize.xs} color={colors.accent.primary} />
                <Text numberOfLines={1} style={styles.offlineText}>
                  Offline • {counts.topics}
                </Text>
              </Pressable>
            </View>
          </FadeInView>

          {/* Kartu Lanjutkan Belajar (nyata) ATAU Rekomendasi Mulai Belajar untuk pengguna baru */}
          {lastRead ? (
            <FadeInView delay={70} distance={14}>
              <Card style={styles.continueCard}>
                <View style={styles.continueHeader}>
                  <Ionicons name="book-outline" size={iconSize.sm} color={colors.accent.primary} />
                  <Text style={styles.continueTag}>Lanjutkan Belajar</Text>
                </View>

                <Text style={styles.continueTitle}>{lastRead.subject.title}</Text>
                <Text style={styles.continueSub}>
                  {lastRead.topic.title} • {progressLabel} ({progressPct}%)
                </Text>

                <AnimatedProgressBar
                  progress={progressPct}
                  height={8}
                  style={{ marginBottom: 12 }}
                />

                <Pressable
                  onPress={() =>
                    navigation.navigate('LearnDetail', { topicId: lastRead.topic.id })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Lanjutkan materi ${lastRead.topic.title}`}
                  style={({ pressed }) => [
                    styles.continueAction,
                    pressed && styles.continueActionPressed,
                  ]}
                >
                  <Text style={styles.continueActionText}>Lanjutkan Materi</Text>
                  <Ionicons name="arrow-forward" size={iconSize.sm} color={colors.accent.primary} />
                </Pressable>
              </Card>
            </FadeInView>
          ) : recommended ? (
            <FadeInView delay={70} distance={14}>
              <Card style={styles.continueCard}>
                <View style={styles.continueHeader}>
                  <Ionicons name="sparkles-outline" size={iconSize.sm} color={colors.accent.primary} />
                  <Text style={styles.continueTag}>
                    Rekomendasi {profile?.education_level || 'Anda'}
                    {profile?.grade ? ` (${profile.grade})` : ''}
                  </Text>
                </View>

                <Text style={styles.continueTitle}>{recommended.subject.title}</Text>
                <Text style={styles.continueSub}>
                  {recommended.topic.title} • {recommended.topic.read_minutes} mnt baca •{' '}
                  {recommended.topic.sections.length} bagian
                </Text>

                <Pressable
                  onPress={() =>
                    navigation.navigate('LearnDetail', { topicId: recommended.topic.id })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Mulai belajar ${recommended.topic.title}`}
                  style={({ pressed }) => [
                    styles.continueAction,
                    pressed && styles.continueActionPressed,
                  ]}
                >
                  <Text style={styles.continueActionText}>Mulai Belajar</Text>
                  <Ionicons name="arrow-forward" size={iconSize.sm} color={colors.accent.primary} />
                </Pressable>
              </Card>
            </FadeInView>
          ) : null}

          {/* 3 Pilar Belajar dengan metrik nyata dari SQLite */}
          <FadeInView delay={120} distance={12}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pilar Belajar</Text>
              <Text style={styles.sectionSub}>
                {counts.subjects} bidang • {counts.topics} materi • {counts.practiceProblems} latihan soal • {counts.quizzes} kuis
              </Text>
            </View>
          </FadeInView>

          <View style={styles.pillarList}>
            {PILLAR_META.map((pillar, idx) => {
              const stat = pillarStats.find((s) => s.pillar === pillar.id);
              return (
                <FadeInView key={pillar.id} delay={150 + idx * 65} distance={14}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('SubjectDetail', {
                        pillar: pillar.id,
                        title: pillar.title,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Buka pilar ${pillar.title}`}
                    style={({ pressed }) => [
                      styles.pillarCard,
                      pressed && styles.pillarCardPressed,
                    ]}
                  >
                    <View style={styles.pillarIconBox}>
                      <Ionicons name={pillar.icon} size={22} color={colors.accent.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pillarTitle}>{pillar.title}</Text>
                      <Text style={styles.pillarSub}>{pillar.subtitle}</Text>
                      {stat ? (
                        <View style={styles.statChipRow}>
                          <Text style={styles.statChipText}>
                            {stat.subjectCount} {pillar.unitLabel} • {stat.topicCount} materi
                          </Text>
                          {stat.completedCount > 0 ? (
                            <View style={styles.doneBadge}>
                              <Ionicons
                                name="checkmark-circle"
                                size={12}
                                color={colors.status.success}
                              />
                              <Text numberOfLines={1} style={styles.doneBadgeText}>
                                {stat.completedCount} selesai
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                    <Ionicons name="chevron-forward" size={iconSize.md} color={colors.text.muted} />
                  </Pressable>
                </FadeInView>
              );
            })}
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: spacing.section,
  },
  userGreeting: {
    flex: 1,
    minHeight: touchTarget.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.card,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  pressedSoft: {
    backgroundColor: colors.bg.surface,
  },
  greetingTitle: {
    ...typography.h2,
  },
  greetingSub: {
    ...typography.caption,
    marginTop: 2,
  },
  offlineBadge: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  offlineBadgePressed: {
    borderColor: colors.accent.primary,
  },
  offlineText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  continueCard: {
    marginBottom: spacing.section,
  },
  continueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  continueTag: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  continueTitle: {
    ...typography.h3,
    marginBottom: 4,
  },
  continueSub: {
    ...typography.caption,
    marginBottom: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: radius.pill,
  },
  continueAction: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: touchTarget.min,
    paddingHorizontal: 12,
    borderRadius: radius.button,
  },
  continueActionPressed: {
    backgroundColor: colors.accent.soft,
  },
  continueActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    ...typography.h2,
  },
  sectionSub: {
    ...typography.caption,
    marginTop: 2,
  },
  pillarList: {
    gap: spacing.md,
  },
  pillarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
    minHeight: 82,
  },
  pillarCardPressed: {
    backgroundColor: colors.bg.surface,
  },
  pillarIconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.button,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarTitle: {
    ...typography.h3,
  },
  pillarSub: {
    ...typography.caption,
    marginTop: 2,
  },
  statChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  statChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.status.successBg,
  },
  doneBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.status.success,
  },
});
