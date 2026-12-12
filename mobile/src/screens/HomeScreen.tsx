import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { useAudioPlayer } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import { getLastReadTopic } from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme/tokens';
import type { PillarType, Subject, Topic, UserProgress } from '../types';

const PILLARS: Array<{
  id: PillarType;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    id: 'bahasa',
    title: 'Bahasa',
    subtitle: 'Kosakata, tata bahasa & pelafalan',
    icon: 'language-outline',
  },
  {
    id: 'mapel',
    title: 'Mata Pelajaran',
    subtitle: 'Kurikulum Merdeka 2025–2026 & Koding KA',
    icon: 'book-outline',
  },
  {
    id: 'sejarah',
    title: 'Sejarah',
    subtitle: 'Indonesia & Dunia kronologis',
    icon: 'library-outline',
  },
];

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { profile } = useUser();
  const { currentTopic } = useAudioPlayer();
  const [lastRead, setLastRead] = useState<{
    topic: Topic;
    subject: Subject;
    progress: UserProgress;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      getLastReadTopic().then(setLastRead).catch(() => undefined);
    }, [])
  );

  const progressPct = lastRead
    ? lastRead.progress.is_completed
      ? 100
      : lastRead.progress.quiz_best_score > 0
      ? lastRead.progress.quiz_best_score
      : lastRead.progress.last_read_at
      ? 60
      : 20
    : 0;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        {/* Header Sapaan & Badge Offline Siap */}
        <View style={styles.topRow}>
          <Pressable
            onPress={() => navigation.navigate('EditProfile')}
            style={styles.userGreeting}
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
              <Text style={styles.greetingSub}>
                Jenjang {profile?.education_level || 'SMP'} • Mau belajar apa hari ini?
              </Text>
            </View>
          </Pressable>

          <View style={styles.offlineBadge}>
            <Ionicons name="cloud-done-outline" size={14} color={colors.accent.primary} />
            <Text style={styles.offlineText}>Offline Siap</Text>
          </View>
        </View>

        {/* Kartu Lanjutkan Belajar */}
        {lastRead ? (
          <Card style={styles.continueCard}>
            <View style={styles.continueHeader}>
              <Ionicons name="book-outline" size={16} color={colors.accent.primary} />
              <Text style={styles.continueTag}>Lanjutkan Belajar</Text>
            </View>

            <Text style={styles.continueTitle}>{lastRead.subject.title}</Text>
            <Text style={styles.continueSub}>
              {lastRead.topic.title} • {progressPct}%
            </Text>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
            </View>

            <Pressable
              onPress={() =>
                navigation.navigate('LearnDetail', { topicId: lastRead.topic.id })
              }
              style={styles.continueAction}
            >
              <Text style={styles.continueActionText}>Mulai Belajar</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.accent.primary} />
            </Pressable>
          </Card>
        ) : null}

        {/* 3 Pilar Belajar */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Pilar Belajar</Text>
          <Text style={styles.sectionSub}>Kurikulum & materi utama berbasis fakta</Text>
        </View>

        <View style={styles.pillarList}>
          {PILLARS.map((pillar) => (
            <Pressable
              key={pillar.id}
              onPress={() =>
                navigation.navigate('SubjectDetail', {
                  pillar: pillar.id,
                  title: pillar.title,
                })
              }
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: spacing.section,
  },
  userGreeting: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greetingTitle: {
    ...typography.h2,
  },
  greetingSub: {
    ...typography.caption,
    marginTop: 2,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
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
    marginBottom: 14,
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
    minHeight: 36,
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
    minHeight: 76,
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
});
