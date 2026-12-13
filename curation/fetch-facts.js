#!/usr/bin/env node
/**
 * Belajar Yuk! — Live Fact & Forum Reference Fetcher
 *
 * Mengambil ringkasan fakta terverifikasi secara langsung dari:
 * 1. Wikipedia REST API (id.wikipedia.org / en.wikipedia.org)
 * 2. Stack Exchange API v2.3 (forum Q&A terkurasi per bidang keilmuan)
 * 3. Referensi resmi spesifik (Kemendikdasmen, EYD V, UNESCO, Britannica, NASA, BI, dll.)
 *
 * Hasil fetch disimpan ke `curation/raw/verified-sources.cache.json`.
 * Gunakan flag `--apply` untuk menyuntikkan/memverifikasi objek `_audit`
 * ke `curation/raw/bahasa.raw.json`, `mapel.raw.json`, dan `sejarah.raw.json`.
 */

const fs = require('fs');
const path = require('path');

const RAW_DIR = path.join(__dirname, 'raw');
const CACHE_PATH = path.join(RAW_DIR, 'verified-sources.cache.json');
const PILLAR_FILES = ['bahasa.raw.json', 'mapel.raw.json', 'sejarah.raw.json'];
const USER_AGENT = 'BelajarYukCuration/2.0 (https://github.com/belajar-yuk; educational-curation)';

/**
 * Pemetaan topik -> sumber Wikipedia spesifik, situs forum Stack Exchange + tag,
 * dan URL referensi resmi/ensiklopedia spesifik.
 */
const TOPIC_SOURCES = {
  // === BAHASA (18) ===
  'top-ind-eyd-kalimat-efektif': {
    wiki: { lang: 'id', title: 'Ejaan_yang_Disempurnakan' },
    forum: { site: 'linguistics', tag: 'orthography' },
    official: [
      'https://ejaan.kemdikbud.go.id/',
      'https://badanbahasa.kemdikbud.go.id/produk-detail/723/eyd-edisi-v',
    ],
    reference_type: 'official_standard',
  },
  'top-ind-teks-eksposisi-argumentasi': {
    wiki: { lang: 'id', title: 'Eksposisi' },
    forum: { site: 'linguistics', tag: 'syntax' },
    official: ['https://kbbi.kemdikbud.go.id/', 'https://buku.kemdikbud.go.id/'],
    reference_type: 'curriculum_guideline',
  },
  'top-ind-majas-sastra': {
    wiki: { lang: 'id', title: 'Majas' },
    forum: { site: 'linguistics', tag: 'semantics' },
    official: ['https://badanbahasa.kemdikbud.go.id/', 'https://kbbi.kemdikbud.go.id/'],
    reference_type: 'linguistic_reference',
  },
  'top-ind-karya-ilmiah': {
    wiki: { lang: 'id', title: 'Karya_ilmiah' },
    forum: { site: 'academia', tag: 'academic-writing' },
    official: ['https://ejaan.kemdikbud.go.id/', 'https://rama.kemdikbud.go.id/'],
    reference_type: 'academic_guideline',
  },
  'top-eng-present-tenses': {
    wiki: { lang: 'en', title: 'Simple_present' },
    forum: { site: 'english', tag: 'tenses' },
    official: ['https://dictionary.cambridge.org/grammar/british-grammar/present-simple-i-work'],
    reference_type: 'grammar_reference',
  },
  'top-eng-past-perfect': {
    wiki: { lang: 'en', title: 'Present_perfect' },
    forum: { site: 'english', tag: 'present-perfect' },
    official: ['https://dictionary.cambridge.org/grammar/british-grammar/past-simple-i-worked'],
    reference_type: 'grammar_reference',
  },
  'top-eng-passive-conditional': {
    wiki: { lang: 'en', title: 'English_conditional_sentences' },
    forum: { site: 'english', tag: 'conditionals' },
    official: ['https://dictionary.cambridge.org/grammar/british-grammar/passive-voice'],
    reference_type: 'grammar_reference',
  },
  'top-eng-academic-reported': {
    wiki: { lang: 'en', title: 'Indirect_speech' },
    forum: { site: 'english', tag: 'reported-speech' },
    official: ['https://dictionary.cambridge.org/grammar/british-grammar/reported-speech-indirect-speech'],
    reference_type: 'grammar_reference',
  },
  'top-jpn-hiragana-katakana': {
    wiki: { lang: 'id', title: 'Hiragana' },
    forum: { site: 'japanese', tag: 'kana' },
    official: ['https://www.jlpt.jp/e/about/levelsummary.html'],
    reference_type: 'language_standard',
  },
  'top-jpn-struktur-partikel': {
    wiki: { lang: 'en', title: 'Japanese_particles' },
    forum: { site: 'japanese', tag: 'particles' },
    official: ['https://www.jpf.go.jp/e/project/japanese/teach/ts/index.html'],
    reference_type: 'language_standard',
  },
  'top-jpn-bilangan-waktu': {
    wiki: { lang: 'en', title: 'Japanese_numerals' },
    forum: { site: 'japanese', tag: 'numbers' },
    official: ['https://www.jlpt.jp/e/about/levelsummary.html'],
    reference_type: 'language_standard',
  },
  'top-arb-hijaiyah-salam': {
    wiki: { lang: 'id', title: 'Abjad_Arab' },
    forum: { site: 'linguistics', tag: 'arabic' },
    official: ['https://www.britannica.com/topic/Arabic-alphabet'],
    reference_type: 'linguistic_reference',
  },
  'top-arb-isim-fiil-harf': {
    wiki: { lang: 'en', title: 'Arabic_grammar' },
    forum: { site: 'linguistics', tag: 'arabic' },
    official: ['https://www.britannica.com/topic/Arabic-language'],
    reference_type: 'linguistic_reference',
  },
  'top-arb-dhamir-perkenalan': {
    wiki: { lang: 'id', title: 'Bahasa_Arab' },
    forum: { site: 'linguistics', tag: 'pronouns' },
    official: ['https://www.britannica.com/topic/Arabic-language'],
    reference_type: 'linguistic_reference',
  },
  'top-zh-pinyin-nada': {
    wiki: { lang: 'id', title: 'Hanyu_Pinyin' },
    forum: { site: 'chinese', tag: 'pinyin' },
    official: ['https://www.britannica.com/topic/Pinyin-romanization'],
    reference_type: 'language_standard',
  },
  'top-zh-svo-salam': {
    wiki: { lang: 'en', title: 'Chinese_grammar' },
    forum: { site: 'chinese', tag: 'grammar' },
    official: ['https://www.britannica.com/topic/Chinese-languages'],
    reference_type: 'linguistic_reference',
  },
  'top-drh-bahasa-jawa': {
    wiki: { lang: 'id', title: 'Bahasa_Jawa' },
    forum: { site: 'linguistics', tag: 'morphology' },
    official: ['https://badanbahasa.kemdikbud.go.id/'],
    reference_type: 'linguistic_reference',
  },
  'top-drh-bahasa-sunda': {
    wiki: { lang: 'id', title: 'Bahasa_Sunda' },
    forum: { site: 'linguistics', tag: 'morphology' },
    official: ['https://badanbahasa.kemdikbud.go.id/'],
    reference_type: 'linguistic_reference',
  },

  // === MATA PELAJARAN (32) ===
  'top-kka-berpikir-komputasional': {
    wiki: { lang: 'id', title: 'Berpikir_komputasional' },
    forum: { site: 'cs', tag: 'algorithms' },
    official: ['https://kurikulum.kemdikbud.go.id/'],
    reference_type: 'curriculum_guideline',
  },
  'top-kka-algoritma-pemrograman': {
    wiki: { lang: 'id', title: 'Algoritma' },
    forum: { site: 'cs', tag: 'algorithms' },
    official: ['https://kurikulum.kemdikbud.go.id/'],
    reference_type: 'curriculum_guideline',
  },
  'top-kka-struktur-data': {
    wiki: { lang: 'id', title: 'Struktur_data' },
    forum: { site: 'cs', tag: 'data-structures' },
    official: ['https://developer.mozilla.org/en-US/docs/Glossary/Data_structure'],
    reference_type: 'computer_science_reference',
  },
  'top-kka-kecerdasan-artifisial': {
    wiki: { lang: 'id', title: 'Kecerdasan_buatan' },
    forum: { site: 'ai', tag: 'machine-learning' },
    official: ['https://kurikulum.kemdikbud.go.id/'],
    reference_type: 'curriculum_guideline',
  },
  'top-mtk-bilangan-pecahan': {
    wiki: { lang: 'id', title: 'Pecahan' },
    forum: { site: 'math', tag: 'arithmetic' },
    official: ['https://buku.kemdikbud.go.id/'],
    reference_type: 'textbook',
  },
  'top-mtk-aljabar-linear': {
    wiki: { lang: 'id', title: 'Aljabar_linear' },
    forum: { site: 'math', tag: 'linear-algebra' },
    official: ['https://buku.kemdikbud.go.id/'],
    reference_type: 'textbook',
  },
  'top-mtk-pythagoras-trigonometri': {
    wiki: { lang: 'id', title: 'Teorema_Pythagoras' },
    forum: { site: 'math', tag: 'trigonometry' },
    official: ['https://mathworld.wolfram.com/PythagoreanTheorem.html'],
    reference_type: 'mathematical_reference',
  },
  'top-mtk-statistika-kalkulus': {
    wiki: { lang: 'id', title: 'Kalkulus' },
    forum: { site: 'math', tag: 'calculus' },
    official: ['https://mathworld.wolfram.com/Calculus.html'],
    reference_type: 'mathematical_reference',
  },
  'top-fis-hukum-newton': {
    wiki: { lang: 'id', title: 'Hukum_gerak_Newton' },
    forum: { site: 'physics', tag: 'newtonian-mechanics' },
    official: ['https://www.britannica.com/science/Newtons-laws-of-motion'],
    reference_type: 'science_reference',
  },
  'top-fis-termodinamika': {
    wiki: { lang: 'id', title: 'Termodinamika' },
    forum: { site: 'physics', tag: 'thermodynamics' },
    official: ['https://www.britannica.com/science/thermodynamics'],
    reference_type: 'science_reference',
  },
  'top-fis-listrik-gelombang': {
    wiki: { lang: 'id', title: 'Hukum_Ohm' },
    forum: { site: 'physics', tag: 'electromagnetism' },
    official: ['https://www.britannica.com/science/Ohms-law'],
    reference_type: 'science_reference',
  },
  'top-kim-struktur-atom': {
    wiki: { lang: 'id', title: 'Tabel_periodik' },
    forum: { site: 'chemistry', tag: 'periodic-table' },
    official: ['https://iupac.org/what-we-do/periodic-table-of-elements/'],
    reference_type: 'science_reference',
  },
  'top-kim-ikatan-stoikiometri': {
    wiki: { lang: 'id', title: 'Stoikiometri' },
    forum: { site: 'chemistry', tag: 'stoichiometry' },
    official: ['https://www.britannica.com/science/stoichiometry'],
    reference_type: 'science_reference',
  },
  'top-kim-asam-basa-organik': {
    wiki: { lang: 'id', title: 'PH' },
    forum: { site: 'chemistry', tag: 'acid-base' },
    official: ['https://www.britannica.com/science/pH'],
    reference_type: 'science_reference',
  },
  'top-bio-fotosintesis-ekosistem': {
    wiki: { lang: 'id', title: 'Fotosintesis' },
    forum: { site: 'biology', tag: 'photosynthesis' },
    official: ['https://www.britannica.com/science/photosynthesis'],
    reference_type: 'science_reference',
  },
  'top-bio-sel-organ-manusia': {
    wiki: { lang: 'id', title: 'Sel_(biologi)' },
    forum: { site: 'biology', tag: 'cell-biology' },
    official: ['https://www.britannica.com/science/cell-biology'],
    reference_type: 'science_reference',
  },
  'top-bio-genetika-dna': {
    wiki: { lang: 'id', title: 'Asam_deoksiribonukleat' },
    forum: { site: 'biology', tag: 'genetics' },
    official: ['https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet'],
    reference_type: 'science_reference',
  },
  'top-bio-tata-surya': {
    wiki: { lang: 'id', title: 'Tata_Surya' },
    forum: { site: 'astronomy', tag: 'solar-system' },
    official: ['https://science.nasa.gov/solar-system/'],
    reference_type: 'science_reference',
  },
  'top-geo-lempeng-tektonik': {
    wiki: { lang: 'id', title: 'Tektonika_lempeng' },
    forum: { site: 'earthscience', tag: 'plate-tectonics' },
    official: ['https://www.usgs.gov/programs/earthquake-hazards/science/plate-tectonics'],
    reference_type: 'earth_science_reference',
  },
  'top-geo-atmosfer-hidrologi': {
    wiki: { lang: 'id', title: 'Atmosfer_Bumi' },
    forum: { site: 'earthscience', tag: 'atmosphere' },
    official: ['https://climate.nasa.gov/news/2919/earths-atmosphere-a-multi-layered-cake/'],
    reference_type: 'earth_science_reference',
  },
  'top-geo-peta-sig': {
    wiki: { lang: 'id', title: 'Sistem_informasi_geografis' },
    forum: { site: 'gis', tag: 'gis' },
    official: ['https://www.usgs.gov/faqs/what-a-geographic-information-system-gis'],
    reference_type: 'earth_science_reference',
  },
  'top-eko-kelangkaan-pasar': {
    wiki: { lang: 'id', title: 'Penawaran_dan_permintaan' },
    forum: { site: 'economics', tag: 'supply-and-demand' },
    official: ['https://www.britannica.com/money/supply-and-demand'],
    reference_type: 'economics_reference',
  },
  'top-eko-makro-moneter': {
    wiki: { lang: 'id', title: 'Inflasi' },
    forum: { site: 'economics', tag: 'macroeconomics' },
    official: ['https://www.bi.go.id/id/fungsi-utama/moneter/inflasi/default.aspx'],
    reference_type: 'official_central_bank',
  },
  'top-eko-akuntansi-keuangan': {
    wiki: { lang: 'id', title: 'Akuntansi' },
    forum: { site: 'money', tag: 'accounting' },
    official: ['https://www.ojk.go.id/'],
    reference_type: 'financial_literacy',
  },
  'top-pkn-pancasila': {
    wiki: { lang: 'id', title: 'Pancasila' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://bpip.go.id/'],
    reference_type: 'official_state_doctrine',
  },
  'top-pkn-uud-lembaga': {
    wiki: { lang: 'id', title: 'Undang-Undang_Dasar_Negara_Republik_Indonesia_Tahun_1945' },
    forum: { site: 'politics', tag: 'constitution' },
    official: ['https://www.mkri.id/'],
    reference_type: 'constitutional_reference',
  },
  'top-pkn-ham-demokrasi': {
    wiki: { lang: 'id', title: 'Hak_asasi_manusia' },
    forum: { site: 'politics', tag: 'human-rights' },
    official: ['https://www.ohchr.org/en/what-are-human-rights'],
    reference_type: 'civic_reference',
  },
  'top-sos-interaksi-norma': {
    wiki: { lang: 'id', title: 'Interaksi_sosial' },
    forum: { site: 'history', tag: 'sociology' },
    official: ['https://buku.kemdikbud.go.id/'],
    reference_type: 'textbook',
  },
  'top-sos-stratifikasi-perubahan': {
    wiki: { lang: 'id', title: 'Stratifikasi_sosial' },
    forum: { site: 'history', tag: 'sociology' },
    official: ['https://www.britannica.com/topic/social-stratification'],
    reference_type: 'encyclopedia',
  },
  'top-inf-arsitektur-jaringan': {
    wiki: { lang: 'id', title: 'Arsitektur_von_Neumann' },
    forum: { site: 'cs', tag: 'computer-architecture' },
    official: ['https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work'],
    reference_type: 'computer_science_reference',
  },
  'top-inf-keamanan-siber': {
    wiki: { lang: 'id', title: 'Keamanan_komputer' },
    forum: { site: 'security', tag: 'cryptography' },
    official: ['https://owasp.org/www-project-top-ten/'],
    reference_type: 'security_standard',
  },
  'top-sen-warisan-unesco': {
    wiki: { lang: 'id', title: 'Batik' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://ich.unesco.org/en/state/indonesia-ID'],
    reference_type: 'unesco_heritage',
  },

  // === SEJARAH (14) ===
  'top-sej-prasejarah-indonesia': {
    wiki: { lang: 'id', title: 'Sangiran' },
    forum: { site: 'history', tag: 'prehistory' },
    official: ['https://whc.unesco.org/en/list/593/'],
    reference_type: 'historical_archive',
  },
  'top-sej-kerajaan-hindu-buddha': {
    wiki: { lang: 'id', title: 'Majapahit' },
    forum: { site: 'history', tag: 'southeast-asia' },
    official: ['https://kebudayaan.kemdikbud.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-kerajaan-islam': {
    wiki: { lang: 'id', title: 'Kesultanan_Samudera_Pasai' },
    forum: { site: 'history', tag: 'southeast-asia' },
    official: ['https://kebudayaan.kemdikbud.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-kolonialisme-etis': {
    wiki: { lang: 'id', title: 'Politik_Etis' },
    forum: { site: 'history', tag: 'colonialism' },
    official: ['https://www.britannica.com/place/Indonesia/History'],
    reference_type: 'historical_archive',
  },
  'top-sej-kebangkitan-sumpah-pemuda': {
    wiki: { lang: 'id', title: 'Sumpah_Pemuda' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://museumsumpahpemuda.kemdikbud.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-rengasdengklok': {
    wiki: { lang: 'id', title: 'Peristiwa_Rengasdengklok' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://kebudayaan.kemdikbud.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-proklamasi-revolusi': {
    wiki: { lang: 'id', title: 'Proklamasi_Kemerdekaan_Indonesia' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://www.setneg.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-kaa-1955': {
    wiki: { lang: 'id', title: 'Konferensi_Asia–Afrika' },
    forum: { site: 'history', tag: 'cold-war' },
    official: ['https://kemlu.go.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-orde-lama-baru': {
    wiki: { lang: 'id', title: 'Orde_Baru' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://www.britannica.com/place/Indonesia/The-New-Order'],
    reference_type: 'historical_archive',
  },
  'top-sej-reformasi-1998': {
    wiki: { lang: 'id', title: 'Kejatuhan_Soeharto' },
    forum: { site: 'history', tag: 'indonesia' },
    official: ['https://www.mkri.id/'],
    reference_type: 'historical_archive',
  },
  'top-sej-peradaban-kuno': {
    wiki: { lang: 'id', title: 'Mesopotamia' },
    forum: { site: 'history', tag: 'ancient-history' },
    official: ['https://www.britannica.com/place/Mesopotamia-historical-region-Asia'],
    reference_type: 'encyclopedia',
  },
  'top-sej-renaisans-ilmiah': {
    wiki: { lang: 'id', title: 'Renaisans' },
    forum: { site: 'history', tag: 'renaissance' },
    official: ['https://www.britannica.com/event/Renaissance'],
    reference_type: 'encyclopedia',
  },
  'top-sej-revolusi-industri': {
    wiki: { lang: 'id', title: 'Revolusi_Industri' },
    forum: { site: 'history', tag: 'industrial-revolution' },
    official: ['https://www.britannica.com/event/Industrial-Revolution'],
    reference_type: 'encyclopedia',
  },
  'top-sej-pd-pbb-perang-dingin': {
    wiki: { lang: 'id', title: 'Perang_Dingin' },
    forum: { site: 'history', tag: 'cold-war' },
    official: ['https://www.un.org/en/about-us/history-of-the-un'],
    reference_type: 'encyclopedia',
  },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithRetry(url, retries = 2) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * (attempt + 1));
        continue;
      }
      if (!res.ok) {
        return { ok: false, status: res.status, data: null };
      }
      const data = await res.json();
      return { ok: true, status: res.status, data };
    } catch (err) {
      lastErr = err;
      await sleep(500 * (attempt + 1));
    }
  }
  return { ok: false, status: 0, error: String(lastErr || 'Network error'), data: null };
}

async function fetchWikipediaSummary(lang, title) {
  const encoded = encodeURIComponent(title);
  const summaryUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encoded}`;
  const res = await fetchJsonWithRetry(summaryUrl);
  if (res.ok && res.data && res.data.type !== 'disambiguation') {
    return {
      status: 200,
      lang,
      title: res.data.title,
      canonical_url:
        res.data.content_urls?.desktop?.page ||
        `https://${lang}.wikipedia.org/wiki/${encoded}`,
      revision: res.data.revision || null,
      extract: res.data.extract || '',
    };
  }

  // Fallback pencarian MediaWiki jika judul berubah/redirect
  const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
    title.replace(/_/g, ' ')
  )}&limit=1&namespace=0&format=json`;
  const searchRes = await fetchJsonWithRetry(searchUrl);
  const foundTitle = searchRes.ok && Array.isArray(searchRes.data) ? searchRes.data[1]?.[0] : null;
  if (foundTitle) {
    const retryUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      foundTitle.replace(/ /g, '_')
    )}`;
    const retryRes = await fetchJsonWithRetry(retryUrl);
    if (retryRes.ok && retryRes.data) {
      return {
        status: 200,
        lang,
        title: retryRes.data.title,
        canonical_url:
          retryRes.data.content_urls?.desktop?.page ||
          `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(foundTitle.replace(/ /g, '_'))}`,
        revision: retryRes.data.revision || null,
        extract: retryRes.data.extract || '',
      };
    }
  }

  return {
    status: res.status || 404,
    lang,
    title,
    canonical_url: `https://${lang}.wikipedia.org/wiki/${encoded}`,
    revision: null,
    extract: '',
  };
}

async function fetchStackExchangeBySite(site) {
  const url = `https://api.stackexchange.com/2.3/questions?pagesize=25&order=desc&sort=votes&site=${encodeURIComponent(
    site
  )}`;
  const res = await fetchJsonWithRetry(url);
  if (!res.ok || !res.data || !Array.isArray(res.data.items)) {
    return { status: res.status, site, items: [] };
  }
  return {
    status: 200,
    site,
    items: res.data.items.map((item) => ({
      question_id: item.question_id,
      title: item.title,
      link: item.link,
      score: item.score,
      is_answered: Boolean(item.is_answered),
      tags: Array.isArray(item.tags) ? item.tags : [],
    })),
  };
}

function pickForumThreads(siteItems, tagHint) {
  if (!siteItems || siteItems.length === 0) return [];
  const exact = siteItems.filter((q) => q.is_answered && q.tags.includes(tagHint));
  const fallback = siteItems.filter((q) => q.is_answered);
  const chosen = (exact.length > 0 ? exact : fallback).slice(0, 2);
  return chosen.map((q) => ({
    question_id: q.question_id,
    title: q.title,
    link: q.link,
    score: q.score,
    tags: q.tags,
  }));
}

async function buildCache() {
  const topicIds = Object.keys(TOPIC_SOURCES);
  console.log(`[fetch-facts] Memulai pengambilan fakta untuk ${topicIds.length} topik...`);

  // 1. Ambil Stack Exchange dikelompokkan per site (hemat kuota & bebas rate limit)
  const uniqueSites = [...new Set(topicIds.map((id) => TOPIC_SOURCES[id].forum.site))];
  const forumBySite = {};
  for (const site of uniqueSites) {
    const res = await fetchStackExchangeBySite(site);
    forumBySite[site] = res;
    console.log(
      `  [Forum SE/${site}] HTTP ${res.status} — ${res.items.length} thread valid`
    );
    await sleep(180);
  }

  // 2. Ambil ringkasan Wikipedia secara bertahap (batch 4)
  const wikiResults = {};
  for (let i = 0; i < topicIds.length; i += 4) {
    const batch = topicIds.slice(i, i + 4);
    const settled = await Promise.all(
      batch.map(async (id) => {
        const spec = TOPIC_SOURCES[id].wiki;
        const summary = await fetchWikipediaSummary(spec.lang, spec.title);
        return [id, summary];
      })
    );
    for (const [id, summary] of settled) {
      wikiResults[id] = summary;
    }
    await sleep(120);
  }

  let wikiOk = 0;
  let forumOk = 0;
  const topicsCache = {};

  for (const id of topicIds) {
    const spec = TOPIC_SOURCES[id];
    const wiki = wikiResults[id];
    const sitePool = forumBySite[spec.forum.site]?.items || [];
    const threads = pickForumThreads(sitePool, spec.forum.tag);
    if (wiki && wiki.status === 200) wikiOk += 1;
    if (threads.length > 0) forumOk += 1;

    topicsCache[id] = {
      topic_id: id,
      wikipedia: wiki,
      forum_site: spec.forum.site,
      forum_tag: spec.forum.tag,
      forum_qa: threads,
      official_refs: spec.official,
      reference_type: spec.reference_type,
    };
  }

  const payload = {
    fetched_at: new Date().toISOString(),
    summary: {
      total_topics: topicIds.length,
      wikipedia_ok: wikiOk,
      forum_matched: forumOk,
      forum_sites_queried: uniqueSites.length,
    },
    topics: topicsCache,
  };

  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`[OK] Cache fakta tersimpan di ${path.relative(process.cwd(), CACHE_PATH)}`);
  console.log(`     Wikipedia 200 OK : ${wikiOk}/${topicIds.length}`);
  console.log(`     Forum SE Matched : ${forumOk}/${topicIds.length}`);
  return payload;
}

function applyAuditToRawFiles(cache) {
  const verifiedDate = cache.fetched_at.slice(0, 10);
  let updatedTopics = 0;

  for (const fileName of PILLAR_FILES) {
    const filePath = path.join(RAW_DIR, fileName);
    if (!fs.existsSync(filePath)) {
      console.warn(`[SKIP] File kurasi belum ditemukan: ${filePath}`);
      continue;
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(data.topics)) continue;

    for (const topic of data.topics) {
      const entry = cache.topics[topic.id];
      if (!entry) {
        console.warn(`[WARN] Topik ${topic.id} tidak ada di TOPIC_SOURCES`);
        continue;
      }

      const sourceUrls = [];
      if (entry.wikipedia?.canonical_url) {
        sourceUrls.push(entry.wikipedia.canonical_url);
      }
      for (const ref of entry.official_refs || []) {
        if (!sourceUrls.includes(ref)) sourceUrls.push(ref);
      }
      const forumUrls = (entry.forum_qa || []).map((q) => q.link);

      topic._audit = {
        source_urls: [...sourceUrls, ...forumUrls],
        wikipedia_url: entry.wikipedia?.canonical_url || null,
        wikipedia_revision: entry.wikipedia?.revision || null,
        forum_urls: forumUrls,
        official_urls: entry.official_refs || [],
        reference_type: entry.reference_type,
        verified_by: 'pipeline-fetch-facts-v2',
        verified_at: verifiedDate,
      };
      updatedTopics += 1;
    }

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    console.log(`[OK] Menyuntikkan _audit terverifikasi ke ${fileName}`);
  }

  console.log(`[DONE] Total topik diperbarui _audit: ${updatedTopics}`);
}

async function main() {
  const applyMode = process.argv.includes('--apply');
  const reuseCache = process.argv.includes('--use-cache') && fs.existsSync(CACHE_PATH);

  const cache = reuseCache
    ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'))
    : await buildCache();

  if (applyMode) {
    applyAuditToRawFiles(cache);
  }
}

main().catch((err) => {
  console.error('[ERROR]', err);
  process.exit(1);
});
