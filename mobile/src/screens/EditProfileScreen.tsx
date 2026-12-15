import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, PRESET_AVATARS } from '../components/Avatar';
import { Button } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { FormInput } from '../components/FormInput';
import { Header } from '../components/Header';
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import { persistGalleryAvatar } from '../services/storage';
import { colors, iconSize, layout, radius, spacing, touchTarget, typography } from '../theme/tokens';
import {
  EducationLevel,
  GRADE_OPTIONS_BY_LEVEL,
  getDefaultGradeForLevel,
} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const LEVELS: EducationLevel[] = ['SD', 'SMP', 'SMA/SMK', 'Mahasiswa'];

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { profile, saveProfile } = useUser();

  const initialLevel = profile?.education_level ?? 'SMP';
  const [name, setName] = useState(profile?.name ?? '');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(initialLevel);
  const [grade, setGrade] = useState<string>(
    profile?.grade && GRADE_OPTIONS_BY_LEVEL[initialLevel].includes(profile.grade)
      ? profile.grade
      : getDefaultGradeForLevel(initialLevel)
  );
  const [age, setAge] = useState(String(profile?.age ?? 14));
  const [avatarType, setAvatarType] = useState<'preset' | 'gallery'>(
    profile?.avatar_type ?? 'preset'
  );
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_uri ?? 'male_1');
  const [nameError, setNameError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const gradeOptions = GRADE_OPTIONS_BY_LEVEL[educationLevel];

  const handleSelectLevel = (lvl: EducationLevel) => {
    setEducationLevel(lvl);
    setGrade(getDefaultGradeForLevel(lvl));
  };

  const handlePickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Izin Galeri Diperlukan',
        'Aktifkan izin akses foto agar Anda dapat memilih foto profil dari galeri.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      const storedUri = await persistGalleryAvatar(result.assets[0].uri);
      setAvatarType('gallery');
      setAvatarUri(storedUri);
    }
  };

  const handleSave = async () => {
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
      setAgeError('Masukkan umur antara 5 hingga 100 tahun.');
      valid = false;
    } else {
      setAgeError(null);
    }

    if (!valid) return;

    setSaving(true);
    try {
      await saveProfile({
        id: profile?.id || `local_${Date.now()}`,
        email: profile?.email ?? null,
        name: trimmedName,
        education_level: educationLevel,
        grade,
        age: parsedAge,
        avatar_type: avatarType,
        avatar_uri: avatarUri,
        updated_at: new Date().toISOString(),
      });
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Header title="Edit Profil" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          {/* Pratinjau Avatar 96x96dp */}
          <View style={styles.previewWrap}>
            <Avatar type={avatarType} uri={avatarUri} size={96} />

            <Pressable
              onPress={handlePickFromGallery}
              accessibilityRole="button"
              accessibilityLabel="Pilih foto profil dari galeri"
              hitSlop={touchTarget.hitSlop}
              style={({ pressed }) => [
                styles.galleryBtn,
                pressed && styles.galleryBtnPressed,
              ]}
            >
              <Ionicons name="image-outline" size={iconSize.sm} color={colors.accent.primary} />
              <Text style={styles.galleryBtnText}>Pilih dari Galeri</Text>
            </Pressable>
          </View>

          {/* Grid 3x2 untuk 6 Avatar Bawaan */}
          <Text style={styles.sectionLabel}>Pilih Avatar</Text>
          <View style={styles.avatarGrid}>
            {PRESET_AVATARS.map((item) => {
              const isSelected = avatarType === 'preset' && avatarUri === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setAvatarType('preset');
                    setAvatarUri(item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.avatarCell,
                    pressed && styles.avatarCellPressed,
                  ]}
                >
                  <View style={styles.avatarBox}>
                    <Avatar
                      type="preset"
                      uri={item.id}
                      size={76}
                      selected={isSelected}
                    />
                    {isSelected ? (
                      <View style={styles.checkBadge}>
                        <Ionicons name="checkmark" size={13} color={colors.text.inverse} />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <FormInput
            label="Nama Lengkap"
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (nameError) setNameError(null);
            }}
            placeholder="Nama lengkap"
            error={nameError}
            leftIcon="person-outline"
          />

          <View style={styles.field}>
            <Text style={styles.label}>Tingkat Pendidikan</Text>
            <View style={styles.levelRow}>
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
                      styles.levelPill,
                      active && styles.levelPillActive,
                      pressed && !active && styles.levelPillPressed,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.levelPillText, active && styles.levelPillTextActive]}
                    >
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FadeInView triggerKey={educationLevel} distance={8} duration={200}>
            <View style={styles.field}>
              <Text style={styles.label}>
                {educationLevel === 'Mahasiswa' ? 'Semester Saat Ini' : 'Kelas Saat Ini'}
              </Text>
              <View style={styles.levelRow}>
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
                        styles.levelPill,
                        active && styles.levelPillActive,
                        pressed && !active && styles.levelPillPressed,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[styles.levelPillText, active && styles.levelPillTextActive]}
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
            label="Umur (Tahun)"
            value={age}
            onChangeText={(t) => {
              setAge(t.replace(/[^0-9]/g, ''));
              if (ageError) setAgeError(null);
            }}
            keyboardType="number-pad"
            maxLength={3}
            error={ageError}
            leftIcon="calendar-outline"
          />

          <Button
            title="Simpan Perubahan"
            onPress={handleSave}
            loading={saving}
            style={{ marginTop: 8 }}
          />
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
    paddingTop: 20,
    paddingBottom: 36,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  previewWrap: {
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.canvas,
  },
  galleryBtnPressed: {
    backgroundColor: colors.accent.soft,
  },
  galleryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  sectionLabel: {
    ...typography.h3,
    marginBottom: 14,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 22,
  },
  avatarCell: {
    width: '33.33%',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: radius.card,
    marginBottom: 10,
  },
  avatarCellPressed: {
    backgroundColor: colors.bg.surface,
  },
  avatarBox: {
    position: 'relative',
  },
  checkBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.primary,
    borderWidth: 2,
    borderColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  levelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelPill: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPillPressed: {
    backgroundColor: colors.accent.soft,
  },
  levelPillActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
  },
  levelPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  levelPillTextActive: {
    color: colors.accent.primary,
  },
});
