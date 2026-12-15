export type EducationLevel = 'SD' | 'SMP' | 'SMA/SMK' | 'Mahasiswa';

export const GRADE_OPTIONS_BY_LEVEL: Record<EducationLevel, string[]> = {
  SD: ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'],
  SMP: ['Kelas 7', 'Kelas 8', 'Kelas 9'],
  'SMA/SMK': ['Kelas 10', 'Kelas 11', 'Kelas 12'],
  Mahasiswa: ['Semester 1–2', 'Semester 3–4', 'Semester 5+'],
};

export function getDefaultGradeForLevel(level: EducationLevel): string {
  return GRADE_OPTIONS_BY_LEVEL[level][0];
}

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
  grade?: string | null;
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

export type PracticeDifficulty = 'mudah' | 'sedang' | 'menantang';

export type PracticeInputType = 'numeric' | 'choice';

export interface PracticeProblem {
  id: string;
  question: string;
  difficulty: PracticeDifficulty;
  hint?: string;
  input_type: PracticeInputType;
  options?: string[];
  answer: string;
  acceptable_answers?: string[];
  steps: string[];
}

export interface Topic {
  id: string;
  subject_id: string;
  title: string;
  read_minutes: number;
  education_levels: EducationLevel[];
  grades: string[];
  grade_label: string;
  summary: string;
  sections: TopicSection[];
  timeline?: TimelineEntry[];
  vocabulary?: VocabularyEntry[];
  practice_problems?: PracticeProblem[];
  has_quiz: boolean;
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
  practiceProblems: number;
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
  total_practice?: number;
  checksum_sha256: string;
}

export interface UpdateManifest {
  version: string;
  built_at: string;
  pck_filename: string;
  pck_url: string;
  pck_size_bytes: number;
  pck_sha256: string;
  payload_sha256: string;
  total_subjects: number;
  total_topics: number;
  total_quizzes: number;
  total_practice: number;
  changelog: string;
}
