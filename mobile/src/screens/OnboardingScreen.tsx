import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { FormInput } from '../components/FormInput';
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import {
  colors,
  iconSize,
  layout,
  radius,
  spacing,
  typography,
} from '../theme/tokens';
import {
  EducationLevel,
  GRADE_OPTIONS_BY_LEVEL,
  getDefaultGradeForLevel,
} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const LEVELS: EducationLevel[] = ['SD', 'SMP', 'SMA/SMK', 'Mahasiswa'];

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { saveProfile } = useUser();
  const [name, setName] = useState('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('SMP');
  const [grade, setGrade] = useState<string>(getDefaultGradeForLevel('SMP'));
  const [age, setAge] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ageInputRef = useRef<TextInput>(null);
  const gradeOptions = GRADE_OPTIONS_BY_LEVEL[educationLevel];

  const handleSelectLevel = (lvl: EducationLevel) => {
    setEducationLevel(lvl);
    setGrade(getDefaultGradeForLevel(lvl));
  };

  const handleStart = async () => {
    const trimmedName = name.trim();
    const parsedAge = parseInt(age, 10);
    let valid = true;

    if (!trimmedName) {
      setNameError('Mohon isi nama lengkap Anda.');
      valid = false;
    } else {
      setNameError(null);
    }

    if (isNaN(parsedAge) || parsedAge < 5 || parsedAge > 100) {
      setAgeError('Mohon masukkan umur yang valid (5–100 tahun).');
      valid = false;
    } else {
      setAgeError(null);
    }

    if (!valid) return;

    setSaving(true);
    try {
      await saveProfile({
        id: `local_${Date.now()}`,
        email: null,
        name: trimmedName,
        education_level: educationLevel,
        grade,
        age: parsedAge,
        avatar_type: 'preset',
        avatar_uri: 'male_1',
        updated_at: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>
            <FadeInView delay={0} distance={12}>
              <View style={styles.brandBadge}>
                <Ionicons name="book-outline" size={26} color={colors.accent.primary} />
              </View>

              <Text style={styles.title}>Selamat Datang di Belajar Yuk!</Text>
              <Text style={styles.subtitle}>
                Lengkapi profil singkat agar materi Bahasa, Mata Pelajaran, dan Sejarah
                langsung menyesuaikan jenjang dan kelas Anda — 100% bisa dipakai offline.
              </Text>
            </FadeInView>

            <FadeInView delay={80} distance={14}>
              <FormInput
                label="Nama Lengkap"
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (nameError) setNameError(null);
                }}
                placeholder="Contoh: Raka Pratama"
                returnKeyType="next"
                onSubmitEditing={() => ageInputRef.current?.focus()}
                error={nameError}
                leftIcon="person-outline"
              />

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Tingkat Pendidikan</Text>
                <View style={styles.chipRow}>
                  {LEVELS.map((lvl) => {
                    const active = lvl === educationLevel;
                    return (
                      <Pressable
                        key={lvl}
                        onPress={() => handleSelectLevel(lvl)}
                        accessibilityRole="button"
                        accessibilityLabel={`Jenjang ${lvl}`}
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
                          {lvl}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <FadeInView triggerKey={educationLevel} distance={8} duration={200}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>
                    {educationLevel === 'Mahasiswa' ? 'Semester Saat Ini' : 'Kelas Saat Ini'}
                  </Text>
                  <View style={styles.chipRow}>
                    {gradeOptions.map((g) => {
                      const active = g === grade;
                      return (
                        <Pressable
                          key={g}
                          onPress={() => setGrade(g)}
                          accessibilityRole="button"
                          accessibilityLabel={`Pilih ${g}`}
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
                            {g}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </FadeInView>

              <FormInput
                ref={ageInputRef}
                label="Umur (Tahun)"
                value={age}
                onChangeText={(t) => {
                  setAge(t.replace(/[^0-9]/g, ''));
                  if (ageError) setAgeError(null);
                }}
                placeholder="Contoh: 14"
                keyboardType="number-pad"
                maxLength={3}
                error={ageError}
                leftIcon="calendar-outline"
              />
            </FadeInView>

            {nameError || ageError ? (
              <FadeInView distance={8} duration={180}>
                <View accessibilityRole="alert" style={styles.alertBanner}>
                  <Ionicons name="alert-circle" size={iconSize.sm} color={colors.status.error} />
                  <Text style={styles.alertText}>
                    Periksa kembali kolom yang ditandai sebelum melanjutkan.
                  </Text>
                </View>
              </FadeInView>
            ) : null}

            <FadeInView delay={150} distance={14}>
              <View style={styles.actions}>
                <Button
                  title="Mulai Belajar"
                  onPress={handleStart}
                  loading={saving}
                />

                <Button
                  title="Sudah punya akun? Masuk / Daftar"
                  variant="secondary"
                  onPress={() => navigation.navigate('Auth', { mode: 'login' })}
                />
              </View>
            </FadeInView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingTop: 28,
    paddingBottom: 36,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  brandBadge: {
    width: 52,
    height: 52,
    borderRadius: radius.card,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    marginBottom: spacing.section,
  },
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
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
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.accent.primary,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.button,
    backgroundColor: colors.status.errorBg,
    marginBottom: spacing.md,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: colors.status.error,
  },
  actions: {
    marginTop: spacing.sm,
    gap: 12,
  },
});
