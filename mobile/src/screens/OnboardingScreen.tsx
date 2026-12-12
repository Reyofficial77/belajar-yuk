import React, { useState } from 'react';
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
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme/tokens';
import type { EducationLevel } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const LEVELS: EducationLevel[] = ['SD', 'SMP', 'SMA/SMK', 'Mahasiswa'];

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { saveProfile } = useUser();
  const [name, setName] = useState('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('SMP');
  const [age, setAge] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleStart = async () => {
    const trimmedName = name.trim();
    const parsedAge = parseInt(age, 10);

    if (!trimmedName) {
      setError('Mohon isi nama lengkap Anda.');
      return;
    }
    if (isNaN(parsedAge) || parsedAge < 5 || parsedAge > 100) {
      setError('Mohon masukkan umur yang valid (5–100 tahun).');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await saveProfile({
        id: `local_${Date.now()}`,
        email: null,
        name: trimmedName,
        education_level: educationLevel,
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
          <View style={styles.brandBadge}>
            <Ionicons name="book-outline" size={26} color={colors.accent.primary} />
          </View>

          <Text style={styles.title}>Selamat Datang di Belajar Yuk!</Text>
          <Text style={styles.subtitle}>
            Lengkapi profil singkat agar materi Bahasa, Mata Pelajaran, dan Sejarah
            langsung menyesuaikan jenjang belajar Anda — 100% bisa dipakai offline.
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Contoh: Raka Pratama"
              placeholderTextColor={colors.text.muted}
              style={styles.input}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Tingkat Pendidikan</Text>
            <View style={styles.chipRow}>
              {LEVELS.map((lvl) => {
                const active = lvl === educationLevel;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setEducationLevel(lvl)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Umur (Tahun)</Text>
            <TextInput
              value={age}
              onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))}
              placeholder="Contoh: 14"
              placeholderTextColor={colors.text.muted}
              keyboardType="number-pad"
              maxLength={3}
              style={styles.input}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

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
    marginBottom: 18,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  input: {
    height: 48,
    backgroundColor: colors.bg.canvas,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text.primary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
    borderWidth: 1.5,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.accent.primary,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.status.error,
    marginBottom: spacing.md,
  },
  actions: {
    marginTop: spacing.sm,
    gap: 12,
  },
});
