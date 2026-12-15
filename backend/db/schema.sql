-- Skema Database Neon PostgreSQL — Belajar Yuk!
-- Jalankan melalui SQL Editor di dashboard Neon.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  education_level TEXT NOT NULL CHECK (education_level IN ('SD', 'SMP', 'SMA/SMK', 'Mahasiswa')),
  grade TEXT,
  age INTEGER NOT NULL CHECK (age >= 5 AND age <= 100),
  avatar_type TEXT NOT NULL DEFAULT 'preset' CHECK (avatar_type IN ('preset', 'gallery')),
  avatar_uri TEXT NOT NULL DEFAULT 'male_1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  is_bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  last_read_at TIMESTAMPTZ,
  quiz_best_score INTEGER NOT NULL DEFAULT 0 CHECK (quiz_best_score >= 0 AND quiz_best_score <= 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);

CREATE TABLE IF NOT EXISTS catalog_versions (
  version TEXT PRIMARY KEY,
  checksum_sha256 TEXT NOT NULL,
  total_subjects INTEGER NOT NULL DEFAULT 0,
  total_topics INTEGER NOT NULL DEFAULT 0,
  total_quizzes INTEGER NOT NULL DEFAULT 0,
  released_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
