export type EducationLevel = 'SD' | 'SMP' | 'SMA/SMK' | 'Mahasiswa';

export type PillarType = 'bahasa' | 'mapel' | 'sejarah';

export type PresetAvatarId =
  | 'male_1'
  | 'male_2'
  | 'male_3'
  | 'female_1'
  | 'female_2'
  | 'female_3';

export interface UserProfile {
  id: string;
  email?: string | null;
  name: string;
  education_level: EducationLevel;
  age: number;
  avatar_type: 'preset' | 'gallery';
  avatar_uri: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  pillar: PillarType;
  title: string;
  subtitle: string;
  education_levels: EducationLevel[];
  total_topics: number;
}

export interface TopicSection {
  id: string;
  heading: string;
  body: string;
}

export interface TimelineEntry {
  year: string;
  event: string;
}

export interface VocabularyEntry {
  term: string;
  pronunciation: string;
  meaning: string;
  lang?: string;
}

export interface Topic {
  id: string;
  subject_id: string;
  title: string;
  read_minutes: number;
  education_levels: EducationLevel[];
  summary: string;
  sections: TopicSection[];
  timeline?: TimelineEntry[];
  vocabulary?: VocabularyEntry[];
  audio_url: string;
  audio_duration: number;
  audio_timestamps: [string, number, number][];
  audio_lang?: string;
  version: string;
}

export type QuizType = 'word_bank' | 'fill_blank' | 'matching' | 'audio_guess';

export interface MatchingPair {
  left: string;
  right: string;
}

export interface QuizItem {
  id: string;
  topic_id: string;
  type: QuizType;
  prompt: string;
  audio_clip_url?: string;
  audio_clip_text?: string;
  audio_lang?: string;
  options: string[] | MatchingPair[];
  correct_answer: string | string[] | Record<string, string>;
  fact_explanation: string;
}

export interface UserProgress {
  topic_id: string;
  is_completed: boolean;
  is_bookmarked: boolean;
  last_read_at: string | null;
  quiz_best_score: number;
  audio_local_uri: string | null;
  read_sections: string[];
}

export interface PillarStat {
  pillar: PillarType;
  subjectCount: number;
  topicCount: number;
  completedCount: number;
}

export interface CatalogCounts {
  subjects: number;
  topics: number;
  quizzes: number;
}

export interface CatalogBundle {
  version: string;
  updated_at: string;
  subjects: Subject[];
  topics: Topic[];
  quiz_items: QuizItem[];
}

export interface CatalogManifest {
  version: string;
  updated_at: string;
  total_subjects: number;
  total_topics: number;
  total_quizzes: number;
  checksum_sha256: string;
}
