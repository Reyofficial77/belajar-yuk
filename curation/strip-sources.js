#!/usr/bin/env node
/**
 * Belajar Yuk! — Curation Source Stripper & Catalog Compiler (v3.0.0)
 *
 * Menggabungkan file kurasi modular (`bahasa.raw.json`, `mapel.raw.json`, `sejarah.raw.json`),
 * memvalidasi integritas materi, jenjang/kelas, latihan soal, kuis (opsional per topik),
 * dan metadata `_audit`, lalu menghapus seluruh key `_audit` sebelum menulis
 * `catalog.json` & `manifest.json` ke `mobile/src/assets/data/` dan `backend/data/`.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(__dirname, 'raw');
const PILLAR_FILES = ['bahasa.raw.json', 'mapel.raw.json', 'sejarah.raw.json'];
const FALLBACK_RAW = path.join(RAW_DIR, 'catalog.raw.json');
const MOBILE_DATA_DIR = path.join(ROOT, 'mobile', 'src', 'assets', 'data');
const BACKEND_DATA_DIR = path.join(ROOT, 'backend', 'data');

function stripAuditKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripAuditKeys);
  }
  if (value !== null && typeof value === 'object') {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === '_audit') {
        continue;
      }
      cleaned[key] = stripAuditKeys(val);
    }
    return cleaned;
  }
  return value;
}

function loadRawSources() {
  const existingModular = PILLAR_FILES
    .map((name) => path.join(RAW_DIR, name))
    .filter((p) => fs.existsSync(p));

  if (existingModular.length === PILLAR_FILES.length) {
    const merged = {
      version: '3.0.0',
      updated_at: new Date().toISOString(),
      subjects: [],
      topics: [],
      quiz_items: [],
    };
    for (const filePath of existingModular) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed.version) merged.version = parsed.version;
      if (parsed.updated_at) merged.updated_at = parsed.updated_at;
      merged.subjects.push(...(parsed.subjects || []));
      merged.topics.push(...(parsed.topics || []));
      merged.quiz_items.push(...(parsed.quiz_items || []));
    }
    return merged;
  }

  if (fs.existsSync(FALLBACK_RAW)) {
    return JSON.parse(fs.readFileSync(FALLBACK_RAW, 'utf8'));
  }

  console.error('[ERROR] Tidak ditemukan file kurasi raw di curation/raw/.');
  process.exit(1);
}

const LEVEL_ORDER = ['SD', 'SMP', 'SMA/SMK', 'Mahasiswa'];
const VALID_DIFFICULTIES = new Set(['mudah', 'sedang', 'menantang']);

function computeAudioTiming(sections) {
  const counts = sections.map((sec) => {
    const text = `${sec.heading} ${sec.body}`.trim();
    return Math.max(12, text.split(/\s+/).length);
  });
  const totalWords = counts.reduce((acc, n) => acc + n, 0);
  // Estimasi durasi baca alami ~2.2 kata/detik
  const totalSec = Math.max(45, Math.round(totalWords / 2.2));
  const timestamps = [];
  let cursor = 0;
  for (let i = 0; i < sections.length; i += 1) {
    const isLast = i === sections.length - 1;
    const slice = isLast
      ? totalSec - cursor
      : Math.max(10, Math.round((counts[i] / totalWords) * totalSec));
    timestamps.push([sections[i].id, cursor, cursor + slice]);
    cursor += slice;
  }
  return { totalSec, timestamps, totalWords };
}

function validateAndNormalize(rawData) {
  const errors = [];
  const subjectIds = new Set();

  for (const s of rawData.subjects || []) {
    if (!s.id || !s.pillar || !s.title) {
      errors.push(`Subjek tidak lengkap: ${JSON.stringify(s)}`);
    }
    if (subjectIds.has(s.id)) {
      errors.push(`Duplikat subject.id: ${s.id}`);
    }
    subjectIds.add(s.id);
  }

  const topicIds = new Set();
  const topicCountBySubject = {};
  const levelsBySubject = {};
  let totalPractice = 0;

  for (const t of rawData.topics || []) {
    if (!t.id || !subjectIds.has(t.subject_id)) {
      errors.push(`Topik ${t.id} merujuk subject_id tidak valid: ${t.subject_id}`);
    }
    if (topicIds.has(t.id)) {
      errors.push(`Duplikat topic.id: ${t.id}`);
    }
    topicIds.add(t.id);
    topicCountBySubject[t.subject_id] = (topicCountBySubject[t.subject_id] || 0) + 1;

    if (!Array.isArray(t.sections) || t.sections.length < 4) {
      errors.push(`Topik ${t.id} harus memiliki minimal 4 sections.`);
    }
    if (!Array.isArray(t.education_levels) || t.education_levels.length === 0) {
      errors.push(`Topik ${t.id} wajib memiliki education_levels.`);
    } else {
      if (!levelsBySubject[t.subject_id]) {
        levelsBySubject[t.subject_id] = new Set();
      }
      for (const lvl of t.education_levels) {
        levelsBySubject[t.subject_id].add(lvl);
      }
    }
    if (!Array.isArray(t.grades) || t.grades.length === 0) {
      errors.push(`Topik ${t.id} wajib memiliki grades (daftar kelas/semester).`);
    }
    if (!t.grade_label || typeof t.grade_label !== 'string') {
      errors.push(`Topik ${t.id} wajib memiliki grade_label.`);
    }
    if (!t._audit || !Array.isArray(t._audit.source_urls) || t._audit.source_urls.length === 0) {
      errors.push(`Topik ${t.id} tidak memiliki _audit.source_urls yang valid.`);
    }

    if (t.practice_problems !== undefined) {
      if (!Array.isArray(t.practice_problems)) {
        errors.push(`Topik ${t.id} practice_problems harus berupa array.`);
      } else {
        const practiceIds = new Set();
        for (const p of t.practice_problems) {
          totalPractice += 1;
          if (!p.id || !p.question || !p.answer) {
            errors.push(`Latihan soal tidak lengkap pada topik ${t.id}: ${JSON.stringify(p)}`);
          }
          if (practiceIds.has(p.id)) {
            errors.push(`Duplikat practice_problems.id ${p.id} pada topik ${t.id}`);
          }
          practiceIds.add(p.id);
          if (!VALID_DIFFICULTIES.has(p.difficulty)) {
            errors.push(`Latihan soal ${p.id} (${t.id}) difficulty tidak valid: ${p.difficulty}`);
          }
          if (p.input_type !== 'numeric' && p.input_type !== 'choice') {
            errors.push(`Latihan soal ${p.id} (${t.id}) input_type harus numeric atau choice.`);
          }
          if (p.input_type === 'choice') {
            if (!Array.isArray(p.options) || p.options.length < 2 || !p.options.includes(p.answer)) {
              errors.push(`Latihan soal choice ${p.id} (${t.id}) options harus berisi answer.`);
            }
          }
          if (!Array.isArray(p.steps) || p.steps.length === 0) {
            errors.push(`Latihan soal ${p.id} (${t.id}) wajib memiliki pembahasan steps.`);
          }
        }
      }
    }

    // Hitung durasi baca & audio timestamp proporsional dari seluruh sections
    if (Array.isArray(t.sections) && t.sections.length > 0) {
      const { totalSec, timestamps, totalWords } = computeAudioTiming(t.sections);
      t.audio_duration = totalSec;
      t.audio_timestamps = timestamps;
      t.read_minutes = Math.max(4, Math.round(totalWords / 130));
    }
    if (!t.audio_lang) {
      t.audio_lang = 'id-ID';
    }
    if (!t.version) {
      t.version = rawData.version || '3.0.0';
    }
  }

  for (const s of rawData.subjects || []) {
    s.total_topics = topicCountBySubject[s.id] || 0;
    if (s.total_topics === 0) {
      errors.push(`Subjek ${s.id} tidak memiliki topik sama sekali.`);
    }
    const unionLevels = levelsBySubject[s.id];
    if (unionLevels && unionLevels.size > 0) {
      s.education_levels = LEVEL_ORDER.filter((lvl) => unionLevels.has(lvl));
    }
  }

  const quizCountByTopic = {};
  const quizIds = new Set();
  for (const q of rawData.quiz_items || []) {
    if (!q.id || !topicIds.has(q.topic_id)) {
      errors.push(`Kuis ${q.id} merujuk topic_id tidak valid: ${q.topic_id}`);
    }
    if (quizIds.has(q.id)) {
      errors.push(`Duplikat quiz.id: ${q.id}`);
    }
    quizIds.add(q.id);
    quizCountByTopic[q.topic_id] = (quizCountByTopic[q.topic_id] || 0) + 1;

    if (q.type === 'word_bank') {
      if (!Array.isArray(q.options) || !Array.isArray(q.correct_answer)) {
        errors.push(`Kuis word_bank ${q.id} format options/correct_answer salah.`);
      } else {
        for (const word of q.correct_answer) {
          if (!q.options.includes(word)) {
            errors.push(`Kuis word_bank ${q.id} kata "${word}" tidak ada di options.`);
          }
        }
      }
    } else if (q.type === 'fill_blank' || q.type === 'audio_guess') {
      if (!Array.isArray(q.options) || !q.options.includes(q.correct_answer)) {
        errors.push(`Kuis ${q.type} ${q.id} correct_answer tidak ada di options.`);
      }
    } else if (q.type === 'matching') {
      if (!Array.isArray(q.options) || typeof q.correct_answer !== 'object') {
        errors.push(`Kuis matching ${q.id} format options/correct_answer salah.`);
      } else {
        for (const pair of q.options) {
          if (q.correct_answer[pair.left] !== pair.right) {
            errors.push(`Kuis matching ${q.id} pasangan ${pair.left} tidak sinkron.`);
          }
        }
      }
    } else {
      errors.push(`Tipe kuis tidak dikenal pada ${q.id}: ${q.type}`);
    }
  }

  // Tidak semua topik wajib punya kuis: set has_quiz secara eksplisit
  for (const t of rawData.topics || []) {
    t.has_quiz = (quizCountByTopic[t.id] || 0) > 0;
  }

  if (errors.length > 0) {
    console.error('[ERROR] Validasi katalog gagal:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  return { totalPractice };
}

function main() {
  const rawData = loadRawSources();
  const { totalPractice } = validateAndNormalize(rawData);

  const cleanCatalog = stripAuditKeys(rawData);
  const serialized = JSON.stringify(cleanCatalog, null, 2);

  if (serialized.includes('"_audit"')) {
    console.error('[ERROR] Validasi gagal: masih ditemukan key "_audit" pada output!');
    process.exit(1);
  }

  const sha256 = crypto.createHash('sha256').update(serialized).digest('hex');
  const manifest = {
    version: cleanCatalog.version || '3.0.0',
    updated_at: cleanCatalog.updated_at || new Date().toISOString(),
    total_subjects: (cleanCatalog.subjects || []).length,
    total_topics: (cleanCatalog.topics || []).length,
    total_quizzes: (cleanCatalog.quiz_items || []).length,
    total_practice: totalPractice,
    checksum_sha256: sha256,
  };
  const serializedManifest = JSON.stringify(manifest, null, 2);

  for (const dir of [MOBILE_DATA_DIR, BACKEND_DATA_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'catalog.json'), serialized + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'manifest.json'), serializedManifest + '\n', 'utf8');
  }

  const quizTopics = (cleanCatalog.topics || []).filter((t) => t.has_quiz).length;
  const practiceTopics = (cleanCatalog.topics || []).filter(
    (t) => Array.isArray(t.practice_problems) && t.practice_problems.length > 0
  ).length;

  console.log('[OK] Metadata _audit berhasil dibersihkan dan diverifikasi (0 kebocoran).');
  console.log(`     Versi Katalog   : ${manifest.version}`);
  console.log(`     Total Subjek    : ${manifest.total_subjects}`);
  console.log(`     Total Topik     : ${manifest.total_topics} (${quizTopics} berkuis, ${practiceTopics} berlatihan soal)`);
  console.log(`     Total Kuis      : ${manifest.total_quizzes}`);
  console.log(`     Total Latihan   : ${manifest.total_practice}`);
  console.log(`     Output Mobile   : ${path.relative(ROOT, MOBILE_DATA_DIR)}`);
  console.log(`     Output Backend  : ${path.relative(ROOT, BACKEND_DATA_DIR)}`);
}

main();
