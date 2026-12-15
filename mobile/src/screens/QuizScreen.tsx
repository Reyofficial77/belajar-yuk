import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { AnimatedProgressBar, FadeInView } from '../components/FadeInView';
import {
  getQuizItemsByTopic,
  getTopicById,
  upsertTopicProgress,
} from '../db/database';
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
import type { MatchingPair, QuizItem, Topic } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Quiz'>;

const MAX_HEARTS = 4;

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export const QuizScreen: React.FC<Props> = ({ navigation, route }) => {
  const { topicId } = route.params;

  const [topic, setTopic] = useState<Topic | null>(null);
  const [allQuestions, setAllQuestions] = useState<QuizItem[]>([]);
  const [questions, setQuestions] = useState<QuizItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  // State jawaban per tipe soal
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});

  // State umpan balik instan
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    explanation: string;
  } | null>(null);

  const clipSoundRef = useRef<Audio.Sound | null>(null);

  const cleanupAudio = async () => {
    Speech.stop();
    if (clipSoundRef.current) {
      try {
        await clipSoundRef.current.stopAsync();
        await clipSoundRef.current.unloadAsync();
      } catch {
        // abaikan error cleanup
      }
      clipSoundRef.current = null;
    }
  };

  useEffect(() => {
    async function load() {
      const [t, q] = await Promise.all([
        getTopicById(topicId),
        getQuizItemsByTopic(topicId),
      ]);
      setTopic(t);
      setAllQuestions(q);
      setQuestions(q);
    }
    load().catch(() => undefined);
    return () => {
      cleanupAudio().catch(() => undefined);
    };
  }, [topicId]);

  const currentQuestion = questions[currentIndex] || null;

  const shuffledRightOptions = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'matching') return [];
    const pairs = currentQuestion.options as MatchingPair[];
    return fisherYatesShuffle(pairs.map((p) => p.right));
  }, [currentQuestion]);

  const resetQuestionState = () => {
    setSelectedWords([]);
    setSelectedChoice(null);
    setSelectedLeft(null);
    setMatchedPairs({});
    setFeedback(null);
  };

  const canCheck = useMemo(() => {
    if (!currentQuestion) return false;
    if (currentQuestion.type === 'word_bank') return selectedWords.length > 0;
    if (currentQuestion.type === 'fill_blank' || currentQuestion.type === 'audio_guess') {
      return selectedChoice !== null;
    }
    if (currentQuestion.type === 'matching') {
      const pairs = currentQuestion.options as MatchingPair[];
      return Object.keys(matchedPairs).length === pairs.length;
    }
    return false;
  }, [currentQuestion, matchedPairs, selectedChoice, selectedWords.length]);

  const handlePlayClip = async () => {
    if (!currentQuestion) return;
    await cleanupAudio();

    if (currentQuestion.audio_clip_url) {
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: currentQuestion.audio_clip_url },
          { shouldPlay: true }
        );
        clipSoundRef.current = sound;
        return;
      } catch {
        // Fallback ke teks audio jika URL tidak dapat diputar
      }
    }

    if (currentQuestion.audio_clip_text) {
      const lang = currentQuestion.audio_lang || topic?.audio_lang || 'id-ID';
      Speech.speak(currentQuestion.audio_clip_text, {
        language: lang,
        rate: 0.95,
      });
    }
  };

  const handleCheck = () => {
    if (!currentQuestion || feedback) return;

    let isCorrect = false;
    if (currentQuestion.type === 'word_bank') {
      const opts = currentQuestion.options as string[];
      const userSentence = selectedWords.map((idx) => opts[idx]);
      const expected = currentQuestion.correct_answer as string[];
      isCorrect =
        userSentence.length === expected.length &&
        userSentence.every((w, i) => w === expected[i]);
    } else if (
      currentQuestion.type === 'fill_blank' ||
      currentQuestion.type === 'audio_guess'
    ) {
      isCorrect = selectedChoice === currentQuestion.correct_answer;
    } else if (currentQuestion.type === 'matching') {
      const expectedMap = currentQuestion.correct_answer as Record<string, string>;
      isCorrect = Object.entries(expectedMap).every(
        ([k, v]) => matchedPairs[k] === v
      );
    }

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    } else {
      setHearts((h) => Math.max(0, h - 1));
      setWrongIds((prev) =>
        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
      );
    }

    setFeedback({
      isCorrect,
      explanation: currentQuestion.fact_explanation,
    });
  };

  const handleNext = async () => {
    await cleanupAudio();
    const nextIndex = currentIndex + 1;
    if (nextIndex >= questions.length || hearts === 0) {
      const score =
        questions.length > 0
          ? Math.round((correctCount / questions.length) * 100)
          : 0;
      await upsertTopicProgress(topicId, {
        quiz_best_score: score,
        is_completed: score >= 70,
        last_read_at: new Date().toISOString(),
      });
      setFinished(true);
      return;
    }
    setCurrentIndex(nextIndex);
    resetQuestionState();
  };

  const handleRetryWrong = () => {
    const subset = questions.filter((q) => wrongIds.includes(q.id));
    if (subset.length === 0) {
      handleRestartAll();
      return;
    }
    setQuestions(subset);
    setCurrentIndex(0);
    setCorrectCount(0);
    setWrongIds([]);
    setHearts(MAX_HEARTS);
    setFinished(false);
    resetQuestionState();
  };

  const handleRestartAll = () => {
    setQuestions(allQuestions);
    setCurrentIndex(0);
    setCorrectCount(0);
    setWrongIds([]);
    setHearts(MAX_HEARTS);
    setFinished(false);
    resetQuestionState();
  };

  if (questions.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Kuis belum tersedia untuk topik ini.</Text>
          <Button title="Kembali ke Materi" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.summaryWrap}>
          <FadeInView distance={16} duration={280} style={styles.summaryInner}>
            <View style={styles.summaryIcon}>
              <Ionicons
                name={accuracy >= 70 ? 'trophy-outline' : 'refresh-outline'}
                size={36}
                color={colors.accent.primary}
              />
            </View>
            <Text style={styles.summaryTitle}>Sesi Kuis Selesai!</Text>
            <Text style={styles.summarySub}>{topic?.title}</Text>

            <Card style={styles.summaryCard}>
              <View style={styles.statRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{accuracy}%</Text>
                  <Text style={styles.statLabel}>Akurasi</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>
                    {correctCount}/{questions.length}
                  </Text>
                  <Text style={styles.statLabel}>Jawaban Benar</Text>
                </View>
              </View>
            </Card>

            <View style={styles.summaryActions}>
              {wrongIds.length > 0 ? (
                <Button
                  title={`Ulangi ${wrongIds.length} Soal yang Salah`}
                  variant="secondary"
                  onPress={handleRetryWrong}
                />
              ) : null}
              <Button
                title="Ulangi Seluruh Kuis"
                variant="secondary"
                onPress={handleRestartAll}
              />
              <Button
                title="Selesai & Kembali"
                onPress={() => navigation.goBack()}
              />
            </View>
          </FadeInView>
        </View>
      </SafeAreaView>
    );
  }

  const progressRatio = (currentIndex + (feedback ? 1 : 0)) / questions.length;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Bar Kuis */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Tutup kuis"
          hitSlop={touchTarget.hitSlop}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
        >
          <Ionicons name="close" size={iconSize.lg} color={colors.text.primary} />
        </Pressable>

        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round(progressRatio * 100),
          }}
          style={{ flex: 1 }}
        >
          <AnimatedProgressBar
            progress={Math.round(progressRatio * 100)}
            height={10}
            trackColor={colors.border.default}
          />
        </View>

        <View accessibilityLabel={`Sisa ${hearts} kesempatan`} style={styles.heartsRow}>
          <Ionicons name="heart" size={iconSize.md} color={colors.accent.primary} />
          <Text style={styles.heartsText}>{hearts}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <FadeInView triggerKey={currentQuestion.id} distance={12} duration={240}>
          <View style={styles.inner}>
            <View style={styles.badgeRow}>
              <View style={styles.typeBadge}>
                <Text numberOfLines={1} style={styles.typeBadgeText}>
                  {currentQuestion.type === 'word_bank'
                    ? 'Susun Kata'
                    : currentQuestion.type === 'fill_blank'
                    ? 'Lengkapi Kalimat'
                    : currentQuestion.type === 'matching'
                    ? 'Pasangkan Kartu'
                    : 'Tebak Audio'}
                </Text>
              </View>
              <Text style={styles.questionCounter}>
                Soal {currentIndex + 1} / {questions.length}
              </Text>
            </View>

            <Text style={styles.prompt}>{currentQuestion.prompt}</Text>

          {/* Tombol Putar Audio */}
          {currentQuestion.audio_clip_text || currentQuestion.audio_clip_url ? (
            <Pressable
              onPress={handlePlayClip}
              accessibilityRole="button"
              accessibilityLabel="Putar audio soal"
              style={({ pressed }) => [styles.audioCard, pressed && styles.audioCardPressed]}
            >
              <View style={styles.audioIconCircle}>
                <Ionicons name="volume-high" size={iconSize.md} color={colors.accent.primary} />
              </View>
              <Text style={styles.audioCardText}>Ketuk untuk mendengarkan audio soal</Text>
            </Pressable>
          ) : null}

          {/* 1. WORD BANK */}
          {currentQuestion.type === 'word_bank' ? (
            <View>
              <View style={styles.answerZone}>
                {selectedWords.length === 0 ? (
                  <Text style={styles.answerPlaceholder}>
                    Ketuk kata di bawah untuk menyusun jawaban...
                  </Text>
                ) : (
                  <View style={styles.chipWrap}>
                    {selectedWords.map((wordIdx, pos) => {
                      const word = (currentQuestion.options as string[])[wordIdx];
                      return (
                        <Pressable
                          key={`${wordIdx}-${pos}`}
                          disabled={!!feedback}
                          onPress={() => {
                            if (feedback) return;
                            setSelectedWords((prev) =>
                              prev.filter((_, i) => i !== pos)
                            );
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`Hapus kata ${word} dari jawaban`}
                          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                          style={({ pressed }) => [
                            styles.wordChipSelected,
                            pressed && !feedback && styles.chipPressed,
                          ]}
                        >
                          <Text style={styles.wordChipSelectedText}>{word}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View style={styles.chipWrap}>
                {(currentQuestion.options as string[]).map((word, idx) => {
                  const used = selectedWords.includes(idx);
                  return (
                    <Pressable
                      key={`${word}-${idx}`}
                      disabled={used || !!feedback}
                      onPress={() => setSelectedWords((prev) => [...prev, idx])}
                      accessibilityRole="button"
                      accessibilityLabel={`Pilih kata ${word}`}
                      accessibilityState={{ disabled: used || !!feedback, selected: used }}
                      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                      style={({ pressed }) => [
                        styles.wordChip,
                        used && styles.wordChipUsed,
                        pressed && !used && !feedback && styles.chipPressed,
                      ]}
                    >
                      <Text style={[styles.wordChipText, used && styles.wordChipTextHidden]}>
                        {word}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* 2. FILL BLANK & AUDIO GUESS */}
          {currentQuestion.type === 'fill_blank' ||
          currentQuestion.type === 'audio_guess' ? (
            <View style={styles.choiceList}>
              {(currentQuestion.options as string[]).map((opt) => {
                const active = selectedChoice === opt;
                return (
                  <Pressable
                    key={opt}
                    disabled={!!feedback}
                    onPress={() => setSelectedChoice(opt)}
                    accessibilityRole="button"
                    accessibilityLabel={opt}
                    accessibilityState={{ selected: active, disabled: !!feedback }}
                    style={({ pressed }) => [
                      styles.choiceCard,
                      active && styles.choiceCardActive,
                      pressed && !active && !feedback && styles.cardPressed,
                    ]}
                  >
                    <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* 3. MATCHING PAIRS */}
          {currentQuestion.type === 'matching' ? (
            <View style={styles.matchingGrid}>
              <View style={styles.matchingCol}>
                {(currentQuestion.options as MatchingPair[]).map((pair) => {
                  const isSelected = selectedLeft === pair.left;
                  const pairedRight = matchedPairs[pair.left];
                  return (
                    <Pressable
                      key={pair.left}
                      disabled={!!feedback}
                      onPress={() => {
                        if (pairedRight && !isSelected) {
                          setMatchedPairs((prev) => {
                            const next = { ...prev };
                            delete next[pair.left];
                            return next;
                          });
                        }
                        setSelectedLeft(pair.left);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={
                        pairedRight
                          ? `${pair.left} dipasangkan dengan ${pairedRight}`
                          : `Pilih ${pair.left}`
                      }
                      accessibilityState={{ selected: isSelected, disabled: !!feedback }}
                      style={({ pressed }) => [
                        styles.matchCard,
                        isSelected && styles.matchCardActive,
                        pairedRight ? styles.matchCardPaired : undefined,
                        pressed && !feedback && styles.cardPressed,
                      ]}
                    >
                      <View style={styles.matchHeadRow}>
                        <Text style={[styles.matchText, { flex: 1 }]}>{pair.left}</Text>
                        {pairedRight ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={iconSize.sm}
                            color={colors.accent.primary}
                          />
                        ) : null}
                      </View>
                      {pairedRight ? (
                        <Text style={styles.matchSub}>→ {pairedRight} (ketuk untuk ubah)</Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.matchingCol}>
                {shuffledRightOptions.map((rightVal) => {
                  const alreadyUsed = Object.values(matchedPairs).includes(rightVal);
                  return (
                    <Pressable
                      key={rightVal}
                      disabled={!!feedback || !selectedLeft}
                      onPress={() => {
                        if (!selectedLeft) return;
                        setMatchedPairs((prev) => {
                          const next = { ...prev };
                          for (const [k, v] of Object.entries(next)) {
                            if (v === rightVal) delete next[k];
                          }
                          next[selectedLeft] = rightVal;
                          return next;
                        });
                        setSelectedLeft(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Pasangan ${rightVal}`}
                      accessibilityState={{
                        selected: alreadyUsed,
                        disabled: !!feedback || !selectedLeft,
                      }}
                      style={({ pressed }) => [
                        styles.matchCard,
                        alreadyUsed && styles.matchCardPaired,
                        pressed && !feedback && selectedLeft && styles.cardPressed,
                      ]}
                    >
                      <View style={styles.matchHeadRow}>
                        <Text style={[styles.matchText, { flex: 1 }]}>{rightVal}</Text>
                        {alreadyUsed ? (
                          <Ionicons
                            name="link-outline"
                            size={iconSize.sm}
                            color={colors.accent.primary}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
          </View>
        </FadeInView>
      </ScrollView>

      {/* Footer: Tombol Periksa ATAU Panel Umpan Balik Instan */}
      {feedback ? (
        <FadeInView distance={18} duration={220}>
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.feedbackPanel,
              feedback.isCorrect ? styles.feedbackSuccess : styles.feedbackError,
            ]}
          >
            <View style={styles.inner}>
              <View style={styles.feedbackHead}>
                <Ionicons
                  name={feedback.isCorrect ? 'checkmark-circle' : 'close-circle'}
                  size={22}
                  color={feedback.isCorrect ? colors.status.success : colors.status.error}
                />
                <Text
                  style={[
                    styles.feedbackTitle,
                    {
                      color: feedback.isCorrect
                        ? colors.status.success
                        : colors.status.error,
                    },
                  ]}
                >
                  {feedback.isCorrect ? 'Jawaban Tepat!' : 'Belum Tepat'}
                </Text>
              </View>
              <Text style={styles.feedbackText}>{feedback.explanation}</Text>
              <Button
                title={
                  currentIndex + 1 >= questions.length || hearts === 0
                    ? 'Lihat Ringkasan'
                    : 'Lanjut'
                }
                onPress={handleNext}
              />
            </View>
          </View>
        </FadeInView>
      ) : (
        <View style={styles.footerBar}>
          <View style={styles.inner}>
            <Button title="Periksa" onPress={handleCheck} disabled={!canCheck} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg.canvas,
  },
  topBar: {
    height: 56,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnPressed: {
    backgroundColor: colors.bg.surface,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.border.default,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: radius.pill,
  },
  heartsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
  heartsText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  body: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.md,
    paddingBottom: 24,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  typeBadge: {
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  questionCounter: {
    ...typography.caption,
    fontWeight: '600',
  },
  prompt: {
    ...typography.h2,
    marginBottom: 18,
  },
  audioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touchTarget.min,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    marginBottom: 18,
  },
  audioCardPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  audioIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioCardText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  answerZone: {
    minHeight: 88,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border.default,
    paddingVertical: 14,
    marginBottom: 20,
    justifyContent: 'center',
  },
  answerPlaceholder: {
    ...typography.caption,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  wordChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordChipUsed: {
    backgroundColor: colors.bg.surface,
    borderColor: colors.border.default,
    borderStyle: 'dashed',
  },
  chipPressed: {
    backgroundColor: colors.accent.soft,
  },
  wordChipText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.text.primary,
  },
  wordChipTextHidden: {
    opacity: 0,
  },
  wordChipSelected: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordChipSelectedText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  choiceList: {
    gap: 12,
  },
  choiceCard: {
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    justifyContent: 'center',
  },
  choiceCardActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.soft,
  },
  cardPressed: {
    backgroundColor: colors.bg.surface,
  },
  choiceText: {
    fontSize: 15,
    color: colors.text.primary,
  },
  choiceTextActive: {
    fontWeight: '600',
    color: colors.accent.primary,
  },
  matchingGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  matchingCol: {
    flex: 1,
    gap: 10,
  },
  matchCard: {
    minHeight: 58,
    padding: 12,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    justifyContent: 'center',
  },
  matchCardActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.soft,
  },
  matchCardPaired: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.surface,
  },
  matchHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  matchText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  matchSub: {
    fontSize: 12,
    color: colors.accent.primary,
    marginTop: 4,
  },
  footerBar: {
    padding: spacing.screenHorizontal,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
  },
  feedbackPanel: {
    padding: spacing.screenHorizontal,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
  },
  feedbackSuccess: {
    backgroundColor: colors.status.successBg,
  },
  feedbackError: {
    backgroundColor: colors.status.errorBg,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  feedbackText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.primary,
    marginBottom: 12,
  },
  emptyWrap: {
    flex: 1,
    padding: spacing.screenHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  emptyTitle: {
    ...typography.h3,
    textAlign: 'center',
  },
  summaryWrap: {
    flex: 1,
    padding: spacing.screenHorizontal,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    ...typography.h1,
    marginBottom: 4,
  },
  summarySub: {
    ...typography.caption,
    marginBottom: 24,
    textAlign: 'center',
  },
  summaryCard: {
    width: '100%',
    marginBottom: 24,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  statLabel: {
    ...typography.caption,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border.default,
  },
  summaryActions: {
    width: '100%',
    gap: 12,
  },
});
