import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import type { UserProfile } from '../types';

const PROFILE_STORAGE_KEY = 'belajar_yuk_user_profile_v1';
const AUTH_TOKEN_KEY = 'belajar_yuk_jwt_token';

const AVATAR_DIR = `${FileSystem.documentDirectory ?? ''}avatars/`;
const AUDIO_DIR = `${FileSystem.documentDirectory ?? ''}audio/`;

export async function loadLocalProfile(): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export async function saveLocalProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export async function clearLocalProfile(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_STORAGE_KEY);
}

export async function saveAuthToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function clearAuthToken(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

/**
 * Menyalin foto galeri ke direktori internal aplikasi agar tetap tersedia offline
 * meskipun foto asli di galeri dipindahkan atau dihapus.
 */
export async function persistGalleryAvatar(sourceUri: string): Promise<string> {
  await FileSystem.makeDirectoryAsync(AVATAR_DIR, { intermediates: true });
  const filename = `avatar_${Date.now()}.jpg`;
  const destUri = `${AVATAR_DIR}${filename}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destUri });
  return destUri;
}

/**
 * Mengunduh file audio materi (.mp3/.opus) ke penyimpanan lokal agar dapat diputar offline.
 */
export async function downloadTopicAudio(topicId: string, remoteUrl: string): Promise<string> {
  await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
  const ext = remoteUrl.endsWith('.opus') ? 'opus' : 'mp3';
  const destUri = `${AUDIO_DIR}${topicId}.${ext}`;
  const result = await FileSystem.downloadAsync(remoteUrl, destUri);
  if (result.status !== 200) {
    throw new Error('Gagal mengunduh file audio dari server.');
  }
  return result.uri;
}

export async function deleteOfflineAudio(localUri: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(localUri);
  if (info.exists) {
    await FileSystem.deleteAsync(localUri, { idempotent: true });
  }
}
