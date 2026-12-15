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
import { AnimatedProgressBar, FadeInView } from '../components/FadeInView';
import { useAudioPlayer } from '../context/AudioContext';
import { useUser } from '../context/UserContext';
import {
  getCatalogCounts,
  getCatalogMeta,
  resetAllProgress,
  upsertCatalogBundle,
} from '../db/database';
import type { RootStackParamList } from '../navigation/types';
import {
  apiFetchCatalogDelta,
  apiFetchCatalogManifest,
  isApiConfigured,
} from '../services/api';
import {
  checkForPckUpdate,
  downloadAndInstallPck,
  getInstalledPckFileInfo,
} from '../services/pckUpdater';
import { colors, iconSize, layout, radius, spacing, typography } from '../theme/tokens';
import type { CatalogCounts, UpdateManifest } from '../types';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCheckedTime(iso: string | null): string {
  if (!iso) return 'Belum pernah dicek';
  try {
    const d = new Date(iso);
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { profile, token, logoutAccount, syncCloudNow } = useUser();
  const { currentTopic } = useAudioPlayer();

  const [catalogVersion, setCatalogVersion] = useState<string>('3.0.0');
  const [catalogSource, setCatalogSource] = useState<string>('bundled');
  const [pckSha256, setPckSha256] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [localPckInfo, setLocalPckInfo] = useState<{ exists: boolean; sizeBytes: number }>({
    exists: false,
    sizeBytes: 0,
  });
  const [counts, setCounts] = useState<CatalogCounts>({
    subjects: 0,
    topics: 0,
    quizzes: 0,
    practiceProblems: 0,
  });

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingPck, setInstallingPck] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [installStage, setInstallStage] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateManifest | null>(null);

  const [syncingCloud, setSyncingCloud] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadCatalogMeta = useCallback(async () => {
    const [meta, c, pckFile] = await Promise.all([
      getCatalogMeta(),
      getCatalogCounts(),
      getInstalledPckFileInfo(),
    ]);
    setCatalogVersion(meta.version);
    setCatalogSource(meta.source);
    setPckSha256(meta.pckSha256);
    setLastCheckedAt(meta.lastCheckedAt);
    setCounts(c);
    setLocalPckInfo(pckFile);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCatalogMeta().catch(() => undefined);
    }, [loadCatalogMeta])
  );

  const handleCheckCatalogUpdate = async () => {
    setCheckingUpdate(true);
    setStatusMessage(null);
    setAvailableUpdate(null);
    try {
      const { hasUpdate, manifest } = await checkForPckUpdate(catalogVersion, pckSha256);
      await loadCatalogMeta();

      if (hasUpdate) {
        setAvailableUpdate(manifest);
        setStatusMessage(
          `Tersedia pembaruan katalog v${manifest.version} via GitHub update.pck (${formatBytes(
            manifest.pck_size_bytes
          )}).`
        );
      } else {
        setStatusMessage(
          `Katalog sudah versi terbaru (v${catalogVersion}). Seluruh ${counts.topics} materi siap digunakan offline.`
        );
      }
    } catch (pckErr: any) {
      // Fallback opsional ke API backend Vercel bila GitHub Release belum dapat dijangkau
      if (isApiConfigured()) {
        try {
          const manifest = await apiFetchCatalogManifest();
          if (manifest.version === catalogVersion) {
            setStatusMessage(`Katalog sudah versi terbaru (v${manifest.version}).`);
            return;
          }
          const bundle = await apiFetchCatalogDelta();
          await upsertCatalogBundle(bundle, { source: 'vercel_api' });
          await loadCatalogMeta();
          setStatusMessage(
            `Pembaruan berhasil diunduh via server! Katalog kini v${bundle.version} (${bundle.topics.length} topik).`
          );
          return;
        } catch {
          // Lanjut ke pesan offline ramah di bawah
        }
      }

      setStatusMessage(
        pckErr?.message
          ? `Tidak dapat memeriksa update.pck (${pckErr.message}). Mode offline tetap berjalan normal dengan ${counts.topics} materi.`
          : 'Koneksi internet tidak tersedia atau server update belum dapat dijangkau. Mode offline tetap berjalan normal.'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallPck = async () => {
    if (!availableUpdate) return;
    setInstallingPck(true);
    setDownloadProgress(0);
    setInstallStage('Menyiapkan unduhan update.pck...');
    setStatusMessage(null);
    try {
      const res = await downloadAndInstallPck(
        availableUpdate,
        (pct) => setDownloadProgress(pct),
        (stage) => setInstallStage(stage)
      );
      await loadCatalogMeta();
      setAvailableUpdate(null);
      setInstallStage(null);
      setStatusMessage(
        `Pembaruan update.pck berhasil dipasang! Katalog kini v${res.version} (${res.topicsCount} topik, ${res.practiceCount} latihan soal, ${res.quizzesCount} soal kuis).`
      );
    } catch (err: any) {
      setInstallStage(null);
      setStatusMessage(
        err?.message || 'Gagal memasang paket update.pck. Katalog lokal Anda tetap aman.'
      );
    } finally {
      setInstallingPck(false);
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
  const sourceLabel =
    catalogSource === 'github_pck'
      ? 'GitHub Actions (update.pck)'
      : catalogSource === 'vercel_api'
      ? 'Server API'
      : 'Paket Bawaan Aplikasi';

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: currentTopic ? 96 : 28 },
        ]}
      >
        <View style={styles.inner}>
          <FadeInView delay={0} distance={10}>
            <Text style={styles.title}>Pengaturan & Update</Text>
            <Text style={styles.subtitle}>
              Kelola profil, pembaruan materi (update.pck), dan sinkronisasi
            </Text>
          </FadeInView>

          {/* Kartu Profil */}
          <FadeInView delay={55} distance={12}>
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
                  {profile?.education_level || 'SMP'}
                  {profile?.grade ? ` • ${profile.grade}` : ''} • {profile?.age || 14} tahun
                </Text>
              </View>
              <View style={styles.editBadge}>
                <Text style={styles.editBadgeText}>Edit</Text>
              </View>
            </Pressable>
          </FadeInView>

          {/* Sistem Pembaruan Katalog via GitHub Actions (update.pck) */}
          <FadeInView delay={110} distance={12}>
            <Card style={styles.cardBlock}>
              <View style={styles.cardHeaderRow}>
                <Ionicons name="cloud-download-outline" size={iconSize.md} color={colors.accent.primary} />
                <Text style={styles.cardTitle}>Pembaruan Materi (update.pck)</Text>
              </View>

              <Text style={styles.cardDesc}>
                Versi aktif: <Text style={styles.bold}>v{catalogVersion}</Text> ({sourceLabel}).
                Tersimpan offline: <Text style={styles.bold}>{counts.subjects} Bidang</Text> •{' '}
                <Text style={styles.bold}>{counts.topics} Topik</Text> •{' '}
                <Text style={styles.bold}>{counts.practiceProblems} Latihan</Text> •{' '}
                <Text style={styles.bold}>{counts.quizzes} Kuis</Text>.
              </Text>

              <View style={styles.pckMetaBox}>
                <Text style={styles.pckMetaLine}>
                  Saluran distribusi: <Text style={styles.bold}>GitHub Actions Release (update.pck)</Text>
                </Text>
                <Text style={styles.pckMetaLine}>
                  Terakhir dicek: {formatCheckedTime(lastCheckedAt)}
                </Text>
                {localPckInfo.exists ? (
                  <Text style={styles.pckMetaLine}>
                    Paket lokal terpasang: update.pck ({formatBytes(localPckInfo.sizeBytes)})
                  </Text>
                ) : null}
              </View>

              {installingPck ? (
                <FadeInView distance={8} duration={200}>
                  <View style={styles.progressBox}>
                    <View style={styles.progressHeadRow}>
                      <Text style={styles.progressStageText}>
                        {installStage || 'Memproses update.pck...'}
                      </Text>
                      <Text style={styles.progressPctText}>{downloadProgress}%</Text>
                    </View>
                    <AnimatedProgressBar progress={downloadProgress} height={8} />
                  </View>
                </FadeInView>
              ) : null}

              {availableUpdate && !installingPck ? (
                <FadeInView distance={10} duration={220}>
                  <View style={styles.updateFoundBox}>
                    <View style={styles.updateFoundHead}>
                      <Ionicons name="sparkles" size={16} color={colors.accent.primary} />
                      <Text style={styles.updateFoundTitle}>
                        Versi Baru v{availableUpdate.version} Tersedia
                      </Text>
                    </View>
                    <Text style={styles.updateFoundDesc}>{availableUpdate.changelog}</Text>
                    <Text style={styles.updateFoundStats}>
                      {availableUpdate.total_topics} Topik • {availableUpdate.total_practice} Latihan •{' '}
                      {availableUpdate.total_quizzes} Kuis • {formatBytes(availableUpdate.pck_size_bytes)}
                    </Text>
                    <Button
                      title="Unduh & Pasang update.pck"
                      onPress={handleInstallPck}
                      leftIcon={
                        <Ionicons name="download-outline" size={iconSize.md} color={colors.text.inverse} />
                      }
                    />
                  </View>
                </FadeInView>
              ) : null}

              <Button
                title="Cek Pembaruan (update.pck)"
                variant="secondary"
                loading={checkingUpdate}
                disabled={installingPck}
                onPress={handleCheckCatalogUpdate}
              />
            </Card>
          </FadeInView>

          {/* Akun & Sinkronisasi Cloud Opsional */}
          <FadeInView delay={165} distance={12}>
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
          </FadeInView>

          {/* Manajemen Data Lokal */}
          <FadeInView delay={220} distance={12}>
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
          </FadeInView>

          {statusMessage ? (
            <FadeInView distance={10} duration={200}>
              <Card surface style={styles.statusBox}>
                <Text accessibilityLiveRegion="polite" style={styles.statusText}>
                  {statusMessage}
                </Text>
              </Card>
            </FadeInView>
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
  pckMetaBox: {
    padding: 10,
    borderRadius: radius.button,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 3,
  },
  pckMetaLine: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.text.secondary,
  },
  progressBox: {
    padding: 12,
    borderRadius: radius.button,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: 8,
  },
  progressHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  progressStageText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  progressPctText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  updateFoundBox: {
    padding: 12,
    borderRadius: radius.button,
    backgroundColor: colors.accent.soft,
    borderWidth: 1,
    borderColor: colors.accent.primary,
    gap: 8,
  },
  updateFoundHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  updateFoundTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  updateFoundDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text.primary,
  },
  updateFoundStats: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: 2,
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
