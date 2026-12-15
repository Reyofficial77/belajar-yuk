import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, iconSize, radius, spacing, touchTarget, typography } from '../theme/tokens';
import type { PracticeDifficulty, PracticeProblem } from '../types';
import { AnimatedProgressBar, FadeInView } from './FadeInView';

interface PracticeSectionProps {
  problems: PracticeProblem[];
  onAllSolved?: () => void;
}

const DIFFICULTY_META: Record<
  PracticeDifficulty,
  { label: string; bg: string; text: string }
> = {
  mudah: {
    label: 'Mudah',
    bg: colors.status.successBg,
    text: colors.status.success,
  },
  sedang: {
    label: 'Sedang',
    bg: colors.accent.soft,
    text: colors.accent.primary,
  },
  menantang: {
    label: 'Menantang',
    bg: colors.status.errorBg,
    text: colors.status.error,
  },
};

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/\s+/g, ' ');
}

function isAnswerMatch(userRaw: string, problem: PracticeProblem): boolean {
  const userNorm = normalizeAnswer(userRaw);
  if (!userNorm) return false;
  const candidates = [problem.answer, ...(problem.acceptable_answers || [])];
  for (const cand of candidates) {
    const candNorm = normalizeAnswer(cand);
    if (userNorm === candNorm) return true;
    // Cocokkan juga versi tanpa spasi bila user menulis "30cm" atau "12m"
    if (userNorm.replace(/\s+/g, '') === candNorm.replace(/\s+/g, '')) return true;
  }
  return false;
}

export const PracticeSection: React.FC<PracticeSectionProps> = ({
  problems,
  onAllSolved,
}) => {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});

  const solvedCount = useMemo(
    () => problems.filter((p) => checked[p.id] === 'correct').length,
    [checked, problems]
  );

  if (!problems || problems.length === 0) return null;

  const progressPct = Math.round((solvedCount / problems.length) * 100);

  const handleCheckProblem = (problem: PracticeProblem) => {
    const val = inputs[problem.id] ?? '';
    const ok =
      problem.input_type === 'choice'
        ? val === problem.answer
        : isAnswerMatch(val, problem);

    setChecked((prev) => {
      const next = { ...prev, [problem.id]: ok ? ('correct' as const) : ('wrong' as const) };
      const nextSolved = problems.filter((p) => next[p.id] === 'correct').length;
      if (nextSolved === problems.length && onAllSolved) {
        onAllSolved();
      }
      return next;
    });
    setOpenSteps((prev) => ({ ...prev, [problem.id]: true }));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.titleRow}>
            <View style={styles.iconBox}>
              <Ionicons name="calculator-outline" size={iconSize.md} color={colors.accent.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Latihan Soal & Pembahasan</Text>
              <Text style={styles.sectionSub}>
                {solvedCount} dari {problems.length} soal latihan terjawab benar
              </Text>
            </View>
          </View>
          <View style={styles.pctBadge}>
            <Text style={styles.pctBadgeText}>{progressPct}%</Text>
          </View>
        </View>
        <AnimatedProgressBar progress={progressPct} height={8} trackColor={colors.bg.canvas} />
      </View>

      <View style={styles.list}>
        {problems.map((problem, index) => {
          const diff = DIFFICULTY_META[problem.difficulty] || DIFFICULTY_META.sedang;
          const userVal = inputs[problem.id] ?? '';
          const status = checked[problem.id];
          const hintVisible = Boolean(openHints[problem.id]);
          const stepsVisible = Boolean(openSteps[problem.id]);

          return (
            <FadeInView key={problem.id} delay={index * 50} distance={12}>
              <View style={styles.problemCard}>
                <View style={styles.problemTopRow}>
                  <Text style={styles.problemNumber}>Soal {index + 1}</Text>
                  <View style={[styles.diffBadge, { backgroundColor: diff.bg }]}>
                    <Text style={[styles.diffText, { color: diff.text }]}>{diff.label}</Text>
                  </View>
                </View>

                <Text style={styles.questionText}>{problem.question}</Text>

                {problem.input_type === 'choice' && problem.options ? (
                  <View style={styles.choiceGroup}>
                    {problem.options.map((opt) => {
                      const active = userVal === opt;
                      return (
                        <Pressable
                          key={opt}
                          onPress={() => {
                            setInputs((prev) => ({ ...prev, [problem.id]: opt }));
                            if (status) {
                              setChecked((prev) => {
                                const next = { ...prev };
                                delete next[problem.id];
                                return next;
                              });
                            }
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={opt}
                          accessibilityState={{ selected: active }}
                          style={({ pressed }) => [
                            styles.choiceItem,
                            active && styles.choiceItemActive,
                            pressed && !active && styles.choiceItemPressed,
                          ]}
                        >
                          <View style={[styles.radioDot, active && styles.radioDotActive]} />
                          <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                            {opt}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    value={userVal}
                    onChangeText={(text) => {
                      setInputs((prev) => ({ ...prev, [problem.id]: text }));
                      if (status) {
                        setChecked((prev) => {
                          const next = { ...prev };
                          delete next[problem.id];
                          return next;
                        });
                      }
                    }}
                    placeholder="Tulis jawabanmu di sini..."
                    placeholderTextColor={colors.text.muted}
                    keyboardType="default"
                    autoCapitalize="none"
                    accessibilityLabel={`Jawaban soal ${index + 1}`}
                    style={[
                      styles.inputBox,
                      status === 'correct' && styles.inputCorrect,
                      status === 'wrong' && styles.inputWrong,
                    ]}
                  />
                )}

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => handleCheckProblem(problem)}
                    disabled={!userVal.trim()}
                    accessibilityRole="button"
                    accessibilityLabel={`Periksa jawaban soal ${index + 1}`}
                    style={({ pressed }) => [
                      styles.checkBtn,
                      !userVal.trim() && styles.checkBtnDisabled,
                      pressed && userVal.trim() ? styles.checkBtnPressed : undefined,
                    ]}
                  >
                    <Text
                      style={[
                        styles.checkBtnText,
                        !userVal.trim() && styles.checkBtnTextDisabled,
                      ]}
                    >
                      Periksa Jawaban
                    </Text>
                  </Pressable>

                  {problem.hint ? (
                    <Pressable
                      onPress={() =>
                        setOpenHints((prev) => ({ ...prev, [problem.id]: !prev[problem.id] }))
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Petunjuk soal ${index + 1}`}
                      style={({ pressed }) => [
                        styles.secondaryPill,
                        pressed && styles.secondaryPillPressed,
                      ]}
                    >
                      <Ionicons name="bulb-outline" size={16} color={colors.accent.primary} />
                      <Text style={styles.secondaryPillText}>
                        {hintVisible ? 'Tutup Petunjuk' : 'Petunjuk'}
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() =>
                      setOpenSteps((prev) => ({ ...prev, [problem.id]: !prev[problem.id] }))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Pembahasan soal ${index + 1}`}
                    style={({ pressed }) => [
                      styles.secondaryPill,
                      pressed && styles.secondaryPillPressed,
                    ]}
                  >
                    <Ionicons name="list-outline" size={16} color={colors.accent.primary} />
                    <Text style={styles.secondaryPillText}>
                      {stepsVisible ? 'Sembunyikan' : 'Pembahasan'}
                    </Text>
                  </Pressable>
                </View>

                {hintVisible && problem.hint ? (
                  <FadeInView distance={8} duration={200}>
                    <View style={styles.hintBox}>
                      <Ionicons name="bulb-outline" size={16} color={colors.accent.primary} />
                      <Text style={styles.hintText}>{problem.hint}</Text>
                    </View>
                  </FadeInView>
                ) : null}

                {status ? (
                  <FadeInView distance={8} duration={220}>
                    <View
                      accessibilityLiveRegion="polite"
                      style={[
                        styles.resultBanner,
                        status === 'correct' ? styles.resultSuccess : styles.resultError,
                      ]}
                    >
                      <Ionicons
                        name={status === 'correct' ? 'checkmark-circle' : 'close-circle'}
                        size={18}
                        color={status === 'correct' ? colors.status.success : colors.status.error}
                      />
                      <Text
                        style={[
                          styles.resultText,
                          {
                            color:
                              status === 'correct' ? colors.status.success : colors.status.error,
                          },
                        ]}
                      >
                        {status === 'correct'
                          ? `Benar! Jawaban yang tepat adalah ${problem.answer}.`
                          : `Belum tepat. Jawaban yang benar adalah ${problem.answer}.`}
                      </Text>
                    </View>
                  </FadeInView>
                ) : null}

                {stepsVisible && problem.steps.length > 0 ? (
                  <FadeInView distance={10} duration={220}>
                    <View style={styles.stepsBox}>
                      <Text style={styles.stepsTitle}>Langkah Penyelesaian:</Text>
                      {problem.steps.map((step, sIdx) => (
                        <View key={sIdx} style={styles.stepRow}>
                          <View style={styles.stepNumCircle}>
                            <Text style={styles.stepNumText}>{sIdx + 1}</Text>
                          </View>
                          <Text style={styles.stepText}>{step}</Text>
                        </View>
                      ))}
                    </View>
                  </FadeInView>
                ) : null}
              </View>
            </FadeInView>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    gap: 14,
  },
  headerCard: {
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.h3,
  },
  sectionSub: {
    ...typography.caption,
    marginTop: 2,
  },
  pctBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  pctBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  list: {
    gap: 12,
  },
  problemCard: {
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: 12,
  },
  problemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  problemNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  diffBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  diffText: {
    fontSize: 12,
    fontWeight: '600',
  },
  questionText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  inputBox: {
    minHeight: touchTarget.min,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.button,
    backgroundColor: colors.bg.surface,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text.primary,
  },
  inputCorrect: {
    borderColor: colors.status.success,
    backgroundColor: colors.status.successBg,
  },
  inputWrong: {
    borderColor: colors.status.error,
    backgroundColor: colors.status.errorBg,
  },
  choiceGroup: {
    gap: 8,
  },
  choiceItem: {
    minHeight: touchTarget.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
  },
  choiceItemPressed: {
    backgroundColor: colors.bg.surface,
  },
  choiceItemActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.soft,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
  },
  radioDotActive: {
    borderColor: colors.accent.primary,
    borderWidth: 5,
  },
  choiceText: {
    flex: 1,
    fontSize: 14,
    color: colors.text.primary,
  },
  choiceTextActive: {
    fontWeight: '600',
    color: colors.accent.primary,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checkBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    backgroundColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnPressed: {
    backgroundColor: colors.accent.pressed,
  },
  checkBtnDisabled: {
    backgroundColor: colors.border.default,
  },
  checkBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.inverse,
  },
  checkBtnTextDisabled: {
    color: colors.text.disabled,
  },
  secondaryPill: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryPillPressed: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  secondaryPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: radius.button,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.primary,
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radius.button,
  },
  resultSuccess: {
    backgroundColor: colors.status.successBg,
  },
  resultError: {
    backgroundColor: colors.status.errorBg,
  },
  resultText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  stepsBox: {
    padding: 12,
    borderRadius: radius.button,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 8,
  },
  stepsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.primary,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepNumCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: colors.text.secondary,
  },
});
