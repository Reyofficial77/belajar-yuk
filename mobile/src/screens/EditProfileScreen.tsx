import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, PRESET_AVATARS } from '../components/Avatar';
import { Button } from '../components/Button';
import { Header } from '../components/Header';
import { useUser } from '../context/UserContext';
import type { RootStackParamList } from '../navigation/types';
import { persistGalleryAvatar } from '../services/storage';
import { colors, radius, spacing, typography } from '../theme/tokens';
import type { EducationLevel } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const LEVELS: EducationLevel[] = ['SD', 'SMP', 'SMA/SMK', 'Mahasiswa'];

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { profile, saveProfile } = useUser();

  const [name, setName] = useState(profile?.name ?? '');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    profile?.education_level ?? 'SMP'
  );
  const [age, setAge] = useState(String(profile?.age ?? 14));
  const [avatarType, setAvatarType] = useState<'preset' | 'gallery'>(
    profile?.avatar_type ?? 'preset'
  );
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_uri ?? 'male_1');
  const [saving, setSaving] = useState(false);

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
    if (!trimmedName) {
      Alert.alert('Nama Kosong', 'Mohon isi nama lengkap Anda.');
      return;
    }
    if (isNaN(parsedAge) || parsedAge < 5 || parsedAge > 100) {
      Alert.alert('Umur Tidak Valid', 'Masukkan umur antara 5 hingga 100 tahun.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        id: profile?.id || `local_${Date.now()}`,
        email: profile?.email ?? null,
        name: trimmedName,
        education_level: educationLevel,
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
        {/* Pratinjau Avatar 96x96dp */}
        <View style={styles.previewWrap}>
          <Avatar type={avatarType} uri={avatarUri} size={96} />

          <Pressable
            onPress={handlePickFromGallery}
            style={({ pressed }) => [
              styles.galleryBtn,
              pressed && styles.galleryBtnPressed,
            ]}
          >
            <Ionicons name="image-outline" size={16} color={colors.accent.primary} />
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
                style={styles.avatarCell}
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

        {/* Form Input */}
        <View style={styles.field}>
          <Text style={styles.label}>Nama Lengkap</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap"
            placeholderTextColor={colors.text.muted}
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Tingkat Pendidikan</Text>
          <View style={styles.levelRow}>
            {LEVELS.map((lvl) => {
              const active = lvl === educationLevel;
              return (
                <Pressable
                  key={lvl}
                  onPress={() => setEducationLevel(lvl)}
                  style={[styles.levelPill, active && styles.levelPillActive]}
                >
                  <Text
                    style={[styles.levelPillText, active && styles.levelPillTextActive]}
                  >
                    {lvl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Umur</Text>
          <TextInput
            value={age}
            onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={3}
            style={styles.input}
          />
        </View>

        <Button
          title="Simpan Perubahan"
          onPress={handleSave}
          loading={saving}
          style={{ marginTop: 8 }}
        />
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
  previewWrap: {
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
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
    marginBottom: 16,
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
    marginBottom: 16,
  },
  label: {
    ...typography.label,
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text.primary,
    backgroundColor: colors.bg.canvas,
  },
  levelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelPill: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPillActive: {
    backgroundColor: colors.accent.soft,
    borderColor: colors.accent.primary,
    borderWidth: 1.5,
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
