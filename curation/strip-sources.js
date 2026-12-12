#!/usr/bin/env node
/**
 * Belajar Yuk! — Curation Source Stripper
 *
 * Menghapus seluruh properti internal `_audit` dari data kurasi mentah
 * sebelum disalin ke `mobile/src/assets/data/` dan `backend/data/`.
 * Memastikan tidak ada URL sumber atau metadata kurasi internal yang bocor ke APK.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const RAW_CATALOG_PATH = path.join(__dirname, 'raw', 'catalog.raw.json');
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

function main() {
  if (!fs.existsSync(RAW_CATALOG_PATH)) {
    console.error(`[ERROR] File kurasi tidak ditemukan: ${RAW_CATALOG_PATH}`);
    process.exit(1);
  }

  const rawText = fs.readFileSync(RAW_CATALOG_PATH, 'utf8');
  const rawData = JSON.parse(rawText);

  const cleanCatalog = stripAuditKeys(rawData);
  const serialized = JSON.stringify(cleanCatalog, null, 2);

  if (serialized.includes('"_audit"')) {
    console.error('[ERROR] Validasi gagal: masih ditemukan key "_audit" pada output!');
    process.exit(1);
  }

  const sha256 = crypto.createHash('sha256').update(serialized).digest('hex');
  const manifest = {
    version: cleanCatalog.version || '1.0.0',
    updated_at: cleanCatalog.updated_at || new Date().toISOString(),
    total_subjects: (cleanCatalog.subjects || []).length,
    total_topics: (cleanCatalog.topics || []).length,
    total_quizzes: (cleanCatalog.quiz_items || []).length,
    checksum_sha256: sha256,
  };
  const serializedManifest = JSON.stringify(manifest, null, 2);

  for (const dir of [MOBILE_DATA_DIR, BACKEND_DATA_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'catalog.json'), serialized + '\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'manifest.json'), serializedManifest + '\n', 'utf8');
  }

  console.log('[OK] Metadata _audit berhasil dibersihkan dan diverifikasi (0 kebocoran).');
  console.log(`     Versi Katalog : ${manifest.version}`);
  console.log(`     Total Subjek  : ${manifest.total_subjects}`);
  console.log(`     Total Topik   : ${manifest.total_topics}`);
  console.log(`     Total Kuis    : ${manifest.total_quizzes}`);
  console.log(`     Output Mobile : ${path.relative(ROOT, MOBILE_DATA_DIR)}`);
  console.log(`     Output Backend: ${path.relative(ROOT, BACKEND_DATA_DIR)}`);
}

main();
