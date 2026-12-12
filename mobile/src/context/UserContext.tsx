import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAllProgress, initDatabase, upsertTopicProgress } from '../db/database';
import { apiSyncProfile, apiSyncProgress, isApiConfigured } from '../services/api';
import {
  clearAuthToken,
  getAuthToken,
  loadLocalProfile,
  saveAuthToken,
  saveLocalProfile,
} from '../services/storage';
import type { UserProfile } from '../types';

interface UserContextValue {
  profile: UserProfile | null;
  token: string | null;
  isReady: boolean;
  saveProfile: (next: UserProfile) => Promise<void>;
  setAuthenticatedSession: (token: string, user: UserProfile) => Promise<void>;
  logoutAccount: () => Promise<void>;
  syncCloudNow: () => Promise<string>;
}

const UserContext = createContext<UserContextValue | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        await initDatabase();
        const [savedProfile, savedToken] = await Promise.all([
          loadLocalProfile(),
          getAuthToken(),
        ]);
        if (mounted) {
          setProfile(savedProfile);
          setToken(savedToken);
        }
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const saveProfile = useCallback(
    async (next: UserProfile) => {
      const updated: UserProfile = {
        ...next,
        updated_at: new Date().toISOString(),
      };
      await saveLocalProfile(updated);
      setProfile(updated);

      if (token && isApiConfigured()) {
        try {
          await apiSyncProfile(token, {
            name: updated.name,
            education_level: updated.education_level,
            age: updated.age,
            avatar_type: updated.avatar_type,
            avatar_uri:
              updated.avatar_type === 'preset' ? updated.avatar_uri : 'male_1',
          });
        } catch {
          // Offline-first: tetap tersimpan lokal meski jaringan tidak tersedia
        }
      }
    },
    [token]
  );

  const setAuthenticatedSession = useCallback(async (newToken: string, user: UserProfile) => {
    await saveAuthToken(newToken);
    await saveLocalProfile(user);
    setToken(newToken);
    setProfile(user);
  }, []);

  const logoutAccount = useCallback(async () => {
    await clearAuthToken();
    setToken(null);
    if (profile) {
      const localOnly: UserProfile = { ...profile, email: null };
      await saveLocalProfile(localOnly);
      setProfile(localOnly);
    }
  }, [profile]);

  const syncCloudNow = useCallback(async (): Promise<string> => {
    if (!token || !profile) {
      return 'Masuk dengan akun terlebih dahulu untuk sinkronisasi cloud.';
    }
    if (!isApiConfigured()) {
      return 'URL Server API belum diatur. Semua data Anda aman tersimpan lokal (offline).';
    }

    await apiSyncProfile(token, {
      name: profile.name,
      education_level: profile.education_level,
      age: profile.age,
      avatar_type: profile.avatar_type,
      avatar_uri: profile.avatar_type === 'preset' ? profile.avatar_uri : 'male_1',
    });

    const localItems = await getAllProgress();
    const res = await apiSyncProgress(token, localItems);
    for (const remote of res.items) {
      await upsertTopicProgress(remote.topic_id, {
        is_completed: remote.is_completed,
        is_bookmarked: remote.is_bookmarked,
        last_read_at: remote.last_read_at,
        quiz_best_score: remote.quiz_best_score,
      });
    }
    return `Sinkronisasi berhasil (${res.items.length} catatan progres).`;
  }, [profile, token]);

  return (
    <UserContext.Provider
      value={{
        profile,
        token,
        isReady,
        saveProfile,
        setAuthenticatedSession,
        logoutAccount,
        syncCloudNow,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUser harus digunakan di dalam UserProvider.');
  }
  return ctx;
}
