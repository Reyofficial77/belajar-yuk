import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useAudioPlayer } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import {
  getCatalogCounts,
  getCatalogVersion,
  resetAllProgress,
  upsertCatalogBundle,
} from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import {
  apiFetchCatalogDelta,
  apiFetchCatalogManifest,
  isApiConfigured,
} from '../services/api';
import { colors, iconSize, layout, radius, spacing, typography } from '../theme/tokens';
import type { CatalogCounts } from '../types';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { profile, token, logoutAccount, syncCloudNow } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [catalogVersion, setCatalogVersion] = useState<string>('2.0.0');
  const [counts, setCounts] = useState<CatalogCounts>({ subjects: 0, topics: 0, quizzes: 0 });
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadCatalogMeta = useCallback(async () => {
    const [v, c] = await Promise.all([getCatalogVersion(), getCatalogCounts()]);
    if (v) setCatalogVersion(v);
    setCounts(c);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCatalogMeta().catch(() => undefined);
    }, [loadCatalogMeta])
  );

  const handleCheckCatalogUpdate = async () => {
    setCheckingUpdate(true);
    setStatusMessage(null);
    try {
      if (!isApiConfigured()) {
        setStatusMessage(
          `Server pembaruan belum dikonfigurasi. Katalog lokal v${catalogVersion} (${counts.subjects} bidang, ${counts.topics} materi, ${counts.quizzes} kuis) siap digunakan offline.`
        );
        return;
      }

      const manifest = await apiFetchCatalogManifest();
      if (manifest.version === catalogVersion) {
        setStatusMessage(`Katalog sudah versi terbaru (v${manifest.version}).`);
        return;
      }

      const bundle = await apiFetchCatalogDelta();
      await upsertCatalogBundle(bundle);
      await loadCatalogMeta();
      setStatusMessage(
        `Pembaruan berhasil diunduh! Katalog kini versi v${bundle.version} (${bundle.topics.length} topik siap offline).`
      );
    } catch {
      setStatusMessage(
        'Koneksi internet tidak tersedia atau server tidak dapat dijangkau. Mode offline tetap berjalan normal.'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleSyncCloud = async () => {
    setSyncingCloud(true);
    setStatusMessage(null);
    try {
      const msg = await syncCloudNow();
      setStatusMessage(msg);
    } catch (err: any) {
      setStatusMessage(err?.message || 'Sinkronisasi cloud gagal. Coba lagi saat online.');
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleResetProgress = () => {
    Alert.alert(
      'Reset Progres Belajar?',
      'Semua riwayat baca, bookmark, dan skor kuis lokal di perangkat ini akan dihapus. Materi tetap tersimpan offline.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset Progres',
          style: 'destructive',
          onPress: async () => {
            await resetAllProgress();
            setStatusMessage('Seluruh progres belajar lokal telah direset.');
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Keluar dari Akun?',
      'Progres belajar lokal tetap tersimpan di perangkat Anda dan dapat diakses offline.',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Keluar', style: 'destructive', onPress: () => logoutAccount() },
      ]
    );
  };

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <View style={styles.inner}>
          <Text style={styles.title}>Pengaturan & Sync</Text>
          <Text style={styles.subtitle}>Kelola profil, akun opsional, dan katalog offline</Text>

          {/* Kartu Profil */}
          <Pressable
            onPress={() => navigation.navigate('EditProfile')}
            accessibilityRole="button"
            accessibilityLabel={`Edit profil ${profile?.name || 'Pelajar'}`}
            style={({ pressed }) => [
              styles.profileCard,
              pressed && styles.profileCardPressed,
            ]}
          >
            <Avatar
              type={profile?.avatar_type || 'preset'}
              uri={profile?.avatar_uri || 'male_1'}
              size={56}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{profile?.name || 'Pelajar'}</Text>
              <Text style={styles.profileMeta}>
                {profile?.education_level || 'SMP'} • {profile?.age || 14} tahun
              </Text>
            </View>
            <View style={styles.editBadge}>
              <Text style={styles.editBadgeText}>Edit</Text>
            </View>
          </Pressable>

          {/* Pembaruan Katalog Materi Offline */}
          <Card style={styles.cardBlock}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="cloud-download-outline" size={iconSize.md} color={colors.accent.primary} />
              <Text style={styles.cardTitle}>Katalog Materi Offline</Text>
            </View>
            <Text style={styles.cardDesc}>
              Versi katalog: <Text style={styles.bold}>v{catalogVersion}</Text>. Tersimpan di
              SQLite lokal: <Text style={styles.bold}>{counts.subjects} Mata Pelajaran</Text> •{' '}
              <Text style={styles.bold}>{counts.topics} Topik</Text> •{' '}
              <Text style={styles.bold}>{counts.quizzes} Soal Kuis</Text>.
            </Text>
            <Button
              title="Cek Pembaruan Materi"
              variant="secondary"
              loading={checkingUpdate}
              onPress={handleCheckCatalogUpdate}
            />
          </Card>

          {/* Akun & Sinkronisasi Cloud Opsional */}
          <Card style={styles.cardBlock}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="sync-outline" size={iconSize.md} color={colors.accent.primary} />
              <Text style={styles.cardTitle}>Akun & Sinkronisasi Cloud</Text>
            </View>
            {token ? (
              <>
                <Text style={styles.cardDesc}>
                  Masuk sebagai <Text style={styles.bold}>{profile?.email || 'Akun Terdaftar'}</Text>.
                  Progres kuis dan bookmark dapat disinkronkan lintas perangkat.
                </Text>
                <View style={styles.actionStack}>
                  <Button
                    title="Sinkronkan Progres Sekarang"
                    loading={syncingCloud}
                    onPress={handleSyncCloud}
                  />
                  <Button
                    title="Keluar dari Akun"
                    variant="secondary"
                    onPress={handleLogout}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.cardDesc}>
                  Anda sedang menggunakan mode lokal (tanpa akun). Masuk atau daftar akun secara
                  opsional jika ingin mencadangkan progres ke cloud.
                </Text>
                <Button
                  title="Masuk / Daftar Akun"
                  onPress={() => navigation.navigate('Auth', { mode: 'login' })}
                />
              </>
            )}
          </Card>

          {/* Manajemen Data Lokal */}
          <Card style={styles.cardBlock}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="trash-outline" size={iconSize.md} color={colors.status.error} />
              <Text style={styles.cardTitle}>Data Progres Lokal</Text>
            </View>
            <Text style={styles.cardDesc}>
              Hapus riwayat baca, bookmark, dan nilai kuis yang tersimpan di perangkat ini jika
              ingin mengulang dari awal.
            </Text>
            <Button
              title="Reset Progres Belajar Lokal"
              variant="danger"
              onPress={handleResetProgress}
            />
          </Card>

          {statusMessage ? (
            <Card surface style={styles.statusBox}>
              <Text accessibilityLiveRegion="polite" style={styles.statusText}>
                {statusMessage}
              </Text>
            </Card>
          ) : null}

          <Text style={styles.footerInfo}>
            Belajar Yuk! v{appVersion} (Katalog v{catalogVersion}) • Open-Source (Apache-2.0 / MIT & CC BY-SA 4.0)
          </Text>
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
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
    marginBottom: 18,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.bg.canvas,
    marginBottom: 16,
  },
  profileCardPressed: {
    backgroundColor: colors.bg.surface,
  },
  profileName: {
    ...typography.h3,
  },
  profileMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  editBadge: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  cardBlock: {
    marginBottom: 16,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...typography.h3,
  },
  cardDesc: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '700',
    color: colors.text.primary,
  },
  actionStack: {
    gap: 10,
  },
  statusBox: {
    marginBottom: 16,
  },
  statusText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.primary,
  },
  footerInfo: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: 8,
  },
});
