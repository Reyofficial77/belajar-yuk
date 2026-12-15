#!/usr/bin/env node
/**
 * Belajar Yuk! — Catalog Update Package (.pck) Builder
 *
 * Mengemas `mobile/src/assets/data/catalog.json` yang sudah bersih dari `_audit`
 * menjadi paket pembaruan `dist/update/update.pck` beserta `update-manifest.json`
 * untuk didistribusikan melalui GitHub Actions & GitHub Releases (`catalog-latest`).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'mobile', 'src', 'assets', 'data', 'catalog.json');
const OUT_DIR = path.join(ROOT, 'dist', 'update');
const PCK_FILENAME = 'update.pck';
const MANIFEST_FILENAME = 'update-manifest.json';

function main() {
  if (!fs.existsSync(CATALOG_PATH)) {
    console.error('[ERROR] catalog.json tidak ditemukan. Jalankan node curation/strip-sources.js lebih dulu.');
    process.exit(1);
  }

  const rawCatalogText = fs.readFileSync(CATALOG_PATH, 'utf8');
  if (rawCatalogText.includes('"_audit"')) {
    console.error('[ERROR] Kebocoran _audit terdeteksi di catalog.json! Build update.pck dibatalkan.');
    process.exit(1);
  }

  const catalog = JSON.parse(rawCatalogText);
  const payloadJson = JSON.stringify(catalog);
  if (payloadJson.includes('"_audit"')) {
    console.error('[ERROR] Kebocoran _audit terdeteksi di payload minified! Build update.pck dibatalkan.');
    process.exit(1);
  }

  const payloadSha256 = crypto.createHash('sha256').update(payloadJson, 'utf8').digest('hex');
  const builtAt = new Date().toISOString();

  const totalSubjects = Array.isArray(catalog.subjects) ? catalog.subjects.length : 0;
  const totalTopics = Array.isArray(catalog.topics) ? catalog.topics.length : 0;
  const totalQuizzes = Array.isArray(catalog.quiz_items) ? catalog.quiz_items.length : 0;
  const totalPractice = Array.isArray(catalog.topics)
    ? catalog.topics.reduce(
        (acc, t) => acc + (Array.isArray(t.practice_problems) ? t.practice_problems.length : 0),
        0
      )
    : 0;

  const changelog =
    process.env.UPDATE_CHANGELOG ||
    `Pembaruan katalog v${catalog.version}: penyesuaian jenjang & kelas, materi mendalam (${totalTopics} topik), ${totalPractice} latihan soal, dan ${totalQuizzes} kuis interaktif.`;

  const header = {
    format: 'BYUKPCK1',
    schema: 1,
    version: catalog.version || '3.0.0',
    built_at: builtAt,
    sha256: payloadSha256,
    total_subjects: totalSubjects,
    total_topics: totalTopics,
    total_quizzes: totalQuizzes,
    total_practice: totalPractice,
    changelog,
  };

  const pckContent = `BYUKPCK1\n${JSON.stringify(header)}\n---PAYLOAD---\n${payloadJson}\n`;
  const pckBuffer = Buffer.from(pckContent, 'utf8');
  const pckSha256 = crypto.createHash('sha256').update(pckBuffer).digest('hex');

  const pckUrl =
    process.env.PCK_DOWNLOAD_URL ||
    'https://github.com/Reyofficial77/belajar-yuk/releases/download/catalog-latest/update.pck';

  const manifest = {
    version: header.version,
    built_at: builtAt,
    pck_filename: PCK_FILENAME,
    pck_url: pckUrl,
    pck_size_bytes: pckBuffer.length,
    pck_sha256: pckSha256,
    payload_sha256: payloadSha256,
    total_subjects: totalSubjects,
    total_topics: totalTopics,
    total_quizzes: totalQuizzes,
    total_practice: totalPractice,
    changelog,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, PCK_FILENAME), pckBuffer);
  fs.writeFileSync(
    path.join(OUT_DIR, MANIFEST_FILENAME),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );

  console.log('[OK] Paket pembaruan update.pck berhasil dibangun.');
  console.log(`     Versi          : ${manifest.version}`);
  console.log(`     Ukuran .pck    : ${manifest.pck_size_bytes} bytes`);
  console.log(`     Payload SHA256 : ${manifest.payload_sha256}`);
  console.log(`     Output         : ${path.relative(ROOT, OUT_DIR)}`);
}

main();
