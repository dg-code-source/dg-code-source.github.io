/**
 * Contemplative Digital Library — Whole-Site Offline Service Worker
 *
 * Precaches the hub page, local app shell, bundled web fonts, and all four
 * libraries (Spiritual Translations, Mystic Poetry Archive, Religious Songs &
 * Gurbani, and The Sikh Religion, Vol. 1 — Guru Nanak) so the installed PWA
 * works fully offline after one online visit.
 *
 * Online requests are served network-first (falling back to the cached copy),
 * so live content stays fresh. When archive content changes, bump
 * CACHE_VERSION (and update PRECACHE_URLS if files were added or removed) so
 * installed apps download the new offline snapshot.
 */

const CACHE_PREFIX = 'dg-library-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const SCOPE_URL = new URL('./', self.location.href);
const READY_MARKER_URL = new URL('__offline_ready__', SCOPE_URL).href;

const NAV_TIMEOUT_MS = 4000;
const ASSET_TIMEOUT_MS = 12000;
const PRECACHE_CONCURRENCY = 8;
const FONT_CONCURRENCY = 6;

// Stylesheet URLs used by the hub and the four libraries (exact URLs, including queries).
const FONT_CSS_URLS = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Lora:ital,wght@0,400;0,600;1,400&family=Noto+Sans+Devanagari:wght@400;500;600&display=swap',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Inter:wght@300;400;500;600;700&family=Noto+Serif+Devanagari:wght@400;500;600;700;800&family=Rozha+One&display=swap',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Noto+Sans+Devanagari:wght@400;500;600&display=swap',
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&family=Noto+Serif+Devanagari:wght@400;500;600;700&display=swap',
];

// Keep in sync with the live runtime files of the hub and all four libraries.
// Paths are relative to this service worker at the site root.
const PRECACHE_URLS = [
  // Hub (root PWA)
  './',
  'manifest.json',
  'assets/pwa.js',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  // Mystic Poetry Archive
  'mystic-poetry/assets/css/bhaj-govindam.css',
  'mystic-poetry/assets/css/style.css',
  'mystic-poetry/assets/js/app.js',
  'mystic-poetry/assets/js/bhaj-govindam-glossary.js',
  'mystic-poetry/assets/js/bhaj-govindam.js',
  'mystic-poetry/assets/js/hanuman-chalisa-glossary.js',
  'mystic-poetry/assets/js/hanuman-chalisa.js',
  'mystic-poetry/assets/js/shuddhosi-buddhosi-glossary.js',
  'mystic-poetry/assets/js/shuddhosi-buddhosi.js',
  'mystic-poetry/bhaj-govindam.html',
  'mystic-poetry/data/bulleh_shah/kafian_data.js',
  'mystic-poetry/data/bulleh_shah/manifest.js',
  'mystic-poetry/data/hub_manifest.js',
  'mystic-poetry/data/kabir/kabir_data.js',
  'mystic-poetry/data/kabir/kabir_manifest.js',
  'mystic-poetry/data/meerabai/meerabai_data.js',
  'mystic-poetry/data/meerabai/meerabai_manifest.js',
  'mystic-poetry/data/saami/chapters/saami_ang_01_maya.js',
  'mystic-poetry/data/saami/chapters/saami_ang_02_visasi.js',
  'mystic-poetry/data/saami/chapters/saami_ang_03_bhakti.js',
  'mystic-poetry/data/saami/chapters/saami_ang_04_mahabbat.js',
  'mystic-poetry/data/saami/chapters/saami_ang_05_suhagani.js',
  'mystic-poetry/data/saami/chapters/saami_ang_06_avidya.js',
  'mystic-poetry/data/saami/chapters/saami_ang_07_murkha.js',
  'mystic-poetry/data/saami/chapters/saami_ang_08_agyani.js',
  'mystic-poetry/data/saami/chapters/saami_ang_09_bhavna.js',
  'mystic-poetry/data/saami/chapters/saami_ang_10_sadh_mahima.js',
  'mystic-poetry/data/saami/chapters/saami_ang_11_satsang_mahima.js',
  'mystic-poetry/data/saami/chapters/saami_ang_12_gurmukh.js',
  'mystic-poetry/data/saami/chapters/saami_ang_13_ishwar_mahima.js',
  'mystic-poetry/data/saami/chapters/saami_ang_14_upadesh.js',
  'mystic-poetry/data/saami/chapters/saami_ang_15_sika.js',
  'mystic-poetry/data/saami/chapters/saami_ang_16_prema.js',
  'mystic-poetry/data/saami/chapters/saami_ang_17_nehu.js',
  'mystic-poetry/data/saami/chapters/saami_ang_18_ishq_ashiq.js',
  'mystic-poetry/data/saami/saami_manifest.js',
  'mystic-poetry/data/sant_ravidas/ravidas_data.js',
  'mystic-poetry/data/sant_ravidas/ravidas_manifest.js',
  'mystic-poetry/data/sheikh_farid/farid_data.js',
  'mystic-poetry/data/sheikh_farid/farid_manifest.js',
  'mystic-poetry/hanuman-chalisa.html',
  'mystic-poetry/index.html',
  'mystic-poetry/shuddhosi-buddhosi.html',
  // The Sikh Religion, Vol. 1 — Guru Nanak
  'GuruNanak/index.html',
  'GuruNanak/styles.css',
  'GuruNanak/app.js',
  'GuruNanak/site_data/ch/01_front_matter.json',
  'GuruNanak/site_data/ch/02_intro_ch01.json',
  'GuruNanak/site_data/ch/03_intro_ch02.json',
  'GuruNanak/site_data/ch/04_intro_ch03.json',
  'GuruNanak/site_data/ch/05_intro_ch04.json',
  'GuruNanak/site_data/ch/06_intro_ch05.json',
  'GuruNanak/site_data/ch/07_intro_ch06.json',
  'GuruNanak/site_data/ch/08_intro_ch07.json',
  'GuruNanak/site_data/ch/09_life_ch01.json',
  'GuruNanak/site_data/ch/10_life_ch02.json',
  'GuruNanak/site_data/ch/11_life_ch03.json',
  'GuruNanak/site_data/ch/12_life_ch04.json',
  'GuruNanak/site_data/ch/13_life_ch05.json',
  'GuruNanak/site_data/ch/14_life_ch06.json',
  'GuruNanak/site_data/ch/15_life_ch07.json',
  'GuruNanak/site_data/ch/16_life_ch08.json',
  'GuruNanak/site_data/ch/17_life_ch09.json',
  'GuruNanak/site_data/ch/18_life_ch10.json',
  'GuruNanak/site_data/ch/19_life_ch11.json',
  'GuruNanak/site_data/ch/20_life_ch12.json',
  'GuruNanak/site_data/ch/21_life_ch13.json',
  'GuruNanak/site_data/ch/22_life_ch14.json',
  'GuruNanak/site_data/ch/23_life_ch15.json',
  'GuruNanak/site_data/ch/24_life_ch16.json',
  'GuruNanak/site_data/ch/25_life_ch17.json',
  'GuruNanak/site_data/ch/26_japji.json',
  'GuruNanak/site_data/ch/27_asa_ki_war.json',
  'GuruNanak/site_data/ch/28_rahiras.json',
  'GuruNanak/site_data/ch/29_sohila.json',
  'GuruNanak/site_data/ch/30_hymns_sri_rag.json',
  'GuruNanak/site_data/ch/31_hymns_sri_rag_ki_war.json',
  'GuruNanak/site_data/ch/32_hymns_majh_ki_war.json',
  'GuruNanak/site_data/ch/33_hymns_gauri_ashtapadi.json',
  'GuruNanak/site_data/ch/34_hymns_gauri_chhant.json',
  'GuruNanak/site_data/ch/35_hymns_asa_ashtapadi.json',
  'GuruNanak/site_data/ch/36_hymns_asa_chhant.json',
  'GuruNanak/site_data/ch/37_hymns_gujari_ashtapadi.json',
  'GuruNanak/site_data/ch/38_hymns_wadhans_chhant.json',
  'GuruNanak/site_data/ch/39_hymns_wadhans_alahanian.json',
  'GuruNanak/site_data/ch/40_hymns_wadhans_ki_war.json',
  'GuruNanak/site_data/ch/41_hymns_sorath_ashtapadi.json',
  'GuruNanak/site_data/ch/42_hymns_dhanasari_asiitapadi.json',
  'GuruNanak/site_data/ch/43_hymns_dhanasari_chhant.json',
  'GuruNanak/site_data/ch/44_hymns_suhi_ashtapadi.json',
  'GuruNanak/site_data/ch/45_hymns_suhi_chhant.json',
  'GuruNanak/site_data/ch/46_hymns_suhi_ki_war.json',
  'GuruNanak/site_data/ch/47_hymns_ramkali.json',
  'GuruNanak/site_data/ch/48_hymns_ramkali_ki_war_i.json',
  'GuruNanak/site_data/ch/49_hymns_maru_solhe.json',
  'GuruNanak/site_data/ch/50_hymns_maru_ki_war_i.json',
  'GuruNanak/site_data/ch/51_hymns_bhairo.json',
  'GuruNanak/site_data/ch/52_hymns_sarang_ki_war.json',
  'GuruNanak/site_data/ch/53_hymns_malar_ashtapadi.json',
  'GuruNanak/site_data/ch/54_hymns_malar_ki_war.json',
  'GuruNanak/site_data/ch/55_hymns_prabhati_ashtapadi.json',
  'GuruNanak/site_data/ch/56_additional_sloks.json',
  'GuruNanak/site_data/ch/57_colophon.json',
  'GuruNanak/site_data/chapters.json',
  'GuruNanak/site_data/glossary.json',
  'GuruNanak/site_data/search.json',
  // Religious Songs & Gurbani
  'religious-songs/index.html',
  'religious-songs/styles.css',
  'religious-songs/app.js',
  'religious-songs/data.js',
  'religious-songs/gurbani-glossary.js',
  'religious-songs/gurbani-lyrics.md',
  'religious-songs/bhajan-lyrics.md',
  'religious-songs/assets/favicon.svg',
  'religious-songs/data/shabads.json',
  // Spiritual Translations
  'spiritual-translations/assets/app.js',
  'spiritual-translations/assets/styles.css',
  'spiritual-translations/catalog.json',
  'spiritual-translations/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/01-fragments-of-a-teaching/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/02-a-gift-of-dhamma/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/03-dhamma-nature/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/04-the-two-faces-of-reality/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/05-the-training-of-the-heart/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/06-living-with-the-cobra/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/07-reading-the-natural-mind/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/08-just-do-it/index.html',
  'spiritual-translations/t/01-ajahn-chah/01-bodhinyana/09-questions-and-answers/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/01-training-this-mind/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/02-on-meditation/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/03-the-path-in-harmony/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/04-the-middle-way-within/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/05-the-peace-beyond/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/06-opening-the-dhamma-eye/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/07-convention-and-liberation/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/08-no-abiding/index.html',
  'spiritual-translations/t/01-ajahn-chah/02-a-taste-of-freedom/09-right-view-the-place-of-coolness/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/01-making-the-heart-good/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/02-why-are-we-here/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/03-our-real-home/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/04-the-four-noble-truths/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/05-meditation/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/06-living-in-the-world-with-dhamma/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/07-tuccho-pothila-venerable-empty-scripture/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/08-still-flowing-water/index.html',
  'spiritual-translations/t/01-ajahn-chah/03-living-dhamma/09-toward-the-unconditioned/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/01-dhamma-fighting/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/02-understanding-vinaya/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/03-maintaining-the-standard/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/04-right-practice-steady-practice/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/05-samma-samadhi-detachment-within-activity/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/06-the-flood-of-sensuality/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/07-in-the-dead-of-night/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/08-sense-contact-the-fount-of-wisdom/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/09-not-sure-the-standard-of-the-noble-ones/index.html',
  'spiritual-translations/t/01-ajahn-chah/04-food-for-the-heart/10-transcendence/index.html',
  'spiritual-translations/t/01-ajahn-chah/05-the-path-to-peace/01-the-path-to-peace/index.html',
  'spiritual-translations/t/01-ajahn-chah/05-the-path-to-peace/02-evening-sitting/index.html',
  'spiritual-translations/t/01-ajahn-chah/06-clarity-of-insight/01-clarity-of-insight/index.html',
  'spiritual-translations/t/01-ajahn-chah/06-clarity-of-insight/02-suffering-on-the-road/index.html',
  'spiritual-translations/t/01-ajahn-chah/07-unshakeable-peace/01-unshakeable-peace/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/01-about-being-careful/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/02-it-can-be-done/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/03-monastery-of-confusion/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/04-understanding-dukkha/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/05-wholehearted-training/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/06-knowing-the-world/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/07-the-dhamma-goes-westward/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/08-listening-beyond-words/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/09-right-restraint/index.html',
  'spiritual-translations/t/01-ajahn-chah/08-everything-is-teaching-us/10-even-one-word-is-enough/index.html',
  'spiritual-translations/t/01-ajahn-chah/09-a-tree-in-a-forest/01-the-pierced-football/index.html',
  'spiritual-translations/t/01-ajahn-chah/09-a-tree-in-a-forest/02-a-leaking-roof/index.html',
  'spiritual-translations/t/01-ajahn-chah/09-a-tree-in-a-forest/03-trees-in-the-forest/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/01-doctor-and-medicine/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/02-reaching-home/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/03-damming-wild-water/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/04-dirty-vs-clean-clothes/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/05-colored-rain-water/index.html',
  'spiritual-translations/t/01-ajahn-chah/10-dhamma-similes/06-training-animals/index.html',
  'spiritual-translations/t/01-ajahn-chah/11-short-stories/01-a-gust-of-wind/index.html',
  'spiritual-translations/t/01-ajahn-chah/11-short-stories/02-study-and-practice-true-learning/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/01-restlessness/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/02-sense-consciousness-and-pure-consciousness/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/03-thinking-makes-it-so/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/04-consciousness-is-not-in-the-body/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/05-are-you-a-slave-to-your-imagination/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/06-continuous-reflection-its-like-this/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/07-life-is-not-about-how-things-should-be/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/08-relaxed-attention/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/09-reflective-vinaya/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/10-samma-samadhi/index.html',
  'spiritual-translations/t/02-ajahn-sumedho/11-what-is-the-purpose-and-meaning-of-worldly-life/index.html',
  'spiritual-translations/t/03-ajahn-sucitto/01-touching-the-truth-bodily-presence/index.html',
  'spiritual-translations/t/04-ajahn-jayasaro/01-the-practice-of-observation/index.html',
  'spiritual-translations/t/04-ajahn-jayasaro/02-daughters-and-sons/index.html',
  'spiritual-translations/t/05-ven-ajahn-panna/01-the-tornado-of-self/index.html',
  'spiritual-translations/t/06-lp-piak/01-how-to-enter-the-stream/index.html',
  'spiritual-translations/t/07-ram-dass/01-accepting-life-as-it-is/index.html',
  'spiritual-translations/t/07-ram-dass/02-becoming-ram-dass/index.html',
  'spiritual-translations/t/07-ram-dass/03-beyond-success/index.html',
  'spiritual-translations/t/07-ram-dass/04-no-such-thing-as-mundane/index.html',
  'spiritual-translations/t/07-ram-dass/05-price-of-fear/index.html',
  'spiritual-translations/t/07-ram-dass/06-seasons-of-our-lives/index.html',
  'spiritual-translations/t/07-ram-dass/07-sleep-within-sleep-within-sleep/index.html',
  'spiritual-translations/t/07-ram-dass/08-who-am-i-mein-kaun-hoon/index.html',
  'spiritual-translations/t/07-ram-dass/09-meditation-practice/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/01-faults-55c55/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/02-8bd27/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/03-d34d8/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/04-26711/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/05-8de21/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/06-cdc76/index.html',
  'spiritual-translations/t/08-swami-sharnanandji/07-9013d/index.html',
  'spiritual-translations/t/09-sri-ramana-maharshi/01-teachings-on-self-liberation/index.html',
  'spiritual-translations/t/10-sri-annamalai-swami/01-the-thoughtfree-state/index.html',
  'spiritual-translations/t/11-j-krishnamurti/01-one-truth-the-mind-cannot-accept/index.html',
  'spiritual-translations/t/12-david-bohm/01-1990-seminar-saturday-afternoon/index.html',
  'spiritual-translations/t/12-david-bohm/02-representation-and-presentation/index.html',
  'spiritual-translations/t/13-jetsunma-tenzin-palmo/01-the-eight-worldly-concerns/index.html',
  'spiritual-translations/t/14-life-of-buddha/01-20-stories-of-the-buddha/index.html',
  'spiritual-translations/t/15-canonical-events/01-the-mango-tree-aam-ka-ped/index.html',
];

function cacheKey(path) {
  return new URL(path, SCOPE_URL).href;
}

async function cacheResponse(cache, key, response) {
  // Cached responses are matched by URL only. Strip Vary (Google Fonts CSS
  // varies on Sec-Fetch-* headers that differ between install and page requests)
  // and encoding headers (browser fetch bodies are already decoded).
  if (response.type === 'opaque') {
    await cache.put(key, response);
    return;
  }
  const headers = new Headers(response.headers);
  headers.delete('Vary');
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  headers.delete('Transfer-Encoding');
  headers.delete('Connection');
  const clean = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  await cache.put(key, clean);
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runPool(items, limit, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  });
  await Promise.all(runners);
}

async function broadcast(message) {
  if (!self.clients || typeof self.clients.matchAll !== 'function') return;
  try {
    const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
    for (const client of clients) {
      client.postMessage(message);
    }
  } catch (error) {
    // Progress and ready notifications are best-effort.
  }
}

async function fetchWithRetry(url, init, attempts) {
  let lastError = null;
  for (let attempt = 0; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, init);
      if (response && response.ok) return response;
      lastError = new Error(`HTTP ${response ? response.status : 'error'} for ${url}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt < attempts) {
      await delay(600 * (attempt + 1));
    }
  }
  throw lastError || new Error(`Failed to fetch ${url}`);
}

async function precacheCore(cache) {
  const urls = PRECACHE_URLS.map(cacheKey);
  const total = urls.length;
  let done = 0;

  await runPool(urls, PRECACHE_CONCURRENCY, async (url) => {
    const response = await fetchWithRetry(url, { cache: 'reload', credentials: 'same-origin' }, 2);
    await cacheResponse(cache, url, response);
    done += 1;
    if (done % 12 === 0 || done === total) {
      broadcast({ type: 'OFFLINE_PROGRESS', cached: done, total });
    }
  });
}

async function precacheFonts(cache) {
  const fontUrls = new Set();

  for (const cssUrl of FONT_CSS_URLS) {
    try {
      const response = await fetchWithRetry(cssUrl, { mode: 'cors', cache: 'reload' }, 2);
      const css = await response.clone().text();
      await cacheResponse(cache, cssUrl, response);
      const matches = css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g);
      for (const match of matches) {
        const fontUrl = match[1].replace(/^['"]|['"]$/g, '');
        if (fontUrl) fontUrls.add(fontUrl);
      }
    } catch (error) {
      console.warn('[SW] Could not precache font stylesheet:', cssUrl, error);
    }
  }

  await runPool(Array.from(fontUrls), FONT_CONCURRENCY, async (fontUrl) => {
    try {
      const response = await fetchWithRetry(fontUrl, { mode: 'cors', cache: 'reload' }, 2);
      await cacheResponse(cache, fontUrl, response);
    } catch (error) {
      console.warn('[SW] Could not precache font file:', fontUrl, error);
    }
  });
}

let cacheBuildPromise = null;

async function buildCache() {
  if (cacheBuildPromise) return cacheBuildPromise;
  cacheBuildPromise = (async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      await precacheCore(cache);
      // Fonts are best-effort; the libraries have system-font fallbacks.
      await precacheFonts(cache);
      // Written last so GET_OFFLINE_STATUS only reports ready for a complete snapshot.
      await cache.put(READY_MARKER_URL, new Response(CACHE_VERSION, {
        headers: { 'Content-Type': 'text/plain' },
      }));
    } finally {
      cacheBuildPromise = null;
    }
  })();
  return cacheBuildPromise;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await buildCache();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
        .map((name) => caches.delete(name))
    );
    await self.clients.claim();
    await broadcast({ type: 'OFFLINE_READY', version: CACHE_VERSION });
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};

  if (data.type === 'CACHE_LIBRARY') {
    event.waitUntil((async () => {
      try {
        await buildCache();
        await broadcast({ type: 'OFFLINE_READY', version: CACHE_VERSION });
      } catch (error) {
        console.warn('[SW] Rebuilding the offline cache failed:', error);
        await broadcast({ type: 'OFFLINE_FAILED', version: CACHE_VERSION });
      }
    })());
    return;
  }

  if (data.type !== 'GET_OFFLINE_STATUS') return;

  event.waitUntil((async () => {
    let ready = false;
    let entries = 0;
    try {
      if (await caches.has(CACHE_NAME)) {
        const cache = await caches.open(CACHE_NAME);
        entries = (await cache.keys()).length;
        const marker = await cache.match(READY_MARKER_URL);
        ready = Boolean(marker) && (await marker.text()) === CACHE_VERSION;
      }
    } catch (error) {
      ready = false;
    }
    const payload = {
      type: 'OFFLINE_STATUS',
      ready,
      entries,
      version: CACHE_VERSION,
      cacheName: CACHE_NAME,
    };
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage(payload);
    } else if (event.source && event.source.postMessage) {
      event.source.postMessage(payload);
    }
  })());
});

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Network timeout'));
    }, timeoutMs);

    fetch(request).then((response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(response);
    }, (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    });
  });
}

async function matchNavigation(cache, requestUrl) {
  const url = new URL(requestUrl);
  url.hash = '';
  url.search = '';
  const base = url.href;
  const candidates = [base];

  if (url.pathname.endsWith('/')) {
    candidates.push(base + 'index.html');
  } else if (url.pathname.endsWith('/index.html')) {
    candidates.push(base.slice(0, -'index.html'.length));
  } else if (!/\.[a-z0-9]+$/i.test(url.pathname)) {
    candidates.push(base + '/');
    candidates.push(base + '/index.html');
  }

  for (const candidate of candidates) {
    const cached = await cache.match(candidate);
    if (cached) return cached;
  }
  return null;
}

async function handleNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  let networkResponse = null;

  if (self.navigator.onLine !== false) {
    try {
      networkResponse = await fetchWithTimeout(request, NAV_TIMEOUT_MS);
      if (networkResponse && networkResponse.ok) return networkResponse;
    } catch (error) {
      // Offline or slow connection: serve the precached page.
    }
  }

  const cached = await matchNavigation(cache, request.url);
  if (cached) return cached;
  if (networkResponse) return networkResponse;

  const hub = await cache.match(cacheKey('./'));
  if (hub) return hub;
  return offlineFallbackResponse();
}

async function handleSameOriginRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  let networkResponse = null;

  if (self.navigator.onLine !== false) {
    try {
      networkResponse = await fetchWithTimeout(request, ASSET_TIMEOUT_MS);
      if (networkResponse && (networkResponse.ok || networkResponse.status < 500)) {
        return networkResponse;
      }
    } catch (error) {
      // Offline or slow connection: serve the precached file.
    }
  }

  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  if (networkResponse) return networkResponse;
  return Response.error();
}

async function handleFontRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      cacheResponse(cache, request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

function offlineFallbackResponse() {
  const scopePath = SCOPE_URL.pathname;
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Offline — Contemplative Digital Library</title>' +
    '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1.5rem;' +
    'background:#faf8f4;color:#221f1a;font-family:system-ui,sans-serif;text-align:center}' +
    'a{color:#8c4f13;font-weight:600}</style></head><body><main>' +
    '<h1>Page not cached</h1><p>This page isn\'t part of the offline snapshot yet.</p>' +
    '<p><a href="' + scopePath + '">Open Contemplative Digital Library</a></p>' +
    '</main></body></html>';
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(handleNavigation(request));
    } else {
      event.respondWith(handleSameOriginRequest(request));
    }
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(handleFontRequest(request));
  }
});
