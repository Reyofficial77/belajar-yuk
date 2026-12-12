import * as SQLite from 'expo-sqlite';
import initialCatalog from '../assets/data/catalog.json';
import type {
  CatalogBundle,
  EducationLevel,
  PillarType,
  QuizItem,
  Subject,
  Topic,
  UserProgress,
} from '../types';

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('belajar_yuk.db');
  }
  return dbInstance;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY NOT NULL,
      pillar TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      education_levels TEXT NOT NULL,
      total_topics INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY NOT NULL,
      subject_id TEXT NOT NULL,
      title TEXT NOT NULL,
      read_minutes INTEGER NOT NULL DEFAULT 4,
      education_levels TEXT NOT NULL,
      summary TEXT NOT NULL,
      sections_json TEXT NOT NULL,
      timeline_json TEXT,
      vocabulary_json TEXT,
      audio_url TEXT NOT NULL DEFAULT '',
      audio_duration INTEGER NOT NULL DEFAULT 60,
      audio_timestamps_json TEXT NOT NULL DEFAULT '[]',
      version TEXT NOT NULL DEFAULT '1.0.0'
    );
    CREATE TABLE IF NOT EXISTS quiz_items (
      id TEXT PRIMARY KEY NOT NULL,
      topic_id TEXT NOT NULL,
      type TEXT NOT NULL,
      prompt TEXT NOT NULL,
      audio_clip_url TEXT,
      audio_clip_text TEXT,
      options_json TEXT NOT NULL,
      correct_answer_json TEXT NOT NULL,
      fact_explanation TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_progress (
      topic_id TEXT PRIMARY KEY NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      is_bookmarked INTEGER NOT NULL DEFAULT 0,
      last_read_at TEXT,
      quiz_best_score INTEGER NOT NULL DEFAULT 0,
      audio_local_uri TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_topic ON quiz_items(topic_id);
  `);

  const existingVersion = await getCatalogVersion();
  const bundle = initialCatalog as unknown as CatalogBundle;
  if (!existingVersion) {
    await upsertCatalogBundle(bundle);
  }
}

export async function getCatalogVersion(): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    ['catalog_version']
  );
  return row ? row.value : null;
}

export async function upsertCatalogBundle(bundle: CatalogBundle): Promise<void> {
  const db = await getDb();

  await db.withTransactionAsync(async () => {
    for (const s of bundle.subjects) {
      await db.runAsync(
        `INSERT OR REPLACE INTO subjects (id, pillar, title, subtitle, education_levels, total_topics)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          s.pillar,
          s.title,
          s.subtitle,
          JSON.stringify(s.education_levels),
          s.total_topics,
        ]
      );
    }

    for (const t of bundle.topics) {
      await db.runAsync(
        `INSERT OR REPLACE INTO topics (
          id, subject_id, title, read_minutes, education_levels, summary,
          sections_json, timeline_json, vocabulary_json,
          audio_url, audio_duration, audio_timestamps_json, version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id,
          t.subject_id,
          t.title,
          t.read_minutes,
          JSON.stringify(t.education_levels),
          t.summary,
          JSON.stringify(t.sections),
          t.timeline ? JSON.stringify(t.timeline) : null,
          t.vocabulary ? JSON.stringify(t.vocabulary) : null,
          t.audio_url || '',
          t.audio_duration || 60,
          JSON.stringify(t.audio_timestamps || []),
          t.version || bundle.version,
        ]
      );
    }

    for (const q of bundle.quiz_items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO quiz_items (
          id, topic_id, type, prompt, audio_clip_url, audio_clip_text,
          options_json, correct_answer_json, fact_explanation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          q.id,
          q.topic_id,
          q.type,
          q.prompt,
          q.audio_clip_url || null,
          q.audio_clip_text || null,
          JSON.stringify(q.options),
          JSON.stringify(q.correct_answer),
          q.fact_explanation,
        ]
      );
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
      ['catalog_version', bundle.version]
    );
    await db.runAsync(
      'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
      ['catalog_updated_at', bundle.updated_at]
    );
  });
}

function mapSubjectRow(row: {
  id: string;
  pillar: string;
  title: string;
  subtitle: string;
  education_levels: string;
  total_topics: number;
}): Subject {
  return {
    id: row.id,
    pillar: row.pillar as PillarType,
    title: row.title,
    subtitle: row.subtitle,
    education_levels: JSON.parse(row.education_levels) as EducationLevel[],
    total_topics: row.total_topics,
  };
}

function mapTopicRow(row: {
  id: string;
  subject_id: string;
  title: string;
  read_minutes: number;
  education_levels: string;
  summary: string;
  sections_json: string;
  timeline_json: string | null;
  vocabulary_json: string | null;
  audio_url: string;
  audio_duration: number;
  audio_timestamps_json: string;
  version: string;
}): Topic {
  return {
    id: row.id,
    subject_id: row.subject_id,
    title: row.title,
    read_minutes: row.read_minutes,
    education_levels: JSON.parse(row.education_levels) as EducationLevel[],
    summary: row.summary,
    sections: JSON.parse(row.sections_json),
    timeline: row.timeline_json ? JSON.parse(row.timeline_json) : undefined,
    vocabulary: row.vocabulary_json ? JSON.parse(row.vocabulary_json) : undefined,
    audio_url: row.audio_url,
    audio_duration: row.audio_duration,
    audio_timestamps: JSON.parse(row.audio_timestamps_json),
    version: row.version,
  };
}

export async function getSubjectsByPillar(
  pillar?: PillarType,
  educationLevel?: EducationLevel
): Promise<Subject[]> {
  const db = await getDb();
  const rows = pillar
    ? await db.getAllAsync<any>('SELECT * FROM subjects WHERE pillar = ? ORDER BY title ASC', [pillar])
    : await db.getAllAsync<any>('SELECT * FROM subjects ORDER BY pillar ASC, title ASC');

  const subjects = rows.map(mapSubjectRow);
  if (!educationLevel) return subjects;
  const filtered = subjects.filter((s) => s.education_levels.includes(educationLevel));
  return filtered.length > 0 ? filtered : subjects;
}

export async function getSubjectById(subjectId: string): Promise<Subject | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM subjects WHERE id = ?', [subjectId]);
  return row ? mapSubjectRow(row) : null;
}

export async function getTopicsBySubject(subjectId: string): Promise<Topic[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM topics WHERE subject_id = ? ORDER BY rowid ASC',
    [subjectId]
  );
  return rows.map(mapTopicRow);
}

export async function getTopicById(topicId: string): Promise<Topic | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM topics WHERE id = ?', [topicId]);
  return row ? mapTopicRow(row) : null;
}

export async function searchTopicsLocal(
  keyword: string,
  pillar?: PillarType | 'all',
  educationLevel?: EducationLevel | 'all'
): Promise<Array<Topic & { subject_title: string; pillar: PillarType }>> {
  const db = await getDb();
  const trimmed = keyword.trim();
  const pattern = `%${trimmed}%`;

  const params: string[] = [];
  let sql = `
    SELECT t.*, s.title AS subject_title, s.pillar AS subject_pillar
    FROM topics t
    JOIN subjects s ON s.id = t.subject_id
    WHERE 1=1
  `;

  if (trimmed.length > 0) {
    sql += ` AND (t.title LIKE ? OR t.summary LIKE ? OR t.sections_json LIKE ? OR s.title LIKE ?)`;
    params.push(pattern, pattern, pattern, pattern);
  }
  if (pillar && pillar !== 'all') {
    sql += ` AND s.pillar = ?`;
    params.push(pillar);
  }
  sql += ` ORDER BY t.title ASC`;

  const rows = await db.getAllAsync<any>(sql, params);
  const mapped = rows.map((r) => ({
    ...mapTopicRow(r),
    subject_title: r.subject_title as string,
    pillar: r.subject_pillar as PillarType,
  }));

  if (educationLevel && educationLevel !== 'all') {
    return mapped.filter((item) => item.education_levels.includes(educationLevel));
  }
  return mapped;
}

export async function getQuizItemsByTopic(topicId: string): Promise<QuizItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM quiz_items WHERE topic_id = ? ORDER BY rowid ASC',
    [topicId]
  );
  return rows.map((r) => ({
    id: r.id,
    topic_id: r.topic_id,
    type: r.type,
    prompt: r.prompt,
    audio_clip_url: r.audio_clip_url || undefined,
    audio_clip_text: r.audio_clip_text || undefined,
    options: JSON.parse(r.options_json),
    correct_answer: JSON.parse(r.correct_answer_json),
    fact_explanation: r.fact_explanation,
  }));
}

export async function getTopicProgress(topicId: string): Promise<UserProgress> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM user_progress WHERE topic_id = ?',
    [topicId]
  );
  if (!row) {
    return {
      topic_id: topicId,
      is_completed: false,
      is_bookmarked: false,
      last_read_at: null,
      quiz_best_score: 0,
      audio_local_uri: null,
    };
  }
  return {
    topic_id: row.topic_id,
    is_completed: row.is_completed === 1,
    is_bookmarked: row.is_bookmarked === 1,
    last_read_at: row.last_read_at,
    quiz_best_score: row.quiz_best_score,
    audio_local_uri: row.audio_local_uri,
  };
}

export async function getAllProgress(): Promise<UserProgress[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM user_progress');
  return rows.map((r) => ({
    topic_id: r.topic_id,
    is_completed: r.is_completed === 1,
    is_bookmarked: r.is_bookmarked === 1,
    last_read_at: r.last_read_at,
    quiz_best_score: r.quiz_best_score,
    audio_local_uri: r.audio_local_uri,
  }));
}

export async function upsertTopicProgress(
  topicId: string,
  patch: Partial<Omit<UserProgress, 'topic_id'>>
): Promise<UserProgress> {
  const current = await getTopicProgress(topicId);
  const next: UserProgress = {
    topic_id: topicId,
    is_completed: patch.is_completed ?? current.is_completed,
    is_bookmarked: patch.is_bookmarked ?? current.is_bookmarked,
    last_read_at: patch.last_read_at !== undefined ? patch.last_read_at : current.last_read_at,
    quiz_best_score:
      patch.quiz_best_score !== undefined
        ? Math.max(current.quiz_best_score, patch.quiz_best_score)
        : current.quiz_best_score,
    audio_local_uri:
      patch.audio_local_uri !== undefined ? patch.audio_local_uri : current.audio_local_uri,
  };

  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO user_progress (
      topic_id, is_completed, is_bookmarked, last_read_at, quiz_best_score, audio_local_uri
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      next.topic_id,
      next.is_completed ? 1 : 0,
      next.is_bookmarked ? 1 : 0,
      next.last_read_at,
      next.quiz_best_score,
      next.audio_local_uri,
    ]
  );

  return next;
}

export async function getLastReadTopic(): Promise<{
  topic: Topic;
  subject: Subject;
  progress: UserProgress;
} | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>(
    `SELECT p.*, t.subject_id
     FROM user_progress p
     JOIN topics t ON t.id = p.topic_id
     WHERE p.last_read_at IS NOT NULL
     ORDER BY p.last_read_at DESC
     LIMIT 1`
  );

  const fallbackTopicId = row ? (row.topic_id as string) : 'top-sej-rengasdengklok';
  const topic = await getTopicById(fallbackTopicId);
  if (!topic) return null;
  const subject = await getSubjectById(topic.subject_id);
  if (!subject) return null;
  const progress = await getTopicProgress(topic.id);
  return { topic, subject, progress };
}

export async function getSavedSummary(): Promise<{
  bookmarked: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }>;
  recent: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }>;
  offlineAudio: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }>;
  stats: { completedCount: number; totalTopics: number; avgQuizScore: number };
}> {
  const db = await getDb();
  const totalRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM topics');
  const totalTopics = totalRow?.cnt || 0;

  const progressRows = await db.getAllAsync<any>(
    `SELECT p.*, t.title AS t_title, t.subject_id, s.title AS s_title
     FROM user_progress p
     JOIN topics t ON t.id = p.topic_id
     JOIN subjects s ON s.id = t.subject_id
     ORDER BY p.last_read_at DESC`
  );

  const bookmarked: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }> = [];
  const recent: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }> = [];
  const offlineAudio: Array<{ topic: Topic; subjectTitle: string; progress: UserProgress }> = [];

  let completedCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  for (const r of progressRows) {
    const topic = await getTopicById(r.topic_id);
    if (!topic) continue;
    const progress: UserProgress = {
      topic_id: r.topic_id,
      is_completed: r.is_completed === 1,
      is_bookmarked: r.is_bookmarked === 1,
      last_read_at: r.last_read_at,
      quiz_best_score: r.quiz_best_score,
      audio_local_uri: r.audio_local_uri,
    };
    const item = { topic, subjectTitle: r.s_title as string, progress };
    if (progress.is_bookmarked) bookmarked.push(item);
    if (progress.last_read_at) recent.push(item);
    if (progress.audio_local_uri) offlineAudio.push(item);
    if (progress.is_completed) completedCount += 1;
    if (progress.quiz_best_score > 0) {
      scoreSum += progress.quiz_best_score;
      scoreCount += 1;
    }
  }

  return {
    bookmarked,
    recent: recent.slice(0, 10),
    offlineAudio,
    stats: {
      completedCount,
      totalTopics,
      avgQuizScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0,
    },
  };
}
