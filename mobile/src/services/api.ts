import type { CatalogBundle, CatalogManifest, EducationLevel, UserProfile, UserProgress } from '../types';

/**
 * URL Backend Vercel Serverless API.
 * Diatur melalui EXPO_PUBLIC_API_URL (GitHub Actions Variables / .env lokal).
 * Kredensial database TIDAK PERNAH ada di sisi mobile.
 */
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');

export function isApiConfigured(): boolean {
  return API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://');
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  if (!isApiConfigured()) {
    throw new Error(
      'Server API belum dikonfigurasi. Anda tetap dapat menggunakan seluruh materi secara offline.'
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Permintaan gagal (${response.status}).`);
  }
  return data as T;
}

export async function apiRegister(payload: {
  email: string;
  password: string;
  name: string;
  education_level: EducationLevel;
  age: number;
  avatar_type: 'preset' | 'gallery';
  avatar_uri: string;
}): Promise<{ token: string; user: UserProfile }> {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSyncProfile(
  token: string,
  profile: Pick<UserProfile, 'name' | 'education_level' | 'age' | 'avatar_type' | 'avatar_uri'>
): Promise<{ user: UserProfile }> {
  return requestJson(
    '/api/profile',
    {
      method: 'PUT',
      body: JSON.stringify(profile),
    },
    token
  );
}

export async function apiSyncProgress(
  token: string,
  items: UserProgress[]
): Promise<{ items: UserProgress[]; synced_at: string }> {
  return requestJson(
    '/api/progress',
    {
      method: 'POST',
      body: JSON.stringify({
        items: items.map((i) => ({
          topic_id: i.topic_id,
          is_completed: i.is_completed,
          is_bookmarked: i.is_bookmarked,
          last_read_at: i.last_read_at,
          quiz_best_score: i.quiz_best_score,
        })),
      }),
    },
    token
  );
}

export async function apiFetchCatalogManifest(): Promise<CatalogManifest> {
  return requestJson('/api/catalog/manifest', { method: 'GET' });
}

export async function apiFetchCatalogDelta(): Promise<CatalogBundle> {
  return requestJson('/api/catalog/delta', { method: 'GET' });
}
