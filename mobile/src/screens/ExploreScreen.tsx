import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FadeInView } from '../components/FadeInView';
import { useAudioPlayer } from '../context/AudioContext';
import { searchTopicsLocal } from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import {
  colors,
  iconSize,
  layout,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type { EducationLevel, PillarType, Topic } from '../types';

const PILLAR_FILTERS: Array<{ id: PillarType | 'all'; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'bahasa', label: 'Bahasa' },
  { id: 'mapel', label: 'Mata Pelajaran' },
  { id: 'sejarah', label: 'Sejarah' },
];

const LEVEL_FILTERS: Array<{ id: EducationLevel | 'all'; label: string }> = [
  { id: 'all', label: 'Semua Jenjang' },
  { id: 'SD', label: 'SD' },
  { id: 'SMP', label: 'SMP' },
  { id: 'SMA/SMK', label: 'SMA/SMK' },
  { id: 'Mahasiswa', label: 'Mahasiswa' },
];

type SearchResultItem = Topic & { subject_title: string; pillar: PillarType };

export const ExploreScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { currentTopic } = useAudioPlayer();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [pillar, setPillar] = useState<PillarType | 'all'>('all');
  const [level, setLevel] = useState<EducationLevel | 'all'>('all');
  const [results, setResults] = useState<SearchResultItem[]>([]);

  const runSearch = useCallback(
    async (q: string, p: PillarType | 'all', lvl: EducationLevel | 'all') => {
      const rows = await searchTopicsLocal(q, p, lvl);
      setResults(rows);
    },
    []
  );

  useEffect(() => {
    runSearch(query, pillar, level).catch(() => undefined);
  }, [query, pillar, level, runSearch]);

  const keyExtractor = useCallback((item: SearchResultItem) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: { item: SearchResultItem; index: number }) => {
      const hasPractice = Boolean(item.practice_problems && item.practice_problems.length > 0);
      const activityLabel = hasPractice
        ? `Latihan (${item.practice_problems?.length})`
        : item.has_quiz
        ? 'Kuis'
        : 'Bacaan';
      return (
        <FadeInView delay={index < 8 ? index * 35 : 0} distance={10} duration={220}>
          <Pressable
            onPress={() => navigation.navigate('LearnDetail', { topicId: item.id })}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${item.subject_title}`}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={styles.cardTop}>
              <View style={styles.badge}>
                <Text numberOfLines={1} style={styles.badgeText}>
                  {item.subject_title}
                </Text>
              </View>
              <Text numberOfLines={1} style={styles.meta}>
                {item.read_minutes} mnt baca • {activityLabel}
              </Text>
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text numberOfLines={2} style={styles.cardSummary}>
              {item.summary}
            </Text>
            <Text style={styles.cardLevels}>
              {item.grade_label || item.education_levels.join(' • ')} • {item.sections.length} bagian
            </Text>
          </Pressable>
        </FadeInView>
      );
    },
    [navigation]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.headerBlock}>
        <View style={styles.inner}>
          <Text style={styles.title}>Eksplorasi Materi</Text>
          <Text style={styles.subtitle}>
            Pencarian instan SQLite lokal • {results.length} materi ditemukan
          </Text>

          <View style={[styles.searchBox, searchFocused && styles.searchBoxFocused]}>
            <Ionicons
              name="search-outline"
              size={iconSize.md}
              color={searchFocused ? colors.accent.primary : colors.text.muted}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Cari topik, bab, atau kata kunci..."
              placeholderTextColor={colors.text.muted}
              accessibilityLabel="Cari materi belajar"
              returnKeyType="search"
              style={styles.searchInput}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => setQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Hapus pencarian"
                hitSlop={10}
                style={({ pressed }) => [styles.clearBtn, pressed && styles.clearBtnPressed]}
              >
                <Ionicons name="close-circle" size={18} color={colors.text.muted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.filterRow}>
            {PILLAR_FILTERS.map((f) => {
              const active = f.id === pillar;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setPillar(f.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter pilar ${f.label}`}
                  accessibilityState={{ selected: active }}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  style={({ pressed }) => [
                    styles.chip,
                    active && styles.chipActive,
                    pressed && !active && styles.chipPressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.levelRow}
          >
            {LEVEL_FILTERS.map((f) => {
              const active = f.id === level;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setLevel(f.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter jenjang ${f.label}`}
                  accessibilityState={{ selected: active }}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  style={({ pressed }) => [
                    styles.levelChip,
                    active && styles.levelChipActive,
                    pressed && !active && styles.chipPressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.levelText, active && styles.levelTextActive]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: currentTopic ? 96 : 24 },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={32} color={colors.text.muted} />
            <Text style={styles.emptyTitle}>Materi tidak ditemukan</Text>
            <Text style={styles.emptySub}>
              Coba kata kunci lain atau ubah filter kategori dan jenjang.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
  },
  headerBlock: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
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
    marginBottom: 14,
  },
  searchBox: {
    minHeight: touchTarget.min,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchBoxFocused: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.canvas,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    color: colors.text.primary,
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnPressed: {
    backgroundColor: colors.bg.surface,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipPressed: {
    backgroundColor: colors.accent.soft,
  },
  chipActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.accent.primary,
  },
  levelRow: {
    gap: 8,
    paddingRight: 8,
  },
  levelChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelChipActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.muted,
  },
  levelTextActive: {
    color: colors.accent.primary,
  },
  listContent: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  cardPressed: {
    backgroundColor: colors.bg.surface,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  badge: {
    flexShrink: 1,
    backgroundColor: colors.accent.soft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  meta: {
    ...typography.caption,
    flexShrink: 0,
  },
  cardTitle: {
    ...typography.h3,
    marginBottom: 4,
  },
  cardSummary: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  cardLevels: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.muted,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    ...typography.h3,
    marginTop: 8,
  },
  emptySub: {
    ...typography.caption,
    textAlign: 'center',
  },
});
