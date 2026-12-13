import * as SQLite from 'expo-sqlite';
import initialCatalog from '../assets/data/catalog.json';
import type {
  CatalogBundle,
  CatalogCounts,
  EducationLevel,
  PillarStat,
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

async function ensureColumn(
  db: SQLite.SQLiteDatabase,
  table: string,
  columnDef: string
): Promise<void> {
  try {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${columnDef};`);
  } catch {
    // Kolom sudah ada pada database versi sebelumnya
  }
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
      audio_lang TEXT NOT NULL DEFAULT 'id-ID',
      version TEXT NOT NULL DEFAULT '1.0.0'
    );
    CREATE TABLE IF NOT EXISTS quiz_items (
      id TEXT PRIMARY KEY NOT NULL,
      topic_id TEXT NOT NULL,
      type TEXT NOT NULL,
      prompt TEXT NOT NULL,
      audio_clip_url TEXT,
      audio_clip_text TEXT,
      audio_lang TEXT,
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
      audio_local_uri TEXT,
      read_sections_json TEXT NOT NULL DEFAULT '[]'
    );
    CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_topic ON quiz_items(topic_id);
  `);

  // Migrasi aman untuk perangkat yang sudah terpasang versi katalog sebelumnya
  await ensureColumn(db, 'topics', `audio_lang TEXT NOT NULL DEFAULT 'id-ID'`);
  await ensureColumn(db, 'quiz_items', `audio_lang TEXT`);
  await ensureColumn(db, 'user_progress', `read_sections_json TEXT NOT NULL DEFAULT '[]'`);

  const existingVersion = await getCatalogVersion();
  const bundle = initialCatalog as unknown as CatalogBundle;
  if (existingVersion !== bundle.version) {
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
    // Bersihkan katalog lama tanpa menyentuh tabel user_progress
    await db.execAsync(`
      DELETE FROM quiz_items;
      DELETE FROM topics;
      DELETE FROM subjects;
    `);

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
          audio_url, audio_duration, audio_timestamps_json, audio_lang, version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          t.audio_lang || 'id-ID',
          t.version || bundle.version,
        ]
      );
    }

    for (const q of bundle.quiz_items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO quiz_items (
          id, topic_id, type, prompt, audio_clip_url, audio_clip_text, audio_lang,
          options_json, correct_answer_json, fact_explanation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          q.id,
          q.topic_id,
          q.type,
          q.prompt,
          q.audio_clip_url || null,
          q.audio_clip_text || null,
          q.audio_lang || null,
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

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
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
    education_levels: safeParseJson<EducationLevel[]>(row.education_levels, []),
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
  audio_lang?: string | null;
  version: string;
}): Topic {
  return {
    id: row.id,
    subject_id: row.subject_id,
    title: row.title,
    read_minutes: row.read_minutes,
    education_levels: safeParseJson<EducationLevel[]>(row.education_levels, []),
    summary: row.summary,
    sections: safeParseJson(row.sections_json, []),
    timeline: row.timeline_json ? safeParseJson(row.timeline_json, undefined) : undefined,
    vocabulary: row.vocabulary_json ? safeParseJson(row.vocabulary_json, undefined) : undefined,
    audio_url: row.audio_url,
    audio_duration: row.audio_duration,
    audio_timestamps: safeParseJson(row.audio_timestamps_json, []),
    audio_lang: row.audio_lang || 'id-ID',
    version: row.version,
  };
}

function mapProgressRow(row: {
  topic_id: string;
  is_completed: number;
  is_bookmarked: number;
  last_read_at: string | null;
  quiz_best_score: number;
  audio_local_uri: string | null;
  read_sections_json?: string | null;
}): UserProgress {
  return {
    topic_id: row.topic_id,
    is_completed: row.is_completed === 1,
    is_bookmarked: row.is_bookmarked === 1,
    last_read_at: row.last_read_at,
    quiz_best_score: row.quiz_best_score,
    audio_local_uri: row.audio_local_uri,
    read_sections: safeParseJson<string[]>(row.read_sections_json, []),
  };
}

export async function getSubjectsByPillar(
  pillar?: PillarType,
  educationLevel?: EducationLevel
): Promise<Subject[]> {
  const db = await getDb();
  const rows = pillar
    ? await db.getAllAsync<any>('SELECT * FROM subjects WHERE pillar = ? ORDER BY rowid ASC', [pillar])
    : await db.getAllAsync<any>('SELECT * FROM subjects ORDER BY pillar ASC, rowid ASC');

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

export async function getTopicsBySubject(
  subjectId: string,
  educationLevel?: EducationLevel
): Promise<Topic[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM topics WHERE subject_id = ? ORDER BY rowid ASC',
    [subjectId]
  );
  const topics = rows.map(mapTopicRow);
  if (!educationLevel) return topics;
  return topics.filter((t) => t.education_levels.includes(educationLevel));
}

export async function getTopicById(topicId: string): Promise<Topic | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM topics WHERE id = ?', [topicId]);
  return row ? mapTopicRow(row) : null;
}

export async function getNextTopicInSubject(
  subjectId: string,
  currentTopicId: string
): Promise<Topic | null> {
  const topics = await getTopicsBySubject(subjectId);
  const idx = topics.findIndex((t) => t.id === currentTopicId);
  if (idx === -1 || idx + 1 >= topics.length) return null;
  return topics[idx + 1];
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
  sql += ` ORDER BY s.rowid ASC, t.rowid ASC`;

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
    audio_lang: r.audio_lang || undefined,
    options: JSON.parse(r.options_json),
    correct_answer: JSON.parse(r.correct_answer_json),
    fact_explanation: r.fact_explanation,
  }));
}

export async function getQuizCountByTopic(topicId: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM quiz_items WHERE topic_id = ?',
    [topicId]
  );
  return row?.cnt ?? 0;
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
      read_sections: [],
    };
  }
  return mapProgressRow(row);
}

export async function getAllProgress(): Promise<UserProgress[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM user_progress');
  return rows.map(mapProgressRow);
}

export async function upsertTopicProgress(
  topicId: string,
  patch: Partial<Omit<UserProgress, 'topic_id'>>
): Promise<UserProgress> {
  const current = await getTopicProgress(topicId);
  const mergedSections = patch.read_sections
    ? Array.from(new Set([...current.read_sections, ...patch.read_sections]))
    : current.read_sections;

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
    read_sections: mergedSections,
  };

  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO user_progress (
      topic_id, is_completed, is_bookmarked, last_read_at, quiz_best_score, audio_local_uri, read_sections_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      next.topic_id,
      next.is_completed ? 1 : 0,
      next.is_bookmarked ? 1 : 0,
      next.last_read_at,
      next.quiz_best_score,
      next.audio_local_uri,
      JSON.stringify(next.read_sections),
    ]
  );

  return next;
}

export async function resetAllProgress(): Promise<void> {
  const db = await getDb();
  await db.execAsync('DELETE FROM user_progress;');
}

export async function getLastReadTopic(): Promise<{
  topic: Topic;
  subject: Subject;
  progress: UserProgress;
} | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>(
    `SELECT p.topic_id
     FROM user_progress p
     JOIN topics t ON t.id = p.topic_id
     WHERE p.last_read_at IS NOT NULL
     ORDER BY p.last_read_at DESC
     LIMIT 1`
  );

  if (!row) return null;
  const topic = await getTopicById(row.topic_id as string);
  if (!topic) return null;
  const subject = await getSubjectById(topic.subject_id);
  if (!subject) return null;
  const progress = await getTopicProgress(topic.id);
  return { topic, subject, progress };
}

export async function getRecommendedTopic(
  educationLevel?: EducationLevel
): Promise<{ topic: Topic; subject: Subject } | null> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT t.*, p.is_completed
     FROM topics t
     LEFT JOIN user_progress p ON p.topic_id = t.id
     ORDER BY t.rowid ASC`
  );

  const mapped = rows.map((r) => ({
    topic: mapTopicRow(r),
    isCompleted: r.is_completed === 1,
  }));

  const levelUnfinished = educationLevel
    ? mapped.find((m) => !m.isCompleted && m.topic.education_levels.includes(educationLevel))
    : undefined;
  const anyUnfinished = mapped.find((m) => !m.isCompleted);
  const chosen = levelUnfinished || anyUnfinished || mapped[0];
  if (!chosen) return null;

  const subject = await getSubjectById(chosen.topic.subject_id);
  if (!subject) return null;
  return { topic: chosen.topic, subject };
}

export async function getPillarStats(
  educationLevel?: EducationLevel
): Promise<PillarStat[]> {
  const db = await getDb();
  const subjectRows = await db.getAllAsync<any>('SELECT * FROM subjects');
  const topicRows = await db.getAllAsync<any>(
    `SELECT t.id, t.subject_id, t.education_levels, s.pillar, COALESCE(p.is_completed, 0) AS is_completed
     FROM topics t
     JOIN subjects s ON s.id = t.subject_id
     LEFT JOIN user_progress p ON p.topic_id = t.id`
  );

  const pillars: PillarType[] = ['bahasa', 'mapel', 'sejarah'];
  return pillars.map((pillar) => {
    const subs = subjectRows.map(mapSubjectRow).filter((s) => s.pillar === pillar);
    const matchingSubs = educationLevel
      ? subs.filter((s) => s.education_levels.includes(educationLevel))
      : subs;
    const effectiveSubs = matchingSubs.length > 0 ? matchingSubs : subs;

    const tops = topicRows.filter((r) => r.pillar === pillar);
    const matchingTops = educationLevel
      ? tops.filter((r) => safeParseJson<EducationLevel[]>(r.education_levels, []).includes(educationLevel))
      : tops;
    const effectiveTops = matchingTops.length > 0 ? matchingTops : tops;

    return {
      pillar,
      subjectCount: effectiveSubs.length,
      topicCount: effectiveTops.length,
      completedCount: effectiveTops.filter((r) => r.is_completed === 1).length,
    };
  });
}

export async function getCatalogCounts(): Promise<CatalogCounts> {
  const db = await getDb();
  const [subRow, topRow, quizRow] = await Promise.all([
    db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM subjects'),
    db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM topics'),
    db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM quiz_items'),
  ]);
  return {
    subjects: subRow?.cnt ?? 0,
    topics: topRow?.cnt ?? 0,
    quizzes: quizRow?.cnt ?? 0,
  };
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
    const progress = mapProgressRow(r);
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
    recent: recent.slice(0, 15),
    offlineAudio,
    stats: {
      completedCount,
      totalTopics,
      avgQuizScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0,
    },
  };
}
