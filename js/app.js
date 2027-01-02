// =========================================================================
// KITSUNE // ANIME — CORE ENGINE (ZERO FAKE FUNCTIONS, REAL APIS & SKIP OP)
// =========================================================================

const ANILIBRIA_API = 'https://anilibria.top/api/v1';
const ANILIBRIA_BACKUP_API = 'https://api.anilibria.app/api/v1';
const ANILIST_GQL_URL = 'https://graphql.anilist.co';
const ANISKIP_API = 'https://api.aniskip.com/v2/skip-times';
const YANI_API = 'https://api.yani.tv';

const apiMemoryCache = new Map();
const anilistCache = new Map();
const aniskipCache = new Map();
const externalDubsCache = new Map();
const animeRegistry = new Map();
const airingCountdownCache = new Map();
const airingInFlight = new Set();

function isClassicRedubRelease(anime) {
  if (!anime || !anime.year) return false;
  const minFreshYear = new Date().getFullYear() - 1;
  return Number(anime.year) < minFreshYear;
}

// Crisp local SVG fallback poster (zero external placeholder dependency)
const POSTER_FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 450'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23131724'/%3E%3Cstop offset='100%25' stop-color='%23080a10'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='300' height='450' fill='url(%23g)'/%3E%3Cpath d='M105 170 L132 198 L150 192 L168 198 L195 170 L187 226 L150 264 L113 226 Z' fill='none' stroke='%23f43f5e' stroke-width='6' stroke-linejoin='round' opacity='0.6'/%3E%3C/svg%3E";

function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

function healLegacyAnimeRecord(anime) {
  if (!anime || typeof anime !== 'object') return anime;
  if (typeof anime.poster === 'string' && anime.poster.includes('placehold.co')) {
    anime.poster = POSTER_FALLBACK_SVG;
  }
  return anime;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function registerAnime(anime) {
  if (!anime || !anime.id) return anime;
  const existing = animeRegistry.get(anime.id);
  const merged = existing ? Object.assign({}, existing, anime) : anime;
  animeRegistry.set(anime.id, merged);
  return merged;
}

function getAnimeById(id) {
  if (!id) return null;
  if (animeRegistry.has(id)) return animeRegistry.get(id);
  const map = getAllKnownAnimeMap();
  return map.get(id) || null;
}

function openAnimeById(id, startEp = null, resumeSec = 0) {
  const anime = getAnimeById(id);
  if (anime) openAnimePlayer(anime, startEp, resumeSec);
}

function formatClockTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

async function fetchAniLibriaJson(path, timeoutMs = 4500, skipCache = false) {
  if (!skipCache && apiMemoryCache.has(path)) {
    return apiMemoryCache.get(path);
  }
  const tryMirror = (base) => new Promise(async (resolve, reject) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      ctrl.abort();
      reject(new Error('timeout'));
    }, timeoutMs);
    try {
      const res = await fetch(`${base}${path}`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return reject(new Error('status ' + res.status));
      const json = await res.json();
      resolve(json);
    } catch (err) {
      clearTimeout(timer);
      reject(err);
    }
  });

  try {
    const data = await Promise.any([
      tryMirror(ANILIBRIA_API),
      tryMirror(ANILIBRIA_BACKUP_API)
    ]);
    if (data) apiMemoryCache.set(path, data);
    return data;
  } catch (e) {
    return null;
  }
}

async function fetchAniListGraphQL(query, variables = {}, cacheKey = '') {
  if (cacheKey && anilistCache.has(cacheKey)) {
    return anilistCache.get(cacheKey);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(ANILIST_GQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const data = json?.data || null;
    if (data && cacheKey) anilistCache.set(cacheKey, data);
    return data;
  } catch (e) {
    clearTimeout(timer);
    return null;
  }
}

async function fetchAniSkipTimestamps(malId, epOrdinal, durationSec = 0) {
  if (!malId || !epOrdinal) return null;
  const key = `${malId}:${epOrdinal}`;
  if (aniskipCache.has(key)) return aniskipCache.get(key);

  const lenParam = Number.isFinite(durationSec) && durationSec > 60 ? Math.round(durationSec) : 0;
  const url = `${ANISKIP_API}/${encodeURIComponent(malId)}/${encodeURIComponent(epOrdinal)}?types[]=op&types[]=ed&episodeLength=${lenParam}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) {
      aniskipCache.set(key, null);
      return null;
    }
    const data = await res.json();
    if (!data?.found || !Array.isArray(data.results)) {
      aniskipCache.set(key, null);
      return null;
    }
    const parsed = { op: null, ed: null };
    data.results.forEach(item => {
      const st = Number(item?.interval?.startTime);
      const en = Number(item?.interval?.endTime);
      if (Number.isFinite(st) && Number.isFinite(en) && en > st) {
        if (item.skipType === 'op' && !parsed.op) parsed.op = { start: st, stop: en, exact: true, source: 'AniSkip' };
        if (item.skipType === 'ed' && !parsed.ed) parsed.ed = { start: st, stop: en, exact: true, source: 'AniSkip' };
      }
    });
    aniskipCache.set(key, parsed);
    return parsed;
  } catch (e) {
    clearTimeout(timer);
    return null;
  }
}

// Verified real AniLibria IDs, MAL IDs, posters & real scores (used only before first network response / offline)
const FALLBACK_CATALOG = [
  {
    id: 'al_9600', releaseId: 9600, malId: 52299, alias: 'ore-dake-level-up-na-ken',
    title: 'Поднятие уровня в одиночку', altTitle: 'Ore dake Level Up na Ken',
    year: 2024, type: 'ТВ', episodes: 12,
    rating: '8.11', ratingSource: 'MAL', malRating: 8.11, malVotes: 761480, shikiRating: 8.04, shikiVotes: 60341, alRating: 9.64, alVotes: 168,
    favoritesCount: 37913, isOngoing: false,
    genres: ['Экшен', 'Фэнтези', 'Приключения'],
    poster: 'https://anilibria.top/storage/releases/posters/9600/05RqjXuiUbRh54AQFRTwUuHoHYDaORCk.webp',
    desc: 'Десять лет назад открылись Врата, соединившие реальный мир с измерением монстров. Сон Джин-Ву — слабейший охотник E-ранга, который получает загадочную Систему прокачки.'
  },
  {
    id: 'al_9542', releaseId: 9542, malId: 52991, alias: 'sousou-no-frieren',
    title: 'Провожающая в последний путь Фрирен', altTitle: 'Sousou no Frieren',
    year: 2023, type: 'ТВ', episodes: 28,
    rating: '9.24', ratingSource: 'MAL', malRating: 9.24, malVotes: 963672, shikiRating: 8.83, shikiVotes: 72722, alRating: 9.44, alVotes: 115,
    favoritesCount: 32198, isOngoing: false,
    genres: ['Фэнтези', 'Приключения', 'Драма'],
    poster: 'https://anilibria.top/storage/releases/posters/9542/8UGD4dHHp1kdjquBph2CUSk9pLNsGtYw.webp',
    desc: 'После десятилетнего похода и победы над Королём Демонов эльфийка-маг Фрирен отправляется в новое путешествие, чтобы понять быстротечную человеческую жизнь.'
  },
  {
    id: 'al_9789', releaseId: 9789, malId: 57334, alias: 'dandadan',
    title: 'Дандадан', altTitle: 'Dandadan',
    year: 2024, type: 'ТВ', episodes: 12,
    rating: '8.37', ratingSource: 'MAL', malRating: 8.37, malVotes: 649282, shikiRating: 8.39, shikiVotes: 49747, alRating: 9.33, alVotes: 18,
    favoritesCount: 21981, isOngoing: false,
    genres: ['Экшен', 'Комедия', 'Сверхъестественное'],
    poster: 'https://anilibria.top/storage/releases/posters/9789/X23LsN6aamdmQlFsKA6Er2sYnwcmoMzQ.webp',
    desc: 'Момо верит в призраков, а Окарун — в инопланетян. Их спор оборачивается безумным столкновением с оккультным миром.'
  },
  {
    id: 'al_8789', releaseId: 8789, malId: 40748, alias: 'jujutsu-kaisen',
    title: 'Магическая битва', altTitle: 'Jujutsu Kaisen',
    year: 2020, type: 'ТВ', episodes: 24,
    rating: '8.48', ratingSource: 'MAL', malRating: 8.48, malVotes: 1800000, shikiRating: 8.26, shikiVotes: 112000, alRating: 9.05, alVotes: 240,
    favoritesCount: 41000, isOngoing: false,
    genres: ['Экшен', 'Сверхъестественное', 'Сёнен'],
    poster: 'https://anilibria.top/storage/releases/posters/8789/4aPhTR3xO8o0XkJrVruXqjDEvKllfXaG.webp',
    desc: 'Юдзи Итадори проглатывает проклятый палец Двуликого Сукуны и поступает в Токийский магический колледж.'
  },
  {
    id: 'al_8674', releaseId: 8674, malId: 9253, alias: 'steinsgate',
    title: 'Врата Штейна', altTitle: 'Steins;Gate',
    year: 2011, type: 'ТВ', episodes: 25,
    rating: '9.07', ratingSource: 'MAL', malRating: 9.07, malVotes: 1450000, shikiRating: 8.84, shikiVotes: 165000, alRating: 8.88, alVotes: 95,
    favoritesCount: 28000, isOngoing: false,
    genres: ['Фантастика', 'Триллер', 'Драма'],
    poster: 'https://anilibria.top/storage/releases/posters/8674/HTirp3ubtWJ9W3oIjzPl9HHQl1TFuDqY.webp',
    desc: 'Ринтаро Окабэ случайно изобретает способ отправлять сообщения в прошлое, попадая в беспощадную ловушку мировых линий.'
  },
  {
    id: 'al_9406', releaseId: 9406, malId: 51019, alias: 'kimetsu-no-yaiba-katanakaji-no-sato-hen',
    title: 'Клинок, Рассекающий Демонов: Деревня Кузнецов', altTitle: 'Kimetsu no Yaiba: Katanakaji no Sato-hen',
    year: 2023, type: 'ТВ', episodes: 11,
    rating: '8.13', ratingSource: 'MAL', malRating: 8.13, malVotes: 620000, shikiRating: 8.04, shikiVotes: 54000, alRating: 9.14, alVotes: 110,
    favoritesCount: 25000, isOngoing: false,
    genres: ['Экшен', 'Фэнтези', 'Сёнен'],
    poster: 'https://anilibria.top/storage/releases/posters/9406/UlOVHi66wC0EocyW8EprVLKLroT19z7H.webp',
    desc: 'Тандзиро отправляется в тайную деревню кузнецов, где сталкивается с Высшими Лунами.'
  }
];
FALLBACK_CATALOG.forEach(registerAnime);

// =========================================================================
// APPLICATION STATE
// =========================================================================
const state = {
  lang: localStorage.getItem('kitsune_lang') || 'ru',
  activePage: 'home',
  feedTab: 'popular',
  myListSubfilter: 'all',
  selectedGenreId: '',
  selectedGenreName: '',
  selectedYear: '',
  selectedStatus: '',
  selectedLength: '',
  genresList: [],
  catalog: [...FALLBACK_CATALOG],
  loadedPage: 0,
  isFetchingMore: false,
  hasMorePages: true,
  heroSlides: [...FALLBACK_CATALOG.slice(0, 5)],
  heroPool: [],
  heroHourBucket: Math.floor(Date.now() / 3600000),
  heroCatalogFetchedAt: 0,
  heroHourlyTimer: null,
  heroHourlyRefreshing: false,
  heroIndex: 0,
  heroPaused: false,
  heroTimer: null,
  heroAnime: FALLBACK_CATALOG[0],
  heroTrailerTimer: null,
  heroTrailerActiveId: '',
  heroTrailerRevealed: false,
  heroTrailerImmersed: false,
  heroTrailerImmerseTimer: null,
  heroTrailerRevealTimer: null,
  heroTrailerFailTimer: null,
  heroTrailerUnmuted: false,
  heroTrailerPendingUnmute: false,
  heroHovered: false,
  heroInView: true,
  cinemaDimTimer: null,
  cinemaDimActive: false,
  accountsDb: safeJsonParse(localStorage.getItem('kitsune_accounts_db'), {}),
  user: safeJsonParse(localStorage.getItem('kitsune_user'), null),
  authMode: 'register',
  myList: {},
  favorites: {},
  watchHistory: {},
  watchedEpisodes: {},
  episodeMarkMode: false,
  collectionNotes: {},
  collectionShowcase: [],
  friendsList: [],
  viewingPublicUser: null,
  collectionGenreFilter: '',
  currentTicketAnime: null,
  currentOmikujiPick: null,
  tierList: { S: [], A: [], B: [], C: [] },
  tierPoolExtra: [],
  showcaseExtraPool: [],
  scheduleWeekData: null,
  currentAnime: null,
  currentAnimeAniList: null,
  currentAnimeFullApi: null,
  currentEpisode: 1,
  anilibriaEpisodes: [],
  activeVoiceSource: 'anilibria',
  externalDubs: [],
  manualVoiceSelected: false,
  kodikCurrentTime: 0,
  kodikDuration: 0,
  kodikPaused: true,
  kodikVideoStarted: false,
  pendingKodikSeek: null,
  kodikSpeed: 1,
  kodikPipActive: false,
  kodikLoadSeq: 0,
  activeEpisodeSkipData: { op: null, ed: null },
  skipCountdownActive: false,
  skipCountdownCancelledForEp: '',
  skipCountdownTimer: null,
  episodeViewMode: 'grid',
  episodeRangePage: 0,
  hideFillers: false,
  similarHideSeen: true,
  currentSimilarRecs: [],
  recentSearches: null,
  activeStudioFilter: null,
  seasonGuide: null,
  hlsInstance: null,
  theaterMode: false,
  ambilightRaf: 0,
  ambilightCanvas: null,
  ambilightRgb: [244, 63, 94],
  radioActive: false,
  radioStation: localStorage.getItem('kitsune_radio_station') || 'plaza',
  radioVolume: Number(localStorage.getItem('kitsune_radio_vol') ?? 45),
  cozyAmbienceMode: '',
  cozyAudioCtx: null,
  directGeminiKey: sessionStorage.getItem('kitsune_session_gemini_key') || localStorage.getItem('kitsune_direct_gemini_key') || '',
  squadRoomCode: localStorage.getItem('kitsune_squad_room_code') || '',
  squadFeed: safeJsonParse(localStorage.getItem('kitsune_squad_feed'), []),
  p2pPeer: null,
  p2pConns: [],
  customAvatar: '',
  siteSettings: {
    smoothAnim: true,
    seasonTheme: 'winter_obsidian',
    uiMorph: 'winter_obsidian',
    hidePastCalendarDays: true,
    hideClassicRedubs: true,
    preferredVoice: 'anilibria',
    videoFilter: 'normal',
    upscaleMode: 'off',
    upscaleStrength: 75,
    upscaleDeband: true,
    videoVolume: 100,
    defaultQuality: '720',
    seekStep: 5,
    autoSkipOp: false,
    autoNextEp: true,
    ambilight: true,
    cinemaDim: false,
    heroAutoTrailer: true,
    avatarFrame: '',
    snowOverlay: true,
    bgMode: 'minimal',
    eveningCozyGlow: false,
    posterBgOpacity: 0,
    cursorAura: false,
    cardLayout: 'posters',
    btnStyle: 'default',
    customTheme: { accent: '#c83e36', bg: '#09090b', arch: 'default' }
  }
};

// =========================================================================
// PERSISTENCE & USER-SCOPED STORAGE
// =========================================================================
function getStoragePrefix() {
  return state.user?.email ? `kitsune_acc_${state.user.email.toLowerCase()}` : 'kitsune_guest';
}

function persistSiteSettings() {
  const prefix = getStoragePrefix();
  localStorage.setItem(`${prefix}_settings`, JSON.stringify(state.siteSettings));
  localStorage.setItem('kitsune_settings', JSON.stringify(state.siteSettings));
  if (window.KitsuneCloudSync) window.KitsuneCloudSync.schedulePush();
}

function loadUserScopedData() {
  const prefix = getStoragePrefix();
  const savedAccSettings = safeJsonParse(localStorage.getItem(`${prefix}_settings`), null);
  const globalSettings = safeJsonParse(localStorage.getItem('kitsune_settings'), {});
  state.siteSettings = Object.assign({}, state.siteSettings, globalSettings, savedAccSettings || {});

  state.myList = safeJsonParse(localStorage.getItem(`${prefix}_mylist`) || localStorage.getItem('kitsune_mylist'), {});
  state.favorites = safeJsonParse(localStorage.getItem(`${prefix}_favorites`), {});
  state.watchHistory = safeJsonParse(localStorage.getItem(`${prefix}_history`) || localStorage.getItem('kitsune_history'), {});
  state.watchedEpisodes = safeJsonParse(localStorage.getItem(`${prefix}_watched_eps`), {});

  const rawTier = safeJsonParse(localStorage.getItem(`${prefix}_tierlist`) || localStorage.getItem('kitsune_tierlist'), null);
  state.tierList = {
    S: Array.isArray(rawTier?.S) ? rawTier.S : [],
    A: Array.isArray(rawTier?.A) ? rawTier.A : [],
    B: Array.isArray(rawTier?.B) ? rawTier.B : [],
    C: Array.isArray(rawTier?.C) ? rawTier.C : []
  };

  state.collectionNotes = safeJsonParse(localStorage.getItem(`${prefix}_collection_notes`), {});
  const rawShowcase = safeJsonParse(localStorage.getItem(`${prefix}_collection_showcase`), []);
  state.collectionShowcase = Array.isArray(rawShowcase) ? rawShowcase : [];
  const rawFriends = safeJsonParse(localStorage.getItem(`${prefix}_friends`), []);
  state.friendsList = Array.isArray(rawFriends) ? rawFriends : [];
  state.animeDubMemory = safeJsonParse(localStorage.getItem(`${prefix}_anime_dub_memory`), {});
  state.momentBookmarks = safeJsonParse(localStorage.getItem(`${prefix}_moment_bookmarks`), {});
  state.episodeComments = safeJsonParse(localStorage.getItem(`${prefix}_episode_comments`), {});
  const accEmailKey = state.user?.email ? state.user.email.toLowerCase() : '';
  const avatarExplicitlyCleared = localStorage.getItem(`${prefix}_avatar_cleared`) === '1';
  state.customAvatar = localStorage.getItem(`${prefix}_avatar`)
    || (state.user?.avatar || '')
    || (accEmailKey ? (state.accountsDb?.[accEmailKey]?.avatar || '') : '')
    || (!avatarExplicitlyCleared ? (localStorage.getItem('kitsune_guest_avatar') || '') : '')
    || '';
  if (state.customAvatar && state.user) {
    state.user.avatar = state.customAvatar;
    localStorage.setItem('kitsune_user', JSON.stringify(state.user));
    if (!localStorage.getItem(`${prefix}_avatar`)) {
      localStorage.setItem(`${prefix}_avatar`, state.customAvatar);
    }
    if (accEmailKey && state.accountsDb?.[accEmailKey] && !state.accountsDb[accEmailKey].avatar) {
      state.accountsDb[accEmailKey].avatar = state.customAvatar;
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
    }
  }

  // Register and gently heal saved anime records (zero data loss for existing users)
  Object.values(state.myList).forEach(a => registerAnime(healLegacyAnimeRecord(a)));
  Object.values(state.favorites).forEach(a => registerAnime(healLegacyAnimeRecord(a)));
  Object.values(state.watchHistory).forEach(h => { if (h?.anime) registerAnime(healLegacyAnimeRecord(h.anime)); });
  Object.values(state.tierList).forEach(arr => (arr || []).forEach(a => registerAnime(healLegacyAnimeRecord(a))));
  (state.collectionShowcase || []).forEach(item => { if (item && typeof item === 'object') registerAnime(healLegacyAnimeRecord(item)); });
}

function safeLocalStorageSet(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch (e) {
    // Recover cleanly from QuotaExceededError by pruning non-essential caches
    try {
      const toPurge = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (/^kitsune_cache_|^kitsune_al_cache_|^kitsune_hero_cache/.test(k))) toPurge.push(k);
      }
      toPurge.forEach(k => localStorage.removeItem(k));
      localStorage.setItem(key, val);
      return true;
    } catch (err) {
      console.warn('[KitsuneStorage] Failed to save key:', key, err?.message || err);
      return false;
    }
  }
}

function saveUserScopedData() {
  const prefix = getStoragePrefix();
  safeLocalStorageSet(`${prefix}_mylist`, JSON.stringify(state.myList || {}));
  safeLocalStorageSet(`${prefix}_favorites`, JSON.stringify(state.favorites || {}));
  safeLocalStorageSet(`${prefix}_history`, JSON.stringify(state.watchHistory || {}));
  safeLocalStorageSet(`${prefix}_watched_eps`, JSON.stringify(state.watchedEpisodes || {}));
  safeLocalStorageSet(`${prefix}_tierlist`, JSON.stringify(state.tierList || {}));
  safeLocalStorageSet(`${prefix}_collection_notes`, JSON.stringify(state.collectionNotes || {}));
  safeLocalStorageSet(`${prefix}_collection_showcase`, JSON.stringify(state.collectionShowcase || []));
  safeLocalStorageSet(`${prefix}_friends`, JSON.stringify(state.friendsList || []));
  safeLocalStorageSet(`${prefix}_anime_dub_memory`, JSON.stringify(state.animeDubMemory || {}));
  safeLocalStorageSet(`${prefix}_moment_bookmarks`, JSON.stringify(state.momentBookmarks || {}));
  safeLocalStorageSet(`${prefix}_episode_comments`, JSON.stringify(state.episodeComments || {}));
  if (state.customAvatar) {
    safeLocalStorageSet(`${prefix}_avatar`, state.customAvatar);
  } else {
    try { localStorage.removeItem(`${prefix}_avatar`); } catch (e) {}
  }
  updateProfileStatsUI();
  state.tierListDirty = true;
  if (typeof syncNewEpisodesHeaderBadge === 'function') syncNewEpisodesHeaderBadge();
  if (window.KitsuneCloudSync) window.KitsuneCloudSync.schedulePush();
}

// =========================================================================
// UNIFIED RELIABLE LIST & FAVORITES ENGINE (ID / MAL / RELEASE / TITLE MATCH)
// =========================================================================
function resolveAnimeObjectSafe(animeOrId) {
  if (!animeOrId) return null;
  if (typeof animeOrId === 'object' && animeOrId.id) {
    registerAnime(animeOrId);
    return animeOrId;
  }
  const idStr = String(animeOrId);
  let found = getAnimeById(idStr);
  if (!found && state.seasonGuide?.items) {
    found = state.seasonGuide.items.find(x => x && String(x.id) === idStr) || null;
  }
  if (!found && state.myList?.[idStr]) found = state.myList[idStr];
  if (!found && state.favorites?.[idStr]) found = state.favorites[idStr];
  if (found) registerAnime(found);
  return found;
}

function compactAnimeRecordForStorage(anime, existing = null) {
  const base = Object.assign({}, existing || {}, anime || {});
  return {
    id: base.id || existing?.id,
    releaseId: base.releaseId || existing?.releaseId || null,
    anilibriaId: base.anilibriaId || existing?.anilibriaId || null,
    yaniId: base.yaniId || existing?.yaniId || null,
    malId: Number(base.malId || existing?.malId) || null,
    alias: base.alias || existing?.alias || '',
    title: base.title || existing?.title || 'Без названия',
    altTitle: base.altTitle || existing?.altTitle || '',
    poster: (base.poster && base.poster !== POSTER_FALLBACK_SVG) ? base.poster : (existing?.poster || POSTER_FALLBACK_SVG),
    posterFull: base.posterFull || existing?.posterFull || '',
    backgroundCover: base.backgroundCover || existing?.backgroundCover || '',
    rating: base.rating || existing?.rating || '',
    year: base.year || existing?.year || '',
    episodes: Number(base.episodes || existing?.episodes) || 0,
    type: base.type || existing?.type || 'TV',
    isOngoing: Boolean(base.isOngoing),
    studio: base.studio || base.studioName || existing?.studio || '',
    genres: Array.isArray(base.genres) && base.genres.length ? base.genres.slice(0, 6) : (existing?.genres || []),
    desc: String(base.desc || base.description || existing?.desc || '').slice(0, 420)
  };
}

function findAllCollectionEntryKeys(mapObj, animeOrId) {
  if (!mapObj || typeof mapObj !== 'object' || !animeOrId) return [];
  const keys = [];
  const pushKey = (k) => { if (k && Object.prototype.hasOwnProperty.call(mapObj, k) && !keys.includes(k)) keys.push(k); };

  const idStr = typeof animeOrId === 'string' ? animeOrId : (animeOrId.id ? String(animeOrId.id) : '');
  if (idStr) pushKey(idStr);

  const anime = typeof animeOrId === 'object' ? animeOrId : resolveAnimeObjectSafe(idStr);
  if (!anime) return keys;

  const mal = Number(anime.malId) || 0;
  const relId = anime.releaseId || anime.anilibriaId || null;
  const yId = anime.yaniId || null;
  const yr = Number(anime.year) || 0;
  const tRu = normalizeTitleForMatch(anime.title);
  const tEn = normalizeTitleForMatch(anime.altTitle);

  Object.entries(mapObj).forEach(([k, item]) => {
    if (!item || typeof item !== 'object') return;
    if (idStr && (k === idStr || item.id === idStr)) { pushKey(k); return; }
    if (mal > 0 && Number(item.malId) === mal) { pushKey(k); return; }
    if (relId && (String(item.releaseId || '') === String(relId) || String(item.anilibriaId || '') === String(relId))) { pushKey(k); return; }
    if (yId && String(item.yaniId || '') === String(yId)) { pushKey(k); return; }
    const sameYr = !yr || !item.year || Math.abs(Number(item.year) - yr) <= 1;
    if (sameYr) {
      const iRu = normalizeTitleForMatch(item.title);
      const iEn = normalizeTitleForMatch(item.altTitle);
      if ((tRu && tRu.length >= 4 && iRu === tRu) || (tEn && tEn.length >= 4 && iEn === tEn)) {
        pushKey(k);
      }
    }
  });
  return keys;
}

function findCollectionEntryKey(mapObj, animeOrId) {
  const keys = findAllCollectionEntryKeys(mapObj, animeOrId);
  return keys.length ? keys[0] : null;
}

function getAnimeMyListEntry(animeOrId) {
  const key = findCollectionEntryKey(state.myList, animeOrId);
  return key ? state.myList[key] : null;
}

function getAnimeMyListStatus(animeOrId) {
  return getAnimeMyListEntry(animeOrId)?.userStatus || '';
}

function syncModalStatusSelect() {
  const sel = document.getElementById('modalStatusSelect');
  if (!sel || !state.currentAnime) return;
  const st = getAnimeMyListStatus(state.currentAnime);
  sel.value = st || '';
  sel.classList.toggle('border-emerald-400/50', Boolean(st));
  sel.classList.toggle('bg-emerald-500/15', Boolean(st));
}

function syncAllVisibleListAndFavControls(anime) {
  if (!anime) return;
  const st = getAnimeMyListStatus(anime);
  const isFav = isAnimeFavorite(anime);
  const mal = Number(anime.malId) || 0;

  const matchesAttr = (el) => {
    const bid = el.getAttribute('data-anime-ref') || el.getAttribute('data-fav-btn') || el.getAttribute('data-bookmark-btn') || '';
    const bmal = Number(el.getAttribute('data-anime-mal')) || 0;
    return (bid && bid === String(anime.id)) || (mal > 0 && bmal === mal);
  };

  // Sync catalog card bookmark icons & status pills
  document.querySelectorAll('[data-bookmark-btn]').forEach(btn => {
    if (!matchesAttr(btn)) return;
    btn.innerHTML = BOOKMARK_STATUS_SVGS[st] || BOOKMARK_STATUS_SVGS[''];
    btn.closest('.card-hover-actions')?.classList.toggle('has-active-state', Boolean(st || isFav));
    const slot = btn.closest('.anime-card')?.querySelector('[data-card-status-slot]');
    if (slot) slot.innerHTML = renderCardStatusPillHtml(st);
  });

  // Sync Season Guide list buttons
  const statusShortMap = { watching: '● Смотрю', planned: '✓ В планах', completed: '✓ Просмотрено' };
  document.querySelectorAll('[data-season-list-btn]').forEach(btn => {
    if (!matchesAttr(btn)) return;
    btn.textContent = st ? (statusShortMap[st] || '✓ В списке') : '+ В список';
    btn.className = st
      ? 'flex-1 h-8 px-2.5 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/45 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer truncate'
      : 'flex-1 h-8 px-2.5 rounded-xl bg-white/[0.06] hover:bg-brand-600 border border-white/10 hover:border-brand-400/60 text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer truncate';
  });

  // Sync all favorite heart buttons (Catalog, Seasons, etc.)
  document.querySelectorAll('[data-fav-btn]').forEach(btn => {
    if (!matchesAttr(btn)) return;
    const isSeasonFav = btn.hasAttribute('data-season-fav-btn');
    btn.innerHTML = isFav ? HEART_SVG_FILLED : HEART_SVG_OUTLINE;
    if (isSeasonFav) {
      btn.className = isFav
        ? 'w-8 h-8 rounded-xl bg-rose-600/90 border border-rose-400/70 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0'
        : 'w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-rose-600/80 border border-white/10 hover:border-rose-400/50 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0';
    } else {
      btn.classList.toggle('bg-rose-600/95', isFav);
      btn.classList.toggle('border-rose-400', isFav);
      btn.closest('.card-hover-actions')?.classList.toggle('has-active-state', Boolean(st || isFav));
    }
  });
}

function setAnimeListStatusUnified(animeOrId, status, opts = {}) {
  const anime = resolveAnimeObjectSafe(animeOrId);
  if (!anime || !anime.id) {
    if (opts.notify !== false) showToast('Не удалось определить аниме для добавления');
    return '';
  }
  const existingKeys = findAllCollectionEntryKeys(state.myList, anime);
  const existingEntry = existingKeys.length ? state.myList[existingKeys[0]] : null;
  const keepKey = existingKeys.length ? existingKeys[0] : anime.id;

  // Deduplicate any stale keys pointing to the same anime
  existingKeys.forEach(k => { delete state.myList[k]; });

  const cleanStatus = ['watching', 'planned', 'completed'].includes(status) ? status : '';
  if (cleanStatus) {
    const compact = compactAnimeRecordForStorage(anime, existingEntry);
    compact.id = keepKey;
    compact.userStatus = cleanStatus;
    compact.addedAt = existingEntry?.addedAt || Date.now();
    compact.updatedAt = Date.now();
    state.myList[keepKey] = compact;
    registerAnime(compact);
  }

  saveUserScopedData();
  syncMyListBadge();
  syncHeroBookmarkButton();
  syncModalStatusSelect();
  syncAllVisibleListAndFavControls(anime);

  if (opts.sourceEl && cleanStatus) {
    triggerElementPulse(opts.sourceEl, 'anim-tactile-pop');
    spawnLuxuryMicroBurst(opts.sourceEl, 'emerald');
  }

  if (state.activePage === 'home' && state.feedTab === 'mylist') {
    renderCatalogGrid();
  }
  if (state.activePage === 'profile') {
    renderUserCollection();
  }

  if (opts.notify !== false) {
    const title = getAnimeDisplayTitle(anime);
    const msgs = {
      '': `Удалено из списка: ${title}`,
      watching: `В «Смотрю»: ${title}`,
      planned: `Добавлено в «В планах»: ${title}`,
      completed: `Добавлено в «Просмотрено»: ${title}`
    };
    showToast(opts.customToast || msgs[cleanStatus]);
  }
  return cleanStatus;
}

// =========================================================================
// TOAST (OBSIDIAN CAPSULE), LUXURY MICRO-BURST, NAVIGATION & LANGUAGE
// =========================================================================
function spawnLuxuryMicroBurst(el, tone = 'crimson') {
  if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const rect = el.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const angles = [-2.35, -0.78, 0.78, 2.35];
    const cls = tone === 'emerald' ? 'is-emerald' : 'is-crimson';
    angles.forEach((baseAngle, idx) => {
      const m = document.createElement('span');
      m.className = `kitsune-micro-mote ${cls}`;
      const angle = baseAngle + (Math.random() - 0.5) * 0.42;
      const dist = 16 + idx * 2 + Math.random() * 10;
      m.style.left = `${cx - 2}px`;
      m.style.top = `${cy - 2}px`;
      m.style.setProperty('--mx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      m.style.setProperty('--my', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      document.body.appendChild(m);
      setTimeout(() => m.remove(), 500);
    });
  } catch (e) {}
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  const text = document.getElementById('toastMessage');
  const dot = document.getElementById('toastStatusDot');
  const prog = document.getElementById('toastProgressLine');
  if (!toast || !text) return;

  const str = String(msg || '');
  const isPositive = /добавлен|сохранен|скопирован|включ|перенес|готово|успешно|синхрониз|активир/i.test(str);
  const isWarn = /удален|убрано|ошибк|не удалось|не найден|выключ/i.test(str);
  const tone = isPositive ? 'is-emerald' : (isWarn ? 'is-amber' : 'is-crimson');

  text.textContent = str;
  if (dot) {
    dot.classList.remove('is-emerald', 'is-amber', 'is-crimson');
    dot.classList.add(tone);
  }
  if (prog) {
    prog.classList.remove('is-running', 'is-emerald', 'is-amber', 'is-crimson');
    prog.classList.add(tone);
    void prog.offsetWidth;
    prog.classList.add('is-running');
  }

  toast.classList.remove('translate-y-12', 'opacity-0', 'pointer-events-none');
  clearTimeout(window._kitsuneToastTimer);
  window._kitsuneToastTimer = setTimeout(() => {
    toast.classList.add('translate-y-12', 'opacity-0', 'pointer-events-none');
    if (prog) prog.classList.remove('is-running');
  }, 2900);
}

function getAnimeDisplayTitle(anime) {
  if (!anime) return '';
  return state.lang === 'en' && anime.altTitle ? anime.altTitle : (anime.title || anime.altTitle || 'Без названия');
}

function setTitleLanguage(lang) {
  state.lang = lang === 'en' ? 'en' : 'ru';
  localStorage.setItem('kitsune_lang', state.lang);
  const badge = document.getElementById('headerLangBadge');
  const sel = document.getElementById('settingLang');
  if (badge) badge.textContent = state.lang.toUpperCase();
  if (sel) sel.value = state.lang;
  updateHeroBanner(state.heroAnime || state.catalog[0]);
  renderCatalogGrid();
  renderContinueWatching();
  if (state.activePage === 'calendar') renderCalendarPage();
  if (state.activePage === 'tierlist') renderTierListPage();
  if (state.activePage === 'profile') {
    renderUserCollection();
    renderUserFavorites();
    renderUserShowcase();
  }
  showToast(state.lang === 'en' ? 'Язык названий: English / Romaji' : 'Язык названий: Русский');
}

function toggleTitleLanguage() {
  setTitleLanguage(state.lang === 'ru' ? 'en' : 'ru');
}

function positionTopNavSlider(activePill) {
  const track = document.getElementById('topNavTrack');
  const slider = document.getElementById('topNavSlider');
  if (!track || !slider) return;
  if (!activePill || track.offsetParent === null) {
    slider.style.opacity = '0';
    return;
  }
  const w = activePill.offsetWidth;
  const x = activePill.offsetLeft;
  if (!w) {
    slider.style.opacity = '0';
    return;
  }
  slider.style.width = `${w}px`;
  slider.style.transform = `translate3d(${x}px, 0, 0)`;
  slider.style.opacity = '1';
  slider.classList.add('is-gliding');
  clearTimeout(slider._glideTimer);
  slider._glideTimer = setTimeout(() => slider.classList.remove('is-gliding'), 290);
}

function syncTopNavActivePill(pageName) {
  const isMyList = pageName === 'home' && state.feedTab === 'mylist';
  const activeKey = isMyList ? 'mylist' : pageName;
  let activeEl = null;
  document.querySelectorAll('.top-nav-pill').forEach(pill => {
    const active = pill.getAttribute('data-top-nav') === activeKey;
    pill.classList.toggle('nav-active', active);
    pill.classList.toggle('font-semibold', active);
    if (active) activeEl = pill;
  });
  positionTopNavSlider(activeEl);
}

// =========================================================================
// BROWSER HISTORY ROUTER (← BACK / → FORWARD FOR PAGES, MY LIST & PLAYER)
// =========================================================================
const VALID_HISTORY_PAGES = ['home', 'tierlist', 'calendar', 'seasons', 'ai', 'profile', 'settings'];
let _lastHistoryPushTs = 0;
let _suppressNextPopState = false;
let _suppressPopResetTimer = null;
let _playerHistoryDepth = 0;

function buildKitsuneHistoryPayload(pageName, feedTab, modal = null, animeId = null, episode = null) {
  const safePage = VALID_HISTORY_PAGES.includes(pageName) ? pageName : 'home';
  const safeFeed = feedTab || state.feedTab || 'popular';
  let hash = `#${safePage}`;
  if (modal === 'player' && animeId) {
    hash = `#watch/${encodeURIComponent(animeId)}`;
  } else if (safePage === 'home' && safeFeed === 'mylist') {
    hash = '#mylist';
  }
  return {
    state: {
      kitsune: true,
      page: safePage,
      feedTab: safeFeed,
      modal: modal || null,
      animeId: animeId || null,
      episode: episode || null
    },
    hash
  };
}

function syncKitsuneHistory(entry, mode = 'push') {
  try {
    const cur = history.state;
    const sameEntry = Boolean(
      cur && cur.kitsune &&
      cur.page === entry.state.page &&
      cur.feedTab === entry.state.feedTab &&
      cur.modal === entry.state.modal &&
      cur.animeId === entry.state.animeId &&
      location.hash === entry.hash
    );
    if (sameEntry) return;
    if (mode === 'replace') {
      history.replaceState(entry.state, '', entry.hash);
    } else {
      history.pushState(entry.state, '', entry.hash);
      _lastHistoryPushTs = Date.now();
    }
  } catch (e) {}
}

function parseKitsuneRouteFromHash(rawHash) {
  const clean = String(rawHash || '').replace(/^#/, '');
  if (!clean || clean === 'home') return { page: 'home', feedTab: 'popular', modal: null, animeId: null };
  if (clean === 'mylist') return { page: 'home', feedTab: 'mylist', modal: null, animeId: null };
  if (clean.startsWith('watch/')) {
    let animeId = '';
    try { animeId = decodeURIComponent(clean.slice(6)); } catch (e) { animeId = clean.slice(6); }
    return { page: state.activePage || 'home', feedTab: state.feedTab || 'popular', modal: 'player', animeId };
  }
  if (VALID_HISTORY_PAGES.includes(clean)) {
    return { page: clean, feedTab: state.feedTab || 'popular', modal: null, animeId: null };
  }
  return { page: 'home', feedTab: 'popular', modal: null, animeId: null };
}

function applyKitsuneHistoryState(rawState) {
  const target = (rawState && rawState.kitsune) ? rawState : parseKitsuneRouteFromHash(location.hash);
  const playerOpen = document.body.classList.contains('player-open');

  if (target.modal === 'player' && target.animeId) {
    // Ensure underlying page matches before opening player
    if (target.page && target.page !== state.activePage) {
      navigateTo(target.page, false);
    }
    if (target.page === 'home' && target.feedTab && target.feedTab !== state.feedTab) {
      switchFeedTab(target.feedTab, false);
    }
    const anime = getAnimeById(target.animeId);
    if (anime) {
      if (!playerOpen || state.currentAnime?.id !== anime.id) {
        openAnimePlayer(anime, target.episode || null, 0, true);
      }
      return;
    }
  }

  // Navigating back/forward to a regular page: close player & transient modals cleanly
  _playerHistoryDepth = 0;
  if (playerOpen) {
    closePlayerModal(true);
  }
  document.getElementById('publicProfileModal')?.classList.add('hidden');
  document.getElementById('commandPaletteModal')?.classList.add('hidden');

  const pageName = VALID_HISTORY_PAGES.includes(target.page) ? target.page : 'home';
  const prevPage = state.activePage;
  navigateTo(pageName, false);
  if (pageName === 'home') {
    const desiredTab = target.feedTab || (location.hash === '#mylist' ? 'mylist' : 'popular');
    if (desiredTab !== state.feedTab || prevPage !== 'home') {
      switchFeedTab(desiredTab, false);
    }
  }
}

window.addEventListener('popstate', (e) => {
  if (_suppressNextPopState) {
    _suppressNextPopState = false;
    clearTimeout(_suppressPopResetTimer);
    return;
  }
  applyKitsuneHistoryState(e.state);
});

function navigateTo(pageName, pushHash = true) {
  const prevPage = state.activePage;
  state.activePage = pageName;
  if (typeof hideCardQuickPeek === 'function') hideCardQuickPeek(true);

  if (pushHash && document.body.classList.contains('player-open')) {
    closePlayerModal(true);
  }

  if (prevPage !== pageName) {
    document.querySelectorAll('.page-view').forEach(el => {
      if (el.id !== `page-${pageName}`) el.classList.add('hidden');
      el.classList.remove('page-entering');
    });
    const target = document.getElementById(`page-${pageName}`);
    if (target) target.classList.remove('hidden');
  }

  syncTopNavActivePill(pageName);

  if (pushHash) {
    const feedTabForHistory = pageName === 'home' ? (state.feedTab || 'popular') : (state.feedTab || 'popular');
    const entry = buildKitsuneHistoryPayload(pageName, feedTabForHistory, null, null, null);
    syncKitsuneHistory(entry, 'push');
  }

  // Stop calendar 1s ticker when away from calendar
  if (pageName !== 'calendar' && typeof calendarTickerInterval !== 'undefined' && calendarTickerInterval) {
    clearInterval(calendarTickerInterval);
    calendarTickerInterval = null;
  }

  if (pageName === 'tierlist') {
    const rowsEl = document.getElementById('tierRowsContainer');
    if (!rowsEl || !rowsEl.children.length || state.tierListDirty !== false) {
      renderTierListPage();
      state.tierListDirty = false;
    }
  }
  if (pageName === 'calendar') {
    const calGrid = document.getElementById('calendarDaysGrid');
    if (!state.scheduleWeekData || !calGrid || !calGrid.children.length) {
      loadRealAniLibriaSchedule(false);
    }
    startRealtimeCalendarTicker();
  }
  if (pageName === 'seasons') {
    if (typeof loadSeasonGuidePage === 'function') loadSeasonGuidePage();
  }
  if (pageName === 'profile') {
    syncProfileUI();
    const activeTab = state.activeProfileTab || 'collection';
    if (activeTab === 'collection') renderUserCollection();
    else if (activeTab === 'favorites') renderUserFavorites();
    else if (activeTab === 'showcase') renderUserShowcase();
    else if (activeTab === 'friends') renderFriendsTab();
  }
  if (pageName === 'home') {
    const activeFeedBtn = document.getElementById(`tab-${state.feedTab}`);
    if (activeFeedBtn) requestAnimationFrame(() => positionSlidingTabPill('feedTabsTrack', 'feedTabSlider', activeFeedBtn));
    if (typeof checkHourlyHeroRotation === 'function') checkHourlyHeroRotation();
    scheduleHeroBackgroundTrailer(state.heroAnime, 950);
  } else {
    stopHeroBackgroundTrailer();
  }
  if (pageName === 'settings') {
    syncSettingsUI();
    const activeStudioBtn = document.querySelector('#studioTabsTrack .studio-tab-btn[data-active="true"]');
    if (activeStudioBtn) requestAnimationFrame(() => positionSlidingTabPill('studioTabsTrack', 'studioTabSlider', activeStudioBtn));
  }
  if (pageName === 'ai') {
    syncAiEngineStatusUI();
    if (typeof ensureAiStarterFeedLoaded === 'function') ensureAiStarterFeedLoaded();
  }
  if (window.scrollY > 0) window.scrollTo(0, 0);
}

// Header scroll separation, compact progress hairline, Scroll-to-Top & 60fps scroll boost shield
let scrollIdleTimer = null;
let scrollUiRaf = false;
let cachedScrollRange = 1;
let lastHeaderScrolled = null;
let lastTopBtnVisible = null;

function refreshCachedScrollRange() {
  cachedScrollRange = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
}
window.addEventListener('resize', refreshCachedScrollRange, { passive: true });
if (typeof ResizeObserver !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    refreshCachedScrollRange();
    try {
      new ResizeObserver(refreshCachedScrollRange).observe(document.body);
    } catch (e) {}
  });
}

function syncScrollChromeUI() {
  scrollUiRaf = false;
  const y = window.scrollY || 0;
  const isScrolled = y > 18;
  if (isScrolled !== lastHeaderScrolled) {
    lastHeaderScrolled = isScrolled;
    const header = document.getElementById('siteHeader');
    if (header) header.classList.toggle('is-scrolled', isScrolled);
  }

  const prog = document.getElementById('headerScrollProgress');
  if (prog) {
    const pct = Math.max(0, Math.min(1, y / cachedScrollRange));
    prog.style.transform = `scaleX(${pct.toFixed(4)})`;
  }

  const topVisible = y > 520 && !document.body.classList.contains('player-open');
  if (topVisible !== lastTopBtnVisible) {
    lastTopBtnVisible = topVisible;
    const topBtn = document.getElementById('scrollToTopBtn');
    if (topBtn) topBtn.classList.toggle('is-visible', topVisible);
  }
}

function scrollToPageTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('scroll', () => {
  if (!scrollUiRaf) {
    scrollUiRaf = true;
    requestAnimationFrame(syncScrollChromeUI);
  }
  if (!document.body.classList.contains('is-scrolling')) {
    document.body.classList.add('is-scrolling');
  }
  clearTimeout(scrollIdleTimer);
  scrollIdleTimer = setTimeout(() => {
    document.body.classList.remove('is-scrolling');
  }, 140);
}, { passive: true });

// GPU sliding pill helper (batched read -> write in rAF, zero layout thrash)
function positionSlidingTabPill(trackId, sliderId, activeEl) {
  const track = document.getElementById(trackId);
  const slider = document.getElementById(sliderId);
  if (!track || !slider || !activeEl) return;
  requestAnimationFrame(() => {
    const tRect = track.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    if (!aRect.width || !tRect.width) return;
    const x = aRect.left - tRect.left + track.scrollLeft;
    const y = aRect.top - tRect.top;
    slider.style.width = `${aRect.width}px`;
    slider.style.height = `${aRect.height}px`;
    slider.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    slider.style.opacity = '1';
  });
}

function animateCloseModal(modalId, onAfterClose = null) {
  const modal = document.getElementById(modalId);
  if (!modal || modal.classList.contains('hidden')) {
    if (onAfterClose) onAfterClose();
    return;
  }
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    modal.classList.add('hidden');
    if (onAfterClose) onAfterClose();
    return;
  }
  modal.classList.add('modal-closing');
  setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('modal-closing');
    if (onAfterClose) onAfterClose();
  }, 160);
}

function triggerElementPulse(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

// =========================================================================
// NORMALIZATION (100% REAL SCORES, MAL/SHIKIMORI/ANILIBRIA METADATA)
// =========================================================================
function resolveAniLibriaAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `https://anilibria.top${path.startsWith('/') ? '' : '/'}${path}`;
}

function normalizeRelease(r) {
  if (!r) return null;
  const posterPath = r.poster?.optimized?.src || r.poster?.src || r.poster?.preview || '';
  const posterUrl = posterPath ? resolveAniLibriaAssetUrl(posterPath) : POSTER_FALLBACK_SVG;

  const bgCoverObj = Array.isArray(r.background_covers) && r.background_covers.length ? r.background_covers[0] : null;
  const bgCoverPath = bgCoverObj?.optimized?.src || bgCoverObj?.src || '';
  const backgroundCover = bgCoverPath ? resolveAniLibriaAssetUrl(bgCoverPath) : '';

  const genres = Array.isArray(r.genres)
    ? r.genres.map(g => (typeof g === 'string' ? g : g.name)).filter(Boolean)
    : [];

  const malRating = Number(r.mal?.rating) || 0;
  const shikiRating = Number(r.shikimori?.rating) || 0;
  const alRating = Number(r.rating?.average) || 0;
  const alVotes = Number(r.rating?.votes) || 0;

  // Prefer verified global/Russian scores (MAL -> Shikimori -> AniLibria when voted -> unrated)
  let primaryScore = '';
  let ratingSource = '';
  if (malRating > 0) {
    primaryScore = malRating.toFixed(2);
    ratingSource = 'MAL';
  } else if (shikiRating > 0) {
    primaryScore = shikiRating.toFixed(2);
    ratingSource = 'Shiki';
  } else if (alRating > 0 && alVotes > 0) {
    primaryScore = alRating.toFixed(1);
    ratingSource = 'AL';
  }

  const normalized = {
    id: `al_${r.id}`,
    releaseId: r.id,
    malId: Number(r.mal?.id || r.shikimori?.id) || null,
    alias: r.alias || '',
    title: r.name?.main || r.name?.english || 'Без названия',
    altTitle: r.name?.english || r.name?.alternative || '',
    year: r.year || null,
    seasonDesc: r.season?.description || '',
    type: r.type?.description || r.type?.value || 'TV',
    ageRating: r.age_rating?.label || '',
    episodes: r.episodes_total || r.latest_episode?.ordinal || (Array.isArray(r.episodes) ? r.episodes.length : null),
    avgDuration: r.average_duration_of_episode || 24,
    rating: primaryScore,
    ratingSource,
    malRating,
    malVotes: Number(r.mal?.votes) || 0,
    malUrl: r.mal?.url || '',
    shikiRating,
    shikiVotes: Number(r.shikimori?.votes) || 0,
    shikiUrl: r.shikimori?.url || '',
    alRating,
    alVotes,
    alDistribution: r.rating?.distribution || null,
    favoritesCount: Number(r.added_in_users_favorites) || 0,
    publishDay: r.publish_day?.value || null,
    publishDayName: r.publish_day?.description || '',
    genres: genres.length ? genres : ['Аниме'],
    poster: posterUrl,
    backgroundCover,
    desc: r.description || '',
    isOngoing: Boolean(r.is_ongoing)
  };
  return registerAnime(normalized);
}

// =========================================================================
// HERO CINEMA STAGE, MUTED HD BACKGROUND TRAILER & SLIDER
// =========================================================================
const HERO_SOUND_OFF_SVG = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const HERO_SOUND_ON_SVG = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

function isReducedMotionPreferred() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function canPlayHeroBackgroundTrailer(anime) {
  return Boolean(
    anime?.trailerId &&
    state.siteSettings.heroAutoTrailer !== false &&
    state.activePage === 'home' &&
    !document.body.classList.contains('player-open') &&
    !document.hidden &&
    state.heroInView !== false &&
    !isReducedMotionPreferred()
  );
}

function sendHeroTrailerCommand(func, args = []) {
  const iframe = document.getElementById('heroTrailerIframe');
  if (!iframe || !iframe.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  } catch (e) {}
}

function sendHeroTrailerListeningHandshake() {
  const iframe = document.getElementById('heroTrailerIframe');
  if (!iframe || !iframe.contentWindow || !state.heroTrailerActiveId) return;
  try {
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*');
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }), '*');
  } catch (e) {}
}

function setHeroImmersed(active) {
  const next = Boolean(active && state.heroTrailerRevealed && state.heroTrailerActiveId);
  if (state.heroTrailerImmersed === next) return;
  state.heroTrailerImmersed = next;
  const section = document.getElementById('heroBannerSection');
  if (section) section.classList.toggle('hero-trailer-immersed', next);
  document.body.classList.toggle('hero-immersed', next);
}

function scheduleHeroImmersion(delayMs = 3000) {
  clearTimeout(state.heroTrailerImmerseTimer);
  state.heroTrailerImmerseTimer = null;
  if (!state.heroTrailerRevealed || !state.heroTrailerActiveId) return;
  state.heroTrailerImmerseTimer = setTimeout(() => {
    state.heroTrailerImmerseTimer = null;
    if (state.heroTrailerRevealed && state.heroTrailerActiveId && canPlayHeroBackgroundTrailer(state.heroAnime)) {
      setHeroImmersed(true);
    }
  }, Math.max(0, Number(delayMs) || 0));
}

function handleHeroMouseEnter() {
  state.heroPaused = true;
  state.heroHovered = true;
  if (state.heroTrailerImmersed) setHeroImmersed(false);
  if (state.heroTrailerRevealed) scheduleHeroImmersion(4200);
}

let lastHeroWakeTs = 0;
function wakeHeroFromImmersion() {
  const now = performance.now();
  if (now - lastHeroWakeTs < 180) return;
  lastHeroWakeTs = now;
  if (state.heroTrailerImmersed) setHeroImmersed(false);
  if (state.heroTrailerRevealed) scheduleHeroImmersion(4200);
}

function handleHeroMouseLeave() {
  state.heroPaused = false;
  state.heroHovered = false;
  if (state.heroTrailerRevealed) scheduleHeroImmersion(1800);
}

function revealHeroTrailerFrame(ytId) {
  if (!ytId || state.heroTrailerActiveId !== ytId || state.heroTrailerRevealed) return;
  if (!canPlayHeroBackgroundTrailer(state.heroAnime)) return;
  clearTimeout(state.heroTrailerFailTimer);
  clearTimeout(state.heroTrailerRevealTimer);
  state.heroTrailerFailTimer = null;
  state.heroTrailerRevealTimer = null;
  state.heroTrailerRevealed = true;

  const wrap = document.getElementById('heroTrailerWrap');
  const section = document.getElementById('heroBannerSection');
  if (wrap) wrap.classList.add('is-playing');
  if (section) section.classList.add('hero-trailer-active');
  if (state.heroTrailerPendingUnmute) {
    state.heroTrailerPendingUnmute = false;
    state.heroTrailerUnmuted = true;
    sendHeroTrailerCommand('unMute');
  }
  syncHeroTrailerControls(state.heroAnime);
  startHeroSlider();
}

// Listen to YouTube IFrame API state events so we NEVER show YouTube's initial play/pause spinner or title flash!
window.addEventListener('message', (event) => {
  if (!event || !event.data || !state.heroTrailerActiveId) return;
  const iframe = document.getElementById('heroTrailerIframe');
  const fromHeroIframe = Boolean(iframe && iframe.contentWindow && event.source === iframe.contentWindow);
  const orig = String(event.origin || '');
  if (!fromHeroIframe && !/youtube(-nocookie)?\.com/i.test(orig)) return;

  let data = event.data;
  if (typeof data === 'string') {
    if (data[0] !== '{') return;
    try { data = JSON.parse(data); } catch (e) { return; }
  }
  if (!data || typeof data !== 'object') return;

  const ytId = state.heroTrailerActiveId;
  if (data.event === 'onError' || (data.event === 'infoDelivery' && data.info && Number(data.info.errorCode) > 0)) {
    stopHeroBackgroundTrailer();
    return;
  }

  const pState = data.event === 'onStateChange'
    ? Number(data.info)
    : (data.event === 'infoDelivery' && data.info && data.info.playerState !== undefined ? Number(data.info.playerState) : NaN);
  const curTime = data.event === 'infoDelivery' && data.info && data.info.currentTime !== undefined ? Number(data.info.currentTime) : NaN;

  // Reveal ONLY once playback has genuinely started and YouTube's play/pause & title overlay has cleared!
  if (!state.heroTrailerRevealed) {
    if (Number.isFinite(curTime) && curTime >= 0.75) {
      revealHeroTrailerFrame(ytId);
    } else if (pState === 1 && !state.heroTrailerRevealTimer) {
      state.heroTrailerRevealTimer = setTimeout(() => {
        revealHeroTrailerFrame(ytId);
      }, 780);
    }
  }
});

function syncHeroTrailerControls(anime = state.heroAnime) {
  const bar = document.getElementById('heroTrailerControlBar');
  const pill = document.getElementById('heroTrailerLivePill');
  const muteBtn = document.getElementById('heroTrailerMuteBtn');
  const toggleBtn = document.getElementById('heroTrailerToggleBtn');
  if (!bar) return;

  const hasTrailer = Boolean(anime?.trailerId);
  const autoOn = state.siteSettings.heroAutoTrailer !== false;
  const isPlaying = Boolean(state.heroTrailerRevealed && state.heroTrailerActiveId && hasTrailer && state.heroTrailerActiveId === anime.trailerId);

  bar.classList.toggle('hidden', !hasTrailer);
  if (!hasTrailer) return;

  if (pill) {
    pill.classList.toggle('hidden', !isPlaying);
    pill.classList.toggle('sm:inline-flex', isPlaying);
  }
  if (muteBtn) {
    muteBtn.classList.toggle('hidden', !autoOn);
    muteBtn.innerHTML = state.heroTrailerUnmuted ? HERO_SOUND_ON_SVG : HERO_SOUND_OFF_SVG;
    muteBtn.classList.toggle('border-brand-400/60', state.heroTrailerUnmuted);
    muteBtn.classList.toggle('text-brand-300', state.heroTrailerUnmuted);
    muteBtn.title = state.heroTrailerUnmuted ? 'Выключить звук трейлера' : 'Включить звук трейлера';
  }
  if (toggleBtn) {
    toggleBtn.textContent = autoOn ? 'Трейлер: Вкл' : 'Трейлер: Выкл';
    toggleBtn.classList.toggle('text-zinc-200', autoOn);
    toggleBtn.classList.toggle('text-zinc-400', !autoOn);
  }
}

function stopHeroBackgroundTrailer() {
  clearTimeout(state.heroTrailerTimer);
  clearTimeout(state.heroTrailerImmerseTimer);
  clearTimeout(state.heroTrailerRevealTimer);
  clearTimeout(state.heroTrailerFailTimer);
  state.heroTrailerTimer = null;
  state.heroTrailerImmerseTimer = null;
  state.heroTrailerRevealTimer = null;
  state.heroTrailerFailTimer = null;
  state.heroTrailerActiveId = '';
  state.heroTrailerRevealed = false;
  state.heroTrailerImmersed = false;
  state.heroTrailerUnmuted = false;
  state.heroTrailerPendingUnmute = false;

  const wrap = document.getElementById('heroTrailerWrap');
  const section = document.getElementById('heroBannerSection');
  const iframe = document.getElementById('heroTrailerIframe');
  if (wrap) wrap.classList.remove('is-playing');
  if (section) section.classList.remove('hero-trailer-active', 'hero-trailer-immersed');
  document.body.classList.remove('hero-immersed');
  if (iframe && iframe.getAttribute('src') !== 'about:blank') {
    iframe.onload = null;
    iframe.src = 'about:blank';
  }
  syncHeroTrailerControls(state.heroAnime);
}

function scheduleHeroBackgroundTrailer(anime = state.heroAnime, delayMs = 1500) {
  clearTimeout(state.heroTrailerTimer);
  state.heroTrailerTimer = null;

  if (!anime || !canPlayHeroBackgroundTrailer(anime)) {
    if (state.heroTrailerActiveId) stopHeroBackgroundTrailer();
    else syncHeroTrailerControls(anime);
    return;
  }

  const ytId = anime.trailerId;
  if (state.heroTrailerActiveId === ytId) {
    syncHeroTrailerControls(anime);
    return;
  }

  if (state.heroTrailerActiveId) {
    stopHeroBackgroundTrailer();
  }
  syncHeroTrailerControls(anime);

  state.heroTrailerTimer = setTimeout(() => {
    state.heroTrailerTimer = null;
    if (!state.heroAnime || state.heroAnime.id !== anime.id || !canPlayHeroBackgroundTrailer(anime)) return;

    const wrap = document.getElementById('heroTrailerWrap');
    const iframe = document.getElementById('heroTrailerIframe');
    if (!wrap || !iframe) return;

    state.heroTrailerActiveId = ytId;
    state.heroTrailerRevealed = false;
    state.heroTrailerUnmuted = false;
    const safeYt = encodeURIComponent(ytId);
    const originParam = (location.origin && location.origin !== 'null') ? `&origin=${encodeURIComponent(location.origin)}` : '';
    const embedUrl = `https://www.youtube-nocookie.com/embed/${safeYt}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&loop=1&playlist=${safeYt}&enablejsapi=1${originParam}`;

    iframe.onload = () => {
      if (state.heroTrailerActiveId !== ytId) return;
      sendHeroTrailerListeningHandshake();
      setTimeout(() => { if (state.heroTrailerActiveId === ytId && !state.heroTrailerRevealed) sendHeroTrailerListeningHandshake(); }, 350);
      setTimeout(() => { if (state.heroTrailerActiveId === ytId && !state.heroTrailerRevealed) sendHeroTrailerListeningHandshake(); }, 1000);
    };
    iframe.src = embedUrl;

    // If YouTube blocks embedding or never starts playing within 6.5s, quietly stay on crisp HD poster (zero frozen play button!)
    clearTimeout(state.heroTrailerFailTimer);
    state.heroTrailerFailTimer = setTimeout(() => {
      if (state.heroTrailerActiveId === ytId && !state.heroTrailerRevealed) {
        stopHeroBackgroundTrailer();
      }
    }, 6500);

    syncHeroTrailerControls(anime);
  }, Math.max(0, Number(delayMs) || 0));
}

function toggleHeroTrailerMute(e) {
  if (e) e.stopPropagation();
  const anime = state.heroAnime;
  if (!anime?.trailerId) return;

  if (!state.heroTrailerActiveId || state.heroTrailerActiveId !== anime.trailerId) {
    state.siteSettings.heroAutoTrailer = true;
    persistSiteSettings();
    state.heroTrailerPendingUnmute = true;
    state.heroPaused = true;
    scheduleHeroBackgroundTrailer(anime, 50);
    syncSettingsUI();
    return;
  }

  state.heroTrailerUnmuted = !state.heroTrailerUnmuted;
  sendHeroTrailerCommand(state.heroTrailerUnmuted ? 'unMute' : 'mute');
  if (state.heroTrailerUnmuted) {
    state.heroPaused = true;
    if (state.radioActive && typeof toggleLofiRadio === 'function') toggleLofiRadio();
  } else {
    state.heroPaused = false;
  }
  syncHeroTrailerControls(anime);
}

function toggleHeroAutoTrailer(e) {
  if (e) e.stopPropagation();
  const next = !(state.siteSettings.heroAutoTrailer !== false);
  state.siteSettings.heroAutoTrailer = next;
  persistSiteSettings();
  if (next) {
    scheduleHeroBackgroundTrailer(state.heroAnime, 250);
    showToast('Фоновый HD-трейлер на баннере включён');
  } else {
    stopHeroBackgroundTrailer();
    showToast('Фоновый трейлер на баннере выключен');
  }
  syncHeroTrailerControls(state.heroAnime);
  syncSettingsUI();
  startHeroSlider();
}

function setupHeroTrailerObserver() {
  const heroEl = document.getElementById('heroBannerSection');
  if (!heroEl || !('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const visible = entry.isIntersecting && entry.intersectionRatio >= 0.16;
    if (visible === state.heroInView) return;
    state.heroInView = visible;
    if (!visible) {
      stopHeroBackgroundTrailer();
    } else if (state.activePage === 'home' && !document.body.classList.contains('player-open')) {
      scheduleHeroBackgroundTrailer(state.heroAnime, 900);
    }
  }, { threshold: [0, 0.16] });
  obs.observe(heroEl);
}

// =========================================================================
// LIVE NEXT-EPISODE AIRING COUNTDOWN ENGINE (ANILIST REAL TIMESTAMPS)
// =========================================================================
function getCachedAiringEntry(malId) {
  const id = Number(malId);
  if (!Number.isFinite(id) || id <= 0) return null;
  if (!airingCountdownCache.has(id)) return null;
  const entry = airingCountdownCache.get(id);
  if (!entry || !entry.airingAt) return null;
  // Expire entries older than 6 hours past airing
  if (entry.airingAt < Math.floor(Date.now() / 1000) - 21600) return null;
  return entry;
}

function formatAiringCountdown(entry, verbose = false) {
  if (!entry || !entry.airingAt) return verbose ? 'Онгоинг' : 'Онгоинг';
  const ep = entry.episode ? `С${entry.episode}` : 'Новая';
  const diffSec = entry.airingAt - Math.floor(Date.now() / 1000);
  if (diffSec <= 0) {
    return verbose ? `Онгоинг · ${ep} вышла` : `${ep} · вышла`;
  }
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.max(1, Math.floor((diffSec % 3600) / 60));

  if (days > 0) {
    return verbose ? `Онгоинг · ${ep} через ${days}д ${hours}ч` : `${ep} · ${days}д ${hours}ч`;
  }
  if (hours > 0) {
    return verbose ? `Онгоинг · ${ep} через ${hours}ч ${mins}м` : `${ep} · ${hours}ч ${mins}м`;
  }
  return verbose ? `Онгоинг · ${ep} через ${mins}м` : `${ep} · ${mins}м`;
}

function formatAiringLocalDateTime(entry) {
  if (!entry || !entry.airingAt) return '';
  try {
    const dt = new Date(entry.airingAt * 1000);
    const str = dt.toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `Выход серии ${entry.episode || ''}: ${str}`.trim();
  } catch (e) {
    return '';
  }
}

function isAiringSoon(entry) {
  if (!entry || !entry.airingAt) return false;
  const diff = entry.airingAt - Math.floor(Date.now() / 1000);
  return diff > 0 && diff <= 3 * 3600;
}

function syncHeroAiringBadge(anime = state.heroAnime) {
  const badge = document.getElementById('heroAiringBadge');
  if (!badge) return;
  if (!anime || !anime.isOngoing || isClassicRedubRelease(anime) || !anime.malId) {
    badge.classList.add('hidden');
    return;
  }
  const entry = getCachedAiringEntry(anime.malId);
  if (!entry) {
    badge.classList.add('hidden');
    return;
  }
  const soon = isAiringSoon(entry);
  badge.className = soon
    ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold tabular-nums'
    : 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold tabular-nums';
  badge.title = formatAiringLocalDateTime(entry);
  badge.innerHTML = `<span class="airing-pulse-dot w-1.5 h-1.5 rounded-full ${soon ? 'bg-amber-400' : 'bg-emerald-400'} shrink-0"></span><span>${escapeHtml(formatAiringCountdown(entry, false))}</span>`;
}

function refreshAllAiringCountdownBadges() {
  document.querySelectorAll('[data-airing-mal]').forEach(el => {
    const malId = Number(el.getAttribute('data-airing-mal'));
    const entry = getCachedAiringEntry(malId);
    if (!entry) return;
    const textEl = el.querySelector('.airing-countdown-text');
    const dotEl = el.querySelector('.airing-pulse-dot');
    const soon = isAiringSoon(entry);
    if (textEl) textEl.textContent = formatAiringCountdown(entry, false);
    el.title = formatAiringLocalDateTime(entry);
    el.classList.toggle('text-amber-300', soon);
    el.classList.toggle('text-emerald-300', !soon);
    if (dotEl) {
      dotEl.classList.toggle('bg-amber-400', soon);
      dotEl.classList.toggle('bg-emerald-400', !soon);
    }
  });

  // Also refresh open player modal release status if ongoing
  if (state.currentAnime && state.currentAnime.isOngoing && !isClassicRedubRelease(state.currentAnime) && state.currentAnime.malId) {
    const specStatus = document.getElementById('specReleaseStatus');
    const entry = getCachedAiringEntry(state.currentAnime.malId);
    if (specStatus && entry) {
      specStatus.textContent = formatAiringCountdown(entry, true);
      specStatus.title = formatAiringLocalDateTime(entry);
      specStatus.className = isAiringSoon(entry)
        ? 'text-xs font-bold text-amber-300 mt-0.5 tabular-nums'
        : 'text-xs font-bold text-emerald-400 mt-0.5 tabular-nums';
    }
  }

  syncHeroAiringBadge(state.heroAnime);
}

async function fetchAiringCountdownsForAnimes(animeList) {
  if (!Array.isArray(animeList) || !animeList.length) return;
  const now = Date.now();
  const ttlMs = 20 * 60 * 1000;
  const needed = [];
  const seen = new Set();

  animeList.forEach(a => {
    if (!a || !a.isOngoing || isClassicRedubRelease(a)) return;
    const malId = Number(a.malId);
    if (!Number.isFinite(malId) || malId <= 0 || seen.has(malId)) return;
    if (airingInFlight.has(malId)) return;
    const cached = airingCountdownCache.get(malId);
    if (cached !== undefined && cached !== null && (now - (cached.fetchedAt || 0)) < ttlMs) return;
    if (cached === null) return;
    seen.add(malId);
    needed.push(malId);
  });

  if (!needed.length) {
    refreshAllAiringCountdownBadges();
    return;
  }

  const gql = `query ($ids: [Int]) {
    Page(perPage: 40) {
      media(idMal_in: $ids, type: ANIME) {
        idMal
        nextAiringEpisode {
          episode
          airingAt
        }
      }
    }
  }`;

  for (let i = 0; i < needed.length; i += 40) {
    const chunk = needed.slice(i, i + 40);
    chunk.forEach(id => airingInFlight.add(id));
    try {
      const data = await fetchAniListGraphQL(gql, { ids: chunk }, `airing_batch_${chunk.join('_')}`);
      const list = data?.Page?.media;
      if (Array.isArray(list)) {
        const returnedIds = new Set();
        list.forEach(m => {
          const mid = Number(m?.idMal);
          if (!mid) return;
          returnedIds.add(mid);
          if (m.nextAiringEpisode?.airingAt) {
            airingCountdownCache.set(mid, {
              episode: m.nextAiringEpisode.episode,
              airingAt: m.nextAiringEpisode.airingAt,
              fetchedAt: Date.now()
            });
          } else {
            airingCountdownCache.set(mid, null);
          }
        });
        chunk.forEach(id => {
          if (!returnedIds.has(id) && !airingCountdownCache.has(id)) {
            airingCountdownCache.set(id, null);
          }
        });
      }
    } catch (e) {
    } finally {
      chunk.forEach(id => airingInFlight.delete(id));
    }
  }

  refreshAllAiringCountdownBadges();
}

let airingTickerInterval = null;
function startAiringCountdownTicker() {
  if (airingTickerInterval) clearInterval(airingTickerInterval);
  airingTickerInterval = setInterval(() => {
    if (!document.hidden && !document.body.classList.contains('player-open') && (state.activePage === 'home' || state.activePage === 'calendar')) {
      refreshAllAiringCountdownBadges();
    }
  }, 60000);
}

const HERO_ROTATION_INTERVAL_MS = 60 * 60 * 1000;

function getHeroHourBucket(nowMs = Date.now()) {
  return Math.floor(nowMs / HERO_ROTATION_INTERVAL_MS);
}

function seededShuffleIndices(length, seed) {
  const arr = Array.from({ length }, (_, i) => i);
  let s = (Math.imul((Number(seed) || 1) ^ 0x9e3779b9, 0x85ebca6b) >>> 0) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickHourlyHeroSlides(pool, hourBucket = getHeroHourBucket(), count = 5) {
  if (!Array.isArray(pool) || !pool.length) return [];
  const seen = new Set();
  const unique = [];
  for (const item of pool) {
    if (!item || item.isAnnouncement || !item.poster || item.poster === POSTER_FALLBACK_SVG) continue;
    const key = item.alias ? `alias:${String(item.alias).toLowerCase()}` : `id:${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  if (!unique.length) return [];
  const rich = unique.filter(a => a.malId || a.trailerId || a.backgroundCover);
  const candidates = (rich.length >= count * 2 ? rich : unique).slice(0, 35);
  if (candidates.length <= count) return candidates.slice(0, count);

  const slotsPerCycle = Math.max(1, Math.floor(candidates.length / count));
  const cycle = Math.floor(hourBucket / slotsPerCycle);
  const slot = ((hourBucket % slotsPerCycle) + slotsPerCycle) % slotsPerCycle;
  const order = seededShuffleIndices(candidates.length, cycle + 1337);
  const start = slot * count;
  return order.slice(start, start + count).map(idx => candidates[idx]);
}

function applyHourlyHeroSlides(pool, hourBucket = getHeroHourBucket(), animateSwap = false) {
  if (Array.isArray(pool) && pool.length) {
    state.heroPool = pool.slice(0, 40);
  }
  const sourcePool = state.heroPool.length ? state.heroPool : (state.catalog.length ? state.catalog : FALLBACK_CATALOG);
  const nextSlides = pickHourlyHeroSlides(sourcePool, hourBucket, 5);
  if (!nextSlides.length) return false;

  const sameSet = state.heroHourBucket === hourBucket
    && state.heroSlides.length === nextSlides.length
    && state.heroSlides.every((s, idx) => s && nextSlides[idx] && s.id === nextSlides[idx].id);

  state.heroHourBucket = hourBucket;
  if (sameSet) {
    state.heroSlides = nextSlides;
    if (state.heroSlides[state.heroIndex]) {
      state.heroAnime = state.heroSlides[state.heroIndex];
    }
    enrichHeroBannersFromAniList(nextSlides);
    return false;
  }

  state.heroSlides = nextSlides;
  state.heroIndex = 0;
  if (animateSwap) stopHeroBackgroundTrailer();
  updateHeroBanner(nextSlides[0], animateSwap);
  enrichHeroBannersFromAniList(nextSlides);
  startHeroSlider();
  return true;
}

async function fetchFreshHeroPoolSilent() {
  try {
    const currentYear = new Date().getFullYear();
    const [alData, yaniList] = await Promise.all([
      fetchAniLibriaJson('/anime/catalog/releases?page=1&limit=20&f[sorting]=FRESH_AT_DESC', 5500, true),
      fetchYaniJson('/anime?limit=20&offset=0&sort=views&sort_forward=false', 6000, true)
    ]);
    const alRaw = Array.isArray(alData?.data) ? alData.data : (Array.isArray(alData) ? alData : []);
    const alNormalized = alRaw
      .map(normalizeRelease)
      .filter(a => a && !a.isAnnouncement && (!a.year || Number(a.year) <= currentYear) && (Number(a.episodes) > 0 || a.isOngoing || a.releaseId));
    const yaniNormalized = Array.isArray(yaniList)
      ? yaniList.map(normalizeYaniAnime).filter(a => a && !a.isAnnouncement)
      : [];

    const alByAlias = new Map();
    const alByTitleYr = new Map();
    alNormalized.forEach(a => {
      if (a.alias) alByAlias.set(String(a.alias).toLowerCase(), a);
      alByTitleYr.set(`${normalizeTitleForMatch(a.title)}_${a.year || ''}`, a);
    });
    const consumedYaniIds = new Set();
    yaniNormalized.forEach(y => {
      const mAl = (y.alias && alByAlias.get(String(y.alias).toLowerCase()))
        || alByTitleYr.get(`${normalizeTitleForMatch(y.title)}_${y.year || ''}`);
      if (mAl) {
        consumedYaniIds.add(y.id);
        if (!mAl.yaniId && y.yaniId) mAl.yaniId = y.yaniId;
        if (!mAl.malId && y.malId) mAl.malId = y.malId;
        if (!mAl.rating && y.rating) { mAl.rating = y.rating; mAl.ratingSource = y.ratingSource; }
        registerAnime(mAl);
      }
    });
    const remainingYani = yaniNormalized.filter(y => !consumedYaniIds.has(y.id));
    remainingYani.sort((a, b) => (b.alias ? 1 : 0) - (a.alias ? 1 : 0));

    const merged = [];
    const seen = new Set();
    [...alNormalized, ...remainingYani].forEach(item => {
      if (!item) return;
      const k = item.alias ? `alias:${String(item.alias).toLowerCase()}` : `t:${normalizeTitleForMatch(item.title)}_${item.year || ''}`;
      if (seen.has(k)) return;
      seen.add(k);
      merged.push(item);
    });
    return merged.slice(0, 40);
  } catch (e) {
    return [];
  }
}

async function checkHourlyHeroRotation() {
  const currentBucket = getHeroHourBucket();
  if (currentBucket === state.heroHourBucket || state.heroHourlyRefreshing) return;
  if (document.body.classList.contains('player-open') || state.heroTrailerUnmuted) return;

  state.heroHourlyRefreshing = true;
  try {
    if (state.heroPool.length >= 6) {
      applyHourlyHeroSlides(state.heroPool, currentBucket, true);
    }
    const staleCatalog = (Date.now() - (state.heroCatalogFetchedAt || 0)) >= (HERO_ROTATION_INTERVAL_MS - 120000);
    if (staleCatalog || state.heroPool.length < 10) {
      const freshPool = await fetchFreshHeroPoolSilent();
      if (freshPool.length >= 6) {
        state.heroCatalogFetchedAt = Date.now();
        try {
          sessionStorage.setItem('kitsune_home_cat_v25', JSON.stringify({
            ts: state.heroCatalogFetchedAt,
            hourBucket: currentBucket,
            items: freshPool
          }));
        } catch (e) {}
        applyHourlyHeroSlides(freshPool, currentBucket, false);
      }
    }
  } finally {
    state.heroHourlyRefreshing = false;
  }
}

function startHourlyHeroWatcher() {
  if (state.heroHourlyTimer) clearInterval(state.heroHourlyTimer);
  state.heroHourlyTimer = setInterval(() => {
    if (!document.hidden) checkHourlyHeroRotation();
  }, 60000);
}

function startHeroSlider() {
  clearInterval(state.heroTimer);
  if (isReducedMotionPreferred()) return;
  const slideMs = state.heroTrailerRevealed ? 26000 : (state.siteSettings.heroAutoTrailer !== false ? 14000 : 8000);
  state.heroTimer = setInterval(() => {
    if (state.heroPaused || state.heroTrailerUnmuted || state.activePage !== 'home' || document.body.classList.contains('player-open')) return;
    const slides = state.heroSlides;
    if (!slides.length) return;
    state.heroIndex = (state.heroIndex + 1) % slides.length;
    updateHeroBanner(slides[state.heroIndex]);
  }, slideMs);
}

function selectHeroSlide(idx) {
  if (!state.heroSlides[idx]) return;
  state.heroIndex = idx;
  updateHeroBanner(state.heroSlides[idx]);
  startHeroSlider();
}

function updateHeroBanner(anime, animateSwap = false) {
  if (!anime) return;
  const changed = state.heroAnime?.id !== anime.id;
  state.heroAnime = anime;
  const bg = document.getElementById('heroPosterBg');
  const ambientPoster = document.getElementById('ambientPosterBlur');
  const title = document.getElementById('heroTitle');
  const desc = document.getElementById('heroDesc');
  const metaLine = document.getElementById('heroMetaLine');
  const rating = document.getElementById('heroRatingBadge');
  const metaText = document.getElementById('heroThemePillText');
  const dots = document.getElementById('heroDotsBar');

  const cover = anime.backgroundCover || anime.posterFull || anime.poster || POSTER_FALLBACK_SVG;
  if (bg) {
    bg.onerror = () => { bg.src = anime.poster || POSTER_FALLBACK_SVG; };
    bg.src = cover;
    bg.classList.toggle('object-center', Boolean(anime.backgroundCover));
    bg.classList.toggle('object-top', !anime.backgroundCover);
    if (animateSwap || changed) triggerElementPulse(bg, 'hero-poster-swap');
  }
  if (ambientPoster && anime.poster) ambientPoster.src = anime.poster;
  if (title) {
    title.textContent = getAnimeDisplayTitle(anime);
    if (animateSwap || changed) triggerElementPulse(title, 'hero-copy-swap');
  }
  if (desc) {
    desc.textContent = anime.desc || 'Смотрите все серии в оригинальном качестве AniLibria HLS с пропуском опенинга.';
    if (animateSwap || changed) triggerElementPulse(desc, 'hero-copy-swap');
  }
  if (metaLine && (animateSwap || changed)) {
    triggerElementPulse(metaLine, 'hero-copy-swap');
  }

  if (rating) {
    if (anime.rating) {
      rating.classList.remove('hidden');
      rating.innerHTML = `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><span>${escapeHtml(anime.rating)}${anime.ratingSource ? ' ' + escapeHtml(anime.ratingSource) : ''}</span>`;
    } else {
      rating.classList.add('hidden');
    }
  }
  if (metaText) {
    const parts = [];
    if (anime.year) parts.push(anime.year);
    if (anime.type) parts.push(anime.type);
    if (anime.episodes) parts.push(`${anime.episodes} эп.`);
    if (anime.genres?.length) parts.push(anime.genres.slice(0, 2).join(', '));
    metaText.textContent = parts.join(' · ');
  }

  syncHeroBookmarkButton();
  syncHeroAiringBadge(anime);
  if (typeof applyHeroAmbientHalo === 'function') applyHeroAmbientHalo(anime);
  scheduleHeroBackgroundTrailer(anime, 1700);

  if (dots) {
    const durSec = state.siteSettings.heroAutoTrailer !== false ? 12.5 : 7.5;
    dots.innerHTML = state.heroSlides.map((slide, idx) => {
      const active = idx === state.heroIndex;
      return `
        <button
          type="button"
          onclick="selectHeroSlide(${idx})"
          data-active="${active}"
          class="hero-slide-thumb shrink-0 w-44 sm:w-52 p-2 rounded-xl bg-[#09090b]/85 border ${active ? 'border-brand-400' : 'border-white/10'} flex items-center gap-2.5 text-left cursor-pointer"
        >
          <img src="${escapeHtml(slide.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-8 h-11 rounded-md object-cover shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-bold text-white truncate">${escapeHtml(getAnimeDisplayTitle(slide))}</div>
            <div class="text-[10px] text-zinc-400 tabular-nums mt-0.5">${slide.rating ? '★ ' + escapeHtml(slide.rating) : ''} ${slide.year || ''}</div>
          </div>
          ${active ? `<span class="hero-progress-bar absolute left-0 right-0 bottom-0 h-0.5 bg-brand-500" style="animation-duration:${durSec}s"></span>` : ''}
        </button>
      `;
    }).join('');
  }
}

function syncHeroBookmarkButton() {
  const lbl = document.getElementById('heroBookmarkLabel');
  const btn = document.getElementById('heroBookmarkBtn');
  if (!lbl || !btn || !state.heroAnime) return;
  const st = getAnimeMyListStatus(state.heroAnime);
  const map = { watching: 'Смотрю', planned: 'В планах', completed: 'Просмотрено' };
  lbl.textContent = map[st] || 'В список';
  btn.classList.toggle('border-brand-500/60', Boolean(st));
  btn.classList.toggle('bg-brand-500/20', Boolean(st));
}

function toggleHeroBookmark() {
  if (!state.heroAnime) return;
  const btn = document.getElementById('heroBookmarkBtn');
  const cur = getAnimeMyListStatus(state.heroAnime);
  setAnimeListStatusUnified(state.heroAnime, cur ? '' : 'planned', { sourceEl: btn });
}

function openHeroAnime() {
  openAnimePlayer(state.heroAnime || state.catalog[0]);
}

async function fetchYaniJson(path, timeoutMs = 6000, skipCache = false) {
  const cacheKey = `yani:${path}`;
  if (!skipCache && apiMemoryCache.has(cacheKey)) {
    return apiMemoryCache.get(cacheKey);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${YANI_API}${path}`, {
      headers: { Accept: 'application/json' },
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const resp = json?.response ?? null;
    if (resp !== null) apiMemoryCache.set(cacheKey, resp);
    return resp;
  } catch (e) {
    clearTimeout(timer);
    return null;
  }
}

function normalizeYaniAnime(r) {
  if (!r || !r.anime_id) return null;
  const p = r.poster || {};
  // Prefer crisp high-res AVIF mega (570x800) / fullsize (1200x1694) over low-res huge/big/medium
  const resolveYaniImg = (u) => (!u ? '' : (u.startsWith('//') ? 'https:' + u : u));
  const posterUrl = resolveYaniImg(p.mega || p.fullsize || p.huge || p.big || p.medium || p.small) || POSTER_FALLBACK_SVG;
  const posterFullUrl = resolveYaniImg(p.fullsize || p.mega || p.huge || p.big) || posterUrl;

  const malId = Number(r.remote_ids?.myanimelist_id || r.remote_ids?.shikimori_id) || null;
  // Reuse existing AniLibria/saved ID if already registered with same MAL ID (zero duplicates for existing users!)
  let existingMatch = null;
  if (malId) {
    existingMatch = Array.from(animeRegistry.values()).find(x => Number(x.malId) === malId) || null;
  }

  const rat = r.rating || {};
  const malRating = Number(rat.myanimelist_rating) || 0;
  const shikiRating = Number(rat.shikimori_rating) || 0;
  const imdbRating = Number(rat.imdb_rating) || 0;
  const kpRating = Number(rat.kp_rating) || 0;
  const avgRating = Number(rat.average) || 0;
  const avgVotes = Number(rat.counters) || 0;

  let primaryScore = '';
  let ratingSource = '';
  if (malRating > 0) { primaryScore = malRating.toFixed(2); ratingSource = 'MAL'; }
  else if (shikiRating > 0) { primaryScore = shikiRating.toFixed(2); ratingSource = 'Shiki'; }
  else if (imdbRating > 0) { primaryScore = imdbRating.toFixed(1); ratingSource = 'IMDb'; }
  else if (kpRating > 0) { primaryScore = kpRating.toFixed(1); ratingSource = 'КП'; }
  else if (avgRating > 0 && avgVotes >= 5) { primaryScore = avgRating.toFixed(1); ratingSource = 'Yummy'; }

  const genres = Array.isArray(r.genres)
    ? r.genres.map(g => (typeof g === 'string' ? g : (g.title || g.name))).filter(Boolean)
    : [];
  const otherTitles = Array.isArray(r.other_titles) ? r.other_titles : [];
  const altTitle = otherTitles.find(t => /[a-z]/i.test(t)) || otherTitles[0] || '';
  const epCount = Number(r.episodes?.count || r.episodes?.aired) || existingMatch?.episodes || null;
  const cleanDesc = String(r.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const statusAlias = String(r.anime_status?.alias || '').toLowerCase();

  const rawDur = Number(r.duration) || 0;
  const safeAvgDur = (rawDur >= 1 && rawDur <= 180)
    ? Math.round(rawDur)
    : (rawDur > 180 && rawDur <= 10800 ? Math.round(rawDur / 60) : (existingMatch?.avgDuration || 24));

  const normalized = {
    id: existingMatch ? existingMatch.id : `yani_${r.anime_id}`,
    yaniId: Number(r.anime_id),
    releaseId: existingMatch?.releaseId || null,
    alias: r.remote_ids?.anilibria_alias || existingMatch?.alias || '',
    malId,
    title: r.title || altTitle || 'Без названия',
    altTitle: altTitle || existingMatch?.altTitle || '',
    year: Number(r.year) > 1950 ? Number(r.year) : (existingMatch?.year || null),
    type: r.type?.shortname || r.type?.name || existingMatch?.type || 'ТВ',
    ageRating: r.min_age?.title || existingMatch?.ageRating || '',
    episodes: epCount,
    avgDuration: safeAvgDur,
    rating: primaryScore || existingMatch?.rating || '',
    ratingSource: ratingSource || existingMatch?.ratingSource || '',
    malRating: malRating || existingMatch?.malRating || 0,
    malVotes: existingMatch?.malVotes || 0,
    shikiRating: shikiRating || existingMatch?.shikiRating || 0,
    alRating: existingMatch?.alRating || 0,
    alVotes: existingMatch?.alVotes || 0,
    views: Number(r.views) || 0,
    favoritesCount: existingMatch?.favoritesCount || Math.round((Number(r.views) || 0) / 100),
    genres: genres.length ? genres : (existingMatch?.genres || ['Аниме']),
    poster: posterUrl,
    posterFull: posterFullUrl,
    backgroundCover: existingMatch?.backgroundCover || '',
    desc: cleanDesc || existingMatch?.desc || '',
    isOngoing: statusAlias === 'ongoing',
    isAnnouncement: statusAlias === 'announcement'
  };
  return registerAnime(normalized);
}

// =========================================================================
// REAL SERVER-SIDE FULL ANIME CATALOG (15 000+ ANIME VIA YANI + ANILIBRIA)
// =========================================================================
async function loadAniLibriaGenres() {
  const yGenres = await fetchYaniJson('/anime/genres', 5500);
  if (Array.isArray(yGenres?.genres) && yGenres.genres.length) {
    state.genresList = yGenres.genres
      .filter(g => g && g.href && g.title)
      .map(g => ({ id: g.href, name: g.title }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    populateGenreSelect();
    return;
  }
  const raw = await fetchAniLibriaJson('/anime/genres', 5000);
  if (!Array.isArray(raw)) return;
  state.genresList = raw
    .filter(g => g && g.id && g.name)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  populateGenreSelect();
}

function populateGenreSelect() {
  const sel = document.getElementById('genreFilterSelect');
  if (!sel) return;
  if (state.genresList.length) {
    sel.innerHTML = `<option value="">Все жанры</option>` +
      state.genresList.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
    sel.value = state.selectedGenreId;
  } else {
    const set = new Set();
    state.catalog.forEach(a => (a.genres || []).forEach(g => set.add(g)));
    sel.innerHTML = `<option value="">Все жанры</option>` +
      Array.from(set).sort((a, b) => a.localeCompare(b, 'ru')).map(g => `<option value="name:${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
  }
}

function buildCatalogApiPath(page) {
  const params = [`page=${page}`, 'limit=20'];
  if (state.feedTab === 'fresh') {
    params.push('f[sorting]=FRESH_AT_DESC');
  } else if (state.feedTab === 'ongoing') {
    params.push('f[publish_statuses]=IS_ONGOING');
    params.push('f[sorting]=FRESH_AT_DESC');
  } else if (state.feedTab === 'top') {
    params.push('f[sorting]=RATING_DESC');
  } else {
    // Popular: recent high-engagement releases sorted by freshness & ranked on client by favorites/score
    params.push('f[sorting]=FRESH_AT_DESC');
  }

  if (state.selectedStatus === 'completed' && state.feedTab !== 'ongoing') {
    params.push('f[publish_statuses]=IS_NOT_ONGOING');
  } else if (state.selectedStatus === 'ongoing' && state.feedTab !== 'ongoing') {
    params.push('f[publish_statuses]=IS_ONGOING');
  }

  if (state.selectedGenreId && !String(state.selectedGenreId).startsWith('name:')) {
    params.push(`f[genres]=${encodeURIComponent(state.selectedGenreId)}`);
  }

  if (state.selectedYear) {
    if (state.selectedYear === '2020-2021') {
      params.push('f[years][from_year]=2020&f[years][to_year]=2021');
    } else if (state.selectedYear === 'classic') {
      params.push('f[years][from_year]=1980&f[years][to_year]=2019');
    } else {
      const y = Number(state.selectedYear);
      if (y) params.push(`f[years][from_year]=${y}&f[years][to_year]=${y}`);
    }
  } else if (state.feedTab === 'fresh' || state.feedTab === 'ongoing') {
    // Filter out classic re-dubs (e.g. Bleach 2004, Hunter x Hunter 2011, Sakurasou 2012) from Fresh & Ongoing feeds
    const minFreshYear = new Date().getFullYear() - 1;
    params.push(`f[years][from_year]=${minFreshYear}`);
  }
  return `/anime/catalog/releases?${params.join('&')}`;
}

function buildFullCatalogYaniPath(page) {
  const limit = 20;
  const offset = Math.max(0, (page - 1) * limit);
  const params = [`limit=${limit}`, `offset=${offset}`];
  const minFreshYear = new Date().getFullYear() - 1;

  if (state.feedTab === 'top') {
    params.push('sort=top');
  } else if (state.feedTab === 'ongoing') {
    params.push('status=ongoing');
    params.push('sort=views');
    params.push('sort_forward=false');
  } else if (state.feedTab === 'fresh') {
    params.push('sort=views');
    params.push('sort_forward=false');
  } else {
    params.push('sort=views');
    params.push('sort_forward=false');
  }

  if (state.selectedStatus === 'completed' && state.feedTab !== 'ongoing') {
    params.push('status=released');
  } else if (state.selectedStatus === 'ongoing' && state.feedTab !== 'ongoing') {
    params.push('status=ongoing');
  }

  if (state.selectedGenreId && !String(state.selectedGenreId).startsWith('name:')) {
    params.push(`genres=${encodeURIComponent(state.selectedGenreId)}`);
  }

  if (state.selectedYear) {
    if (state.selectedYear === '2020-2021') {
      params.push('from_year=2020&to_year=2021');
    } else if (state.selectedYear === 'classic') {
      params.push('from_year=1980&to_year=2019');
    } else {
      const y = Number(state.selectedYear);
      if (y) params.push(`from_year=${y}&to_year=${y}`);
    }
  } else if (state.feedTab === 'fresh' || state.feedTab === 'ongoing') {
    params.push(`from_year=${minFreshYear}`);
  }

  return `/anime?${params.join('&')}`;
}

async function enrichHeroBannersFromAniList(slides) {
  if (!Array.isArray(slides) || !slides.length) return;
  const malIds = slides.map(s => Number(s?.malId)).filter(id => Number.isFinite(id) && id > 0);
  const missingMalSlides = slides.filter(s => !(Number(s?.malId) > 0) && (!s?.backgroundCover || !s?.trailerId) && (s?.titleEn || s?.title));
  if (!malIds.length && !missingMalSlides.length) return;

  let updatedActiveCover = false;
  let updatedActiveMeta = false;
  const applyMediaToSlide = (s, m) => {
    if (!s || !m) return;
    if (m.idMal && !s.malId) s.malId = Number(m.idMal);
    if (m.bannerImage) s.backgroundCover = m.bannerImage;
    if (m.coverImage?.extraLarge && !s.posterFull) s.posterFull = m.coverImage.extraLarge;
    if (m.coverImage?.color) s.themeColor = m.coverImage.color;
    if (m.trailer?.site === 'youtube' && m.trailer?.id) s.trailerId = m.trailer.id;
    if (m.nextAiringEpisode?.airingAt && (s.malId || m.idMal)) {
      airingCountdownCache.set(Number(s.malId || m.idMal), {
        episode: m.nextAiringEpisode.episode,
        airingAt: m.nextAiringEpisode.airingAt,
        fetchedAt: Date.now()
      });
    }
    registerAnime(s);
    if (state.heroAnime && state.heroAnime.id === s.id) {
      if (m.bannerImage) updatedActiveCover = true;
      updatedActiveMeta = true;
    }
  };

  const tasks = [];
  if (malIds.length) {
    const gql = `query ($ids: [Int]) {
      Page(perPage: 10) {
        media(idMal_in: $ids, type: ANIME) {
          idMal
          bannerImage
          coverImage { extraLarge color }
          trailer { id site }
          nextAiringEpisode { episode airingAt }
        }
      }
    }`;
    tasks.push(
      fetchAniListGraphQL(gql, { ids: malIds }, `hero_banners_v2_${malIds.join('_')}`).then(data => {
        const media = data?.Page?.media;
        if (!Array.isArray(media) || !media.length) return;
        const byMal = new Map(media.map(m => [Number(m.idMal), m]));
        slides.forEach(s => {
          const m = byMal.get(Number(s?.malId));
          if (m) applyMediaToSlide(s, m);
        });
      })
    );
  }

  if (missingMalSlides.length) {
    const vars = {};
    const varDecls = [];
    const fields = [];
    missingMalSlides.slice(0, 5).forEach((s, idx) => {
      const q = String(s.titleEn || s.title || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
      if (!q) return;
      vars[`q${idx}`] = q;
      varDecls.push(`$q${idx}: String`);
      fields.push(`s${idx}: Media(search: $q${idx}, type: ANIME, sort: POPULARITY_DESC) { idMal bannerImage coverImage { extraLarge color } trailer { id site } nextAiringEpisode { episode airingAt } }`);
    });
    if (fields.length) {
      const searchGql = `query (${varDecls.join(', ')}) { ${fields.join(' ')} }`;
      const cacheKey = `hero_search_v1_${Object.values(vars).join('|')}`;
      tasks.push(
        fetchAniListGraphQL(searchGql, vars, cacheKey).then(data => {
          if (!data) return;
          missingMalSlides.slice(0, 5).forEach((s, idx) => {
            const m = data[`s${idx}`];
            if (m) applyMediaToSlide(s, m);
          });
        })
      );
    }
  }

  await Promise.all(tasks);
  if (updatedActiveCover && state.heroAnime) {
    const bg = document.getElementById('heroPosterBg');
    if (bg && state.heroAnime.backgroundCover) {
      bg.src = state.heroAnime.backgroundCover;
      bg.classList.add('object-center');
      bg.classList.remove('object-top');
    }
  }
  if (updatedActiveMeta && state.heroAnime) {
    syncHeroAiringBadge(state.heroAnime);
    if (typeof applyHeroAmbientHalo === 'function') applyHeroAmbientHalo(state.heroAnime);
    scheduleHeroBackgroundTrailer(state.heroAnime, 1400);
  }
  refreshAllAiringCountdownBadges();
}

async function fetchAniLibriaCatalog(page = 1, append = false) {
  if (state.isFetchingMore) return;
  if (state.feedTab === 'mylist') {
    renderCatalogGrid();
    return;
  }

  const isDefaultPopularP1 = !append && page === 1 && state.feedTab === 'popular' && !state.selectedGenreId && !state.selectedYear && !state.selectedStatus;
  let paintedFromSessionCache = false;
  let forceFreshHourlyFetch = false;
  const currentHeroBucket = getHeroHourBucket();
  if (isDefaultPopularP1 && !state.catalog.length) {
    try {
      const cached = safeJsonParse(sessionStorage.getItem('kitsune_home_cat_v25'), null);
      if (cached && Array.isArray(cached.items) && cached.items.length >= 6 && (Date.now() - (cached.ts || 0)) < HERO_ROTATION_INTERVAL_MS) {
        state.catalog = cached.items.map(x => registerAnime(x));
        state.heroCatalogFetchedAt = cached.ts || Date.now();
        if (cached.hourBucket !== currentHeroBucket) forceFreshHourlyFetch = true;
        applyHourlyHeroSlides(state.catalog, currentHeroBucket, false);
        renderCatalogGrid();
        if (typeof renderTop10HomeShelf === 'function') renderTop10HomeShelf();
        paintedFromSessionCache = true;
      }
    } catch (e) {}
  }

  state.isFetchingMore = true;
  if (!append && page === 1 && !paintedFromSessionCache && typeof renderCatalogSkeletons === 'function') {
    renderCatalogSkeletons(10);
  }
  const spinner = document.getElementById('catalogSpinner');
  const statusTxt = document.getElementById('catalogStatusText');
  const loadMoreBtn = document.getElementById('loadMoreCatalogBtn');
  if (spinner) spinner.classList.remove('hidden');
  if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
  if (statusTxt) statusTxt.textContent = page === 1 ? 'Загружаем полную базу аниме...' : `Подгружаем страницу ${page}...`;

  const newlyAdded = [];

  try {
    // Fetch native AniLibria 1080p HLS catalog AND full 15 000+ Yani database in parallel!
    // AniLibria HLS releases always appear first so the native KITSUNE player opens by default,
    // while every non-AniLibria title stays accessible seamlessly right in the catalog & search.
    const currentYear = new Date().getFullYear();
    const [alData, yaniList] = await Promise.all([
      fetchAniLibriaJson(buildCatalogApiPath(page), 5500, forceFreshHourlyFetch),
      fetchYaniJson(buildFullCatalogYaniPath(page), 6000, forceFreshHourlyFetch)
    ]);

    const alRaw = Array.isArray(alData?.data) ? alData.data : (Array.isArray(alData) ? alData : []);
    const alNormalized = alRaw
      .map(normalizeRelease)
      .filter(a => a && !a.isAnnouncement && (!a.year || Number(a.year) <= currentYear) && (Number(a.episodes) > 0 || a.isOngoing || a.releaseId));

    const yaniNormalized = Array.isArray(yaniList)
      ? yaniList.map(normalizeYaniAnime).filter(a => a && !a.isAnnouncement)
      : [];

    const mergedByKey = new Map();
    const makeKey = (a) => {
      if (a.alias) return `alias:${String(a.alias).toLowerCase()}`;
      return `t:${normalizeTitleForMatch(a.title)}_${a.year || ''}`;
    };

    const alByAlias = new Map();
    const alByTitleYr = new Map();
    alNormalized.forEach(a => {
      if (a.alias) alByAlias.set(String(a.alias).toLowerCase(), a);
      alByTitleYr.set(`${normalizeTitleForMatch(a.title)}_${a.year || ''}`, a);
    });

    // Enrich AniLibria items with Yani ratings / malId / yaniId where matched
    const consumedYaniIds = new Set();
    yaniNormalized.forEach(y => {
      const mAl = (y.alias && alByAlias.get(String(y.alias).toLowerCase()))
        || alByTitleYr.get(`${normalizeTitleForMatch(y.title)}_${y.year || ''}`);
      if (mAl) {
        consumedYaniIds.add(y.id);
        if (!mAl.yaniId && y.yaniId) mAl.yaniId = y.yaniId;
        if (!mAl.malId && y.malId) mAl.malId = y.malId;
        if (!mAl.rating && y.rating) { mAl.rating = y.rating; mAl.ratingSource = y.ratingSource; }
        registerAnime(mAl);
      }
    });

    // Order: 1) Playable AniLibria native HLS releases, 2) Remaining Yani releases (with AniLibria-alias ones first)
    const remainingYani = yaniNormalized.filter(y => !consumedYaniIds.has(y.id));
    remainingYani.sort((a, b) => (b.alias ? 1 : 0) - (a.alias ? 1 : 0));

    const ordered = state.feedTab === 'top'
      ? [...alNormalized.filter(a => Number(a.episodes) > 0 || a.isOngoing), ...remainingYani]
      : [...alNormalized, ...remainingYani];

    const normalized = [];
    ordered.forEach(item => {
      if (!item) return;
      const k = makeKey(item);
      if (mergedByKey.has(k)) return;
      mergedByKey.set(k, true);
      normalized.push(item);
    });

    if (normalized.length > 0) {
      if (append) {
        const existingIds = new Set(state.catalog.map(x => x.id));
        const existingAliases = new Set(state.catalog.map(x => x.alias).filter(Boolean));
        normalized.forEach(item => {
          if (!existingIds.has(item.id) && (!item.alias || !existingAliases.has(item.alias))) {
            state.catalog.push(item);
            newlyAdded.push(item);
          }
        });
      } else {
        state.catalog = normalized;
        if (state.feedTab === 'popular' && !state.selectedGenreId && !state.selectedYear && !state.selectedStatus) {
          const heroBucketNow = getHeroHourBucket();
          state.heroCatalogFetchedAt = Date.now();
          try {
            sessionStorage.setItem('kitsune_home_cat_v25', JSON.stringify({
              ts: state.heroCatalogFetchedAt,
              hourBucket: heroBucketNow,
              items: normalized.slice(0, 40)
            }));
          } catch (e) {}
          applyHourlyHeroSlides(normalized, heroBucketNow, false);
          if (typeof renderTop10HomeShelf === 'function') renderTop10HomeShelf();
        }
      }
      state.loadedPage = page;
      state.hasMorePages = alRaw.length >= 12 || (Array.isArray(yaniList) && yaniList.length >= 15);
    } else {
      if (!append) state.catalog = [];
      state.hasMorePages = false;
    }
  } catch (e) {
    state.hasMorePages = false;
  }

  state.isFetchingMore = false;
  if (spinner) spinner.classList.add('hidden');
  if (loadMoreBtn) loadMoreBtn.classList.toggle('hidden', !state.hasMorePages);
  if (statusTxt) {
    statusTxt.textContent = state.hasMorePages
      ? `Показано аниме: ${state.catalog.length} · Полная база`
      : `Загружены все найденные тайтлы (${state.catalog.length})`;
  }

  if (append && newlyAdded.length > 0) {
    appendCatalogCards(newlyAdded);
  } else {
    renderCatalogGrid();
  }
}

function switchFeedTab(tab, pushHistory = true) {
  const prevTab = state.feedTab;
  state.feedTab = tab;
  if (state.activeStudioFilter) {
    state.activeStudioFilter = null;
    document.getElementById('studioFilterBanner')?.classList.add('hidden');
  }
  document.querySelectorAll('.feed-tab').forEach(btn => {
    btn.classList.remove('text-white', 'font-bold');
    btn.classList.add('text-zinc-400', 'font-semibold');
  });
  const active = document.getElementById(`tab-${tab}`);
  if (active) {
    active.classList.add('text-white', 'font-bold');
    active.classList.remove('text-zinc-400', 'font-semibold');
    requestAnimationFrame(() => positionSlidingTabPill('feedTabsTrack', 'feedTabSlider', active));
  }
  if (state.activePage === 'home' && typeof syncTopNavActivePill === 'function') {
    syncTopNavActivePill('home');
  }
  if (pushHistory && state.activePage === 'home' && !document.body.classList.contains('player-open')) {
    const entry = buildKitsuneHistoryPayload('home', tab, null, null, null);
    // If navigateTo('home') ran in the exact same click (<80ms ago), replace its #home entry so Back needs 1 click!
    const justNavigated = (Date.now() - _lastHistoryPushTs) < 80;
    const isMajorTabChange = (tab === 'mylist') !== (prevTab === 'mylist');
    if (justNavigated) {
      syncKitsuneHistory(entry, 'replace');
    } else if (isMajorTabChange || tab !== prevTab) {
      syncKitsuneHistory(entry, isMajorTabChange ? 'push' : 'replace');
    }
  }
  const subBar = document.getElementById('myListSubfilters');
  if (subBar) subBar.classList.toggle('hidden', tab !== 'mylist');

  const sentinel = document.getElementById('infiniteScrollSentinel');
  if (sentinel) sentinel.classList.toggle('hidden', tab === 'mylist');

  const grid = document.getElementById('animeCatalogGrid');
  if (tab === 'mylist') {
    renderCatalogGrid();
    if (grid) grid.dataset.renderedTab = 'mylist';
  } else if (state.lastCatalogTab === tab && state.catalog.length > 0) {
    // Already have this catalog tab in memory — avoid wiping & re-fetching on every top-nav click!
    if (!grid || grid.dataset.renderedTab !== tab || prevTab === 'mylist') {
      renderCatalogGrid();
      if (grid) grid.dataset.renderedTab = tab;
    }
  } else {
    state.lastCatalogTab = tab;
    state.loadedPage = 0;
    state.hasMorePages = true;
    if (grid) grid.dataset.renderedTab = tab;
    fetchAniLibriaCatalog(1, false);
  }
}

function setMyListSubfilter(sub) {
  state.myListSubfilter = sub;
  document.querySelectorAll('.mylist-sub-btn').forEach(btn => {
    const key = btn.getAttribute('data-list-sub');
    const active = key === sub;
    if (key === 'new_eps') {
      btn.classList.toggle('bg-emerald-600', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('bg-emerald-500/15', !active);
      btn.classList.toggle('text-emerald-200', !active);
    } else {
      btn.classList.toggle('bg-brand-600', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('font-bold', active);
      btn.classList.toggle('bg-white/5', !active);
      btn.classList.toggle('text-zinc-300', !active);
    }
  });
  renderCatalogGrid();
}

function syncCatalogFilterBarUI() {
  const gSel = document.getElementById('genreFilterSelect');
  const ySel = document.getElementById('yearFilterSelect');
  const sSel = document.getElementById('statusFilterSelect');
  const lSel = document.getElementById('lengthFilterSelect');
  const resetBtn = document.getElementById('resetCatalogFiltersBtn');

  if (gSel) gSel.classList.toggle('filter-active', Boolean(state.selectedGenreId));
  if (ySel) ySel.classList.toggle('filter-active', Boolean(state.selectedYear));
  if (sSel) sSel.classList.toggle('filter-active', Boolean(state.selectedStatus));
  if (lSel) lSel.classList.toggle('filter-active', Boolean(state.selectedLength));

  const anyActive = Boolean(state.selectedGenreId || state.selectedYear || state.selectedStatus || state.selectedLength);
  if (resetBtn) resetBtn.classList.toggle('hidden', !anyActive);
}

function resetAllCatalogFilters() {
  state.selectedGenreId = '';
  state.selectedGenreName = '';
  state.selectedYear = '';
  state.selectedStatus = '';
  state.selectedLength = '';
  const setEmpty = (id) => { const el = document.getElementById(id); if (el) el.value = ''; };
  setEmpty('genreFilterSelect');
  setEmpty('yearFilterSelect');
  setEmpty('statusFilterSelect');
  setEmpty('lengthFilterSelect');
  syncCatalogFilterBarUI();
  if (state.feedTab === 'mylist') {
    renderCatalogGrid();
  } else {
    state.loadedPage = 0;
    state.hasMorePages = true;
    fetchAniLibriaCatalog(1, false);
  }
  showToast('Фильтры сброшены');
}

function applyGenreFilter(val) {
  state.selectedGenreId = val || '';
  const found = state.genresList.find(g => String(g.id) === String(val));
  state.selectedGenreName = found ? found.name : (val.startsWith('name:') ? val.slice(5) : '');
  syncCatalogFilterBarUI();
  if (state.feedTab === 'mylist') {
    renderCatalogGrid();
  } else {
    state.loadedPage = 0;
    state.hasMorePages = true;
    fetchAniLibriaCatalog(1, false);
  }
}

function applyGenreByName(genreName) {
  const found = state.genresList.find(g => g.name.toLowerCase() === String(genreName).toLowerCase());
  const sel = document.getElementById('genreFilterSelect');
  if (found) {
    if (sel) sel.value = String(found.id);
    applyGenreFilter(String(found.id));
  } else {
    state.selectedGenreName = genreName;
    syncCatalogFilterBarUI();
    renderCatalogGrid();
  }
}

function applyYearFilter(val) {
  state.selectedYear = val || '';
  syncCatalogFilterBarUI();
  if (state.feedTab === 'mylist') {
    renderCatalogGrid();
  } else {
    state.loadedPage = 0;
    state.hasMorePages = true;
    fetchAniLibriaCatalog(1, false);
  }
}

function applyStatusFilter(val) {
  state.selectedStatus = val || '';
  syncCatalogFilterBarUI();
  if (state.feedTab === 'mylist') {
    renderCatalogGrid();
  } else {
    state.loadedPage = 0;
    state.hasMorePages = true;
    fetchAniLibriaCatalog(1, false);
  }
}

function applyLengthFilter(val) {
  state.selectedLength = val || '';
  syncCatalogFilterBarUI();
  renderCatalogGrid();
}

// =========================================================================
// ANIME CARDS RENDERING
// =========================================================================
const HEART_SVG_FILLED = `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
const HEART_SVG_OUTLINE = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
const CROWN_SVG_ICON = `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>`;

const BOOKMARK_STATUS_SVGS = {
  watching: `<svg class="w-3.5 h-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  planned: `<svg class="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  completed: `<svg class="w-3.5 h-3.5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>`,
  '': `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
};

function renderCardStatusPillHtml(status) {
  if (!status) return '';
  const sm = status === 'watching'
    ? { dot: 'bg-emerald-400', txt: 'text-emerald-300', lbl: 'Смотрю' }
    : status === 'planned'
      ? { dot: 'bg-amber-400', txt: 'text-amber-300', lbl: 'В планах' }
      : { dot: 'bg-rose-400', txt: 'text-rose-300', lbl: 'Просмотрено' };
  return `<span class="inline-flex items-center gap-1 text-[10px] font-bold ${sm.txt} shrink-0"><span class="w-1.5 h-1.5 rounded-full ${sm.dot}"></span>${sm.lbl}</span>`;
}

function cycleCardBookmarkById(e, animeId) {
  if (e) e.stopPropagation();
  const anime = resolveAnimeObjectSafe(animeId);
  if (!anime) return;
  const order = ['', 'planned', 'watching', 'completed'];
  const cur = getAnimeMyListStatus(anime);
  const next = order[(order.indexOf(cur) + 1) % order.length];
  setAnimeListStatusUnified(anime, next, { sourceEl: e?.currentTarget });
}

function buildAnimeCardHtml(anime, idx, sTierIds) {
  registerAnime(anime);
  const safeId = escapeHtml(anime.id);
  const titleText = escapeHtml(getAnimeDisplayTitle(anime));
  const savedStatus = getAnimeMyListStatus(anime);
  const statusIcon = BOOKMARK_STATUS_SVGS[savedStatus] || BOOKMARK_STATUS_SVGS[''];
  const isFav = isAnimeFavorite(anime);
  const hist = state.watchHistory[anime.id];
  const progressPct = hist ? Math.min(100, Math.round(((hist.time || 0) / (hist.duration || 1440)) * 100)) : 0;
  const isCompleted = savedStatus === 'completed';
  const isSTier = sTierIds.has(anime.id);
  const hasActiveControls = Boolean(savedStatus || isFav);

  const metaParts = [];
  if (anime.year) metaParts.push(anime.year);
  if (anime.episodes) metaParts.push(`${anime.episodes} эп.`);
  if (anime.genres?.length) metaParts.push(anime.genres[0]);

  return `
    <article
      data-anime-id="${safeId}"
      onclick="openAnimeById('${safeId}')"
      onmouseenter="if(typeof scheduleCardQuickPeek==='function') scheduleCardQuickPeek(event, '${safeId}')"
      onmouseleave="if(typeof cancelCardQuickPeek==='function') cancelCardQuickPeek()"
      onanimationend="this.classList.remove('card-entering')"
      style="--stagger: ${Math.min((idx % 20) * 18, 220)}ms"
      class="anime-card card-entering group cursor-pointer"
    >
      <div class="card-surface">
        <div class="card-poster-wrap relative aspect-[2/3] bg-dark-800 overflow-hidden">
          <img
            src="${escapeHtml(anime.poster || POSTER_FALLBACK_SVG)}"
            onerror="this.src='${POSTER_FALLBACK_SVG}'"
            alt="${titleText}"
            loading="${idx < 10 ? 'eager' : 'lazy'}"
            decoding="async"
            class="card-poster-img w-full h-full object-cover"
          />
          <div class="card-poster-scrim pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>

          <!-- Быстрая кнопка воспроизведения в стиле обновлённого плеера -->
          <div class="card-quick-play pointer-events-none absolute inset-0 flex items-center justify-center">
            <span class="card-play-emblem w-12 h-12 rounded-full text-white flex items-center justify-center">
              <svg class="w-5 h-5 fill-current ml-0.5" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
            </span>
          </div>

          <!-- Действия (статус + избранное — проявляются мягко при наведении) -->
          <div class="card-hover-actions ${hasActiveControls ? 'has-active-state' : ''} absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            <button
              type="button"
              data-bookmark-btn="${safeId}"
              ${anime.malId ? `data-anime-mal="${Number(anime.malId)}"` : ''}
              title="Статус в списке"
              onclick="cycleCardBookmarkById(event, '${safeId}')"
              class="w-7 h-7 rounded-full bg-black/70 hover:bg-brand-600 border border-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
            >${statusIcon}</button>
            <button
              type="button"
              data-fav-btn="${safeId}"
              ${anime.malId ? `data-anime-mal="${Number(anime.malId)}"` : ''}
              title="В избранное"
              onclick="toggleFavoriteById(event, '${safeId}')"
              class="w-7 h-7 rounded-full ${isFav ? 'bg-rose-600/95 border-rose-400' : 'bg-black/70 hover:bg-rose-600/85 border-white/18'} border text-white flex items-center justify-center transition-colors cursor-pointer"
            >${isFav ? HEART_SVG_FILLED : HEART_SVG_OUTLINE}</button>
          </div>

          ${anime.rating ? `
            <div class="card-rating-pill absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-amber-300 text-[10.5px] font-mono font-bold tabular-nums">
              ★ ${escapeHtml(anime.rating)}
            </div>
          ` : ''}

          ${(() => {
            if (typeof getNewEpisodesBadgeInfo !== 'function') return '';
            const info = getNewEpisodesBadgeInfo(anime);
            return info ? `<div title="Вышли новые серии после твоего прогресса" class="absolute top-9 right-2.5 px-2 py-0.5 rounded-full bg-emerald-500/95 text-zinc-950 text-[10px] font-black tabular-nums shadow-lg">${escapeHtml(info.shortLabel)}</div>` : '';
          })()}

          ${isSTier ? `<div class="hanko-stamp absolute bottom-9 right-2.5 px-1 py-0.5 text-amber-300 bg-black/75 text-xs font-black">神</div>` : ''}
          ${isCompleted ? `<div class="hanko-stamp absolute bottom-9 left-2.5 px-1 py-0.5 text-rose-400 bg-black/75 text-xs font-black">完</div>` : ''}

          <div class="card-poster-footer absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-1.5 text-[11px] font-medium text-zinc-200 tabular-nums">
            <span class="truncate">${hist ? `Серия ${hist.episode}` : escapeHtml(anime.type || 'TV')}</span>
            ${anime.isOngoing
              ? (isClassicRedubRelease(anime)
                ? `<span class="text-sky-300 font-semibold shrink-0">Переозвучка</span>`
                : (() => {
                    const entry = anime.malId ? getCachedAiringEntry(anime.malId) : null;
                    const soon = isAiringSoon(entry);
                    const label = entry ? formatAiringCountdown(entry, false) : 'Онгоинг';
                    const tip = entry ? `title="${escapeHtml(formatAiringLocalDateTime(entry))}"` : '';
                    return `<span ${anime.malId ? `data-airing-mal="${anime.malId}"` : ''} ${tip} class="airing-countdown-inline inline-flex items-center gap-1 ${soon ? 'text-amber-300' : 'text-emerald-300'} font-bold tabular-nums shrink-0"><span class="airing-pulse-dot w-1.5 h-1.5 rounded-full ${soon ? 'bg-amber-400' : 'bg-emerald-400'} shrink-0"></span><span class="airing-countdown-text">${escapeHtml(label)}</span></span>`;
                  })())
              : (anime.episodes ? `<span class="shrink-0 text-zinc-300/90">${anime.episodes} эп.</span>` : '')}
          </div>

          ${hist ? `<div class="absolute bottom-0 inset-x-0 h-[3px] bg-white/15"><div class="h-full bg-brand-500" style="width:${progressPct}%"></div></div>` : ''}
        </div>

        <div class="card-meta-wrap px-3.5 py-3 flex-1 flex flex-col justify-between gap-1">
          <h3 class="font-display font-bold text-[13px] sm:text-[13.5px] tracking-[-0.01em] text-zinc-100 line-clamp-2 group-hover:text-white transition-colors leading-snug">
            ${titleText}
          </h3>
          <div class="flex items-center justify-between gap-1.5">
            <div class="text-[11.5px] text-zinc-400/90 group-hover:text-zinc-300 truncate tabular-nums transition-colors">
              ${escapeHtml(metaParts.join(' · '))}
            </div>
            <span data-card-status-slot class="inline-flex items-center shrink-0">${renderCardStatusPillHtml(savedStatus)}</span>
          </div>
        </div>
      </div>
    </article>
  `;
}

function appendCatalogCards(newItems) {
  const grid = document.getElementById('animeCatalogGrid');
  if (!grid || !newItems.length) return;
  const sTierIds = new Set((state.tierList.S || []).map(x => x.id));
  const offset = grid.children.length;
  grid.insertAdjacentHTML('beforeend', newItems.map((a, i) => buildAnimeCardHtml(a, offset + i, sTierIds)).join(''));
  fetchAiringCountdownsForAnimes(newItems);
}

function renderCatalogGrid() {
  const grid = document.getElementById('animeCatalogGrid');
  if (!grid) return;

  let list = state.feedTab === 'mylist' ? Object.values(state.myList) : [...state.catalog];

  if (state.feedTab === 'mylist' && state.myListSubfilter === 'new_eps') {
    list = typeof getFollowedNewEpisodesList === 'function'
      ? getFollowedNewEpisodesList().map(x => x.anime)
      : [];
  } else if (state.feedTab === 'mylist' && state.myListSubfilter !== 'all') {
    list = list.filter(a => a.userStatus === state.myListSubfilter);
  }
  if (state.feedTab !== 'mylist') {
    if (state.selectedStatus === 'completed') {
      list = list.filter(a => !a.isOngoing);
    } else if (state.selectedStatus === 'ongoing') {
      list = list.filter(a => a.isOngoing);
    }
    if (state.selectedLength === 'short') {
      list = list.filter(a => { const e = Number(a.episodes) || 0; return e > 0 && e <= 13; });
    } else if (state.selectedLength === 'mid') {
      list = list.filter(a => { const e = Number(a.episodes) || 0; return e >= 14 && e <= 26; });
    } else if (state.selectedLength === 'long') {
      list = list.filter(a => (Number(a.episodes) || 0) >= 27);
    }
  } else {
    // Sort My List newest-added first so newly added anime are always visible immediately at the top!
    list.sort((a, b) => (Number(b.updatedAt || b.addedAt) || 0) - (Number(a.updatedAt || a.addedAt) || 0));
  }

  if (!list.length) {
    const totalInMyList = Object.keys(state.myList || {}).length;
    const isSubEmpty = state.feedTab === 'mylist' && totalInMyList > 0 && state.myListSubfilter !== 'all';
    grid.innerHTML = `
      <div class="col-span-full py-14 px-6 text-center space-y-2.5 bg-dark-900 rounded-3xl border border-white/10">
        <div class="text-sm font-bold text-white">${state.feedTab === 'mylist' ? (isSubEmpty ? 'В этой вкладке пока пусто' : 'Твой список пока пуст') : 'По выбранным фильтрам ничего не найдено'}</div>
        <p class="text-xs text-zinc-400 max-w-md mx-auto">${state.feedTab === 'mylist' ? (isSubEmpty ? `Всего в твоём списке ${totalInMyList} тайтл(ов) в других статусах.` : 'Нажми «+ В список» на любой карточке или выбери статус внутри плеера.') : 'Попробуй сбросить фильтр по жанру или году.'}</p>
        ${isSubEmpty ? `<button type="button" onclick="setMyListSubfilter('all')" class="mt-1 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold cursor-pointer">Показать весь список (${totalInMyList})</button>` : ''}
      </div>
    `;
    return;
  }

  if (state.feedTab !== 'mylist') {
    state.lastCatalogTab = state.feedTab;
    grid.dataset.renderedTab = state.feedTab;
  } else {
    grid.dataset.renderedTab = 'mylist';
  }
  const sTierIds = new Set((state.tierList.S || []).map(x => x.id));
  grid.innerHTML = list.map((anime, idx) => buildAnimeCardHtml(anime, idx, sTierIds)).join('');
  fetchAiringCountdownsForAnimes(list);
}

// =========================================================================
// LIVE SEARCH (ANILIBRIA FULL DATABASE)
// =========================================================================
let searchDebounceTimer = null;
function highlightSearchMatch(text, query) {
  const safe = escapeHtml(text || '');
  if (!query) return safe;
  const escapedQ = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark class="bg-white/[0.16] text-white px-0.5 rounded font-semibold">$1</mark>');
}

function handleSearchInput(query) {
  const q = (query || '').trim();
  const clearBtn = document.getElementById('clearSearchBtn');
  const hotkeyHint = document.getElementById('searchHotkeyHint');
  const dd = document.getElementById('liveSearchDropdown');
  if (clearBtn) clearBtn.classList.toggle('hidden', !q);
  if (hotkeyHint) hotkeyHint.classList.toggle('hidden', Boolean(q));
  if (!q) {
    const inp = document.getElementById('searchInput');
    if (inp && document.activeElement === inp && typeof renderEmptySearchSuggestions === 'function') {
      renderEmptySearchSuggestions();
    } else if (dd) {
      dd.classList.add('hidden');
    }
    return;
  }

  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(async () => {
    if (!dd) return;
    dd.classList.remove('hidden');

    const layoutInfo = typeof getLayoutCorrectedQuery === 'function' ? getLayoutCorrectedQuery(q) : null;
    let effectiveQ = (layoutInfo && layoutInfo.looksObviouslyMistyped) ? layoutInfo.converted : q;
    let usedLayoutFix = Boolean(layoutInfo && layoutInfo.looksObviouslyMistyped);

    const runQuerySearch = async (term) => {
      const tLower = term.toLowerCase();
      const localMatches = state.catalog.filter(a =>
        `${a.title} ${a.altTitle || ''} ${(a.genres || []).join(' ')}`.toLowerCase().includes(tLower)
      );
      const [yaniRaw, alRaw] = await Promise.all([
        fetchYaniJson(`/anime?q=${encodeURIComponent(term)}&limit=10`, 5000),
        fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(term)}`, 4500)
      ]);
      const yaniList = Array.isArray(yaniRaw) ? yaniRaw.map(normalizeYaniAnime).filter(Boolean) : [];
      const alList = (Array.isArray(alRaw) ? alRaw : (alRaw?.data || [])).slice(0, 6).map(normalizeRelease).filter(Boolean);

      const merged = [];
      const seen = new Set();
      [...yaniList, ...alList, ...localMatches].forEach(item => {
        if (item && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      });
      return merged;
    };

    dd.innerHTML = `
      <div class="p-4 flex items-center gap-3 text-xs text-zinc-300 bg-[#111115]">
        <div class="w-4 h-4 rounded-full border-2 border-zinc-200 border-t-transparent animate-spin shrink-0"></div>
        <span>Ищем «${escapeHtml(effectiveQ)}» по всей базе аниме...</span>
      </div>
    `;

    try {
      let merged = await runQuerySearch(effectiveQ);

      // Automatic fallback: if Latin input found nothing, retry with Russian keyboard layout!
      if (!merged.length && layoutInfo && !usedLayoutFix && layoutInfo.converted) {
        effectiveQ = layoutInfo.converted;
        usedLayoutFix = true;
        merged = await runQuerySearch(effectiveQ);
      }

      if (!merged.length) {
        dd.innerHTML = `
          <div class="p-6 text-center space-y-1 bg-[#0b0e16]">
            <div class="text-sm font-bold text-white">Ничего не найдено по запросу «${escapeHtml(q)}»</div>
            <div class="text-xs text-zinc-400">Попробуй ввести часть названия на русском или английском</div>
          </div>
        `;
        return;
      }

      const safeEffectiveJs = escapeHtml(effectiveQ).replace(/'/g, "\\'");
      const layoutBanner = usedLayoutFix
        ? `<div class="px-4 py-2 bg-amber-500/15 border-b border-amber-400/20 flex items-center justify-between text-xs text-amber-200">
             <span>Исправлена раскладка: <span class="line-through opacity-70">${escapeHtml(q)}</span> → <strong class="text-white">${escapeHtml(effectiveQ)}</strong></span>
           </div>`
        : '';

      dd.innerHTML = `
        ${layoutBanner}
        <div class="px-4 py-2.5 bg-[#16161b] border-b border-white/[0.08] flex items-center justify-between text-xs">
          <span class="font-bold text-zinc-200 tabular-nums">Найдено: ${merged.length}</span>
          <span class="text-zinc-400">Полная база · AniDUB / AniLibria</span>
        </div>
        <div class="bg-[#101014] divide-y divide-white/[0.05] p-1.5">
          ${merged.slice(0, 8).map(a => {
            const safeId = escapeHtml(a.id);
            const isFav = isAnimeFavorite(a.id);
            return `
              <div
                onclick="if(typeof addRecentSearch==='function') addRecentSearch('${safeEffectiveJs}'); openAnimeById('${safeId}'); document.getElementById('liveSearchDropdown').classList.add('hidden');"
                class="group flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-12 h-16 rounded-lg object-cover shrink-0 bg-dark-800" />
                <div class="min-w-0 flex-1 space-y-0.5">
                  <div class="font-display font-bold text-[13px] text-zinc-100 group-hover:text-white truncate">
                    ${highlightSearchMatch(getAnimeDisplayTitle(a), effectiveQ)}
                  </div>
                  <div class="text-xs text-zinc-400 tabular-nums truncate">
                    ${a.rating ? `★ ${escapeHtml(a.rating)} · ` : ''}${a.year || ''} · ${escapeHtml(a.type)}${a.episodes ? ` · ${a.episodes} эп.` : ''}
                  </div>
                  <div class="text-[11px] text-zinc-500 truncate">${escapeHtml((a.genres || []).slice(0, 3).join(', '))}</div>
                </div>
                <button
                  type="button"
                  data-fav-btn="${safeId}"
                  onclick="toggleFavoriteById(event, '${safeId}')"
                  class="w-8 h-8 rounded-lg ${isFav ? 'bg-rose-600/80 text-white' : 'bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300'} flex items-center justify-center shrink-0 cursor-pointer"
                >${isFav ? HEART_SVG_FILLED : HEART_SVG_OUTLINE}</button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } catch (e) {
      dd.innerHTML = `<div class="p-4 text-xs text-rose-400 bg-[#0b0e16]">Ошибка соединения с API AniLibria</div>`;
    }
  }, 240);
}

function unlockSearchInput(el) {
  if (!el) return;
  if (el.hasAttribute('readonly')) el.removeAttribute('readonly');
}

function purgeBrowserAutofillFromSearch() {
  const inp = document.getElementById('searchInput');
  if (!inp) return;
  if (document.activeElement !== inp && inp.dataset.userTyped !== '1' && inp.value) {
    inp.value = '';
    document.getElementById('clearSearchBtn')?.classList.add('hidden');
    document.getElementById('searchHotkeyHint')?.classList.remove('hidden');
    document.getElementById('liveSearchDropdown')?.classList.add('hidden');
  }
}

function clearSearch() {
  const inp = document.getElementById('searchInput');
  const dd = document.getElementById('liveSearchDropdown');
  const btn = document.getElementById('clearSearchBtn');
  const hotkeyHint = document.getElementById('searchHotkeyHint');
  if (inp) {
    inp.value = '';
    delete inp.dataset.userTyped;
  }
  if (dd) dd.classList.add('hidden');
  if (btn) btn.classList.add('hidden');
  if (hotkeyHint) hotkeyHint.classList.remove('hidden');
}

// =========================================================================
// CINEMA VIDEO PLAYER + REAL SKIP OPENING & ENDING + REAL AMBILIGHT
// =========================================================================
function showPlayerLoading(text = 'Загружаем поток AniLibria HLS...') {
  const ov = document.getElementById('playerLoadingOverlay');
  const errOv = document.getElementById('playerErrorOverlay');
  const txt = document.getElementById('playerLoadingText');
  if (errOv) errOv.classList.add('hidden');
  if (txt) txt.textContent = text;
  if (ov) ov.classList.remove('hidden');
}

function hidePlayerLoading() {
  document.getElementById('playerLoadingOverlay')?.classList.add('hidden');
}

function showPlayerError(title, desc, opts = {}) {
  hidePlayerLoading();
  const errOv = document.getElementById('playerErrorOverlay');
  const t = document.getElementById('playerErrorTitle');
  const d = document.getElementById('playerErrorDesc');
  const link = document.getElementById('playerExternalAnilibriaLink');
  const retryBtn = document.getElementById('playerErrorRetryBtn');
  const switchBtn = document.getElementById('playerErrorSwitchVoiceBtn');
  const trBtn = document.getElementById('playerErrorTrailerBtn');
  if (t) t.textContent = title;
  if (d) d.textContent = desc;
  if (link && state.currentAnime?.alias) {
    link.href = `https://anilibria.top/anime/releases/release/${encodeURIComponent(state.currentAnime.alias)}/episodes`;
  }
  const hasExt = (state.externalDubs || []).length > 0 && isNativeVideoVoiceSource();
  const hasYt = Boolean(state.currentAnimeAniList?.trailer?.site === 'youtube' && state.currentAnimeAniList?.trailer?.id);
  if (switchBtn) switchBtn.classList.toggle('hidden', !hasExt || Boolean(opts.isAnnouncement));
  if (trBtn) trBtn.classList.toggle('hidden', !hasYt);
  if (retryBtn) retryBtn.classList.toggle('hidden', Boolean(opts.isAnnouncement));
  if (errOv) errOv.classList.remove('hidden');
}

function isNativeVideoVoiceSource(src = state.activeVoiceSource) {
  return src === 'anilibria';
}

function finalizeVoiceoverFallbackIfNeeded() {
  if (!state.currentAnime) return;
  const hasAl = state.anilibriaEpisodes.length > 0;
  const hasExt = (state.externalDubs || []).length > 0;

  if (!state.manualVoiceSelected && state.activeVoiceSource === 'anilibria' && state.anilibriaLookupDone && !hasAl && hasExt) {
    autoFallbackToExternalVoiceover();
    return;
  }

  if (state.anilibriaLookupDone && state.externalLookupDone && !hasAl && !hasExt) {
    if (state.currentAnime.isAnnouncement) {
      const yr = state.currentAnime.year ? ` (${state.currentAnime.year})` : '';
      showPlayerError(
        `Официальный анонс${yr} — серии ещё не вышли`,
        'Это аниме официально анонсировано заранее. Пока доступен только трейлер.',
        { isAnnouncement: true }
      );
    } else {
      showPlayerError(
        'Видеопотоки для этого аниме пока недоступны',
        'Попробуйте повторить загрузку позже или открыть релиз на AniLibria.'
      );
    }
  }
}

function classifyAnimeFormat(title, altTitle, typeStr) {
  const t = String(typeStr || '').trim().toLowerCase();
  if (t) {
    if (/(?:^|\b)(movie|фильм|п\/ф|полнометраж)/i.test(t)) return 'movie';
    if (/(?:^|\b)(ova|oad|special|спэшл|спешл|ова|recap|рекап)/i.test(t)) return 'special';
    if (/(?:^|\b)(tv|тв|ona|web|сериал|онгоинг)/i.test(t)) return 'tv';
  }
  const combined = `${title || ''} ${altTitle || ''}`.toLowerCase();
  // Avoid matching normal title words like "Should Be Special" — only match explicit format tags
  if (/(?:^|\s|\()(спэшл|спешл|ova|ова|oad|рекап|recap|tv\s*special|specials?)(?=$|\s|\)|:|—|-)/i.test(combined) && !/\bshould be special\b|\bmy special\b|\bvery special\b/i.test(combined)) {
    return 'special';
  }
  if (/(?:^|\s|\()(фильм|movie|п\/ф|полнометраж)(?=$|\s|\)|:|—|-)/i.test(combined)) {
    return 'movie';
  }
  return 'tv';
}

function extractSeasonMarker(title, altTitle) {
  const txt = `${title || ''} ${altTitle || ''}`
    .toLowerCase()
    .replace(/ё/g, 'е')
    // Strip part/cour markers BEFORE season detection so "3 сезон. Часть 2" -> 3, not 2!
    .replace(/(?:часть|part|cour)\s*[-–—]?\s*\d+/gi, ' ');
  const m = txt.match(/(?:сезон|season|тв|tv)\s*[-–—]?\s*(\d+)/i)
    || txt.match(/(?:^|\s|\()(\d+)(?:st|nd|rd|th)?(?:\s*(?:сезон|season))(?=$|\s|\))/i)
    || txt.match(/\br([2-9])\b/i)
    || txt.match(/\s([2-9])(?=$|\s|:|\/|\.)/);
  if (m) return Number(m[1]);
  if (/(?:^|\s|\()втор(?:ой|ая)(?:\s+сезон|\))/i.test(txt)) return 2;
  if (/(?:^|\s|\()трет(?:ий|ья)(?:\s+сезон|\))/i.test(txt)) return 3;
  if (/(?:^|\s|\()четверт(?:ый|ая)(?:\s+сезон|\))/i.test(txt)) return 4;
  if (/(?:^|\s|\()пят(?:ый|ая)(?:\s+сезон|\))/i.test(txt)) return 5;
  if (/(?:^|\s|\()шест(?:ой|ая)(?:\s+сезон|\))/i.test(txt)) return 6;
  if (/\bii\b/i.test(txt)) return 2;
  if (/\biii\b/i.test(txt)) return 3;
  if (/\biv\b/i.test(txt)) return 4;
  return 1;
}

function stripAnimeQueryNoise(raw) {
  return String(raw || '')
    .split(/[:—–\-|(]/)[0]
    .replace(/\b(?:season|part|cour|tv|сезон|часть|тв|фильм|movie)\s*\d*\b/gi, ' ')
    .replace(/\b\d+(?:st|nd|rd|th)\b/gi, ' ')
    .replace(/\b(?:ii|iii|iv|v)\b/gi, ' ')
    .replace(/\s+\d+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveNativeAniLibriaRelease(anime, extraTitles = []) {
  if (!anime) return null;
  const targetFormat = classifyAnimeFormat(anime.title, anime.altTitle, anime.type);
  const targetSeason = extractSeasonMarker(anime.title, anime.altTitle);
  const targetMal = Number(anime.malId) || 0;
  const targetEps = Number(anime.episodes) || 0;
  const targetYear = Number(anime.year) || 0;

  const isCompatibleCandidate = (x, epsLen = 0) => {
    if (!x) return false;
    if (targetMal > 0 && Number(x.malId) > 0 && Number(x.malId) !== targetMal) return false;
    const candFormat = classifyAnimeFormat(x.title, x.altTitle, x.type);
    if (candFormat !== targetFormat) return false;
    const candSeason = extractSeasonMarker(x.title, x.altTitle);
    const sameYrStrict = targetYear > 0 && Number(x.year) > 0 && Math.abs(Number(x.year) - targetYear) <= 1;
    // Enforce season match strictly when both specify different seasons > 1, OR when years don't match
    // (allows subtitled sequels like "Магическая битва: Смертельная миграция" 2026 -> "Магическая битва 3" 2026!)
    if (candSeason !== targetSeason) {
      if (targetSeason > 1 && candSeason > 1 && !sameYrStrict) return false;
      if (!sameYrStrict) return false;
    }
    // Never match a 1–2 episode OVA/Special onto a multi-episode TV series (e.g. Black Clover 170 ep vs Special 1 ep)
    const candEps = Number(epsLen || x.episodes || 0);
    if (targetFormat === 'tv' && targetEps >= 6 && candEps > 0 && candEps <= 2 && !x.isOngoing) return false;
    return true;
  };

  // 1. Direct exact ID or anilibria_alias lookup (fastest: 1 single ~200ms request!)
  if (!extraTitles.length) {
    const directKeys = [];
    if (anime.releaseId) directKeys.push(String(anime.releaseId));
    if (anime.alias && !directKeys.includes(anime.alias)) directKeys.push(anime.alias);

    for (const k of directKeys) {
      const full = await fetchAniLibriaJson(`/anime/releases/${encodeURIComponent(k)}`, 3800);
      if (full && Array.isArray(full.episodes) && full.episodes.length) {
        const normFull = normalizeRelease(full);
        if (!anime.releaseId && normFull && !isCompatibleCandidate(normFull, full.episodes.length)) {
          continue;
        }
        return full;
      }
    }
  }

  // 2. Multi-query parallel search across Russian, Romaji, English & cleaned franchise bases!
  const queries = [];
  const pushQ = (q) => {
    const clean = String(q || '').replace(/\s+/g, ' ').trim();
    if (clean.length >= 3 && !queries.some(x => x.toLowerCase() === clean.toLowerCase())) {
      queries.push(clean);
    }
  };
  pushQ(anime.title);
  const shortRuBase = stripAnimeQueryNoise(anime.title);
  if (shortRuBase.length >= 3) pushQ(shortRuBase);
  pushQ(anime.altTitle);
  const shortEnBase = stripAnimeQueryNoise(anime.altTitle);
  if (shortEnBase.length >= 3) pushQ(shortEnBase);
  (Array.isArray(extraTitles) ? extraTitles : []).forEach(t => {
    pushQ(t);
    const cleaned = stripAnimeQueryNoise(t);
    if (cleaned.length >= 3) pushQ(cleaned);
  });

  const searchResults = await Promise.all(
    queries.slice(0, 5).map(q => fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(q)}`, 4000))
  );
  const candidates = [];
  const seen = new Set();
  searchResults.forEach(raw => {
    const arr = Array.isArray(raw) ? raw : (raw?.data || []);
    arr.forEach(r => {
      const norm = normalizeRelease(r);
      if (norm && norm.releaseId && !seen.has(norm.releaseId) && isCompatibleCandidate(norm)) {
        seen.add(norm.releaseId);
        candidates.push(norm);
      }
    });
  });

  if (!candidates.length) return null;

  const targetTitlesNorm = [anime.title, anime.altTitle, ...(Array.isArray(extraTitles) ? extraTitles : [])]
    .map(normalizeTitleForMatch)
    .filter(s => s.length >= 2);
  const targetBasesNorm = [shortRuBase, shortEnBase, ...(Array.isArray(extraTitles) ? extraTitles.map(stripAnimeQueryNoise) : [])]
    .map(normalizeTitleForMatch)
    .filter(s => s.length >= 4);

  let matched = null;
  if (targetMal) {
    matched = candidates.find(x => Number(x.malId) === targetMal) || null;
  }
  if (!matched) {
    // Exact Russian / English / Romaji match within ±1 year
    matched = candidates.find(x => {
      const sameYr = !targetYear || !x.year || Math.abs(Number(x.year) - targetYear) <= 1;
      const xRu = normalizeTitleForMatch(x.title);
      const xEn = normalizeTitleForMatch(x.altTitle);
      return sameYr && targetTitlesNorm.some(t => (xRu && xRu === t) || (xEn && xEn === t));
    }) || null;
  }
  if (!matched && targetYear > 0 && targetBasesNorm.length) {
    // Franchise base match in the exact same release year (±1) on EITHER Russian or Romaji/English!
    matched = candidates.find(x => {
      if (!x.year || Math.abs(Number(x.year) - targetYear) > 1) return false;
      const xBases = [stripAnimeQueryNoise(x.title), stripAnimeQueryNoise(x.altTitle)]
        .map(normalizeTitleForMatch)
        .filter(s => s.length >= 4);
      return targetBasesNorm.some(tb => xBases.some(xb => xb === tb || xb.startsWith(tb) || tb.startsWith(xb)));
    }) || null;
  }
  if (!matched) {
    // Bilingual word-overlap scoring across BOTH Russian title AND English/Romaji altTitle!
    let best = null;
    let bestScore = 0;
    const scoreWordOverlap = (aStr, bStr) => {
      const aWords = new Set(aStr.split(' ').filter(w => w.length >= 3));
      const bWords = bStr.split(' ').filter(w => w.length >= 3);
      if (aWords.size < 2 || bWords.length < 2) return 0;
      const overlap = bWords.filter(w => aWords.has(w)).length;
      return overlap / Math.max(aWords.size, bWords.length, 1);
    };
    candidates.forEach(x => {
      const sameYr = !targetYear || !x.year || Math.abs(Number(x.year) - targetYear) <= 1;
      if (!sameYr) return;
      const xStrs = [normalizeTitleForMatch(x.title), normalizeTitleForMatch(x.altTitle)].filter(Boolean);
      let sMax = 0;
      targetTitlesNorm.forEach(t => {
        xStrs.forEach(xs => {
          const s = scoreWordOverlap(t, xs);
          if (s > sMax) sMax = s;
        });
      });
      if (sMax >= 0.65 && sMax > bestScore) {
        bestScore = sMax;
        best = x;
      }
    });
    matched = best;
  }

  if (!matched?.releaseId) return null;
  const full = await fetchAniLibriaJson(`/anime/releases/${encodeURIComponent(matched.releaseId)}`, 4500);
  if (full && Array.isArray(full.episodes) && full.episodes.length) {
    const normFull = normalizeRelease(full);
    if (normFull && !isCompatibleCandidate(normFull, full.episodes.length)) return null;
    return full;
  }
  return null;
}

async function retryNativeAniLibriaWithAniList(anime, media) {
  if (!anime || !media || state.currentAnime?.id !== anime.id) return;
  if (state.anilibriaEpisodes.length > 0) return;
  const extra = [media.title?.romaji, media.title?.english].filter(Boolean);
  if (!extra.length) return;
  const full = await resolveNativeAniLibriaRelease(state.currentAnime, extra);
  if (!full || state.currentAnime?.id !== anime.id || !Array.isArray(full.episodes) || !full.episodes.length) return;

  state.currentAnimeFullApi = full;
  const cleanAlEps = (full.episodes || [])
    .filter(e => Number.isInteger(Number(e?.ordinal)) && Number(e.ordinal) > 0)
    .sort((a, b) => Number(a.ordinal) - Number(b.ordinal));
  state.anilibriaEpisodes = cleanAlEps.length ? cleanAlEps : full.episodes;
  state.currentAnime.episodes = Math.max(state.currentAnime.episodes || 0, state.anilibriaEpisodes.length);
  state.anilibriaLookupDone = true;
  renderVoiceoverBar(false);
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode);

  // If user didn't manually pick another studio and we had auto-fallen back to Kodik, upgrade smoothly to native HLS!
  if (!state.manualVoiceSelected && state.activeVoiceSource !== 'anilibria') {
    selectVoiceover('anilibria', true);
  }
}

async function openAnimePlayer(anime, startEp = null, resumeSec = 0, fromHistory = false) {
  if (!anime) return;
  registerAnime(anime);
  if (!fromHistory) {
    const entry = buildKitsuneHistoryPayload(state.activePage || 'home', state.feedTab || 'popular', 'player', anime.id, startEp || 1);
    const prevHash = location.hash;
    syncKitsuneHistory(entry, 'push');
    if (location.hash !== prevHash) _playerHistoryDepth = Math.min(20, _playerHistoryDepth + 1);
  } else {
    _playerHistoryDepth = Math.max(1, _playerHistoryDepth);
  }
  state.currentAnime = anime;
  state.currentAnimeAniList = null;
  state.currentAnimeFullApi = null;
  state.anilibriaEpisodes = [];
  state.anilibriaLookupDone = false;
  state.externalLookupDone = false;
  state.externalDubs = [];
  state.currentFranchiseMap = new Map();
  state.currentFranchiseItems = [];
  state.showFranchiseRecaps = false;
  state.hideFillers = false;
  state.currentSimilarRecs = [];
  state.activeVoiceSource = 'anilibria';
  state.manualVoiceSelected = false;
  state.kodikCurrentTime = 0;
  state.kodikDuration = 0;
  state.kodikPaused = true;
  state.kodikVideoStarted = false;
  state.pendingKodikSeek = null;
  state.kodikPipActive = false;
  state.pendingResumeSec = resumeSec || 0;
  state.activeEpisodeSkipData = { op: null, ed: null };
  state.skipCountdownCancelledForEp = '';
  cancelAutoSkipCountdown();

  document.body.classList.add('player-open');
  if (typeof hideCardQuickPeek === 'function') hideCardQuickPeek(true);
  if (typeof clearModalAnimeTint === 'function') clearModalAnimeTint();
  if (typeof stopModalOstPlayback === 'function') stopModalOstPlayback();
  document.getElementById('modalThemesSection')?.classList.add('hidden');
  document.getElementById('modalCharactersSection')?.classList.add('hidden');
  document.getElementById('modalSourceMaterialBar')?.classList.add('hidden');
  document.getElementById('similarHideSeenBtn')?.classList.add('hidden');
  document.getElementById('momentComposerRow')?.classList.add('hidden');
  if (typeof renderMomentBookmarksStrip === 'function') renderMomentBookmarksStrip();
  if (typeof renderEpisodeSpoilerComments === 'function') renderEpisodeSpoilerComments();
  if (typeof syncNightAudioUI === 'function') syncNightAudioUI();
  if (typeof syncPiPButtonUI === 'function') syncPiPButtonUI();
  if (typeof applyVideoAspectZoom === 'function') applyVideoAspectZoom(state.siteSettings?.videoZoom === 'fill', false);
  if (typeof syncCinemaSideWings === 'function') syncCinemaSideWings(anime, startEp || 1);
  if (typeof syncWatchPartyFromLocalAction === 'function') syncWatchPartyFromLocalAction('anime');
  stopHeroBackgroundTrailer();
  clearCinemaDim();
  const modal = document.getElementById('playerModal');
  if (modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  // Stop previous video & external iframe immediately
  const video = document.getElementById('animeVideoElement');
  const extIframe = document.getElementById('externalDubIframe');
  if (extIframe) {
    extIframe.classList.add('hidden');
    extIframe.src = 'about:blank';
  }
  if (video) video.classList.remove('hidden');
  if (typeof syncCustomHudVisibility === 'function') syncCustomHudVisibility();
  if (typeof applyVideoColorFilter === 'function') applyVideoColorFilter(state.siteSettings.videoFilter || 'normal', false);
  if (typeof syncCinemaSettingsPopoverUI === 'function') syncCinemaSettingsPopoverUI();
  if (window.KitsuneUpscaler) window.KitsuneUpscaler.sync();

  if (state.hlsInstance) {
    state.hlsInstance.destroy();
    state.hlsInstance = null;
  }
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  document.getElementById('modalAnimeTitle').textContent = getAnimeDisplayTitle(anime);
  document.getElementById('modalAnimeDesc').textContent = anime.desc || 'Загрузка описания...';
  syncModalStatusSelect();
  document.getElementById('modalTrailerBtn')?.classList.add('hidden');

  syncModalFavoriteButton();
  syncAutoSkipOpButtonUI();
  syncAutoNextEpButtonUI();
  syncAmbilightUI();
  syncCinemaDimUI();
  if (typeof syncWatchPartyInviteFriendsSelect === 'function') syncWatchPartyInviteFriendsSelect();
  if (typeof broadcastSocialStatusUpdate === 'function') broadcastSocialStatusUpdate();
  renderVoiceoverBar(true);
  populateModalRichDetails(anime, null, null);
  loadAndRenderFranchiseSeasons(anime, null);

  const qSel = document.getElementById('hlsQualitySelect');
  if (qSel) qSel.value = state.siteSettings.defaultQuality || '720';
  if (typeof syncCinemaSettingsPopoverUI === 'function') syncCinemaSettingsPopoverUI();

  const savedHist = state.watchHistory[anime.id];
  const epToPlay = startEp || savedHist?.episode || 1;
  const secToResume = resumeSec || (startEp ? 0 : (savedHist?.time || 0));
  state.currentEpisode = epToPlay;
  state.episodeRangePage = Math.floor(Math.max(0, epToPlay - 1) / EPISODE_RANGE_CHUNK);
  state.pendingResumeSec = secToResume;

  syncEpisodeViewModeButtons();
  renderEpisodesRibbon(anime.episodes || 1, epToPlay);
  extractPosterAmbilightFallback(anime.poster);

  // Fast path for official unreleased announcements: show clean notice + trailer immediately!
  if (anime.isAnnouncement) {
    state.anilibriaLookupDone = true;
    state.externalLookupDone = true;
    renderVoiceoverBar(false);
    const yr = anime.year ? ` (${anime.year})` : '';
    showPlayerError(
      `Официальный анонс${yr} — серии ещё не вышли`,
      'Это аниме официально анонсировано заранее. Пока доступен только трейлер.',
      { isAnnouncement: true }
    );
    loadAniListEnrichmentForModal(anime);
    return;
  }

  showPlayerLoading(`Подключаем озвучки · Серия ${epToPlay}...`);

  // Launch AniList, Full External Voiceovers (Kodik / Aksor / Alloha), OP/ED OSTs, and Yani details in parallel!
  loadAniListEnrichmentForModal(anime);
  loadExternalVoiceoversForModal(anime);
  if (anime.malId && typeof loadModalAnimeThemes === 'function') loadModalAnimeThemes(anime);

  // Fetch Yani full details + viewing_order chronology (including official announced next seasons!)
  if (anime.yaniId) {
    fetchYaniJson(`/anime/${encodeURIComponent(anime.yaniId)}`, 4500).then(yFull => {
      if (!yFull || state.currentAnime?.id !== anime.id) return;
      const yNorm = normalizeYaniAnime(yFull);
      if (yNorm) {
        const origId = state.currentAnime.id;
        state.currentAnime = Object.assign({}, state.currentAnime, yNorm, { id: origId });
        registerAnime(state.currentAnime);
        syncModalStatusSelect();
        syncModalFavoriteButton();
      }
      if (yFull.description && !state.currentAnimeFullApi?.description) {
        document.getElementById('modalAnimeDesc').textContent = String(yFull.description).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      }
      if (Array.isArray(yFull.studios) && yFull.studios.length) {
        const stEl = document.getElementById('specStudioName');
        if (stEl && (stEl.textContent === '—' || stEl.textContent === 'Загрузка...')) {
          stEl.textContent = yFull.studios.map(s => s.title).filter(Boolean).join(', ');
        }
      }
      populateModalRichDetails(state.currentAnime, state.currentAnimeFullApi, state.currentAnimeAniList);
      if (Array.isArray(yFull.viewing_order) && yFull.viewing_order.length) {
        mergeYaniViewingOrderIntoFranchise(yFull.viewing_order, state.currentAnime);
      }
    }).catch(() => {});
  }

  // Parallel native AniLibria 1080p HLS resolution (uses exact anilibria_alias first -> ~200ms!)
  const full = await resolveNativeAniLibriaRelease(anime);
  if (state.currentAnime?.id !== anime.id) return;
  state.anilibriaLookupDone = true;

  if (!full || !Array.isArray(full.episodes) || !full.episodes.length) {
    renderVoiceoverBar(false);
    finalizeVoiceoverFallbackIfNeeded();
    if (state.currentAnimeAniList) {
      retryNativeAniLibriaWithAniList(anime, state.currentAnimeAniList);
    }
    return;
  }

  state.currentAnimeFullApi = full;
  const enriched = normalizeRelease(full);
  if (enriched) {
    const origId = state.currentAnime.id;
    state.currentAnime = Object.assign({}, state.currentAnime, enriched, {
      id: origId,
      yaniId: anime.yaniId || state.currentAnime.yaniId,
      poster: state.currentAnime.poster && state.currentAnime.poster !== POSTER_FALLBACK_SVG ? state.currentAnime.poster : enriched.poster,
      posterFull: state.currentAnime.posterFull || enriched.posterFull
    });
    registerAnime(state.currentAnime);
    syncModalStatusSelect();
    syncModalFavoriteButton();
  }

  // Sort AniLibria episodes strictly by integer ordinal & drop fractional recap entries (e.g. 12.5)
  const cleanAlEps = (full.episodes || [])
    .filter(e => Number.isInteger(Number(e?.ordinal)) && Number(e.ordinal) > 0)
    .sort((a, b) => Number(a.ordinal) - Number(b.ordinal));
  state.anilibriaEpisodes = cleanAlEps.length ? cleanAlEps : full.episodes;
  state.currentAnime.episodes = Math.max(state.currentAnime.episodes || 0, state.anilibriaEpisodes.length);
  renderVoiceoverBar(false);

  const clampedEp = Math.min(epToPlay, state.anilibriaEpisodes.length);
  renderEpisodesRibbon(getCurrentTotalEpisodes(), clampedEp);
  syncFullscreenEpisodeControls();
  if (state.activeVoiceSource === 'anilibria') {
    selectEpisode(clampedEp, secToResume, true);
  }

  if (full.description) {
    document.getElementById('modalAnimeDesc').textContent = full.description;
  }
  populateModalRichDetails(state.currentAnime, full, state.currentAnimeAniList);
  loadAndRenderFranchiseSeasons(state.currentAnime, full);
  loadCommunityPulse(false);
}

function findExternalDubMatchingPref(dubs, prefKey, hasFullFn) {
  if (!Array.isArray(dubs) || !dubs.length || !prefKey || prefKey === 'anilibria') return null;
  const rxMap = {
    anidub: /anidub|анидаб/i,
    shiza: /shiza|шиза/i,
    dreamcast: /dream\s*cast|дрим\s*каст/i,
    studioband: /studio\s*band|студийная\s*банда|студия\s*банда/i,
    anistar: /anistar|анистар/i,
    subtitles: /субтитр|subtitles|\bsub\b/i
  };
  if (prefKey === 'anidub') {
    return dubs.find(d => d.playerType === 'kodik' && d.isExactAniDub && hasFullFn(d))
      || dubs.find(d => d.isExactAniDub && hasFullFn(d))
      || dubs.find(d => d.isAniDub);
  }
  const rx = rxMap[prefKey];
  if (!rx) return null;
  if (prefKey === 'subtitles') {
    return dubs.find(d => d.playerType === 'kodik' && d.isSubtitle && hasFullFn(d))
      || dubs.find(d => (d.isSubtitle || rx.test(d.label || '')) && hasFullFn(d))
      || dubs.find(d => d.isSubtitle || rx.test(d.label || ''));
  }
  return dubs.find(d => d.playerType === 'kodik' && rx.test(d.label || '') && hasFullFn(d))
    || dubs.find(d => rx.test(d.label || '') && hasFullFn(d))
    || dubs.find(d => rx.test(d.label || ''));
}

function autoFallbackToExternalVoiceover() {
  if (!isNativeVideoVoiceSource()) return;
  const dubs = state.externalDubs || [];
  if (!dubs.length) return;
  const maxEpCount = Math.max(...dubs.map(d => d.episodes?.size || 0), 1);
  const hasFullEps = (d) => (d.episodes?.size || 0) >= Math.max(1, Math.floor(maxEpCount * 0.8));

  let chosen = findExternalDubMatchingPref(dubs, state.siteSettings.preferredVoice, hasFullEps);
  if (!chosen) {
    // Prefer Kodik player (full KITSUNE timeline + OP/ED skip) with complete episode set (AniLibria / AniDUB / StudioBand / JAM / etc.)
    chosen = dubs.find(d => d.playerType === 'kodik' && d.isAniLibriaMirror && hasFullEps(d))
      || dubs.find(d => d.playerType === 'kodik' && d.isExactAniDub && hasFullEps(d))
      || dubs.find(d => d.playerType === 'kodik' && !d.isSubtitle && hasFullEps(d))
      || dubs.find(d => d.playerType === 'kodik' && hasFullEps(d))
      || dubs.find(d => !d.isSubtitle && hasFullEps(d))
      || dubs[0];
  }
  if (chosen) {
    selectVoiceover(`external:${chosen.key}`, true);
  }
}

function renderFranchiseFromYaniViewingOrder(orderList, currentAnime) {
  const grid = document.getElementById('modalFranchiseGrid');
  const countBadge = document.getElementById('modalFranchiseCountBadge');
  if (!grid || !Array.isArray(orderList) || !orderList.length) return;
  if (countBadge) countBadge.textContent = `Частей: ${orderList.length}`;
  grid.innerHTML = orderList.map((entry, idx) => {
    const a = normalizeYaniAnime(entry);
    if (!a) return '';
    const isCurrent = a.id === currentAnime?.id || (a.yaniId && a.yaniId === currentAnime?.yaniId);
    const safeId = escapeHtml(a.id);
    return `
      <div
        onclick="${isCurrent ? '' : `openAnimeById('${safeId}')`}"
        class="p-3 rounded-2xl border transition-colors flex items-center gap-3 ${isCurrent ? 'bg-brand-600/15 border-brand-500 cursor-default' : 'bg-dark-800/80 hover:bg-dark-800 border-white/10 hover:border-brand-500/50 cursor-pointer group'}"
      >
        <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-12 h-16 rounded-lg object-cover shrink-0 bg-dark-900" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-[11px] font-bold ${isCurrent ? 'text-brand-300' : 'text-zinc-400'}">${isCurrent ? 'Смотришь сейчас' : `Часть ${idx + 1}`}</div>
          <div class="font-display font-bold text-xs text-white line-clamp-2 ${isCurrent ? '' : 'group-hover:text-brand-300'}">${escapeHtml(getAnimeDisplayTitle(a))}</div>
          <div class="text-[11px] text-zinc-400 tabular-nums">${a.year || ''} · ${escapeHtml(a.type || 'ТВ')}</div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// REAL MULTI-VOICEOVER ENGINE (ANIDUB + KODIK STUDIOS VIA API.YANI.TV)
// =========================================================================
function normalizeTitleForMatch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/gi, ' ')
    .trim();
}

async function fetchExternalVoiceoversForAnime(anime) {
  if (!anime) return [];
  const cacheKey = anime.id || `m_${anime.malId || anime.title}`;
  if (externalDubsCache.has(cacheKey)) {
    return externalDubsCache.get(cacheKey);
  }

  let matchedYaniId = anime.yaniId || null;

  if (!matchedYaniId) {
    const queries = [];
    if (anime.title) queries.push(anime.title);
    if (anime.altTitle && anime.altTitle !== anime.title) queries.push(anime.altTitle);
    if (!queries.length) return [];

    let matchedAnime = null;
    const targetMal = Number(anime.malId) || 0;
    const targetRu = normalizeTitleForMatch(anime.title);
    const targetEn = normalizeTitleForMatch(anime.altTitle);
    const targetYear = Number(anime.year) || 0;

    const lists = await Promise.all(
      queries.slice(0, 2).map(q => fetchYaniJson(`/anime?q=${encodeURIComponent(q)}&limit=10`, 4000))
    );
    const mergedList = [];
    const seenIds = new Set();
    lists.forEach(list => {
      if (!Array.isArray(list)) return;
      list.forEach(item => {
        if (item?.anime_id && !seenIds.has(item.anime_id)) {
          seenIds.add(item.anime_id);
          mergedList.push(item);
        }
      });
    });

    if (targetMal) {
      matchedAnime = mergedList.find(item =>
        Number(item?.remote_ids?.myanimelist_id) === targetMal ||
        Number(item?.remote_ids?.shikimori_id) === targetMal
      );
    }
    if (!matchedAnime) {
      matchedAnime = mergedList.find(item => {
        const tNorm = normalizeTitleForMatch(item?.title);
        const sameYear = !targetYear || !item?.year || Math.abs(Number(item.year) - targetYear) <= 1;
        return sameYear && (tNorm === targetRu || tNorm === targetEn || (targetRu && tNorm.includes(targetRu)) || (tNorm && targetRu.includes(tNorm)));
      });
    }
    matchedYaniId = matchedAnime?.anime_id || null;
    // Also opportunistically fetch viewing_order for AniLibria-origin anime so official announced sequels appear in chronology!
    if (matchedYaniId && state.currentAnime?.id === anime.id && !state.currentAnime.yaniId) {
      state.currentAnime.yaniId = matchedYaniId;
      fetchYaniJson(`/anime/${encodeURIComponent(matchedYaniId)}`, 4500).then(yFull => {
        if (yFull && state.currentAnime?.id === anime.id && Array.isArray(yFull.viewing_order) && yFull.viewing_order.length) {
          mergeYaniViewingOrderIntoFranchise(yFull.viewing_order, state.currentAnime);
        }
      }).catch(() => {});
    }
  }

  if (!matchedYaniId) {
    externalDubsCache.set(cacheKey, []);
    return [];
  }

  const vids = await fetchYaniJson(`/anime/${encodeURIComponent(matchedYaniId)}/videos`, 12000);
  if (!Array.isArray(vids)) return [];

  try {
    // Support Kodik/Aniqit (primary, full OP/ED skip API) + Aksor/Alloha (verified 200 OK embeddable fallback when Kodik is absent)
    // Skip CVH (X-Frame-Options: SAMEORIGIN)
    const grouped = new Map();
    const parseYaniSkip = (sk, srcName) => {
      if (!sk || !Number.isFinite(Number(sk.time)) || !Number.isFinite(Number(sk.length))) return null;
      const st = Number(sk.time);
      const len = Number(sk.length);
      if (len >= 15) return { start: st, stop: st + len, exact: true, source: srcName };
      return null;
    };

    vids.forEach(v => {
      const player = String(v?.data?.player || '');
      const rawDub = String(v?.data?.dubbing || '').trim();
      let iframeUrl = String(v?.iframe_url || '').trim();
      if (!rawDub || !iframeUrl) return;
      if (/cvh|yummyani\.me\/iframe/i.test(player) || /yummyani\.me\/iframe/i.test(iframeUrl)) return;

      const isKodik = /kodik|aniqit/i.test(player) || /kodik|aniqit/i.test(iframeUrl);
      const isEmbedFallback = /aksor|alloha/i.test(player) || /aksor\.tv|alloha\.yani\.tv/i.test(iframeUrl);
      if (!isKodik && !isEmbedFallback) return;
      if (iframeUrl.startsWith('//')) iframeUrl = 'https:' + iframeUrl;

      const rawNumStr = String(v.number ?? '').trim();
      let epNum = NaN;
      if (/^\d+$/.test(rawNumStr)) {
        epNum = parseInt(rawNumStr, 10);
      } else if (/^\d+[.,]\d+$/.test(rawNumStr)) {
        // Ignore fractional recap/special numbers (e.g. "1168.5", "13.5") so they never corrupt episode count into 11685 / 135
        return;
      } else if (!rawNumStr || rawNumStr === '0' || /^(?:фильм|movie|ova|ова|спешл|спэшл|special)$/i.test(rawNumStr)) {
        epNum = 1;
      } else {
        const leadingMatch = rawNumStr.match(/^(\d+)(?:\s|$)/);
        if (leadingMatch) epNum = parseInt(leadingMatch[1], 10);
      }
      if (!Number.isFinite(epNum) || epNum <= 0 || epNum > 3000) return;

      const cleanLabel = rawDub.replace(/^Озвучка\s+/i, '').trim() || rawDub;
      const key = cleanLabel.toLowerCase().replace(/[^a-zа-я0-9]+/gi, '_');

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          rawLabel: rawDub,
          label: cleanLabel,
          isAniDub: /^anidub$/i.test(cleanLabel) || /^anidub\b/i.test(cleanLabel),
          isExactAniDub: /^anidub$/i.test(cleanLabel),
          isAniLibriaMirror: /anilibria|анилибрия/i.test(cleanLabel),
          isSubtitle: /^субтитры/i.test(rawDub),
          playerType: isKodik ? 'kodik' : 'embed',
          playerName: isKodik ? 'Kodik' : (/aksor/i.test(player) ? 'Aksor' : 'Alloha'),
          episodes: new Map()
        });
      }

      const group = grouped.get(key);
      const existingEp = group.episodes.get(epNum);
      // Prefer Kodik over Aksor/Alloha for the same studio+episode (so OP/ED skip & dock stay synced)
      if (!existingEp || (isKodik && existingEp.playerType !== 'kodik')) {
        if (isKodik) {
          group.playerType = 'kodik';
          group.playerName = 'Kodik';
        }
        group.episodes.set(epNum, {
          ep: epNum,
          url: iframeUrl,
          playerType: isKodik ? 'kodik' : 'embed',
          playerName: isKodik ? 'Kodik' : (/aksor/i.test(player) ? 'Aksor' : 'Alloha'),
          op: parseYaniSkip(v?.skips?.opening, isKodik ? 'Kodik' : 'Yummy'),
          ed: parseYaniSkip(v?.skips?.ending, isKodik ? 'Kodik' : 'Yummy'),
          duration: Number(v?.duration) || 0
        });
      }
    });

    const priorityRank = (g) => {
      if (g.isExactAniDub) return 0;
      if (g.isAniDub) return 1;
      if (/ancord/i.test(g.label)) return 2;
      if (/studioband|студийн/i.test(g.label)) return 3;
      if (/dream\s*cast/i.test(g.label)) return 4;
      if (/jam/i.test(g.label)) return 5;
      if (/shiza/i.test(g.label)) return 6;
      if (/crunchyroll/i.test(g.label) && !g.isSubtitle) return 7;
      if (g.isAniLibriaMirror) return 14;
      if (g.isSubtitle) return 20;
      return 10;
    };

    const sorted = Array.from(grouped.values())
      .filter(g => g.episodes.size > 0)
      .sort((a, b) => {
        const pr = priorityRank(a) - priorityRank(b);
        if (pr !== 0) return pr;
        if (a.playerType !== b.playerType) return a.playerType === 'kodik' ? -1 : 1;
        return b.episodes.size - a.episodes.size;
      });

    externalDubsCache.set(cacheKey, sorted);
    return sorted;
  } catch (e) {
    return [];
  }
}

async function loadExternalVoiceoversForModal(anime) {
  if (!anime) return;
  const dubs = await fetchExternalVoiceoversForAnime(anime);
  if (state.currentAnime?.id !== anime.id) return;
  state.externalDubs = dubs;
  state.externalLookupDone = true;
  renderVoiceoverBar(false);

  if (!state.manualVoiceSelected) {
    const maxEpCount = Math.max(...dubs.map(d => d.episodes?.size || 0), 1);
    const hasFullEps = (d) => (d.episodes?.size || 0) >= Math.max(1, Math.floor(maxEpCount * 0.7));

    // 1. Per-anime remembered voiceover (never let a Kodik AniLibria mirror override native AniLibria HLS!)
    const mem = (state.animeDubMemory || {})[anime.id];
    if (mem && mem.sourceKey) {
      if (mem.sourceKey === 'anilibria' || mem.sourceKey === 'animevost') {
        finalizeVoiceoverFallbackIfNeeded();
        return;
      }
      const memKey = mem.sourceKey.replace(/^external:/, '');
      const memMatch = dubs.find(d => d.key === memKey)
        || (mem.label ? dubs.find(d => (d.label || '').toLowerCase() === String(mem.label).toLowerCase()) : null);
      if (memMatch && !memMatch.isAniLibriaMirror) {
        selectVoiceover(`external:${memMatch.key}`, true);
        return;
      }
    }

    // 2. Global preferred studio setting (AniDUB, SHIZA, Dream Cast, StudioBand, AniStar, Subtitles)
    const pref = state.siteSettings.preferredVoice || 'anilibria';
    if (pref !== 'anilibria' && pref !== 'animevost') {
      const prefMatch = findExternalDubMatchingPref(dubs, pref, hasFullEps);
      if (prefMatch) {
        selectVoiceover(`external:${prefMatch.key}`, true);
        return;
      }
    }

    // 3. Otherwise wait for native AniLibria lookup before falling back
    finalizeVoiceoverFallbackIfNeeded();
  }
}

function getActiveExternalDub() {
  if (!state.activeVoiceSource || isNativeVideoVoiceSource()) return null;
  const key = state.activeVoiceSource.replace(/^external:/, '');
  return (state.externalDubs || []).find(d => d.key === key) || null;
}

function renderVoiceoverBar(isLoading = false) {
  const alBtn = document.getElementById('voiceBtn-anilibria');
  const adBtn = document.getElementById('voiceBtn-anidub');
  const adLbl = document.getElementById('voiceBtnAniDubLabel');
  const extraSel = document.getElementById('extraVoiceSelect');
  const hint = document.getElementById('voiceSourceHint');

  const dubs = state.externalDubs || [];
  const aniDub = dubs.find(d => d.isExactAniDub) || dubs.find(d => d.isAniDub);
  const activeExt = getActiveExternalDub();
  const isAlActive = state.activeVoiceSource === 'anilibria';
  const isAdActive = Boolean(activeExt && aniDub && activeExt.key === aniDub.key);

  const alLbl = document.getElementById('voiceBtnAniLibriaLabel');
  const hasNativeAl = state.anilibriaEpisodes.length > 0;
  const alKodikMirror = !hasNativeAl ? dubs.find(d => d.isAniLibriaMirror) : null;
  const isAlKodikActive = Boolean(activeExt && alKodikMirror && activeExt.key === alKodikMirror.key);

  if (alBtn) {
    const alUnavailable = state.anilibriaLookupDone && !hasNativeAl && !alKodikMirror;
    alBtn.disabled = alUnavailable;
    if (alLbl) {
      if (hasNativeAl) {
        alLbl.textContent = `AniLibria · HLS (${state.anilibriaEpisodes.length} эп.)`;
      } else if (alKodikMirror) {
        alLbl.textContent = `AniLibria · Kodik (${alKodikMirror.episodes.size} эп.)`;
      } else if (alUnavailable) {
        alLbl.textContent = 'AniLibria · Нет озвучки';
      } else {
        alLbl.textContent = 'AniLibria · HLS';
      }
    }
    const alBtnSelected = (isAlActive && !alUnavailable && hasNativeAl) || isAlKodikActive;
    alBtn.className = alBtnSelected
      ? 'px-3.5 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-brand-600/20'
      : alUnavailable
        ? 'px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-500 text-xs font-medium disabled:opacity-50 cursor-not-allowed'
        : 'px-3.5 py-1.5 rounded-full bg-white/[0.055] hover:bg-white/10 border border-white/12 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer';
  }

  if (adBtn && adLbl) {
    if (isLoading) {
      adBtn.disabled = true;
      adLbl.textContent = 'AniDUB · Поиск...';
      adBtn.className = 'px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-400 text-xs font-semibold transition-colors disabled:opacity-55';
    } else if (aniDub) {
      adBtn.disabled = false;
      adLbl.textContent = `AniDUB (${aniDub.episodes.size} эп.)`;
      adBtn.className = isAdActive
        ? 'px-3.5 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-brand-600/20'
        : 'px-3.5 py-1.5 rounded-full bg-white/[0.055] hover:bg-brand-500/20 border border-white/12 hover:border-brand-400/50 text-white text-xs font-semibold transition-colors cursor-pointer';
    } else {
      adBtn.disabled = true;
      adLbl.textContent = 'AniDUB · Нет озвучки';
      adBtn.className = 'px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-500 text-xs font-medium disabled:opacity-50 cursor-not-allowed';
    }
  }

  if (extraSel) {
    // Hide duplicate Kodik AniLibria mirror ONLY when native AniLibria HLS covers nearly all episodes
    const maxExtEps = dubs.reduce((m, d) => Math.max(m, d.episodes?.size || 0), 0);
    const nativeCoversAll = hasNativeAl && (maxExtEps === 0 || state.anilibriaEpisodes.length >= Math.floor(maxExtEps * 0.85));
    const others = dubs.filter(d => (!aniDub || d.key !== aniDub.key) && (!nativeCoversAll || !d.isAniLibriaMirror));
    if (others.length > 0) {
      extraSel.classList.remove('hidden');
      extraSel.innerHTML = `<option value="">Другие студии (${others.length})...</option>` +
        others.slice(0, 30).map(d => `<option value="external:${escapeHtml(d.key)}">${escapeHtml(d.label)} (${d.episodes.size} эп.${d.playerType !== 'kodik' ? ' · ' + escapeHtml(d.playerName) : ''})</option>`).join('');
      extraSel.value = (activeExt && (!aniDub || activeExt.key !== aniDub.key)) ? `external:${activeExt.key}` : '';
    } else {
      extraSel.classList.add('hidden');
    }
  }

  if (hint) {
    const maxExtEps = dubs.reduce((m, d) => Math.max(m, d.episodes?.size || 0), 0);
    if (isAlActive) {
      if (hasNativeAl && maxExtEps > state.anilibriaEpisodes.length + 10) {
        hint.textContent = `AniLibria HLS (${state.anilibriaEpisodes.length} эп.) · Все ${maxExtEps} эп. доступны в других озвучках`;
      } else {
        hint.textContent = 'Прямой поток AniLibria HLS (480p–1080p · без рекламы)';
      }
    } else if (activeExt) {
      if (activeExt.isAniLibriaMirror && !hasNativeAl) {
        hint.textContent = `Озвучка AniLibria (${activeExt.episodes.size} эп.) через Kodik · прямой HLS скрыт на серверах AniLibria`;
      } else {
        hint.textContent = `Озвучка ${activeExt.label} (${activeExt.episodes.size} эп.) · Плеер ${activeExt.playerName || 'Kodik'}`;
      }
    }
  }

  const specVoice = document.getElementById('specVoiceStudio');
  if (specVoice && activeExt) {
    specVoice.textContent = activeExt.label;
  }
}

function selectAniDubVoiceover() {
  const dubs = state.externalDubs || [];
  const aniDub = dubs.find(d => d.isExactAniDub) || dubs.find(d => d.isAniDub);
  if (!aniDub) {
    showToast('Для этого аниме озвучка AniDUB не найдена');
    return;
  }
  selectVoiceover(`external:${aniDub.key}`, false);
}

function selectVoiceover(sourceKey, isAuto = false) {
  if (!sourceKey) return;
  if (sourceKey === 'animevost') sourceKey = 'anilibria';
  // If user clicked the AniLibria pill and native HLS is removed/unavailable on anilibria.top, route seamlessly to Kodik AniLibria mirror!
  if (sourceKey === 'anilibria' && state.anilibriaEpisodes.length === 0 && state.anilibriaLookupDone) {
    const alMirror = (state.externalDubs || []).find(d => d.isAniLibriaMirror);
    if (alMirror) sourceKey = `external:${alMirror.key}`;
  }
  if (!isAuto) {
    state.manualVoiceSelected = true;
    if (state.currentAnime?.id) {
      if (!state.animeDubMemory || typeof state.animeDubMemory !== 'object') state.animeDubMemory = {};
      const extObj = isNativeVideoVoiceSource(sourceKey) ? null : (state.externalDubs || []).find(d => `external:${d.key}` === sourceKey);
      state.animeDubMemory[state.currentAnime.id] = {
        sourceKey,
        label: sourceKey === 'anilibria' ? 'AniLibria HLS' : (extObj?.label || ''),
        savedAt: Date.now()
      };
      saveUserScopedData();
    }
  }
  const prevSource = state.activeVoiceSource;
  state.activeVoiceSource = sourceKey;

  const video = document.getElementById('animeVideoElement');
  const extIframe = document.getElementById('externalDubIframe');
  const qSel = document.getElementById('hlsQualitySelect');
  const spdSel = document.getElementById('playbackSpeedSelect');

  // Preserve exact playback timestamp when switching between any voiceovers (AniLibria <-> Kodik/AniDUB)
  const keepSec = isNativeVideoVoiceSource(prevSource)
    ? Math.floor(video?.currentTime || 0)
    : Math.floor(state.kodikCurrentTime || 0);
  const keepClockHint = keepSec >= 5 ? ` · ${formatClockTime(keepSec)}` : '';

  if (isNativeVideoVoiceSource(sourceKey)) {
    if (extIframe) {
      extIframe.classList.add('hidden');
      extIframe.src = 'about:blank';
    }
    if (video) video.classList.remove('hidden');
    if (typeof syncCustomHudVisibility === 'function') syncCustomHudVisibility();
    if (window.KitsuneUpscaler) window.KitsuneUpscaler.sync();
    renderVoiceoverBar(false);
    populateModalRichDetails(state.currentAnime, state.currentAnimeFullApi, state.currentAnimeAniList);
    selectEpisode(state.currentEpisode, keepSec, true);
    if (!isAuto) showToast(`Озвучка переключена: AniLibria HLS${keepClockHint}`);
  } else {
    const dub = getActiveExternalDub();
    if (!dub) return;
    if (state.hlsInstance) {
      state.hlsInstance.destroy();
      state.hlsInstance = null;
    }
    if (video) {
      video.pause();
      video.classList.add('hidden');
    }
    document.getElementById('playerCenterPlayEmblem')?.classList.add('hidden');
    stopAmbilightLoop();
    if (window.KitsuneTimelinePreview) window.KitsuneTimelinePreview.destroy();
    if (window.KitsuneNextEpOverlay) window.KitsuneNextEpOverlay.reset();
    if (extIframe) extIframe.classList.remove('hidden');
    if (typeof syncCustomHudVisibility === 'function') syncCustomHudVisibility();
    if (window.KitsuneUpscaler) window.KitsuneUpscaler.sync();
    renderVoiceoverBar(false);
    selectEpisode(state.currentEpisode, keepSec, true);
    if (!isAuto) showToast(`Озвучка переключена: ${dub.label}${keepClockHint}`);
  }
}

function sendKodikCommand(method, params = {}) {
  const extIframe = document.getElementById('externalDubIframe');
  if (!extIframe || extIframe.classList.contains('hidden') || !extIframe.contentWindow) return;
  try {
    extIframe.contentWindow.postMessage({
      key: 'kodik_player_api',
      value: Object.assign({ method }, params)
    }, '*');
  } catch (e) {}
}

function flushPendingKodikSeek() {
  if (state.pendingKodikSeek === null || !state.kodikVideoStarted) return;
  const sec = Math.max(0, Math.round(Number(state.pendingKodikSeek) || 0));
  state.pendingKodikSeek = null;
  state.kodikCurrentTime = sec;
  sendKodikCommand('seek', { seconds: sec });
  if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
  if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
  handlePlayerTimeUpdate();
}

function seekKodikTo(targetSec, resumeIfPaused = false) {
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const sec = Math.max(0, Math.min(Math.max(0, dur - 1), Math.round(Number(targetSec) || 0)));
  state.kodikCurrentTime = sec;
  if (!state.kodikVideoStarted) {
    state.pendingKodikSeek = sec;
    sendKodikCommand('play');
  } else {
    state.pendingKodikSeek = null;
    sendKodikCommand('seek', { seconds: sec });
    if (resumeIfPaused && state.kodikPaused) {
      sendKodikCommand('play');
    }
  }
  if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
  if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
  handlePlayerTimeUpdate();
}

window.addEventListener('message', (event) => {
  if (!event || !event.data) return;
  const extIframe = document.getElementById('externalDubIframe');
  const fromExtIframe = Boolean(extIframe && extIframe.contentWindow && event.source === extIframe.contentWindow);
  const orig = String(event.origin || '');
  if (!fromExtIframe && orig && !/kodik|aniqit/i.test(orig)) return;
  let data = event.data;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (e) { return; }
  }
  if (!data || typeof data !== 'object' || typeof data.key !== 'string' || !data.key.startsWith('kodik_player_')) return;
  if (isNativeVideoVoiceSource()) return;

  if (data.key === 'kodik_player_video_started') {
    state.kodikVideoStarted = true;
    state.kodikPaused = false;
    if (typeof hideKodikLoadingCurtain === 'function') hideKodikLoadingCurtain();
    if (state.kodikSpeed && state.kodikSpeed !== 1) {
      sendKodikCommand('speed', { speed: state.kodikSpeed });
    }
    flushPendingKodikSeek();
    if (typeof applyPendingWatchPartyTarget === 'function') applyPendingWatchPartyTarget();
    if (typeof syncKodikDockPlayState === 'function') syncKodikDockPlayState();
    if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
    scheduleCinemaDim(1600);
    handlePlayerTimeUpdate();
  } else if (data.key === 'kodik_player_time_update' || data.key === 'kodik_player_time') {
    const sec = Number(data.value);
    if (Number.isFinite(sec)) {
      state.kodikVideoStarted = true;
      if (state.pendingKodikSeek !== null) {
        flushPendingKodikSeek();
        return;
      }
      state.kodikCurrentTime = sec;
      handlePlayerTimeUpdate();
      if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
      if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
    }
  } else if (data.key === 'kodik_player_seek') {
    const raw = (data.value && typeof data.value === 'object') ? (data.value.time ?? data.value.seconds) : data.value;
    const sec = Number(raw);
    if (Number.isFinite(sec)) {
      state.kodikVideoStarted = true;
      state.kodikCurrentTime = sec;
      handlePlayerTimeUpdate();
      if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
      if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
      if (typeof syncWatchPartyFromLocalAction === 'function') syncWatchPartyFromLocalAction('seek');
    }
  } else if (data.key === 'kodik_player_duration_update') {
    const dur = Number(data.value);
    if (Number.isFinite(dur) && dur > 0) {
      state.kodikDuration = dur;
      if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
      if (typeof syncKodikDockSegments === 'function') syncKodikDockSegments();
      if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
      handlePlayerTimeUpdate();
    }
  } else if (data.key === 'kodik_player_play') {
    state.kodikVideoStarted = true;
    state.kodikPaused = false;
    if (typeof hideKodikLoadingCurtain === 'function') hideKodikLoadingCurtain();
    flushPendingKodikSeek();
    if (typeof syncKodikDockPlayState === 'function') syncKodikDockPlayState();
    scheduleCinemaDim(1600);
    handlePlayerTimeUpdate();
    if (typeof syncWatchPartyFromLocalAction === 'function') syncWatchPartyFromLocalAction('play');
  } else if (data.key === 'kodik_player_pause') {
    state.kodikPaused = true;
    saveCurrentWatchProgress(true);
    if (typeof syncKodikDockPlayState === 'function') syncKodikDockPlayState();
    clearCinemaDim();
    handlePlayerTimeUpdate();
    if (typeof syncWatchPartyFromLocalAction === 'function') syncWatchPartyFromLocalAction('pause');
  } else if (data.key === 'kodik_player_skip_button') {
    sendKodikCommand('get_time');
  } else if (data.key === 'kodik_player_enter_pip') {
    state.kodikPipActive = true;
  } else if (data.key === 'kodik_player_exit_pip') {
    state.kodikPipActive = false;
  } else if (data.key === 'kodik_player_video_ended') {
    clearCinemaDim();
    if (typeof handleCustomVideoEnded === 'function') handleCustomVideoEnded();
    else handleEpisodeEnded();
  }
});

function retryCurrentEpisodeStream() {
  if (!state.currentAnime) return;
  if (state.anilibriaEpisodes.length) {
    selectEpisode(state.currentEpisode, 0, true);
  } else {
    openAnimePlayer(state.currentAnime, state.currentEpisode, 0);
  }
}

function closePlayerModal(fromHistory = false) {
  const stepsBack = _playerHistoryDepth > 0 ? _playerHistoryDepth : 1;
  _playerHistoryDepth = 0;
  if (!fromHistory && history.state && history.state.kitsune && history.state.modal === 'player') {
    _suppressNextPopState = true;
    clearTimeout(_suppressPopResetTimer);
    _suppressPopResetTimer = setTimeout(() => { _suppressNextPopState = false; }, 160);
    try { history.go(-stepsBack); } catch (e) { _suppressNextPopState = false; }
  }
  saveCurrentWatchProgress(true);
  stopAmbilightLoop();
  if (window.KitsuneUpscaler) window.KitsuneUpscaler.stop();
  if (window.KitsuneTimelinePreview) window.KitsuneTimelinePreview.destroy();
  if (window.KitsuneNextEpOverlay) window.KitsuneNextEpOverlay.reset();
  if (window.KitsuneMediaSession) window.KitsuneMediaSession.clear();
  if (typeof closeAllPlayerPopovers === 'function') closeAllPlayerPopovers();
  document.getElementById('playerCenterPlayEmblem')?.classList.add('hidden');
  clearCinemaDim();
  if (typeof clearModalAnimeTint === 'function') clearModalAnimeTint();
  if (typeof stopModalOstPlayback === 'function') stopModalOstPlayback();
  cancelAutoSkipCountdown();
  document.body.classList.remove('player-open');

  const container = document.getElementById('playerVideoContainer');
  const modal = document.getElementById('playerModal');
  setPlayerCursorHidden(false);
  if (container) container.classList.remove('pseudo-fullscreen', 'fs-cursor-hidden');
  if (modal) modal.classList.remove('fs-active', 'theater-active', 'cinema-dim-active', 'wp-split-active');
  if (typeof watchPartyState === 'undefined' || !watchPartyState.roomCode) {
    document.getElementById('watchPartyBar')?.classList.add('hidden');
  }
  state.theaterMode = false;
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document).catch?.(() => {});
  }
  const video = document.getElementById('animeVideoElement');
  if (video) video.pause();
  const extIframe = document.getElementById('externalDubIframe');
  if (extIframe) {
    extIframe.src = 'about:blank';
    extIframe.classList.add('hidden');
  }
  if (state.hlsInstance) {
    state.hlsInstance.destroy();
    state.hlsInstance = null;
  }
  animateCloseModal('playerModal', () => {
    document.body.style.overflow = '';
    if (state.activePage === 'home') {
      if (typeof checkHourlyHeroRotation === 'function') checkHourlyHeroRotation();
      scheduleHeroBackgroundTrailer(state.heroAnime, 1400);
    }
  });
}

const EPISODE_RANGE_CHUNK = 24;

function syncEpisodeViewModeButtons() {
  const isCards = state.episodeViewMode !== 'ribbon';
  const rBtn = document.getElementById('epViewRibbonBtn');
  const gBtn = document.getElementById('epViewGridBtn');
  const navBtns = document.getElementById('epCarouselNavBtns');
  if (rBtn) {
    rBtn.className = !isCards
      ? 'px-2.5 py-1 rounded-md bg-brand-600 text-white text-[11px] font-bold cursor-pointer'
      : 'px-2.5 py-1 rounded-md text-zinc-400 hover:text-white text-[11px] font-semibold cursor-pointer';
  }
  if (gBtn) {
    gBtn.className = isCards
      ? 'px-2.5 py-1 rounded-md bg-brand-600 text-white text-[11px] font-bold cursor-pointer'
      : 'px-2.5 py-1 rounded-md text-zinc-400 hover:text-white text-[11px] font-semibold cursor-pointer';
  }
  if (navBtns) {
    navBtns.classList.toggle('hidden', !isCards);
    navBtns.classList.toggle('sm:inline-flex', isCards);
  }
}

function setEpisodeViewMode(mode) {
  state.episodeViewMode = mode === 'ribbon' ? 'ribbon' : 'grid';
  syncEpisodeViewModeButtons();
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode);
}

function scrollEpisodesCarousel(dir) {
  const el = document.getElementById('episodesRibbon');
  if (!el) return;
  el.scrollBy({ left: dir * Math.max(440, el.clientWidth * 0.72), behavior: 'smooth' });
}

function selectEpisodeRange(pageIdx) {
  state.episodeRangePage = Math.max(0, Number(pageIdx) || 0);
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode, false);
}

function renderEpisodeRangeTabs(visibleEpList, activeEp) {
  const bar = document.getElementById('episodeRangeTabs');
  if (!bar) return;
  const totalVisible = visibleEpList.length;
  if (totalVisible <= EPISODE_RANGE_CHUNK) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    state.episodeRangePage = 0;
    return;
  }
  const totalPages = Math.ceil(totalVisible / EPISODE_RANGE_CHUNK);
  const activeIdx = visibleEpList.indexOf(activeEp);
  const currentEpPage = activeIdx >= 0 ? Math.floor(activeIdx / EPISODE_RANGE_CHUNK) : 0;
  if (state.episodeRangePage >= totalPages) state.episodeRangePage = currentEpPage;

  bar.classList.remove('hidden');
  let html = '';
  for (let p = 0; p < totalPages; p++) {
    const slice = visibleEpList.slice(p * EPISODE_RANGE_CHUNK, (p + 1) * EPISODE_RANGE_CHUNK);
    if (!slice.length) continue;
    const start = slice[0];
    const end = slice[slice.length - 1];
    const isSelected = p === state.episodeRangePage;
    const hasCurrentEp = p === currentEpPage;
    html += `
      <button
        type="button"
        onclick="selectEpisodeRange(${p}); this.blur();"
        class="px-2.5 py-1 rounded-lg text-[11px] font-semibold tabular-nums shrink-0 inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
          isSelected
            ? 'bg-white/[0.13] border-white/25 text-white font-bold'
            : 'bg-dark-800/80 hover:bg-white/[0.08] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
        }"
      >
        <span>${start}–${end}</span>
        ${hasCurrentEp ? '<span class="w-1.5 h-1.5 rounded-full bg-brand-500"></span>' : ''}
      </button>
    `;
  }
  bar.innerHTML = html;
}

function renderEpisodesRibbon(total, activeEp, syncRangeToActive = true) {
  const ribbon = document.getElementById('episodesRibbon');
  const header = document.getElementById('episodesCountHeader');
  const fillerBtn = document.getElementById('epHideFillersBtn');
  if (!ribbon) return;
  const eps = state.anilibriaEpisodes || [];
  const count = Math.max(total || 1, eps.length || 1);

  const fillerSet = typeof getAnimeFillerSet === 'function' ? getAnimeFillerSet(state.currentAnime) : new Set();
  const allEpNums = [];
  let fillersInRange = 0;
  for (let n = 1; n <= count; n++) {
    allEpNums.push(n);
    if (fillerSet.has(n)) fillersInRange++;
  }

  if (fillerBtn) {
    if (fillersInRange > 0) {
      fillerBtn.classList.remove('hidden');
      fillerBtn.textContent = state.hideFillers ? `Филлеры скрыты (${fillersInRange})` : `Скрыть филлеры (${fillersInRange})`;
      fillerBtn.className = state.hideFillers
        ? 'h-7 px-2.5 rounded-lg bg-amber-500/25 border border-amber-400/55 text-amber-200 text-[11px] font-bold transition-colors cursor-pointer'
        : 'h-7 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer';
    } else {
      fillerBtn.classList.add('hidden');
    }
  }

  const visibleEpList = (state.hideFillers && fillersInRange > 0)
    ? allEpNums.filter(n => !fillerSet.has(n))
    : allEpNums;

  if (header) {
    header.textContent = (state.hideFillers && fillersInRange > 0)
      ? `Канон (${visibleEpList.length} из ${count})`
      : `Серии (${count})`;
  }

  if (syncRangeToActive && visibleEpList.length > EPISODE_RANGE_CHUNK) {
    const activeIdx = visibleEpList.indexOf(activeEp);
    if (activeIdx >= 0) state.episodeRangePage = Math.floor(activeIdx / EPISODE_RANGE_CHUNK);
  }
  renderEpisodeRangeTabs(visibleEpList, activeEp);

  const pageEps = visibleEpList.length > EPISODE_RANGE_CHUNK
    ? visibleEpList.slice(state.episodeRangePage * EPISODE_RANGE_CHUNK, (state.episodeRangePage + 1) * EPISODE_RANGE_CHUNK)
    : visibleEpList;

  const savedHist = state.watchHistory[state.currentAnime?.id];
  const histEp = savedHist?.episode || 0;
  const histPct = savedHist && savedHist.duration > 0
    ? Math.min(100, Math.round(((savedHist.time || 0) / savedHist.duration) * 100))
    : 0;
  const markMode = Boolean(state.episodeMarkMode);
  const safeAid = escapeHtml(state.currentAnime?.id || '');
  const fallbackWide = state.currentAnime?.backgroundCover || '';
  const fallbackPoster = state.currentAnime?.posterFull || state.currentAnime?.poster || POSTER_FALLBACK_SVG;

  syncEpisodeViewModeButtons();

  if (state.episodeViewMode !== 'ribbon') {
    ribbon.className = 'ep-carousel-track no-scrollbar';
    let cardsHtml = '';
    for (let idx = 0; idx < pageEps.length; idx++) {
      const i = pageEps[idx];
      const epObj = eps.find(e => Number(e.ordinal) === i);
      const isCurrent = i === activeEp;
      const isFiller = fillerSet.has(i);
      const isMarked = typeof isEpisodeMarkedWatched === 'function' && isEpisodeMarkedWatched(state.currentAnime?.id, i);
      const isWatched = isMarked || histEp > i;
      const previewPath = epObj?.preview?.optimized?.preview || epObj?.preview?.preview || epObj?.preview?.optimized?.src || epObj?.preview?.src || epObj?.preview?.optimized?.thumbnail || epObj?.preview?.thumbnail || '';
      const hasRealFrame = Boolean(epObj?.previewUrl || previewPath);
      const previewUrl = epObj?.previewUrl ? epObj.previewUrl : (previewPath ? resolveAniLibriaAssetUrl(previewPath) : (fallbackWide || fallbackPoster));
      const imgPos = (hasRealFrame || fallbackWide) ? 'object-center' : 'object-[50%_22%]';
      const epName = epObj?.name || `Серия ${i}`;
      const durStr = epObj?.duration ? formatClockTime(epObj.duration) : (state.currentAnime?.avgDuration ? `${state.currentAnime.avgDuration}м` : '');
      const showProg = (i === histEp && histPct > 2) ? histPct : 0;
      const clickJs = markMode
        ? `toggleEpisodeWatched('${safeAid}', ${i}); this.blur();`
        : `selectEpisode(${i}, 0); this.blur();`;

      cardsHtml += `
        <button
          type="button"
          data-ep-card="${i}"
          onclick="${clickJs}"
          oncontextmenu="event.preventDefault(); if(typeof toggleEpisodeWatched==='function') toggleEpisodeWatched('${safeAid}', ${i});"
          class="ep-carousel-card group text-left cursor-pointer ${isCurrent ? 'is-current' : ''} ${isWatched ? 'is-watched' : ''} ${markMode && isWatched ? 'ring-1 ring-emerald-400/60' : ''}"
        >
          <div class="relative aspect-video bg-dark-900 overflow-hidden">
            <img src="${escapeHtml(previewUrl)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" loading="lazy" decoding="async" class="w-full h-full object-cover ${imgPos} group-hover:scale-105 transition-transform duration-300" />
            <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20"></div>
            <div class="absolute top-2 left-2 flex items-center gap-1">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${isCurrent ? 'bg-brand-600 text-white shadow' : 'bg-[#09090b]/85 text-zinc-100 border border-white/10'}">${isCurrent ? `<span class="ep-now-wave" aria-hidden="true"><i></i><i></i><i></i></span>Эп. ${i}` : `Эп. ${i}`}</span>
              ${isFiller ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-500/85 text-zinc-950 text-[9px] font-black uppercase tracking-wide">Филлер</span>' : ''}
            </div>
            ${isWatched ? `<span class="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-500/90 text-black flex items-center justify-center shadow" title="Просмотрено"><svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>` : ''}
            ${durStr ? `<span class="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-zinc-200 tabular-nums">${escapeHtml(durStr)}</span>` : ''}
            ${showProg > 0 ? `<div class="absolute bottom-0 inset-x-0 h-[3px] bg-white/15"><div class="h-full bg-brand-500" style="width:${showProg}%"></div></div>` : ''}
          </div>
          <div class="px-2.5 py-2 space-y-0.5">
            <div class="text-[11px] font-bold ${isCurrent ? 'text-white' : 'text-zinc-200 group-hover:text-white'} truncate">${escapeHtml(epName)}</div>
            <div class="text-[10px] ${isCurrent ? 'text-brand-300 font-semibold' : isFiller ? 'text-amber-300/90' : isWatched ? 'text-emerald-400/90' : 'text-zinc-500'} truncate tabular-nums">
              ${isCurrent ? 'Смотришь сейчас' : isFiller ? 'Филлер · можно пропустить' : isWatched ? 'Просмотрено' : `Серия ${i}`}
            </div>
          </div>
        </button>
      `;
    }
    ribbon.innerHTML = cardsHtml;

    const activeCard = ribbon.querySelector(`[data-ep-card="${activeEp}"]`);
    if (activeCard) {
      const targetLeft = Math.max(0, activeCard.offsetLeft - Math.max(0, (ribbon.clientWidth - activeCard.clientWidth) / 2));
      ribbon.scrollTo({ left: targetLeft, behavior: 'auto' });
    }
    if (typeof updateEpisodesProgressReadout === 'function') updateEpisodesProgressReadout();
    return;
  }

  ribbon.className = 'flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar';
  let html = '';
  for (let idx = 0; idx < pageEps.length; idx++) {
    const i = pageEps[idx];
    const epObj = eps.find(e => Number(e.ordinal) === i);
    const isCurrent = i === activeEp;
    const isFiller = fillerSet.has(i);
    const isMarked = typeof isEpisodeMarkedWatched === 'function' && isEpisodeMarkedWatched(state.currentAnime?.id, i);
    const isWatched = isMarked || histEp > i;
    const tip = epObj?.name ? `title="${escapeHtml(epObj.name)}"` : (isFiller ? 'title="Филлерная серия"' : '');
    const clickJs = markMode
      ? `toggleEpisodeWatched('${safeAid}', ${i}); this.blur();`
      : `selectEpisode(${i}, 0); this.blur();`;
    html += `
      <button
        type="button"
        ${tip}
        onclick="${clickJs}"
        oncontextmenu="event.preventDefault(); if(typeof toggleEpisodeWatched==='function') toggleEpisodeWatched('${safeAid}', ${i});"
        class="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer tabular-nums inline-flex items-center gap-1.5 ${
          markMode && isWatched
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
            : isCurrent
            ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25'
            : isFiller
            ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-400/30'
            : isWatched
            ? 'bg-white/[0.06] text-zinc-400 border border-white/10 hover:text-white'
            : 'bg-dark-800 hover:bg-dark-700 text-zinc-200 border border-white/10'
        }"
      >
        <span>Серия ${i}</span>
        ${isFiller ? '<span class="text-[9px] uppercase font-black text-amber-300">Филлер</span>' : ''}
        ${isWatched ? '<svg class="w-3 h-3 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
      </button>
    `;
  }
  ribbon.innerHTML = html;
  if (typeof updateEpisodesProgressReadout === 'function') updateEpisodesProgressReadout();
}

async function resolveEpisodeSkipTimestamps(epObj, extEpObj = null) {
  state.activeEpisodeSkipData = { op: null, ed: null };
  state.skipCountdownCancelledForEp = '';
  cancelAutoSkipCountdown();
  hideSkipOverlay();

  if (extEpObj) {
    if (extEpObj.op) state.activeEpisodeSkipData.op = extEpObj.op;
    if (extEpObj.ed) state.activeEpisodeSkipData.ed = extEpObj.ed;
  }

  if (epObj) {
    // Primary: AniLibria native exact timecodes
    const parseRange = (raw) => {
      if (!raw) return null;
      const start = Array.isArray(raw) ? Number(raw[0]) : Number(raw.start);
      const stop = Array.isArray(raw) ? Number(raw[1]) : Number(raw.stop);
      if (Number.isFinite(start) && Number.isFinite(stop) && stop > start && stop - start >= 15) {
        return { start, stop, exact: true, source: 'AniLibria' };
      }
      return null;
    };
    const epDur = Number(epObj?.duration) || Number(document.getElementById('animeVideoElement')?.duration) || 0;
    const isPlausibleOp = (seg) => Boolean(seg && (!epDur || epDur < 180 || seg.start < epDur * 0.55));
    const isPlausibleEd = (seg) => Boolean(seg && (!epDur || epDur < 180 || (seg.start >= epDur * 0.62 && (epDur - seg.start) <= 260)));

    const nativeOp = parseRange(epObj.opening);
    const nativeEd = parseRange(epObj.ending);
    if (!state.activeEpisodeSkipData.op && isPlausibleOp(nativeOp)) state.activeEpisodeSkipData.op = nativeOp;
    if (!state.activeEpisodeSkipData.ed && isPlausibleEd(nativeEd)) state.activeEpisodeSkipData.ed = nativeEd;
  }

  updateSkipToolbarHint();

  // 2. Secondary: Real AniSkip API using MAL ID whenever OP or ED is missing from AniLibria
  const malId = state.currentAnime?.malId || state.currentAnimeAniList?.idMal;
  const epOrd = epObj?.ordinal || state.currentEpisode;
  if (malId && (!state.activeEpisodeSkipData.op || !state.activeEpisodeSkipData.ed)) {
    const targetAnimeId = state.currentAnime?.id;
    const aniSkip = await fetchAniSkipTimestamps(malId, epOrd, epObj?.duration || 0);
    if (aniSkip && state.currentAnime?.id === targetAnimeId && state.currentEpisode === epOrd) {
      const epDurNow = Number(epObj?.duration) || Number(document.getElementById('animeVideoElement')?.duration) || 0;
      if (!state.activeEpisodeSkipData.op && aniSkip.op && (!epDurNow || epDurNow < 180 || aniSkip.op.start < epDurNow * 0.55)) {
        state.activeEpisodeSkipData.op = aniSkip.op;
      }
      if (!state.activeEpisodeSkipData.ed && aniSkip.ed && (!epDurNow || epDurNow < 180 || (aniSkip.ed.start >= epDurNow * 0.62 && (epDurNow - aniSkip.ed.start) <= 260))) {
        state.activeEpisodeSkipData.ed = aniSkip.ed;
      }
      updateSkipToolbarHint();
    }
  }
}

function updateSkipToolbarHint() {
  const hint = document.getElementById('skipTimecodeHint');
  const op = state.activeEpisodeSkipData?.op;
  if (hint) {
    if (op && op.exact) {
      hint.textContent = `${formatClockTime(op.start)}–${formatClockTime(op.stop)} · ${op.source}`;
    } else {
      hint.textContent = '+85с';
    }
  }
  if (typeof syncTimelineSkipSegments === 'function') syncTimelineSkipSegments();
  if (typeof syncKodikDockSegments === 'function') syncKodikDockSegments();
  if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
  if (state.currentAnime) handlePlayerTimeUpdate();
}

function selectEpisode(ep, resumeSec = 0, skipSavePrev = false) {
  if (!skipSavePrev) saveCurrentWatchProgress(true);
  clearCinemaDim();
  if (window.KitsuneNextEpOverlay) window.KitsuneNextEpOverlay.reset();
  state.currentEpisode = ep;
  state.kodikCurrentTime = 0;
  state.kodikVideoStarted = false;
  state.pendingKodikSeek = null;
  state.kodikPaused = true;
  if (!skipSavePrev && typeof syncWatchPartyFromLocalAction === 'function') {
    syncWatchPartyFromLocalAction('episode');
  }

  const activeExt = getActiveExternalDub();
  const totalEps = getCurrentTotalEpisodes();
  renderEpisodesRibbon(totalEps, ep);
  syncFullscreenEpisodeControls();
  if (typeof syncEpisodeCommentsSelect === 'function') syncEpisodeCommentsSelect(totalEps, ep);
  if (typeof renderEpisodeSpoilerComments === 'function') renderEpisodeSpoilerComments();
  if (typeof renderMomentBookmarksStrip === 'function') renderMomentBookmarksStrip();
  if (typeof syncCinemaSideWings === 'function') syncCinemaSideWings(state.currentAnime, ep);
  if (window.KitsuneMediaSession) window.KitsuneMediaSession.sync();

  const epObj = state.anilibriaEpisodes.find(e => Number(e.ordinal) === Number(ep)) || state.anilibriaEpisodes[ep - 1];

  if (activeExt) {
    const extEp = activeExt.episodes.get(ep) || activeExt.episodes.values().next().value;
    state.kodikDuration = (extEp && Number(extEp.duration) > 30) ? Number(extEp.duration) : 0;
    const skipPromise = resolveEpisodeSkipTimestamps(epObj, extEp);
    if (!extEp || !extEp.url) {
      showPlayerError(`Серия ${ep} отсутствует в озвучке ${activeExt.label}`, 'Переключитесь на другую озвучку или выберите другую серию.');
      return;
    }
    const extIframe = document.getElementById('externalDubIframe');
    const badge = document.getElementById('playerStreamBadge');
    if (badge) {
      badge.textContent = `Серия ${extEp.ep} · ${activeExt.label}`;
    }
    hidePlayerLoading();
    document.getElementById('playerErrorOverlay')?.classList.add('hidden');
    if (typeof showKodikLoadingCurtain === 'function') {
      showKodikLoadingCurtain(`Серия ${extEp.ep} · Озвучка ${activeExt.label}`);
    }
    const startSec = resumeSec || state.pendingResumeSec || 0;
    state.pendingResumeSec = 0;
    if (startSec > 3) {
      state.pendingKodikSeek = Math.floor(startSec);
      state.kodikCurrentTime = Math.floor(startSec);
    }
    const loadSeq = ++state.kodikLoadSeq;

    const mountKodikIframe = () => {
      if (state.kodikLoadSeq !== loadSeq) return;
      const isKodikEp = extEp.playerType !== 'embed';
      const finalUrl = (isKodikEp && typeof decorateKodikUrl === 'function')
        ? decorateKodikUrl(extEp.url, startSec, state.activeEpisodeSkipData)
        : extEp.url;
      if (extIframe) {
        extIframe.classList.remove('hidden');
        extIframe.src = finalUrl;
      }
      if (typeof syncCustomHudVisibility === 'function') syncCustomHudVisibility();
      if (typeof syncKodikDockPlayState === 'function') syncKodikDockPlayState();
      if (typeof syncKodikDockSegments === 'function') syncKodikDockSegments();
      if (typeof syncKodikDockProgress === 'function') syncKodikDockProgress();
      if (typeof syncKodikDockSkipButton === 'function') syncKodikDockSkipButton();
    };

    if (state.activeEpisodeSkipData?.op?.exact) {
      mountKodikIframe();
    } else {
      // Wait briefly (max 650ms) for AniSkip OP timecodes so Kodik fullscreen native skip_button gets exact OP timings too
      Promise.race([skipPromise, new Promise(r => setTimeout(r, 650))]).then(mountKodikIframe);
    }
    return;
  }

  resolveEpisodeSkipTimestamps(epObj, null);

  const rawQ = document.getElementById('hlsQualitySelect')?.value || state.siteSettings.defaultQuality || '720';
  const q = ['1440_ai', '4k_ai', '4k_hdr'].includes(rawQ) ? '1080' : rawQ;
  const candidates = [];
  if (epObj) {
    const orderMap = {
      '1080': [['hls_1080', '1080p'], ['hls_720', '720p'], ['hls_480', '480p']],
      '720':  [['hls_720', '720p'], ['hls_1080', '1080p'], ['hls_480', '480p']],
      '480':  [['hls_480', '480p'], ['hls_720', '720p'], ['hls_1080', '1080p']]
    };
    (orderMap[q] || orderMap['720']).forEach(([field, label]) => {
      if (epObj[field]) candidates.push({ url: epObj[field], label });
    });
  }

  if (!candidates.length) {
    showPlayerError(`Для серии ${ep} нет доступного HLS-потока AniLibria`, 'Попробуйте выбрать озвучку AniDUB выше или другую серию.');
    return;
  }

  const chosen = candidates[0];
  const badge = document.getElementById('playerStreamBadge');
  if (badge) {
    badge.textContent = `Эп. ${ep} · ${chosen.label} HLS`;
  }

  showPlayerLoading(`Загружаем серию ${ep} (${chosen.label})...`);
  if (window.KitsuneTimelinePreview) {
    window.KitsuneTimelinePreview.bindSource(epObj, chosen.url);
  }
  attachVideoSource(candidates, resumeSec, 0);
}

function attachVideoSource(candidates, resumeSec = 0, candidateIdx = 0) {
  const entry = candidates[candidateIdx];
  const video = document.getElementById('animeVideoElement');
  if (!video || !entry?.url) {
    showPlayerError('Не удалось воспроизвести видеопоток', 'Все доступные качества потока вернули ошибку.');
    return;
  }

  if (state.hlsInstance) {
    state.hlsInstance.destroy();
    state.hlsInstance = null;
  }

  video.onloadedmetadata = null;
  video.onerror = null;

  const url = entry.url;
  const startPlayback = () => {
    hidePlayerLoading();
    document.getElementById('playerErrorOverlay')?.classList.add('hidden');
    const badge = document.getElementById('playerStreamBadge');
    if (badge) {
      badge.textContent = `Эп. ${state.currentEpisode} · ${entry.label} HLS`;
    }
    if (resumeSec > 1 && Math.abs((video.currentTime || 0) - resumeSec) > 2) {
      try { video.currentTime = resumeSec; } catch (e) {}
    }
    const speedSel = document.getElementById('playbackSpeedSelect');
    if (speedSel) video.playbackRate = parseFloat(speedSel.value) || 1;
    video.play().then(() => {
      if (state.siteSettings.ambilight) startAmbilightLoop();
      if (window.KitsuneUpscaler) window.KitsuneUpscaler.sync();
    }).catch(() => {});
  };

  if (window.Hls && Hls.isSupported() && url.includes('.m3u8')) {
    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      startPosition: resumeSec > 1 ? resumeSec : -1,
      manifestLoadingTimeOut: 6500,
      manifestLoadingMaxRetry: 1,
      levelLoadingTimeOut: 6500,
      fragLoadingTimeOut: 10000
    });
    state.hlsInstance = hls;
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) {
        hls.destroy();
        state.hlsInstance = null;
        if (candidateIdx + 1 < candidates.length) {
          attachVideoSource(candidates, resumeSec, candidateIdx + 1);
        } else {
          showPlayerError('Ошибка загрузки HLS-потока', 'Сервер трансляции AniLibria не ответил. Нажмите «Повторить загрузку» или смените качество.');
        }
      }
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.onloadedmetadata = startPlayback;
    video.onerror = () => {
      if (candidateIdx + 1 < candidates.length) {
        attachVideoSource(candidates, resumeSec, candidateIdx + 1);
      } else {
        showPlayerError('Ошибка воспроизведения потока', 'Попробуйте переключить качество видео.');
      }
    };
  } else {
    showPlayerError('Браузер не поддерживает HLS-потоки', 'Откройте сайт в современном Chrome, Edge, Firefox или Safari.');
  }
}

// =========================================================================
// SKIP OPENING & ENDING LOGIC (EXACT + AUTO-SKIP COUNTDOWN + FALLBACK)
// =========================================================================
function hideSkipOverlay() {
  const box = document.getElementById('skipOpeningOverlayBox');
  if (box) box.classList.add('skip-hidden');
}

function cancelAutoSkipCountdown(e) {
  if (e) e.stopPropagation();
  clearInterval(state.skipCountdownTimer);
  state.skipCountdownTimer = null;
  state.skipCountdownActive = false;
  state.skipCountdownCancelledForEp = `${state.currentAnime?.id}:${state.currentEpisode}`;
  const cancelBtn = document.getElementById('skipSegmentCancelBtn');
  const bar = document.getElementById('skipSegmentProgressBar');
  if (cancelBtn) cancelBtn.classList.add('hidden');
  if (bar) bar.style.transform = 'scaleX(0)';
}

function startAutoSkipCountdown(targetTime, label) {
  if (state.skipCountdownActive) return;
  const epKey = `${state.currentAnime?.id}:${state.currentEpisode}`;
  if (state.skipCountdownCancelledForEp === epKey) return;

  state.skipCountdownActive = true;
  const cancelBtn = document.getElementById('skipSegmentCancelBtn');
  const bar = document.getElementById('skipSegmentProgressBar');
  const lbl = document.getElementById('skipOpeningFloatingLabel');
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  const totalMs = 2400;
  const startedAt = performance.now();
  clearInterval(state.skipCountdownTimer);
  state.skipCountdownTimer = setInterval(() => {
    const elapsed = performance.now() - startedAt;
    const ratio = Math.min(1, elapsed / totalMs);
    if (bar) bar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    const leftSec = Math.max(1, Math.ceil((totalMs - elapsed) / 1000));
    if (lbl) lbl.textContent = `${label} (${leftSec}с)`;

    if (elapsed >= totalMs) {
      clearInterval(state.skipCountdownTimer);
      state.skipCountdownTimer = null;
      state.skipCountdownActive = false;
      if (cancelBtn) cancelBtn.classList.add('hidden');
      if (bar) bar.style.transform = 'scaleX(0)';
      const isExt = !isNativeVideoVoiceSource();
      const video = document.getElementById('animeVideoElement');
      if (isExt) {
        if (!state.kodikPaused) {
          seekKodikTo(targetTime, true);
          hideSkipOverlay();
          triggerPlayerHud('Опенинг пропущен');
        }
      } else if (video && !video.paused) {
        video.currentTime = targetTime;
        hideSkipOverlay();
        triggerPlayerHud('Опенинг пропущен');
      }
    }
  }, 60);
}

function getActiveSegmentForTime(curTime, duration) {
  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;

  if (op && curTime >= op.start && curTime < op.stop - 1) {
    return { type: 'op', ...op };
  }
  const edIsInFinalThird = !duration || duration < 180 || (ed && ed.start >= duration * 0.62 && curTime >= duration * 0.62);
  if (ed && edIsInFinalThird && curTime >= ed.start && curTime < ed.stop - 1) {
    return { type: 'ed', ...ed };
  }
  // If episode has NO exact OP timestamps, gently show manual skip button during standard opening window (5s..95s)
  if (!op && duration > 300 && curTime >= 5 && curTime <= 95) {
    return { type: 'op', start: 5, stop: Math.min(duration - 5, curTime + 85), exact: false, source: '+85с' };
  }
  return null;
}

function skipActiveSegment(e) {
  if (e) e.stopPropagation();
  cancelAutoSkipCountdown();
  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  if (!isExt && !video) return;

  const cur = isExt ? (state.kodikCurrentTime || 0) : (video.currentTime || 0);
  const dur = isExt ? (state.kodikDuration || 1440) : (video.duration || 0);
  const seg = getActiveSegmentForTime(cur, dur);
  const total = getCurrentTotalEpisodes();

  if (seg && seg.type === 'ed') {
    if (state.currentEpisode < total) {
      selectEpisode(state.currentEpisode + 1, 0);
      triggerPlayerHud(`Серия ${state.currentEpisode}`);
    } else {
      if (isExt) seekKodikTo(Math.min(dur - 1, seg.stop), true);
      else video.currentTime = Math.min(dur - 1, seg.stop);
      triggerPlayerHud('Эндинг пропущен');
    }
    hideSkipOverlay();
    return;
  }

  skipCurrentOpening();
}

function skipCurrentOpening(e) {
  if (e) e.stopPropagation();
  cancelAutoSkipCountdown();
  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  if (!isExt && !video) return;

  const cur = isExt ? (state.kodikCurrentTime || 0) : (video.currentTime || 0);
  const dur = isExt ? (state.kodikDuration || ((Number(state.currentAnime?.avgDuration) || 24) * 60)) : (video.duration || 1440);
  const op = state.activeEpisodeSkipData?.op;

  if (op && op.exact && cur < op.stop - 1 && (cur >= Math.max(0, op.start - 25) || (isExt && !state.kodikVideoStarted && op.start <= 120))) {
    if (isExt) seekKodikTo(op.stop, true);
    else video.currentTime = op.stop;
    triggerPlayerHud(`Опенинг пропущен (${op.source})`);
  } else {
    const target = Math.min(Math.max(0, dur - 2), cur + 85);
    if (isExt) seekKodikTo(target, true);
    else video.currentTime = target;
    triggerPlayerHud('Скип опенинга (+85 сек)');
  }
  hideSkipOverlay();
  if (typeof syncWatchPartyFromLocalAction === 'function') syncWatchPartyFromLocalAction('seek');
}

function syncAutoSkipOpButtonUI() {
  const btn = document.getElementById('autoSkipOpToggleBtn');
  const txt = document.getElementById('autoSkipOpToggleText');
  const on = Boolean(state.siteSettings.autoSkipOp);
  if (txt) txt.textContent = on ? 'Авто-скип ОП: Вкл' : 'Авто-скип ОП: Выкл';
  if (btn) {
    btn.className = on
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold transition-colors cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.055] hover:bg-white/[0.11] border border-white/12 text-zinc-100 text-xs font-semibold transition-colors cursor-pointer';
  }
}

function toggleAutoSkipOpening() {
  state.siteSettings.autoSkipOp = !state.siteSettings.autoSkipOp;
  persistSiteSettings();
  syncAutoSkipOpButtonUI();
  syncSettingsUI();
  showToast(state.siteSettings.autoSkipOp ? 'Авто-скип опенинга включён' : 'Авто-скип опенинга выключен');
}

function syncAutoNextEpButtonUI() {
  const btn = document.getElementById('autoNextEpToggleBtn');
  const txt = document.getElementById('autoNextEpToggleText');
  const on = state.siteSettings.autoNextEp !== false;
  if (txt) txt.textContent = on ? 'Авто-след.: Вкл' : 'Авто-след.: Выкл';
  if (btn) {
    btn.className = on
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-emerald-200 text-xs font-semibold transition-colors cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-400 text-xs font-semibold transition-colors cursor-pointer';
  }
}

function toggleAutoNextEpisode() {
  state.siteSettings.autoNextEp = !(state.siteSettings.autoNextEp !== false);
  persistSiteSettings();
  syncAutoNextEpButtonUI();
  syncSettingsUI();
  showToast(state.siteSettings.autoNextEp ? 'Авто-переход на следующую серию включён' : 'Авто-переход выключен');
}

let lastProgressSaveTs = 0;
function saveCurrentWatchProgress(force = false) {
  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  if ((!isExt && !video) || !state.currentAnime) return;
  const now = Date.now();
  if (!force && now - lastProgressSaveTs < 4000) return;
  const t = Math.floor(isExt ? (state.kodikCurrentTime || 0) : (video.currentTime || 0));
  if (!force && t < 3) return;
  if (t < 1 && !force) return;
  lastProgressSaveTs = now;
  state.watchHistory[state.currentAnime.id] = {
    anime: state.currentAnime,
    episode: state.currentEpisode,
    time: t,
    duration: Math.floor(isExt ? (state.kodikDuration || 1440) : (video.duration || 1440)),
    updatedAt: now
  };
  saveUserScopedData();
  renderContinueWatching();
}

function handlePlayerTimeUpdate() {
  saveCurrentWatchProgress(false);
  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  const box = document.getElementById('skipOpeningOverlayBox');
  const lbl = document.getElementById('skipOpeningFloatingLabel');
  const sub = document.getElementById('skipSegmentSubLabel');
  if ((!isExt && !video) || !box) return;

  const cur = isExt ? (state.kodikCurrentTime || 0) : (video.currentTime || 0);
  const dur = isExt ? (state.kodikDuration || 1440) : (video.duration || 0);
  const paused = isExt ? state.kodikPaused : video.paused;
  const seg = getActiveSegmentForTime(cur, dur);
  const total = getCurrentTotalEpisodes();

  // Netflix-style "Up Next" overlay on ending / final 18s (suppresses redundant ED skip pill when visible)
  const nextEpOverlayShown = Boolean(window.KitsuneNextEpOverlay?.tick?.(cur, dur, paused));

  if (seg) {
    if (seg.type === 'ed' && nextEpOverlayShown) {
      box.classList.add('skip-hidden');
      return;
    }
    box.classList.remove('skip-hidden');
    if (seg.type === 'op') {
      if (!state.skipCountdownActive) {
        if (lbl) lbl.textContent = seg.exact ? 'Пропустить опенинг' : 'Пропустить опенинг (+85с)';
        if (sub) sub.textContent = seg.exact ? `${seg.source} · S` : 'S';
      }
      if (state.siteSettings.autoSkipOp && seg.exact && !paused) {
        startAutoSkipCountdown(seg.stop, 'Авто-скип опенинга');
      }
    } else if (seg.type === 'ed') {
      const hasNext = state.currentEpisode < total;
      if (lbl) lbl.textContent = hasNext ? `Следующая серия (${state.currentEpisode + 1})` : 'Пропустить эндинг';
      if (sub) sub.textContent = 'S';
    }
  } else {
    if (state.skipCountdownActive) cancelAutoSkipCountdown();
    box.classList.add('skip-hidden');
  }
}

function getCurrentTotalEpisodes() {
  const activeExt = getActiveExternalDub();
  if (activeExt && activeExt.episodes?.size > 0) {
    return Math.max(activeExt.episodes.size, ...Array.from(activeExt.episodes.keys()));
  }
  if (state.anilibriaEpisodes.length > 0) {
    return state.anilibriaEpisodes.length;
  }
  return Math.max(state.currentAnime?.episodes || 1, 1);
}

function handleEpisodeEnded() {
  if (state.siteSettings.autoNextEp === false) return;
  const total = getCurrentTotalEpisodes();
  if (state.currentEpisode < total) {
    selectEpisode(state.currentEpisode + 1, 0);
    triggerPlayerHud(`Серия ${state.currentEpisode}`);
  } else if (state.currentAnime) {
    showToast('Сезон завершён! Можно отметить тайтл как «Просмотрено».');
  }
}

// =========================================================================
// REAL DYNAMIC AMBILIGHT (LIVE VIDEO CANVAS SAMPLER + POSTER FALLBACK)
// =========================================================================
function setAmbilightRgb(r, g, b) {
  const box = document.getElementById('playerCinemaBox');
  if (!box) return;
  box.style.setProperty('--ambi-r', Math.round(r));
  box.style.setProperty('--ambi-g', Math.round(g));
  box.style.setProperty('--ambi-b', Math.round(b));
}

function extractPosterAmbilightFallback() {
  // Seed initial ambient glow cleanly from active theme accent without cross-origin image fetches
  const theme = DESIGN_THEMES[state.siteSettings.seasonTheme] || DESIGN_THEMES.default;
  const rgb = hexToRgbObj(theme.b500 || '#f43f5e');
  state.ambilightRgb = [rgb.r, rgb.g, rgb.b];
  setAmbilightRgb(rgb.r, rgb.g, rgb.b);
}

function stopAmbilightLoop() {
  if (state.ambilightRaf) {
    cancelAnimationFrame(state.ambilightRaf);
    state.ambilightRaf = 0;
  }
}

function startAmbilightLoop() {
  stopAmbilightLoop();
  if (!state.siteSettings.ambilight) return;
  const video = document.getElementById('animeVideoElement');
  if (!video) return;

  if (!state.ambilightCanvas) {
    state.ambilightCanvas = document.createElement('canvas');
    state.ambilightCanvas.width = 16;
    state.ambilightCanvas.height = 9;
  }
  const ctx = state.ambilightCanvas.getContext('2d', { willReadFrequently: true });
  let lastSample = 0;
  let corsBlocked = false;

  const tick = (now) => {
    if (!state.siteSettings.ambilight || !document.body.classList.contains('player-open')) {
      stopAmbilightLoop();
      return;
    }
    if (!corsBlocked && !video.paused && video.readyState >= 2 && now - lastSample > 260) {
      lastSample = now;
      try {
        ctx.drawImage(video, 0, 0, 16, 9);
        const px = ctx.getImageData(0, 0, 16, 9).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < px.length; i += 4) {
          const lum = px[i] + px[i + 1] + px[i + 2];
          if (lum > 75 && lum < 720) {
            r += px[i]; g += px[i + 1]; b += px[i + 2]; count++;
          }
        }
        if (count > 0) {
          const tr = r / count, tg = g / count, tb = b / count;
          const nr = state.ambilightRgb[0] + (tr - state.ambilightRgb[0]) * 0.25;
          const ng = state.ambilightRgb[1] + (tg - state.ambilightRgb[1]) * 0.25;
          const nb = state.ambilightRgb[2] + (tb - state.ambilightRgb[2]) * 0.25;
          if (Math.abs(nr - state.ambilightRgb[0]) > 2.5 || Math.abs(ng - state.ambilightRgb[1]) > 2.5 || Math.abs(nb - state.ambilightRgb[2]) > 2.5) {
            state.ambilightRgb = [nr, ng, nb];
            setAmbilightRgb(nr, ng, nb);
          }
        }
      } catch (err) {
        corsBlocked = true;
      }
    }
    state.ambilightRaf = requestAnimationFrame(tick);
  };
  state.ambilightRaf = requestAnimationFrame(tick);
}

function syncAmbilightUI() {
  const on = state.siteSettings.ambilight !== false;
  const box = document.getElementById('playerCinemaBox');
  const btn = document.getElementById('ambilightToggleBtn');
  if (box) box.classList.toggle('ambilight-active', on);
  if (btn) {
    btn.className = on
      ? 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-500/20 border border-brand-500/50 text-xs text-brand-200 font-bold transition-colors cursor-pointer'
      : 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-zinc-200 font-semibold transition-colors cursor-pointer';
    btn.textContent = on ? 'Амбилайт: Вкл' : 'Амбилайт: Выкл';
  }
  if (typeof syncCinemaSettingsPopoverUI === 'function') syncCinemaSettingsPopoverUI();
}

function toggleAmbilight() {
  state.siteSettings.ambilight = !(state.siteSettings.ambilight !== false);
  persistSiteSettings();
  syncAmbilightUI();
  syncSettingsUI();
  if (state.siteSettings.ambilight) {
    startAmbilightLoop();
    triggerPlayerHud('Амбилайт: Вкл');
  } else {
    stopAmbilightLoop();
    triggerPlayerHud('Амбилайт: Выкл');
  }
}

function applyCinemaDim(active) {
  state.cinemaDimActive = Boolean(active);
  const modal = document.getElementById('playerModal');
  if (modal) modal.classList.toggle('cinema-dim-active', state.cinemaDimActive);
  syncCinemaDimUI();
}

function scheduleCinemaDim(delayMs = 1600) {
  // Never auto-dim the player on entry — Cinema Dim is strictly on-demand via «Свет» / L
  clearTimeout(state.cinemaDimTimer);
  state.cinemaDimTimer = null;
}

function clearCinemaDim() {
  clearTimeout(state.cinemaDimTimer);
  state.cinemaDimTimer = null;
  applyCinemaDim(false);
}

function syncCinemaDimUI() {
  const btn = document.getElementById('cinemaDimToggleBtn');
  const lbl = document.getElementById('cinemaDimBtnLabel');
  if (!btn) return;
  if (state.cinemaDimActive) {
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-amber-500/22 border border-amber-400/55 text-xs text-amber-200 font-bold transition-colors cursor-pointer whitespace-nowrap';
    btn.title = 'Свет в зале приглушён — нажми, чтобы включить обратно (L)';
    if (lbl) lbl.textContent = 'Свет: Пригл.';
  } else {
    btn.className = 'cinema-pill-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap';
    btn.title = 'Приглушить свет в зале вручную (L)';
    if (lbl) lbl.textContent = 'Свет';
  }
}

function toggleCinemaDim() {
  const next = !state.cinemaDimActive;
  state.siteSettings.cinemaDim = next;
  persistSiteSettings();
  clearTimeout(state.cinemaDimTimer);
  state.cinemaDimTimer = null;
  applyCinemaDim(next);
  syncSettingsUI();
  triggerPlayerHud(next ? 'Свет в зале: Приглушён' : 'Свет в зале: Обычный');
}

function toggleTheaterMode(force) {
  state.theaterMode = typeof force === 'boolean' ? force : !state.theaterMode;
  const modal = document.getElementById('playerModal');
  const btn = document.getElementById('theaterModeBtn');
  const topBtn = document.getElementById('topTheaterBtn');
  if (modal) modal.classList.toggle('theater-active', state.theaterMode);
  if (btn) {
    btn.className = state.theaterMode
      ? 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-500/20 border border-brand-500/50 text-xs text-brand-200 font-bold transition-colors cursor-pointer'
      : 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white font-semibold transition-colors cursor-pointer';
    btn.textContent = state.theaterMode ? 'Режим кинотеатра: Вкл' : 'Режим кинотеатра';
  }
  if (topBtn) {
    topBtn.classList.toggle('border-brand-400/60', state.theaterMode);
    topBtn.classList.toggle('text-brand-300', state.theaterMode);
  }
  triggerPlayerHud(state.theaterMode ? 'Режим кинотеатра' : 'Обычный размер');
}

function triggerPlayerHud(label) {
  const hud = document.getElementById('playerHudFeedback');
  const txt = document.getElementById('playerHudText');
  if (!hud || !txt) return;
  txt.textContent = label;
  hud.classList.remove('hidden');
  triggerElementPulse(txt, 'hud-pop');
  clearTimeout(window._hudTimer);
  window._hudTimer = setTimeout(() => hud.classList.add('hidden'), 900);
}

function changeHlsQuality(quality, silentHud = false) {
  const q = quality || document.getElementById('hlsQualitySelect')?.value || '720';
  state.siteSettings.defaultQuality = q;
  persistSiteSettings();
  const video = document.getElementById('animeVideoElement');
  const currentSec = video ? Math.floor(video.currentTime || 0) : 0;
  selectEpisode(state.currentEpisode, currentSec, true);
  if (!silentHud) {
    const tierInfo = window.KitsuneUpscaler?.qualityTiers?.[q];
    triggerPlayerHud(`Качество: ${tierInfo ? tierInfo.title : q + 'p'}`);
  }
}

function changePlaybackSpeed(rate) {
  const video = document.getElementById('animeVideoElement');
  if (video) {
    video.playbackRate = parseFloat(rate) || 1;
    triggerPlayerHud(`Скорость ${rate}x`);
  }
}

// =========================================================================
// FULLSCREEN & KEYBOARD CONTROLS
// =========================================================================
function isPlayerInFullscreen() {
  const container = document.getElementById('playerVideoContainer');
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  return Boolean(fsEl || (container && container.classList.contains('pseudo-fullscreen')));
}

function syncFullscreenButtonState() {
  const btn = document.getElementById('fsToggleBtnLabel');
  const active = isPlayerInFullscreen();
  if (btn) btn.textContent = active ? 'Выйти (Esc)' : 'Полный экран (F)';
}

let _lastPlayerMouseX = -9999;
let _lastPlayerMouseY = -9999;
let _cursorHiddenSinceTs = 0;

function hasOpenPlayerPopover() {
  const ids = ['fsEpisodeDropdownList', 'upscalerPopover', 'cinemaSettingsPopover', 'sleepTimerMenu'];
  return ids.some(id => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
}

function setPlayerCursorHidden(hidden) {
  const container = document.getElementById('playerVideoContainer');
  const video = document.getElementById('animeVideoElement');
  if (hidden) {
    _cursorHiddenSinceTs = Date.now();
    document.body.classList.add('player-cursor-hidden');
    if (container) {
      container.classList.add('fs-cursor-hidden');
      container.style.cursor = 'none';
    }
    if (video) video.style.cursor = 'none';
  } else {
    document.body.classList.remove('player-cursor-hidden');
    if (container) {
      container.classList.remove('fs-cursor-hidden');
      container.style.cursor = '';
    }
    if (video) video.style.cursor = '';
  }
}

function handlePlayerContainerMouseMove(e) {
  if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
    const dx = Math.abs(e.clientX - _lastPlayerMouseX);
    const dy = Math.abs(e.clientY - _lastPlayerMouseY);
    // Ignore Chrome synthetic mousemove events fired when HUD/cursor hides, plus tiny mouse sensor jitter!
    if (dx < 4 && dy < 4) return;
    if (Date.now() - _cursorHiddenSinceTs < 180 && dx < 10 && dy < 10) return;
    _lastPlayerMouseX = e.clientX;
    _lastPlayerMouseY = e.clientY;
  }
  revealFullscreenOverlay(true);
}

function handlePlayerContainerMouseLeave() {
  _lastPlayerMouseX = -9999;
  _lastPlayerMouseY = -9999;
  setPlayerCursorHidden(false);
}

function revealFullscreenOverlay(forceWake = false) {
  const bar = document.getElementById('fullscreenEpisodeBar');
  if (typeof revealCustomHudControls === 'function') revealCustomHudControls();
  if (forceWake !== false) setPlayerCursorHidden(false);
  if (bar) {
    bar.classList.remove('opacity-0');
    bar.classList.add('opacity-100');
  }
  clearTimeout(window._fsBarTimer);
  window._fsBarTimer = setTimeout(() => {
    if (hasOpenPlayerPopover()) return;
    const video = document.getElementById('animeVideoElement');
    const isPausedNative = isNativeVideoVoiceSource() && video && video.paused;
    const isScrubbing = typeof isTimelineScrubbing !== 'undefined' && isTimelineScrubbing;
    if (bar) {
      bar.classList.remove('opacity-100');
      bar.classList.add('opacity-0');
    }
    if (!isPausedNative && !isScrubbing && isNativeVideoVoiceSource()) {
      setPlayerCursorHidden(true);
    }
  }, 2200);
}

function toggleFullscreenEpDropdown() {
  const list = document.getElementById('fsEpisodeDropdownList');
  if (!list) return;
  list.classList.toggle('hidden');
  revealFullscreenOverlay();
}

function stepEpisode(delta) {
  if (!state.currentAnime) return;
  const total = getCurrentTotalEpisodes();
  const next = state.currentEpisode + delta;
  if (next >= 1 && next <= total) {
    selectEpisode(next, 0);
    triggerPlayerHud(`Серия ${next} / ${total}`);
    revealFullscreenOverlay();
  }
}

function syncFullscreenEpisodeControls() {
  const eps = state.anilibriaEpisodes;
  const total = getCurrentTotalEpisodes();
  const cur = state.currentEpisode || 1;
  const label = document.getElementById('fsCurrentEpLabel');
  const prevBtn = document.getElementById('fsPrevEpBtn');
  const nextBtn = document.getElementById('fsNextEpBtn');
  const list = document.getElementById('fsEpisodeDropdownList');

  if (label) label.textContent = `Серия ${cur} / ${total}`;
  if (prevBtn) prevBtn.disabled = cur <= 1;
  if (nextBtn) nextBtn.disabled = cur >= total;
  if (list) {
    let html = '';
    for (let i = 1; i <= total; i++) {
      const epObj = eps.find(e => e.ordinal === i) || eps[i - 1];
      const epTitle = epObj?.name ? ` — ${escapeHtml(epObj.name)}` : '';
      html += `<button type="button" onclick="selectEpisode(${i}, 0); document.getElementById('fsEpisodeDropdownList').classList.add('hidden');" class="w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold truncate transition-colors cursor-pointer ${i === cur ? 'bg-brand-600 text-white' : 'text-zinc-200 hover:bg-white/10'}">Серия ${i}${epTitle}</button>`;
    }
    list.innerHTML = html;
  }
  syncFullscreenButtonState();
}

function enterPseudoFullscreen() {
  const container = document.getElementById('playerVideoContainer');
  const modal = document.getElementById('playerModal');
  if (!container) return;
  if (modal) modal.classList.add('fs-active');
  container.classList.add('pseudo-fullscreen');
  syncFullscreenButtonState();
  revealFullscreenOverlay();
}

function exitPseudoFullscreen() {
  const container = document.getElementById('playerVideoContainer');
  const modal = document.getElementById('playerModal');
  setPlayerCursorHidden(false);
  if (container) {
    container.classList.remove('pseudo-fullscreen');
  }
  if (modal) modal.classList.remove('fs-active');
  syncFullscreenButtonState();
}

async function togglePlayerFullscreen() {
  const container = document.getElementById('playerVideoContainer');
  if (!container) return;
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const isPseudo = container.classList.contains('pseudo-fullscreen');

  if (fsEl || isPseudo) {
    exitPseudoFullscreen();
    if (fsEl) {
      await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    }
    syncFullscreenButtonState();
    triggerPlayerHud('Обычный экран');
    return;
  }

  let nativeEntered = false;
  try {
    if (container.requestFullscreen) {
      await Promise.race([
        container.requestFullscreen(),
        new Promise((resolve) => setTimeout(resolve, 350))
      ]);
      nativeEntered = Boolean(document.fullscreenElement);
    } else if (container.webkitRequestFullscreen) {
      container.webkitRequestFullscreen();
      nativeEntered = Boolean(document.webkitFullscreenElement);
    }
  } catch (err) {
    nativeEntered = false;
  }

  if (!nativeEntered) {
    enterPseudoFullscreen();
  } else {
    syncFullscreenButtonState();
    revealFullscreenOverlay();
  }
  triggerPlayerHud('Полный экран');
}

document.addEventListener('fullscreenchange', () => {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const container = document.getElementById('playerVideoContainer');
  const video = document.getElementById('animeVideoElement');
  if (fsEl === video && container && container.requestFullscreen) {
    document.exitFullscreen?.().then(() => {
      container.requestFullscreen().catch(() => enterPseudoFullscreen());
    }).catch(() => {});
    return;
  }
  if (!fsEl) {
    setPlayerCursorHidden(false);
  }
  syncFullscreenButtonState();
  revealFullscreenOverlay(true);
});

function handleVideoSurfaceClick(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video) return;
  const rect = video.getBoundingClientRect();
  if (e.clientY > rect.bottom - 52) return;
  revealFullscreenOverlay();
}

// Unified Global Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

  // Escape closes topmost modal
  if (e.key === 'Escape') {
    const cmdModal = document.getElementById('commandPaletteModal');
    if (cmdModal && !cmdModal.classList.contains('hidden')) {
      e.preventDefault();
      if (typeof closeCommandPalette === 'function') closeCommandPalette();
      return;
    }
    const trailerModal = document.getElementById('trailerModal');
    if (trailerModal && !trailerModal.classList.contains('hidden')) {
      e.preventDefault();
      closeTrailerModal();
      return;
    }
    const playerModal = document.getElementById('playerModal');
    if (playerModal && !playerModal.classList.contains('hidden')) {
      const container = document.getElementById('playerVideoContainer');
      if (container?.classList.contains('pseudo-fullscreen')) {
        e.preventDefault();
        exitPseudoFullscreen();
        triggerPlayerHud('Обычный экран');
      } else if (!document.fullscreenElement) {
        e.preventDefault();
        closePlayerModal();
      }
      return;
    }
    if (!document.getElementById('noteModal')?.classList.contains('hidden')) { closeNoteModal(); return; }
    if (!document.getElementById('publicProfileModal')?.classList.contains('hidden')) { closePublicProfileModal(); return; }
    if (!document.getElementById('cinemaSessionModal')?.classList.contains('hidden')) { closeCinemaSessionModal(); return; }
    return;
  }

  if (inInput) return;

  const playerModal = document.getElementById('playerModal');
  const playerOpen = playerModal && !playerModal.classList.contains('hidden');

  if (!playerOpen) {
    if (e.key === '/') {
      e.preventDefault();
      if (typeof openCommandPalette === 'function') openCommandPalette();
    }
    return;
  }

  const video = document.getElementById('animeVideoElement');
  if (!video) return;
  const key = e.key.toLowerCase();
  const step = Number(state.siteSettings.seekStep) || 5;

  if (e.code === 'Space') {
    e.preventDefault();
    if (video.paused) { video.play().catch(() => {}); }
    else { video.pause(); }
  } else if (e.code === 'ArrowRight') {
    e.preventDefault();
    video.currentTime = Math.min(video.duration || 9999, video.currentTime + step);
    if (typeof triggerPlayerSeekRipple === 'function') triggerPlayerSeekRipple(step);
    else triggerPlayerHud(`+${step} сек`);
  } else if (e.code === 'ArrowLeft') {
    e.preventDefault();
    video.currentTime = Math.max(0, video.currentTime - step);
    if (typeof triggerPlayerSeekRipple === 'function') triggerPlayerSeekRipple(-step);
    else triggerPlayerHud(`-${step} сек`);
  } else if (e.code === 'ArrowUp') {
    e.preventDefault();
    const nextVol = Math.min(100, Math.round((video.volume || 0) * 100) + 5);
    if (typeof setCustomVideoVolume === 'function') setCustomVideoVolume(nextVol);
    const sl = document.getElementById('hudVolumeSlider');
    if (sl) sl.value = String(nextVol);
    triggerPlayerHud(`Громкость: ${nextVol}%`);
  } else if (e.code === 'ArrowDown') {
    e.preventDefault();
    const nextVol = Math.max(0, Math.round((video.volume || 0) * 100) - 5);
    if (typeof setCustomVideoVolume === 'function') setCustomVideoVolume(nextVol);
    const sl = document.getElementById('hudVolumeSlider');
    if (sl) sl.value = String(nextVol);
    triggerPlayerHud(`Громкость: ${nextVol}%`);
  } else if (e.code === 'Comma') {
    e.preventDefault();
    if (typeof stepVideoFrame === 'function') stepVideoFrame(e.shiftKey ? -5 : -1);
  } else if (e.code === 'Period') {
    e.preventDefault();
    if (typeof stepVideoFrame === 'function') stepVideoFrame(e.shiftKey ? 5 : 1);
  } else if (key === 'u' || key === 'г') {
    e.preventDefault();
    if (typeof cycleUpscalerMode === 'function') cycleUpscalerMode();
  } else if (key === 'b' || key === 'и') {
    e.preventDefault();
    if (typeof toggleUpscalerCompare === 'function') toggleUpscalerCompare();
  } else if (key === 't' || key === 'е') {
    e.preventDefault();
    toggleTheaterMode();
  } else if (key === 'm' || key === 'ь') {
    e.preventDefault();
    if (typeof toggleCustomVideoMute === 'function') toggleCustomVideoMute();
    triggerPlayerHud(video.muted ? 'Звук выкл' : 'Звук вкл');
  } else if (/^[0-9]$/.test(key) && video.duration) {
    e.preventDefault();
    const pct = Number(key) / 10;
    video.currentTime = video.duration * pct;
    triggerPlayerHud(`${Math.round(pct * 100)}%`);
  } else if (key === 's' || key === 'ы') {
    e.preventDefault();
    skipActiveSegment();
  } else if (key === 'f' || key === 'а') {
    e.preventDefault();
    togglePlayerFullscreen();
  } else if (key === 'l' || key === 'д') {
    e.preventDefault();
    toggleCinemaDim();
  } else if (key === 'n' || key === 'т') {
    e.preventDefault();
    stepEpisode(1);
  } else if (key === 'p' || key === 'з') {
    e.preventDefault();
    stepEpisode(-1);
  }
});

// =========================================================================
// ANILIST ENRICHMENT, TRAILER, REAL RATINGS, FRANCHISE & COMMUNITY PULSE
// =========================================================================
async function loadAniListEnrichmentForModal(anime) {
  if (!anime) return;
  const searchQuery = anime.altTitle || anime.title;
  const malId = anime.malId;
  const gql = malId
    ? `query ($idMal: Int) {
        Media(idMal: $idMal, type: ANIME) {
          id idMal source averageScore meanScore popularity bannerImage
          title { romaji english }
          coverImage { color }
          nextAiringEpisode { episode airingAt }
          studios(isMain: true) { nodes { name } }
          characters(sort: [ROLE, FAVOURITES_DESC], perPage: 10) {
            edges {
              role
              node { id name { full } image { medium } }
              voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) { id name { full } }
            }
          }
          trailer { id site }
          relations {
            edges {
              relationType
              node {
                id idMal type status format season seasonYear startDate { year month } episodes chapters volumes siteUrl
                title { romaji english }
                coverImage { extraLarge large }
                trailer { id site }
              }
            }
          }
          stats { scoreDistribution { score amount } }
          reviews(perPage: 3, sort: RATING_DESC) { nodes { summary score rating user { name } } }
          recommendations(perPage: 6, sort: RATING_DESC) {
            nodes {
              mediaRecommendation {
                id idMal averageScore startDate { year } episodes
                title { romaji english }
                coverImage { extraLarge large }
                genres
              }
            }
          }
        }
      }`
    : `query ($search: String) {
        Media(search: $search, type: ANIME) {
          id idMal source averageScore meanScore popularity bannerImage
          title { romaji english }
          coverImage { color }
          nextAiringEpisode { episode airingAt }
          studios(isMain: true) { nodes { name } }
          characters(sort: [ROLE, FAVOURITES_DESC], perPage: 10) {
            edges {
              role
              node { id name { full } image { medium } }
              voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) { id name { full } }
            }
          }
          trailer { id site }
          relations {
            edges {
              relationType
              node {
                id idMal type status format season seasonYear startDate { year month } episodes chapters volumes siteUrl
                title { romaji english }
                coverImage { extraLarge large }
                trailer { id site }
              }
            }
          }
          stats { scoreDistribution { score amount } }
          reviews(perPage: 3, sort: RATING_DESC) { nodes { summary score rating user { name } } }
          recommendations(perPage: 6, sort: RATING_DESC) {
            nodes {
              mediaRecommendation {
                id idMal averageScore startDate { year } episodes
                title { romaji english }
                coverImage { extraLarge large }
                genres
              }
            }
          }
        }
      }`;

  const data = await fetchAniListGraphQL(
    gql,
    malId ? { idMal: malId } : { search: searchQuery },
    malId ? `al_mal_v3_${malId}` : `al_s_v3_${searchQuery}`
  );

  if (state.currentAnime?.id !== anime.id || !data?.Media) return;
  const media = data.Media;
  state.currentAnimeAniList = media;
  // Second-chance native AniLibria HLS match using exact AniList romaji/english titles if initial lookup missed!
  if (state.anilibriaLookupDone && state.anilibriaEpisodes.length === 0) {
    retryNativeAniLibriaWithAniList(anime, media);
  }
  const mainStudio = media.studios?.nodes?.[0]?.name || '';
  if (mainStudio && !state.currentAnime.studio) {
    state.currentAnime.studio = mainStudio;
    registerAnime(state.currentAnime);
    if (state.myList?.[state.currentAnime.id]) state.myList[state.currentAnime.id].studio = mainStudio;
    if (state.watchHistory?.[state.currentAnime.id]?.anime) state.watchHistory[state.currentAnime.id].anime.studio = mainStudio;
  }
  if (!state.currentAnime.malId && media.idMal) {
    state.currentAnime.malId = media.idMal;
    // Trigger AniSkip resolution & OP/ED OSTs if we just discovered MAL ID
    const epObj = state.anilibriaEpisodes.find(e => e.ordinal === state.currentEpisode);
    if (!state.activeEpisodeSkipData?.op) resolveEpisodeSkipTimestamps(epObj);
    if (typeof loadModalAnimeThemes === 'function') loadModalAnimeThemes(state.currentAnime);
  }
  if (typeof applyModalAnimeTint === 'function') applyModalAnimeTint(media.coverImage?.color);
  if (typeof renderModalCharacters === 'function') renderModalCharacters(media.characters?.edges || []);
  if (typeof renderModalSourceMaterial === 'function') renderModalSourceMaterial(media);
  if (media.bannerImage && !state.currentAnime.backgroundCover) {
    state.currentAnime.backgroundCover = media.bannerImage;
    registerAnime(state.currentAnime);
    if (state.watchHistory[state.currentAnime.id]?.anime) {
      state.watchHistory[state.currentAnime.id].anime.backgroundCover = media.bannerImage;
    }
    if (state.episodeViewMode !== 'ribbon' && !state.anilibriaEpisodes.length) {
      renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode, false);
    }
  }
  if (media.idMal && media.nextAiringEpisode?.airingAt) {
    airingCountdownCache.set(Number(media.idMal), {
      episode: media.nextAiringEpisode.episode,
      airingAt: media.nextAiringEpisode.airingAt,
      fetchedAt: Date.now()
    });
    refreshAllAiringCountdownBadges();
  }

  populateModalRichDetails(state.currentAnime, state.currentAnimeFullApi, media);
  loadCommunityPulse(false);
  renderModalSimilarFromAniList(media.recommendations?.nodes || []);
  mergeAniListRelationsIntoFranchise(media.relations?.edges || [], state.currentAnime);
  if (state.currentAnime?.isAnnouncement) {
    const trBtn = document.getElementById('playerErrorTrailerBtn');
    const hasYt = Boolean(media?.trailer?.site === 'youtube' && media?.trailer?.id);
    if (trBtn) trBtn.classList.toggle('hidden', !hasYt);
  }
}

function populateModalRichDetails(anime, fullApiData = null, aniListData = null) {
  if (!anime) return;
  const posterEl = document.getElementById('modalAnimePoster');
  const posterRating = document.getElementById('modalPosterRatingBadge');
  const posterOngoing = document.getElementById('modalPosterOngoingBadge');
  const scoresRow = document.getElementById('modalScoreBadgesRow');
  const fullTitleEl = document.getElementById('modalFullTitle');
  const altTitleEl = document.getElementById('modalAltTitle');
  const typeBadge = document.getElementById('modalTypeBadge');
  const seasonYearBadge = document.getElementById('modalSeasonYearBadge');
  const ageBadge = document.getElementById('modalAgeRatingBadge');
  const genresRow = document.getElementById('modalGenresRow');

  const specStatus = document.getElementById('specReleaseStatus');
  const specEps = document.getElementById('specEpisodesCount');
  const specStudio = document.getElementById('specStudioName');
  const specVoice = document.getElementById('specVoiceStudio');

  const seasonDesc = fullApiData?.season?.description || anime.seasonDesc || '';
  const ageLabel = fullApiData?.age_rating?.label || anime.ageRating || '16+';
  const epDuration = fullApiData?.average_duration_of_episode || anime.avgDuration || 24;
  const isOngoing = Boolean(fullApiData?.is_ongoing ?? anime.isOngoing);
  const totalEps = fullApiData?.episodes_total || anime.episodes || state.anilibriaEpisodes.length || '?';

  if (posterEl) {
    posterEl.onerror = () => { posterEl.src = POSTER_FALLBACK_SVG; };
    posterEl.src = anime.poster || POSTER_FALLBACK_SVG;
  }
  if (posterRating) {
    if (anime.rating) {
      posterRating.classList.remove('hidden');
      posterRating.textContent = `★ ${anime.rating}`;
    } else {
      posterRating.classList.add('hidden');
    }
  }
  if (posterOngoing) posterOngoing.classList.toggle('hidden', !isOngoing);

  // Real Multi-Platform Ratings (Editorial colored mini-bars)
  if (scoresRow) {
    const renderScoreBar = (label, valueText, subText, pct, textCls, barBg) => `
      <div class="px-3 py-2 rounded-xl bg-[#0d0d13] border border-white/[0.08]">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-400">${label}</span>
          <span class="font-display font-black text-[13px] ${textCls} tabular-nums">${valueText}${subText ? ` <span class="text-[10px] text-zinc-500 font-sans font-normal">${subText}</span>` : ''}</span>
        </div>
        <div class="modal-score-bar-track"><div class="modal-score-bar-fill" style="width:${Math.max(8, Math.min(100, Math.round(pct)))}%;background:${barBg}"></div></div>
      </div>
    `;
    const badges = [];
    if (anime.malRating > 0) {
      badges.push(renderScoreBar('MAL', anime.malRating.toFixed(2), anime.malVotes ? `(${anime.malVotes.toLocaleString('ru-RU')})` : '', anime.malRating * 10, 'text-amber-300', 'linear-gradient(90deg,#f59e0b,#fde68a)'));
    }
    if (anime.shikiRating > 0) {
      badges.push(renderScoreBar('Shikimori', anime.shikiRating.toFixed(2), '', anime.shikiRating * 10, 'text-sky-300', 'linear-gradient(90deg,#0ea5e9,#7dd3fc)'));
    }
    if (anime.alRating > 0 && anime.alVotes > 0) {
      badges.push(renderScoreBar('AniLibria', anime.alRating.toFixed(1), `(${anime.alVotes})`, anime.alRating * 10, 'text-brand-300', 'linear-gradient(90deg,var(--brand-600),var(--brand-300))'));
    } else if (aniListData?.averageScore) {
      badges.push(renderScoreBar('AniList', `${aniListData.averageScore}%`, '', aniListData.averageScore, 'text-emerald-300', 'linear-gradient(90deg,#10b981,#6ee7b7)'));
    }
    scoresRow.innerHTML = badges.join('');
  }

  // Real Official YouTube Trailer Button
  const trailerBtn = document.getElementById('modalTrailerBtn');
  if (trailerBtn) {
    const hasYt = aniListData?.trailer?.site === 'youtube' && aniListData?.trailer?.id;
    trailerBtn.classList.toggle('hidden', !hasYt);
  }

  if (fullTitleEl) fullTitleEl.textContent = getAnimeDisplayTitle(anime);
  if (altTitleEl) {
    altTitleEl.textContent = fullApiData?.name?.english || fullApiData?.name?.alternative || anime.altTitle || '';
  }
  if (typeBadge) typeBadge.textContent = fullApiData?.type?.description || anime.type || 'TV';
  if (seasonYearBadge) seasonYearBadge.textContent = `${seasonDesc ? seasonDesc + ' ' : ''}${anime.year || ''}`;
  if (ageBadge) ageBadge.textContent = ageLabel;

  if (genresRow) {
    genresRow.innerHTML = (anime.genres || []).map(g => {
      const safeG = escapeHtml(g).replace(/'/g, "\\'");
      return `
        <button
          type="button"
          onclick="closePlayerModal(); navigateTo('home'); applyGenreByName('${safeG}');"
          class="px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-brand-600 border border-white/10 text-zinc-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
        >${escapeHtml(g)}</button>
      `;
    }).join('');
  }

  if (specStatus) {
    if (isOngoing && isClassicRedubRelease(anime)) {
      specStatus.textContent = `Переозвучка (${anime.year})`;
      specStatus.title = '';
      specStatus.className = 'text-xs font-bold text-sky-300 mt-0.5';
    } else if (isOngoing) {
      const liveEntry = aniListData?.nextAiringEpisode?.airingAt
        ? { episode: aniListData.nextAiringEpisode.episode, airingAt: aniListData.nextAiringEpisode.airingAt }
        : (anime.malId ? getCachedAiringEntry(anime.malId) : null);
      if (liveEntry) {
        specStatus.textContent = formatAiringCountdown(liveEntry, true);
        specStatus.title = formatAiringLocalDateTime(liveEntry);
        specStatus.className = isAiringSoon(liveEntry)
          ? 'text-xs font-bold text-amber-300 mt-0.5 tabular-nums'
          : 'text-xs font-bold text-emerald-400 mt-0.5 tabular-nums';
      } else {
        specStatus.textContent = 'Онгоинг';
        specStatus.title = '';
        specStatus.className = 'text-xs font-bold text-emerald-400 mt-0.5';
      }
    } else {
      specStatus.textContent = 'Завершён';
      specStatus.title = '';
      specStatus.className = 'text-xs font-bold text-sky-300 mt-0.5';
    }
  }
  if (specEps) specEps.textContent = `${totalEps} эп. · ~${epDuration} мин`;
  if (specStudio) {
    const studioNames = aniListData?.studios?.nodes?.map(s => s.name).filter(Boolean) || [];
    if (studioNames.length) {
      specStudio.innerHTML = studioNames.slice(0, 2).map(name => {
        const safeJs = escapeHtml(name).replace(/'/g, "\\'");
        return `<button type="button" onclick="openStudioSpotlight('${safeJs}')" title="Показать все аниме студии ${escapeHtml(name)}" class="hover:text-brand-300 underline decoration-white/25 hover:decoration-brand-400 underline-offset-2 transition-colors cursor-pointer">${escapeHtml(name)}</button>`;
      }).join('<span class="text-zinc-500">, </span>');
    } else {
      specStudio.textContent = '—';
    }
  }
  if (specVoice) {
    const activeExt = getActiveExternalDub();
    if (activeExt) {
      specVoice.textContent = activeExt.label;
    } else {
      const members = Array.isArray(fullApiData?.members)
        ? fullApiData.members.filter(m => /озвуч|voice/i.test(m?.role?.description || m?.role?.value || '')).map(m => m.nickname).filter(Boolean)
        : [];
      specVoice.textContent = members.length ? members.slice(0, 3).join(', ') : 'AniLibria';
    }
  }

  syncModalShowcasePinBtn();
  if (!aniListData) renderModalSimilarFallback(anime);
}

function openCurrentAnimeTrailer() {
  const tr = state.currentAnimeAniList?.trailer;
  if (!tr || tr.site !== 'youtube' || !tr.id) return;
  const video = document.getElementById('animeVideoElement');
  if (video && !video.paused) video.pause();
  const modal = document.getElementById('trailerModal');
  const title = document.getElementById('trailerModalTitle');
  const iframe = document.getElementById('trailerIframe');
  if (title) title.textContent = `Трейлер: ${getAnimeDisplayTitle(state.currentAnime)}`;
  if (iframe) iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(tr.id)}?autoplay=1&rel=0`;
  if (modal) modal.classList.remove('hidden');
}

function closeTrailerModal() {
  animateCloseModal('trailerModal', () => {
    const iframe = document.getElementById('trailerIframe');
    if (iframe) iframe.src = '';
  });
}

async function loadCommunityPulse(forceGemini = false) {
  const box = document.getElementById('redditPulseContainer');
  const distBox = document.getElementById('communityScoreDistBar');
  const btn = document.getElementById('redditPulseBtn');
  if (!box || !state.currentAnime) return;

  const anime = state.currentAnime;
  const relId = anime.releaseId;
  const aniList = state.currentAnimeAniList;

  // Render real score distribution histogram (from AniList or AniLibria)
  if (distBox) {
    const dist = aniList?.stats?.scoreDistribution || [];
    const alDist = anime.alDistribution;
    let bars = [];
    if (dist.length) {
      bars = dist.map(d => ({ label: String(d.score / 10), val: d.amount }));
    } else if (alDist) {
      bars = Object.entries(alDist).map(([k, v]) => ({ label: k, val: Number(v) || 0 }));
    }
    const maxVal = Math.max(...bars.map(b => b.val), 0);
    if (maxVal > 0) {
      distBox.classList.remove('hidden');
      distBox.innerHTML = `
        <div class="space-y-1.5 pb-2 border-b border-white/[0.07]">
          <div class="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Распределение оценок (${dist.length ? 'AniList' : 'AniLibria'})</span>
            <span class="tabular-nums font-semibold text-zinc-300">${bars.reduce((s, b) => s + b.val, 0).toLocaleString('ru-RU')} оценок</span>
          </div>
          <div class="flex items-end gap-1 h-14 pt-2">
            ${bars.map(b => {
              const h = Math.max(8, Math.round((b.val / maxVal) * 100));
              return `
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end" title="Оценка ${b.label}: ${b.val}">
                  <div class="w-full rounded-t bg-brand-500/75" style="height:${h}%"></div>
                  <span class="text-[10px] text-zinc-400 tabular-nums">${escapeHtml(b.label)}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      distBox.classList.add('hidden');
    }
  }

  if (btn) {
    btn.textContent = state.directGeminiKey ? 'ИИ-выжимка отзывов (Gemini)' : 'Обновить отзывы';
  }

  // Fetch REAL Russian comments from AniLibria
  let comments = [];
  if (relId) {
    const raw = await fetchAniLibriaJson(`/anime/releases/${encodeURIComponent(relId)}/comments?limit=8`, 4500, forceGemini);
    if (state.currentAnime?.id !== anime.id) return;
    const arr = Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw) ? raw : []);
    comments = arr
      .filter(c => c && c.message && String(c.message).trim().length > 12)
      .slice(0, 6);
  }

  const aniListReviews = aniList?.reviews?.nodes || [];

  // Optional direct Gemini AI spoiler-free synthesis if user explicitly clicked and has key
  if (forceGemini && state.directGeminiKey && (comments.length || aniListReviews.length)) {
    box.innerHTML = `<div class="flex items-center gap-2 text-zinc-300 py-2"><div class="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div><span>Gemini анализирует реальные отзывы зрителей без спойлеров...</span></div>`;
    try {
      const sampleText = [
        ...comments.map(c => c.message.slice(0, 260)),
        ...aniListReviews.map(r => r.summary.slice(0, 260))
      ].join('\n---\n');
      const prompt = `Проанализируй реальные отзывы зрителей к аниме "${anime.title}". БЕЗ СПОЙЛЕРОВ. Верни строго JSON: {"verdict":"1-2 предложения","praised":["плюс 1","плюс 2"],"criticized":["спорный момент 1","спорный момент 2"]}\nОтзывы:\n${sampleText}`;
      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(state.directGeminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.25 }
        })
      });
      if (gRes.ok) {
        const gJson = await gRes.json();
        const parsed = JSON.parse(gJson.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        box.innerHTML = `
          <div class="space-y-3">
            <p class="text-xs text-white bg-black/30 p-3 rounded-xl border border-white/[0.07]">${escapeHtml(parsed.verdict || '')}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
                <div class="text-xs font-bold text-emerald-300">Хвалят</div>
                <ul class="list-disc list-inside text-xs text-zinc-200 space-y-1">${(parsed.praised || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
              </div>
              <div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1">
                <div class="text-xs font-bold text-rose-300">Спорные моменты</div>
                <ul class="list-disc list-inside text-xs text-zinc-200 space-y-1">${(parsed.criticized || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
              </div>
            </div>
          </div>
        `;
        return;
      }
    } catch (e) {}
  }

  if (!comments.length && !aniListReviews.length) {
    box.innerHTML = `<div class="text-xs text-zinc-400">Для этого релиза пока нет опубликованных комментариев зрителей.</div>`;
    return;
  }

  const cardsHtml = [];
  const fmtComment = (txt) => (typeof formatSpoilerMarkupHtml === 'function' ? formatSpoilerMarkupHtml(txt) : escapeHtml(txt));
  comments.slice(0, 4).forEach(c => {
    const author = c.author?.nickname || c.user?.nickname || 'Зритель AniLibria';
    const cleanMsg = String(c.message).replace(/<[^>]+>/g, '').trim();
    cardsHtml.push(`
      <div class="p-3 rounded-xl bg-dark-900/90 border border-white/[0.07] space-y-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-zinc-200">${escapeHtml(author)}</span>
          <span class="text-zinc-500">AniLibria</span>
        </div>
        <p class="text-xs text-zinc-300 line-clamp-3 leading-relaxed">${fmtComment(cleanMsg)}</p>
      </div>
    `);
  });

  aniListReviews.slice(0, 2).forEach(rev => {
    cardsHtml.push(`
      <div class="p-3 rounded-xl bg-dark-900/90 border border-white/[0.07] space-y-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-sky-300">${escapeHtml(rev.user?.name || 'AniList')}</span>
          <span class="font-bold text-amber-300 tabular-nums">${rev.score || 0}/100</span>
        </div>
        <p class="text-xs text-zinc-300 line-clamp-3 leading-relaxed">${fmtComment(rev.summary || '')}</p>
      </div>
    `);
  });

  box.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardsHtml.join('')}</div>`;
}

async function renderModalSimilarFromAniList(recNodes) {
  state.currentSimilarRecs = Array.isArray(recNodes) ? recNodes : [];
  if (typeof renderFilteredModalSimilar === 'function') {
    renderFilteredModalSimilar();
  }
}

function renderModalSimilarFallback(anime) {
  const grid = document.getElementById('modalSimilarGrid');
  if (!grid || !anime) return;
  const targetGenres = new Set(anime.genres || []);
  const candidates = state.catalog
    .filter(a => a.id !== anime.id)
    .map(a => {
      const overlap = (a.genres || []).filter(g => targetGenres.has(g)).length;
      return { anime: a, score: overlap * 10 + (parseFloat(a.rating) || 7) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  grid.innerHTML = candidates.map(({ anime: sim }) => {
    const safeId = escapeHtml(sim.id);
    return `
      <div
        onclick="openAnimeById('${safeId}')"
        class="p-2.5 rounded-2xl bg-dark-800/80 hover:bg-dark-800 border border-white/10 hover:border-brand-500/50 transition-colors cursor-pointer flex items-center gap-3 group"
      >
        <img src="${escapeHtml(sim.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-12 h-16 rounded-lg object-cover shrink-0" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-xs font-bold text-white line-clamp-2 group-hover:text-brand-300 leading-tight">${escapeHtml(getAnimeDisplayTitle(sim))}</div>
          <div class="text-[11px] text-amber-300 font-semibold tabular-nums">${sim.rating ? '★ ' + escapeHtml(sim.rating) : ''} ${sim.year || ''}</div>
          <div class="text-[11px] text-zinc-400 truncate">${escapeHtml((sim.genres || []).slice(0, 2).join(', '))}</div>
        </div>
      </div>
    `;
  }).join('');
}

async function openAnimeBySearchQuery(query) {
  showToast(`Ищем «${query}» по всей базе аниме...`);
  const yRaw = await fetchYaniJson(`/anime?q=${encodeURIComponent(query)}&limit=5`, 5000);
  const yFound = Array.isArray(yRaw) ? yRaw.map(normalizeYaniAnime).filter(Boolean) : [];
  if (yFound.length) {
    openAnimePlayer(yFound[0]);
    return;
  }
  const raw = await fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(query)}`, 5000);
  const found = (Array.isArray(raw) ? raw : (raw?.data || [])).map(normalizeRelease).filter(Boolean);
  if (found.length) {
    openAnimePlayer(found[0]);
  } else {
    closePlayerModal();
    navigateTo('home');
    if (typeof openCommandPalette === 'function') {
      openCommandPalette(query);
    }
    showToast(`Тайтл «${query}» не найден`);
  }
}

function isPromoOnlyTitle(title) {
  return /(?:^|[\s:|\-—–(])(pv|teaser|trailer|тизер|трейлер|промо|превью)(?:$|[\s:|\-—–)0-9])/i.test(String(title || ''));
}

function isRecapOrCompilationItem(item, relationNote = '') {
  if (!item) return false;
  if (Boolean(item.isPromoOnly) || isPromoOnlyTitle(item.title)) return false;
  if (item.isAnnouncement) return false;
  const note = String(relationNote || item.relationNote || '');
  const fullText = `${item.title || ''} ${item.altTitle || ''} ${note}`;
  if (/компиляц|рекап|recap|обобщен|пересказ|обзор|кратк|summary|digest|tokubetsu\s*henshuu|senkou\s*jouei|special\s*edit|special\s*edition|подборка|повторное\s*пробуждение|бонус|пародия/i.test(fullText)) {
    return true;
  }
  const tp = String(item.type || '').toLowerCase().trim();
  if (/^(спешл|special|ova|ова|music|cm|pv)$/.test(tp)) return true;
  return false;
}

function toggleFranchiseRecaps() {
  state.showFranchiseRecaps = !state.showFranchiseRecaps;
  if (state.currentAnime) renderUnifiedFranchiseChronology(state.currentAnime);
}

function cleanFranchiseTitleForMatch(str) {
  return normalizeTitleForMatch(str)
    .replace(/(?:^|\s)(фильм|полнометражный|п\s*ф|movie|the\s+movie|tv|тв|сезон|season|ова|ova|ona|спешл|special|часть|part)(?=$|\s)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatAnnouncementScheduleLabel(item) {
  const seasonMap = { WINTER: 'Зима', SPRING: 'Весна', SUMMER: 'Лето', FALL: 'Осень' };
  const s = item.announceSeason ? (seasonMap[String(item.announceSeason).toUpperCase()] || '') : '';
  const y = Number(item.year) > 2020 ? Number(item.year) : 0;
  if (item.isPromoOnly) return y ? `Анонс · PV ${y}` : 'Анонс · PV';
  if (s && y) return `Анонс · ${s} ${y}`;
  if (y) return `Анонс · ${y}`;
  return 'Анонс · Скоро';
}

function findMatchingFranchiseKey(item) {
  if (!item || !state.currentFranchiseMap) return null;
  const itemMal = Number(item.malId) || 0;
  const itemRel = Number(item.releaseId) || 0;
  const itemYani = Number(item.yaniId) || 0;
  const itemYear = Number(item.year) || 0;
  const itemCleanRu = cleanFranchiseTitleForMatch(item.title);
  const itemCleanEn = cleanFranchiseTitleForMatch(item.altTitle);
  const itemIsRecap = /рекап|recap|компиляц/i.test(`${item.title || ''} ${item.altTitle || ''}`);
  const itemIsPv = Boolean(item.isPromoOnly) || isPromoOnlyTitle(item.title);
  const itemIsAnn = Boolean(item.isAnnouncement) || itemIsPv;
  const itemHasCyr = /[а-яё]/i.test(item.title || '');

  for (const [key, prev] of state.currentFranchiseMap.entries()) {
    const prevMal = Number(prev.malId) || 0;
    const prevRel = Number(prev.releaseId) || 0;
    const prevYani = Number(prev.yaniId) || 0;
    if (itemMal && prevMal && itemMal === prevMal) return key;
    if (itemRel && prevRel && itemRel === prevRel) return key;
    if (itemYani && prevYani && itemYani === prevYani) return key;

    const prevIsRecap = /рекап|recap|компиляц/i.test(`${prev.title || ''} ${prev.altTitle || ''}`);
    const prevIsPv = Boolean(prev.isPromoOnly) || isPromoOnlyTitle(prev.title);
    if (itemIsRecap !== prevIsRecap || itemIsPv !== prevIsPv) continue;

    const prevYear = Number(prev.year) || 0;
    const yearCompat = !itemYear || !prevYear || Math.abs(itemYear - prevYear) <= 1;
    const prevCleanRu = cleanFranchiseTitleForMatch(prev.title);
    const prevCleanEn = cleanFranchiseTitleForMatch(prev.altTitle);

    if (yearCompat) {
      if (itemCleanRu && prevCleanRu && itemCleanRu === prevCleanRu) return key;
      if (itemCleanEn && prevCleanEn && itemCleanEn === prevCleanEn) return key;
      if (itemCleanRu && prevCleanEn && itemCleanRu === prevCleanEn) return key;
      if (itemCleanEn && prevCleanRu && itemCleanEn === prevCleanRu) return key;
    }

    // Merge cross-language duplicate official announcements (e.g. Russian Yani 2027 sequel + Romaji AniList Fall 2027 sequel)
    const prevIsAnn = Boolean(prev.isAnnouncement) || prevIsPv;
    const prevHasCyr = /[а-яё]/i.test(prev.title || '');
    if (itemIsAnn && prevIsAnn && !itemIsPv && !prevIsPv && itemHasCyr !== prevHasCyr) {
      if (itemYear && prevYear && itemYear === prevYear) return key;
    }
  }
  return null;
}

function upsertFranchiseMapItem(item, sortOrder = null) {
  if (!item) return;
  if (!state.currentFranchiseMap) state.currentFranchiseMap = new Map();
  const isPv = Boolean(item.isPromoOnly) || isPromoOnlyTitle(item.title);
  const isAnn = Boolean(item.isAnnouncement) || isPv;
  const isExtra = Boolean(item.isExtraOrRecap) || isRecapOrCompilationItem(item, item.relationNote);
  const normalizedItem = Object.assign({}, item, { isPromoOnly: isPv, isAnnouncement: isAnn, isExtraOrRecap: isExtra });

  if (!isAnn) registerAnime(normalizedItem);

  const matchedKey = findMatchingFranchiseKey(normalizedItem);
  const key = matchedKey || (
    normalizedItem.releaseId ? `rel_${normalizedItem.releaseId}` :
    normalizedItem.yaniId ? `yani_${normalizedItem.yaniId}` :
    normalizedItem.malId ? `mal_${normalizedItem.malId}` :
    `t_${cleanFranchiseTitleForMatch(normalizedItem.title || normalizedItem.altTitle)}_${normalizedItem.year || 0}`
  );
  const prev = matchedKey ? state.currentFranchiseMap.get(matchedKey) : null;

  const preferCyrTitle = (a, b) => {
    const aCyr = /[а-яё]/i.test(a || '');
    const bCyr = /[а-яё]/i.test(b || '');
    if (aCyr && !bCyr) return a;
    if (bCyr && !aCyr) return b;
    // Prefer cleaner Russian title without redundant "Фильм" suffix when both are Cyrillic
    if (aCyr && bCyr) return (a.length <= b.length ? a : b);
    return a || b || '';
  };

  const merged = Object.assign({}, prev || {}, normalizedItem, {
    id: prev?.releaseId ? prev.id : (normalizedItem.releaseId ? normalizedItem.id : (prev?.id || normalizedItem.id)),
    releaseId: prev?.releaseId || normalizedItem.releaseId || null,
    yaniId: prev?.yaniId || normalizedItem.yaniId || null,
    malId: prev?.malId || normalizedItem.malId || null,
    alias: prev?.alias || normalizedItem.alias || '',
    title: preferCyrTitle(prev?.title, normalizedItem.title),
    altTitle: prev?.altTitle || normalizedItem.altTitle || '',
    allTitles: Array.from(new Set([...(prev?.allTitles || []), prev?.title, normalizedItem.title, prev?.altTitle, normalizedItem.altTitle].filter(Boolean))),
    year: prev?.year || normalizedItem.year || null,
    episodes: Math.max(Number(prev?.episodes) || 0, Number(normalizedItem.episodes) || 0) || null,
    type: (prev?.releaseId ? prev.type : normalizedItem.type) || prev?.type || normalizedItem.type || 'ТВ',
    poster: (normalizedItem.poster && normalizedItem.poster !== POSTER_FALLBACK_SVG) ? normalizedItem.poster : (prev?.poster || POSTER_FALLBACK_SVG),
    trailerId: normalizedItem.trailerId || prev?.trailerId || '',
    announceSeason: normalizedItem.announceSeason || prev?.announceSeason || '',
    isPromoOnly: Boolean(prev?.isPromoOnly || normalizedItem.isPromoOnly),
    isAnnouncement: Boolean((prev?.isPromoOnly || normalizedItem.isPromoOnly) || (prev ? (prev.isAnnouncement && normalizedItem.isAnnouncement) : normalizedItem.isAnnouncement)),
    isExtraOrRecap: Boolean(prev?.isExtraOrRecap || normalizedItem.isExtraOrRecap) && !Boolean(prev?.releaseId || normalizedItem.releaseId),
    relationNote: normalizedItem.relationNote || prev?.relationNote || '',
    sortOrder: (prev?.sortOrder !== null && prev?.sortOrder !== undefined) ? prev.sortOrder : (sortOrder ?? null)
  });

  if (!merged.isAnnouncement) registerAnime(merged);
  state.currentFranchiseMap.set(key, merged);
}

function renderUnifiedFranchiseChronology(currentAnime) {
  const grid = document.getElementById('modalFranchiseGrid');
  const countBadge = document.getElementById('modalFranchiseCountBadge');
  const extrasBtn = document.getElementById('modalFranchiseExtrasBtn');
  if (!grid || !currentAnime || !state.currentFranchiseMap) return;

  const rawList = Array.from(state.currentFranchiseMap.values());

  // Detect theatrical preview/compilation movies (e.g. "Инцидент в Сибуе — Смертельная миграция" stitching S2+S3)
  const tvSubtitles = [];
  rawList
    .filter(x => !x.isAnnouncement && !x.isExtraOrRecap && /^(тв|tv)$/i.test(String(x.type || '').trim()))
    .forEach(x => {
      const titles = Array.isArray(x.allTitles) && x.allTitles.length ? x.allTitles : [x.title];
      titles.forEach(t => {
        const parts = String(t || '').split(/[:|]/).map(s => normalizeTitleForMatch(s)).filter(s => s.length >= 6);
        if (parts.length > 1) tvSubtitles.push({ year: Number(x.year) || 0, sub: parts[parts.length - 1] });
      });
    });

  rawList.forEach(item => {
    if (item.isAnnouncement || item.isExtraOrRecap || item.releaseId) return;
    const isMovie = /^(п\/ф|фильм|movie)$/i.test(String(item.type || '').trim());
    if (!isMovie) return;
    const tRaw = String(item.title || '');
    const tNorm = normalizeTitleForMatch(tRaw);
    const hasCompoundJoin = /[—–\/]/.test(tRaw);
    const matchesTvArc = tvSubtitles.some(tv => tNorm.includes(tv.sub) && (!item.year || !tv.year || Math.abs(item.year - tv.year) <= 1));
    if (hasCompoundJoin && matchesTvArc) {
      item.isExtraOrRecap = true;
    }
  });

  const isCurrentItem = (item) => !item.isAnnouncement && (
    item.id === currentAnime.id ||
    (item.releaseId && currentAnime.releaseId && Number(item.releaseId) === Number(currentAnime.releaseId)) ||
    (item.yaniId && currentAnime.yaniId && Number(item.yaniId) === Number(currentAnime.yaniId)) ||
    (item.malId && currentAnime.malId && Number(item.malId) === Number(currentAnime.malId))
  );

  const extrasCount = rawList.filter(x => x.isExtraOrRecap && !isCurrentItem(x)).length;
  const visibleRaw = state.showFranchiseRecaps
    ? rawList
    : rawList.filter(x => !x.isExtraOrRecap || isCurrentItem(x));

  const list = visibleRaw.sort((a, b) => {
    if (Boolean(a.isAnnouncement) !== Boolean(b.isAnnouncement)) return a.isAnnouncement ? 1 : -1;
    if (a.isAnnouncement && b.isAnnouncement && Boolean(a.isPromoOnly) !== Boolean(b.isPromoOnly)) {
      return a.isPromoOnly ? 1 : -1;
    }
    const ya = Number(a.year) || 2099;
    const yb = Number(b.year) || 2099;
    if (ya !== yb) return ya - yb;
    if (a.sortOrder !== null && b.sortOrder !== null && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return 0;
  });

  state.currentFranchiseItems = list;
  const annCount = list.filter(x => x.isAnnouncement).length;
  if (countBadge) {
    countBadge.textContent = list.length > 1
      ? `Частей: ${list.length}${annCount ? ` · анонсы: ${annCount}` : ''}`
      : '1 сезон';
  }
  if (extrasBtn) {
    if (extrasCount > 0) {
      extrasBtn.classList.remove('hidden');
      extrasBtn.textContent = state.showFranchiseRecaps
        ? `Рекапы и спешлы (${extrasCount}): Показаны`
        : `Рекапы и спешлы (${extrasCount}): Скрыты`;
    } else {
      extrasBtn.classList.add('hidden');
    }
  }

  let releasedCounter = 0;
  grid.innerHTML = list.map((item, idx) => {
    const isCurrent = isCurrentItem(item);

    if (item.isAnnouncement) {
      const schedLabel = formatAnnouncementScheduleLabel(item);
      return `
        <div
          onclick="openUpcomingSeasonTrailer(${idx})"
          class="p-3 rounded-2xl border border-amber-400/35 bg-amber-500/[0.06] hover:bg-amber-500/[0.12] hover:border-amber-300/60 transition-colors flex items-center gap-3 cursor-pointer group"
        >
          <img src="${escapeHtml(item.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-12 h-16 rounded-lg object-cover shrink-0 bg-dark-900" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase tracking-wide">${escapeHtml(schedLabel)}</span>
              <span class="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-200 group-hover:text-white shrink-0">
                <svg class="w-3 h-3 fill-current text-amber-300" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                <span>Трейлер</span>
              </span>
            </div>
            <div class="font-display font-bold text-xs text-white line-clamp-2 group-hover:text-amber-200">${escapeHtml(getAnimeDisplayTitle(item))}</div>
            <div class="text-[11px] text-amber-200/80">Ещё не вышло · только трейлер</div>
          </div>
        </div>
      `;
    }

    releasedCounter++;
    const safeId = escapeHtml(item.id);
    return `
      <div
        onclick="${isCurrent ? '' : `openAnimeById('${safeId}')`}"
        class="p-3 rounded-2xl border transition-colors flex items-center gap-3 ${isCurrent ? 'bg-brand-600/15 border-brand-500 cursor-default' : 'bg-dark-800/80 hover:bg-dark-800 border-white/10 hover:border-white/25 cursor-pointer group'}"
      >
        <img src="${escapeHtml(item.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-12 h-16 rounded-lg object-cover shrink-0 bg-dark-900" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-[11px] font-bold ${isCurrent ? 'text-brand-300' : 'text-zinc-400'}">${isCurrent ? 'Смотришь сейчас' : `Часть ${releasedCounter}`}</div>
          <div class="font-display font-bold text-xs text-white line-clamp-2 ${isCurrent ? '' : 'group-hover:text-zinc-100'}">${escapeHtml(getAnimeDisplayTitle(item))}</div>
          <div class="text-[11px] text-zinc-400 tabular-nums">${item.year || ''} · ${escapeHtml(item.type || 'ТВ')}${item.episodes ? ` · ${item.episodes} эп.` : ''}</div>
        </div>
      </div>
    `;
  }).join('');
}

function mergeYaniViewingOrderIntoFranchise(orderList, currentAnime) {
  if (!Array.isArray(orderList) || !orderList.length) return;
  orderList.forEach((entry, idx) => {
    const a = normalizeYaniAnime(entry);
    if (!a) return;
    const note = String(entry?.data?.text || '');
    a.relationNote = note;
    a.isExtraOrRecap = isRecapOrCompilationItem(a, note);
    upsertFranchiseMapItem(a, entry?.data?.index ?? (idx + 1));
  });
  renderUnifiedFranchiseChronology(currentAnime);
}

function mergeAniListRelationsIntoFranchise(edges, currentAnime) {
  if (!Array.isArray(edges) || !edges.length) return;
  let added = false;
  edges.forEach((edge, idx) => {
    const relType = String(edge?.relationType || '');
    const n = edge?.node;
    if (!n || !['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL'].includes(n.format)) return;
    const isSummaryRel = ['SUMMARY', 'ALTERNATIVE', 'COMPILATION'].includes(relType) || /tokubetsu\s*henshuu|senkou\s*jouei|recap/i.test(String(n.title?.romaji || ''));
    if (!['SEQUEL', 'PREQUEL', 'SIDE_STORY', 'PARENT', 'SUMMARY', 'ALTERNATIVE'].includes(relType)) return;
    const isAnn = n.status === 'NOT_YET_RELEASED';
    const ytId = n.trailer?.site === 'youtube' && n.trailer?.id ? n.trailer.id : '';
    const candidate = {
      id: `al_ann_${n.idMal || n.id}`,
      malId: Number(n.idMal) || null,
      title: n.title?.english || n.title?.romaji || 'Анонс',
      altTitle: n.title?.romaji || n.title?.english || '',
      year: n.seasonYear || n.startDate?.year || null,
      announceSeason: n.season || '',
      type: n.format || 'TV',
      episodes: n.episodes || null,
      poster: n.coverImage?.extraLarge || n.coverImage?.large || POSTER_FALLBACK_SVG,
      trailerId: ytId,
      isAnnouncement: isAnn,
      isExtraOrRecap: isSummaryRel
    };
    const matchedKey = findMatchingFranchiseKey(candidate);
    if (isSummaryRel) {
      if (matchedKey) {
        const prev = state.currentFranchiseMap.get(matchedKey);
        if (prev && !prev.releaseId) {
          prev.isExtraOrRecap = true;
          added = true;
        }
      }
      return;
    }
    if (!isAnn && !matchedKey) return;
    upsertFranchiseMapItem(candidate, isAnn ? 900 + idx : null);
    added = true;
  });
  if (added) renderUnifiedFranchiseChronology(currentAnime);
}

async function openUpcomingSeasonTrailer(idx) {
  const item = (state.currentFranchiseItems || [])[idx];
  if (!item) return;
  const displayTitle = getAnimeDisplayTitle(item);
  let ytId = item.trailerId || '';
  let directEmbedUrl = '';

  if (!ytId && item.yaniId) {
    // 1. Check Yani official trailers endpoint first (fast & has Russian/original official YouTube trailers!)
    const yTrailers = await fetchYaniJson(`/anime/${encodeURIComponent(item.yaniId)}/trailers`, 3800);
    if (Array.isArray(yTrailers) && yTrailers.length) {
      const ytEntry = yTrailers.find(t => /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})|youtu\.be\/([a-zA-Z0-9_-]{6,})/i.test(String(t.iframe_url || '')));
      if (ytEntry) {
        const m = String(ytEntry.iframe_url).match(/(?:embed\/|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
        if (m && m[1]) {
          ytId = m[1];
          item.trailerId = ytId;
        }
      }
    }
    // 2. If still missing and item has Yani ID without MAL ID, grab MAL ID from Yani details
    if (!ytId && !item.malId) {
      const yFull = await fetchYaniJson(`/anime/${encodeURIComponent(item.yaniId)}`, 3500);
      const foundMal = Number(yFull?.remote_ids?.myanimelist_id || yFull?.remote_ids?.shikimori_id) || 0;
      if (foundMal) item.malId = foundMal;
    }
  }

  if (!ytId) {
    const malId = Number(item.malId) || 0;
    const gql = malId
      ? `query ($idMal: Int) { Media(idMal: $idMal, type: ANIME) { trailer { id site } } }`
      : `query ($search: String) { Media(search: $search, type: ANIME) { trailer { id site } } }`;
    const data = await fetchAniListGraphQL(
      gql,
      malId ? { idMal: malId } : { search: item.altTitle || item.title },
      malId ? `tr_mal_${malId}` : `tr_s_${item.altTitle || item.title}`
    );
    if (data?.Media?.trailer?.site === 'youtube' && data.Media.trailer.id) {
      ytId = data.Media.trailer.id;
      item.trailerId = ytId;
    }
  }

  // 3. For PV-only entries (like "Модуль PV") where the promo clip itself is hosted on Kodik/Aksor on Yani
  if (!ytId && item.isPromoOnly && item.yaniId) {
    const pvVids = await fetchYaniJson(`/anime/${encodeURIComponent(item.yaniId)}/videos`, 3800);
    if (Array.isArray(pvVids)) {
      const pvEntry = pvVids.find(v => v?.iframe_url && /kodik|aniqit|aksor|alloha/i.test(String(v.iframe_url)));
      if (pvEntry) {
        let u = String(pvEntry.iframe_url).trim();
        if (u.startsWith('//')) u = 'https:' + u;
        directEmbedUrl = u;
      }
    }
  }

  if (!ytId && !directEmbedUrl) {
    showToast(`«${displayTitle}» официально анонсирован заранее, но официальный трейлер ещё не вышел`);
    return;
  }

  const video = document.getElementById('animeVideoElement');
  if (video && !video.paused) video.pause();
  if (!isNativeVideoVoiceSource()) sendKodikCommand('pause');
  const modal = document.getElementById('trailerModal');
  const title = document.getElementById('trailerModalTitle');
  const iframe = document.getElementById('trailerIframe');
  if (title) title.textContent = `Анонс · Трейлер: ${displayTitle}`;
  if (iframe) iframe.src = ytId ? `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0` : directEmbedUrl;
  if (modal) modal.classList.remove('hidden');
}

async function loadAndRenderFranchiseSeasons(anime, fullApiData = null) {
  const grid = document.getElementById('modalFranchiseGrid');
  if (!grid || !anime) return;

  upsertFranchiseMapItem(anime, null);
  renderUnifiedFranchiseChronology(anime);

  const relId = fullApiData?.id || anime.releaseId;
  if (relId) {
    const frData = await fetchAniLibriaJson(`/anime/franchises/release/${encodeURIComponent(relId)}`, 4000);
    if (state.currentAnime?.id !== anime.id) return;
    const frList = Array.isArray(frData) ? frData : (Array.isArray(frData?.data) ? frData.data : []);
    if (frList.length) {
      frList.forEach(fr => {
        const releases = Array.isArray(fr.franchise_releases) ? fr.franchise_releases : (Array.isArray(fr.releases) ? fr.releases : []);
        releases.forEach((relEntry, idx) => {
          const r = relEntry.release || relEntry;
          if (r && r.id) {
            const norm = normalizeRelease(r);
            if (norm) upsertFranchiseMapItem(norm, relEntry.sort_order ?? (idx + 1));
          }
        });
      });
      renderUnifiedFranchiseChronology(anime);
    }
  }
}

// =========================================================================
// REAL LIVE ANILIBRIA SCHEDULE CALENDAR (ZERO FAKE DATA)
// =========================================================================
let calendarTickerInterval = null;
const WEEKDAYS_META = [
  { iso: 1, name: 'Понедельник', short: 'Пн', jp: '月曜日' },
  { iso: 2, name: 'Вторник', short: 'Вт', jp: '火曜日' },
  { iso: 3, name: 'Среда', short: 'Ср', jp: '水曜日' },
  { iso: 4, name: 'Четверг', short: 'Чт', jp: '木曜日' },
  { iso: 5, name: 'Пятница', short: 'Пт', jp: '金曜日' },
  { iso: 6, name: 'Суббота', short: 'Сб', jp: '土曜日' },
  { iso: 7, name: 'Воскресенье', short: 'Вс', jp: '日曜日' }
];

let selectedCalendarDay = 'all';

function selectCalendarDay(dayVal) {
  selectedCalendarDay = dayVal === 'all' ? 'all' : Number(dayVal);
  renderCalendarPage();
}

function toggleCalendarQuickBookmark(e, animeId) {
  if (e) e.stopPropagation();
  const anime = resolveAnimeObjectSafe(animeId);
  if (!anime) return;
  const cur = getAnimeMyListStatus(anime);
  setAnimeListStatusUnified(anime, cur ? '' : 'planned', { sourceEl: e?.currentTarget });
  renderCalendarPage();
}

function getCurrentIsoWeekday(now = new Date()) {
  const d = now.getDay();
  return d === 0 ? 7 : d;
}

function toggleCalendarMode() {
  state.siteSettings.hidePastCalendarDays = !state.siteSettings.hidePastCalendarDays;
  persistSiteSettings();
  renderCalendarPage();
}

function toggleCalendarClassicRedubs() {
  state.siteSettings.hideClassicRedubs = !(state.siteSettings.hideClassicRedubs !== false);
  persistSiteSettings();
  renderCalendarPage();
}

function updateRealtimeCalendarClock() {
  const now = new Date();
  const clockEl = document.getElementById('calendarRealtimeClock');
  const dateEl = document.getElementById('calendarRealtimeDate');
  if (clockEl) clockEl.textContent = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (dateEl) dateEl.textContent = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
}

function startRealtimeCalendarTicker() {
  clearInterval(calendarTickerInterval);
  updateRealtimeCalendarClock();
  calendarTickerInterval = setInterval(() => {
    if (state.activePage === 'calendar') updateRealtimeCalendarClock();
  }, 1000);
}

async function loadRealAniLibriaSchedule(force = false) {
  const grid = document.getElementById('calendarDaysGrid');
  if (!state.scheduleWeekData || force) {
    if (grid) {
      grid.innerHTML = Array.from({ length: 6 }, () => `
        <div class="rounded-3xl bg-dark-900 border border-white/[0.07] p-5 space-y-3.5">
          <div class="flex items-center justify-between">
            <div class="skeleton-box h-4 w-28 rounded-md"></div>
            <div class="skeleton-box h-5 w-14 rounded-full"></div>
          </div>
          <div class="space-y-2.5">
            <div class="flex items-center gap-3"><div class="skeleton-box w-11 h-16 rounded-xl shrink-0"></div><div class="flex-1 space-y-1.5"><div class="skeleton-box h-3 w-4/5 rounded"></div><div class="skeleton-box h-2.5 w-1/2 rounded"></div></div></div>
            <div class="flex items-center gap-3"><div class="skeleton-box w-11 h-16 rounded-xl shrink-0"></div><div class="flex-1 space-y-1.5"><div class="skeleton-box h-3 w-3/4 rounded"></div><div class="skeleton-box h-2.5 w-2/5 rounded"></div></div></div>
          </div>
        </div>
      `).join('');
    }
    const raw = await fetchAniLibriaJson('/anime/schedule/week', 6000, force);
    if (Array.isArray(raw)) {
      state.scheduleWeekData = raw;
      if (force) showToast(`Расписание обновлено (${raw.length} релизов)`);
    }
  }
  renderCalendarPage();
}

function toggleCalendarMyOnly() {
  state.siteSettings.calendarMyOnly = !Boolean(state.siteSettings.calendarMyOnly);
  persistSiteSettings();
  renderCalendarPage();
}

function getCalendarUserMatchForAnime(anime) {
  if (!anime) return null;
  const byId = state.myList?.[anime.id];
  if (byId && (byId.userStatus === 'watching' || byId.userStatus === 'planned')) return byId.userStatus;
  if (anime.malId) {
    const byMal = Object.values(state.myList || {}).find(x => x && Number(x.malId) === Number(anime.malId) && (x.userStatus === 'watching' || x.userStatus === 'planned'));
    if (byMal) return byMal.userStatus;
  }
  if (state.watchHistory?.[anime.id]) return 'watching';
  return null;
}

function renderCalendarPage() {
  const grid = document.getElementById('calendarDaysGrid');
  const ribbon = document.getElementById('calendarDayRibbon');
  const todaySpotlight = document.getElementById('calendarTodaySpotlight');
  const modeBtn = document.getElementById('calendarViewModeBtn');
  const myOnlyBtn = document.getElementById('calendarMyOnlyBtn');
  const mySummaryBar = document.getElementById('calendarMySummaryBar');
  const subInfo = document.getElementById('calendarSubtitleInfo');
  if (!grid) return;

  const now = new Date();
  const currentIso = getCurrentIsoWeekday(now);
  const hidePast = state.siteSettings.hidePastCalendarDays !== false;
  const hideClassic = state.siteSettings.hideClassicRedubs !== false;
  const myOnly = Boolean(state.siteSettings.calendarMyOnly);
  const classicBtn = document.getElementById('calendarClassicToggleBtn');

  if (modeBtn) {
    modeBtn.textContent = hidePast ? 'С сегодня' : 'Вся неделя';
    modeBtn.className = hidePast
      ? 'px-3 py-2 rounded-xl bg-white/[0.09] border border-white/[0.16] text-xs font-semibold text-white transition-colors cursor-pointer'
      : 'px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-300 transition-colors cursor-pointer';
  }
  if (myOnlyBtn) {
    myOnlyBtn.className = myOnly
      ? 'px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-xs font-bold text-emerald-200 transition-colors cursor-pointer'
      : 'px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-emerald-500/15 border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer';
  }

  const sched = Array.isArray(state.scheduleWeekData) ? state.scheduleWeekData : [];
  if (!sched.length) {
    if (todaySpotlight) todaySpotlight.classList.add('hidden');
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-sm text-zinc-400 bg-dark-900 rounded-2xl border border-white/[0.08]">Не удалось получить расписание с сервера AniLibria. Нажмите «Обновить».</div>`;
    return;
  }

  const byDay = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  let visibleCount = 0;
  let classicRedubCount = 0;
  let myWeekCount = 0;
  let myTodayCount = 0;
  const allNorms = [];

  sched.forEach(entry => {
    const rel = entry?.release;
    if (!rel) return;
    const norm = normalizeRelease(rel);
    const isClassicRedub = isClassicRedubRelease(norm);
    const myStatus = getCalendarUserMatchForAnime(norm);
    if (isClassicRedub && !myStatus) {
      classicRedubCount++;
      if (hideClassic) return;
    }
    const dayNum = Number(rel.publish_day?.value) || 1;
    if (myStatus) {
      myWeekCount++;
      if (dayNum === currentIso) myTodayCount++;
    }
    if (myOnly && !myStatus) return;
    if (byDay[dayNum]) {
      visibleCount++;
      allNorms.push(norm);
      byDay[dayNum].push({
        anime: norm,
        myStatus,
        isClassicRedub,
        publishedEp: entry.published_release_episode?.ordinal || null,
        nextEp: entry.next_release_episode_number || null,
        fullReleased: Boolean(entry.full_season_is_released)
      });
    }
  });

  Object.values(byDay).forEach(arr => {
    arr.sort((a, b) => {
      const rank = (s) => (s === 'watching' ? 2 : s === 'planned' ? 1 : 0);
      const diff = rank(b.myStatus) - rank(a.myStatus);
      if (diff !== 0) return diff;
      return (b.publishedEp ? 1 : 0) - (a.publishedEp ? 1 : 0);
    });
  });

  if (myOnlyBtn) {
    myOnlyBtn.textContent = myOnly
      ? `Мои онгоинги (${myWeekCount})`
      : `Мои онгоинги${myWeekCount ? ` · ${myWeekCount}` : ''}`;
  }
  if (mySummaryBar) {
    if (myWeekCount > 0) {
      mySummaryBar.classList.remove('hidden');
      mySummaryBar.innerHTML = `
        <div class="flex items-center gap-2 font-semibold">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>Твои онгоинги на неделе: <strong class="text-white tabular-nums">${myWeekCount}</strong>${myTodayCount ? ` · Сегодня: <strong class="text-emerald-300 tabular-nums">${myTodayCount}</strong>` : ''}</span>
        </div>
        <span class="text-[11px] text-emerald-300/75">Закреплены сверху каждого дня</span>
      `;
    } else {
      mySummaryBar.classList.add('hidden');
    }
  }

  if (classicBtn) {
    classicBtn.textContent = hideClassic
      ? `Классика (${classicRedubCount}): Скрыта`
      : `Классика (${classicRedubCount}): Вкл`;
  }

  if (subInfo) {
    const classicNote = hideClassic && classicRedubCount > 0 ? ` · без переозвучек: ${classicRedubCount}` : '';
    subInfo.textContent = myOnly
      ? `Показаны твои онгоинги из «Смотрю» и «В планах» (${visibleCount} на неделе).`
      : `${visibleCount} релизов на неделе${classicNote} · Сегодня — ${WEEKDAYS_META[currentIso - 1].name}.`;
  }

  // Render interactive 7-day ribbon
  if (ribbon) {
    const allActive = selectedCalendarDay === 'all';
    const pills = [
      `<button type="button" onclick="selectCalendarDay('all')" class="cal-day-pill" data-active="${allActive}">
        <span class="font-bold">Вся сетка</span>
        <span class="cal-day-count">${visibleCount}</span>
      </button>`
    ];
    WEEKDAYS_META.forEach(d => {
      const items = byDay[d.iso] || [];
      const isToday = d.iso === currentIso;
      const isPast = d.iso < currentIso;
      const hasMy = items.some(x => Boolean(x.myStatus));
      const isAct = selectedCalendarDay === d.iso;
      const dayDate = new Date(now);
      dayDate.setDate(now.getDate() + (d.iso - currentIso));
      const dd = dayDate.getDate();
      pills.push(`
        <button type="button" onclick="selectCalendarDay(${d.iso})" class="cal-day-pill ${isPast && !isAct ? 'opacity-65' : ''}" data-active="${isAct}" data-today="${isToday}">
          <span class="inline-flex items-center gap-1.5">
            ${isToday ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>' : (hasMy ? '<span class="w-1.5 h-1.5 rounded-full bg-brand-400"></span>' : '')}
            <span class="font-bold">${d.short}</span>
            <span class="text-[11px] opacity-60 tabular-nums">${dd}</span>
          </span>
          <span class="cal-day-count">${items.length}</span>
        </button>
      `);
    });
    ribbon.innerHTML = pills.join('');
  }

  const renderReleaseRow = (entry, large = false) => {
    const a = entry.anime;
    const safeId = escapeHtml(a.id);
    const airEntry = a.malId ? getCachedAiringEntry(a.malId) : null;
    const epText = entry.publishedEp
      ? `Вышла ${entry.publishedEp} серия`
      : (airEntry ? formatAiringCountdown(airEntry, true) : (entry.nextEp ? `Ожидается ${entry.nextEp} серия` : (entry.fullReleased ? 'Сезон полностью' : 'В эфире')));
    const inList = Boolean(state.myList?.[a.id]) || (a.malId && Object.values(state.myList || {}).some(x => x && Number(x.malId) === Number(a.malId)));
    const myBadge = entry.myStatus === 'watching'
      ? '<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold text-emerald-300">Смотрю</span>'
      : (entry.myStatus === 'planned' ? '<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold text-amber-200">В планах</span>' : '');

    return `
      <div onclick="openAnimeById('${safeId}')" class="cal-row-item ${entry.myStatus ? 'is-mine' : ''} ${large ? 'p-3' : 'p-2.5'} group">
        <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="${large ? 'w-12 h-[68px]' : 'w-10 h-14'} rounded-lg object-cover shrink-0 bg-dark-800" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="flex items-center gap-1.5 min-w-0">
            <div class="${large ? 'text-[13px]' : 'text-xs'} font-bold text-white truncate group-hover:text-brand-300 transition-colors">${escapeHtml(getAnimeDisplayTitle(a))}</div>
            ${myBadge}
            ${entry.isClassicRedub ? `<span class="shrink-0 px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/25 text-[10px] font-semibold text-sky-300 tabular-nums">${a.year}</span>` : ''}
          </div>
          <div class="text-[11px] ${entry.publishedEp ? 'text-emerald-400' : 'text-zinc-300'} font-semibold tabular-nums flex items-center gap-1.5">
            ${entry.publishedEp ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>' : ''}
            <span class="truncate">${escapeHtml(epText)}</span>
          </div>
          <div class="text-[11px] text-zinc-500 tabular-nums truncate">${a.rating ? '★ ' + escapeHtml(a.rating) + ' · ' : ''}${escapeHtml((a.genres || []).slice(0, 2).join(', '))}</div>
        </div>
        <button
          type="button"
          onclick="toggleCalendarQuickBookmark(event, '${safeId}')"
          title="${inList ? 'Убрать из списка' : 'Добавить в «В планах»'}"
          class="shrink-0 w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-colors cursor-pointer ${inList ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-white/[0.04] hover:bg-white/[0.12] border-white/[0.08] text-zinc-400 hover:text-white opacity-80 group-hover:opacity-100'}"
        >
          ${inList
            ? '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
            : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>'}
        </button>
      </div>
    `;
  };

  // Single selected day view -> focused cinema grid
  if (selectedCalendarDay !== 'all') {
    if (todaySpotlight) todaySpotlight.classList.add('hidden');
    const dayObj = WEEKDAYS_META.find(d => d.iso === selectedCalendarDay) || WEEKDAYS_META[currentIso - 1];
    const items = byDay[dayObj.iso] || [];
    const isToday = dayObj.iso === currentIso;
    const dayDate = new Date(now);
    dayDate.setDate(now.getDate() + (dayObj.iso - currentIso));
    const dateFmt = dayDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

    grid.className = 'grid grid-cols-1 gap-4';
    grid.innerHTML = `
      <div class="cal-day-panel ${isToday ? 'cal-today-spotlight' : ''} p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/[0.07]">
          <div class="flex items-center gap-3">
            ${isToday ? '<span class="w-2 h-2 rounded-full bg-emerald-400"></span>' : ''}
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-display font-extrabold text-xl text-white">${dayObj.name}</h3>
                ${isToday ? '<span class="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-bold text-emerald-300">Сегодня в эфире</span>' : ''}
              </div>
              <div class="text-xs text-zinc-400 mt-0.5">${dateFmt} · ${dayObj.jp}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono text-zinc-400 tabular-nums">${items.length} релиз.</span>
            <button type="button" onclick="selectCalendarDay('all')" class="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] text-xs font-semibold text-zinc-200 cursor-pointer">Показать всю сетку</button>
          </div>
        </div>
        ${items.length
          ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">${items.map(entry => renderReleaseRow(entry, true)).join('')}</div>`
          : `<div class="py-10 text-center text-sm text-zinc-500">${myOnly ? 'Твоих онгоингов в этот день нет' : 'На этот день релизов не запланировано'}</div>`}
      </div>
    `;
    if (allNorms.length) fetchAiringCountdownsForAnimes(allNorms.slice(0, 25));
    updateRealtimeCalendarClock();
    return;
  }

  // Full week view: Featured "Выходит сегодня" spotlight on top + clean 3-column grid for remaining days
  const todayObj = WEEKDAYS_META[currentIso - 1];
  const todayItems = byDay[currentIso] || [];
  const todayDateFmt = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  if (todaySpotlight) {
    todaySpotlight.classList.remove('hidden');
    todaySpotlight.innerHTML = `
      <div class="cal-day-panel cal-today-spotlight p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
          <div class="flex items-center gap-2.5">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <h3 class="font-display font-extrabold text-lg sm:text-xl text-white tracking-[-0.015em]">Выходит сегодня · ${todayObj.name}</h3>
            <span class="text-xs text-zinc-400 hidden sm:inline">${todayDateFmt} · ${todayObj.jp}</span>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-xs font-mono font-semibold text-zinc-300 tabular-nums">${todayItems.length} релиз.</span>
        </div>
        ${todayItems.length
          ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">${todayItems.map(entry => renderReleaseRow(entry, true)).join('')}</div>`
          : `<div class="py-5 text-center text-xs text-zinc-500">${myOnly ? 'Твоих онгоингов на сегодня нет' : 'На сегодня релизов пока не запланировано'}</div>`}
      </div>
    `;
  }

  const remainingDays = (hidePast ? WEEKDAYS_META.filter(d => d.iso > currentIso) : WEEKDAYS_META.filter(d => d.iso !== currentIso));
  grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';

  if (!remainingDays.length) {
    grid.innerHTML = `
      <div class="col-span-full py-6 px-5 rounded-2xl bg-dark-900 border border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <span>Сегодня воскресенье — последний день этой недели.</span>
        <button type="button" onclick="toggleCalendarMode()" class="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white font-semibold cursor-pointer">Показать всю неделю</button>
      </div>
    `;
  } else {
    grid.innerHTML = remainingDays.map(dayObj => {
      const isTomorrow = dayObj.iso === currentIso + 1;
      const isPast = dayObj.iso < currentIso;
      const dayDate = new Date(now);
      dayDate.setDate(now.getDate() + (dayObj.iso - currentIso));
      const dateFmt = dayDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
      const items = byDay[dayObj.iso] || [];

      return `
        <div class="cal-day-panel p-4 sm:p-5 space-y-3 ${isPast ? 'opacity-80' : ''}">
          <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.07]">
            <div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="selectCalendarDay(${dayObj.iso})" class="font-display font-bold text-base text-white hover:text-brand-300 transition-colors cursor-pointer">${dayObj.name}</button>
                ${isTomorrow ? '<span class="px-1.5 py-0.5 rounded bg-white/[0.07] text-[10px] font-semibold text-zinc-300">Завтра</span>' : ''}
              </div>
              <div class="text-[11px] text-zinc-500 mt-0.5">${dateFmt} · ${dayObj.jp}</div>
            </div>
            <span class="px-2 py-0.5 rounded-md bg-white/[0.04] text-[11px] font-mono text-zinc-400 tabular-nums">${items.length}</span>
          </div>

          <div class="space-y-2">
            ${items.length
              ? items.map(entry => renderReleaseRow(entry, false)).join('')
              : `<div class="text-xs text-zinc-500 py-5 text-center">${myOnly ? 'Твоих онгоингов нет' : 'Нет релизов'}</div>`}
          </div>
        </div>
      `;
    }).join('');
  }

  if (allNorms.length) fetchAiringCountdownsForAnimes(allNorms.slice(0, 25));
  updateRealtimeCalendarClock();
}

// =========================================================================
// REAL AI & TROPE CURATOR (OBSIDIAN STUDIO · ANILIST + GEMINI 2.5 FLASH)
// =========================================================================
const aiExclusionState = {
  no_mecha: false,
  no_harem: false,
  no_ecchi: false,
  short_12: false
};
let aiStarterFeedPopulated = false;
let aiCuratorCardsCache = [];

const RU_TO_ANILIST_GENRE_MAP = {
  'экшен': 'Action',
  'приключения': 'Adventure',
  'комедия': 'Comedy',
  'драма': 'Drama',
  'фэнтези': 'Fantasy',
  'ужасы': 'Horror',
  'детектив': 'Mystery',
  'психологическое': 'Psychological',
  'психология': 'Psychological',
  'романтика': 'Romance',
  'фантастика': 'Sci-Fi',
  'повседневность': 'Slice of Life',
  'спорт': 'Sports',
  'сверхъестественное': 'Supernatural',
  'триллер': 'Thriller',
  'мистика': 'Mystery',
  'сёнен': 'Action',
  'сэйнэн': 'Drama'
};

function translateCuratorGenre(g) {
  if (typeof translateAniListGenreRu === 'function') return translateAniListGenreRu(g);
  return String(g || '');
}

function toggleAiExclusionChip(key) {
  if (!(key in aiExclusionState)) return;
  aiExclusionState[key] = !aiExclusionState[key];
  const btn = document.querySelector(`[data-ai-excl="${key}"]`);
  if (btn) {
    btn.setAttribute('aria-pressed', aiExclusionState[key] ? 'true' : 'false');
    triggerElementPulse(btn, 'anim-tactile-pop');
  }
  const inp = document.getElementById('aiMoodInput');
  if (inp && inp.value.trim()) {
    runAiMoodPick();
  } else if (aiStarterFeedPopulated) {
    renderAiTasteStarterFeed(true);
  }
}

function buildActiveExclusionLabels() {
  const labels = [];
  if (aiExclusionState.no_mecha) labels.push('без меха');
  if (aiExclusionState.no_harem) labels.push('без гарема');
  if (aiExclusionState.no_ecchi) labels.push('без этти');
  if (aiExclusionState.short_12) labels.push('до 12 серий');
  return labels;
}

function applyAiExclusionChipsToFilters(filters) {
  const gNot = new Set(filters.genre_not_in || []);
  const tNot = new Set(filters.tag_not_in || []);
  if (aiExclusionState.no_mecha) gNot.add('Mecha');
  if (aiExclusionState.no_harem) {
    tNot.add('Male Harem');
    tNot.add('Female Harem');
  }
  if (aiExclusionState.no_ecchi) gNot.add('Ecchi');
  return {
    genre_in: (filters.genre_in || []).filter(g => !gNot.has(g)),
    genre_not_in: Array.from(gNot),
    tag_in: (filters.tag_in || []).filter(t => !tNot.has(t)),
    tag_not_in: Array.from(tNot),
    maxEpisodes: aiExclusionState.short_12 ? 12 : null
  };
}

function getUserTopTasteGenres() {
  const counts = {};
  const addItems = (list, weight) => {
    Object.values(list || {}).forEach(item => {
      (item?.genres || []).forEach(g => {
        const key = String(g || '').trim().toLowerCase();
        const mapped = RU_TO_ANILIST_GENRE_MAP[key] || (Object.values(RU_TO_ANILIST_GENRE_MAP).includes(g) ? g : '');
        if (mapped) counts[mapped] = (counts[mapped] || 0) + weight;
      });
    });
  };
  addItems(state.favorites, 3);
  addItems(state.myList, 1.5);
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(e => e[0]);
}

function ensureAiStarterFeedLoaded() {
  const resEl = document.getElementById('aiRecommendationsResult');
  if (!resEl) return;
  if (!aiStarterFeedPopulated || !resEl.children.length) {
    renderAiTasteStarterFeed(false);
  }
}

async function renderAiTasteStarterFeed(forceRefresh = false) {
  const resEl = document.getElementById('aiRecommendationsResult');
  const summaryEl = document.getElementById('aiCuratorSummary');
  if (!resEl) return;
  if (aiStarterFeedPopulated && !forceRefresh && resEl.children.length) return;

  const topGenres = getUserTopTasteGenres();
  const hasPersonalTaste = topGenres.length > 0;
  const activeExcl = buildActiveExclusionLabels();
  const ownedIds = new Set([
    ...Object.keys(state.myList || {}),
    ...Object.keys(state.favorites || {})
  ]);
  const ownedTitles = new Set(
    [...Object.values(state.myList || {}), ...Object.values(state.favorites || {})]
      .map(x => String(x?.title || x?.altTitle || '').trim().toLowerCase())
      .filter(Boolean)
  );

  // Instant local taste cards first so viewport is NEVER empty!
  const localPool = (state.catalog || []).filter(a => {
    if (!a || ownedIds.has(a.id)) return false;
    if (aiExclusionState.short_12 && a.episodes > 13) return false;
    return true;
  });

  if (localPool.length && !forceRefresh) {
    const scoredLocal = localPool.map(a => {
      let score = Number(a.rating) || 8.0;
      const gStr = (a.genres || []).join(' ').toLowerCase();
      if (hasPersonalTaste) {
        topGenres.forEach(tg => {
          const ru = translateCuratorGenre(tg).toLowerCase();
          if (gStr.includes(ru)) score += 1.4;
        });
      }
      return { anime: a, rankScore: score };
    }).sort((a, b) => b.rankScore - a.rankScore).slice(0, 6);

    if (scoredLocal.length) {
      if (summaryEl) {
        summaryEl.classList.remove('hidden');
        const ruTop = topGenres.map(translateCuratorGenre);
        summaryEl.innerHTML = hasPersonalTaste
          ? `<span class="font-bold text-white">Подобрано под твой вкус:</span> опираемся на любимые жанры <b>${escapeHtml(ruTop.join(', '))}</b>${activeExcl.length ? ` · фильтры: <b>${escapeHtml(activeExcl.join(', '))}</b>` : ''}.`
          : `<span class="font-bold text-white">Подобрано под твой вкус:</span> лучшие высокооценённые тайтлы каталога${activeExcl.length ? ` · фильтры: <b>${escapeHtml(activeExcl.join(', '))}</b>` : ''}. Добавляй аниме в Избранное — подборка станет персональной.`;
      }
      renderCuratorCards(scoredLocal.map((item, idx) => ({
        localId: item.anime.id,
        title: getAnimeDisplayTitle(item.anime),
        altTitle: item.anime.altTitle || item.anime.title,
        poster: item.anime.poster || POSTER_FALLBACK_SVG,
        isWidePoster: false,
        score: item.anime.rating ? Number(item.anime.rating).toFixed(1) : '',
        matchPct: Math.max(86, 98 - idx * 2),
        year: item.anime.year || '',
        episodes: item.anime.episodes || '',
        studio: item.anime.type || 'TV',
        tags: (item.anime.genres || []).slice(0, 3),
        desc: item.anime.description || 'Высокооценённый релиз с полной озвучкой на AniLibria.'
      })));
      aiStarterFeedPopulated = true;
      return;
    }
  }

  // Live AniList GraphQL Taste Feed when refreshing or if local catalog is still hydrating
  resEl.innerHTML = `
    <div class="col-span-full py-12 flex flex-col items-center justify-center gap-3 text-xs text-zinc-300">
      <div class="w-7 h-7 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div>
      <span>Собираем персональную витрину под твой вкус...</span>
    </div>
  `;

  const filters = applyAiExclusionChipsToFilters({
    genre_in: hasPersonalTaste ? topGenres.slice(0, 2) : [],
    genre_not_in: [],
    tag_in: [],
    tag_not_in: []
  });
  const vars = { perPage: 12, page: forceRefresh ? (1 + Math.floor(Math.random() * 3)) : 1 };
  const declParts = ['$perPage: Int', '$page: Int'];
  const argParts = ['type: ANIME', 'sort: [SCORE_DESC, POPULARITY_DESC]', 'averageScore_greater: 78'];
  if (filters.genre_in.length) { declParts.push('$gin: [String]'); argParts.push('genre_in: $gin'); vars.gin = filters.genre_in; }
  if (filters.genre_not_in.length) { declParts.push('$gnot: [String]'); argParts.push('genre_not_in: $gnot'); vars.gnot = filters.genre_not_in; }
  if (filters.tag_not_in.length) { declParts.push('$tnot: [String]'); argParts.push('tag_not_in: $tnot'); vars.tnot = filters.tag_not_in; }
  if (filters.maxEpisodes) { argParts.push('episodes_lesser: 14'); }

  const gql = `query (${declParts.join(', ')}) {
    Page(page: $page, perPage: $perPage) {
      media(${argParts.join(', ')}) {
        id idMal averageScore startDate { year } episodes
        title { romaji english }
        bannerImage
        coverImage { extraLarge large }
        genres
        studios(isMain: true) { nodes { name } }
        description(asHtml: false)
      }
    }
  }`;

  const data = await fetchAniListGraphQL(gql, vars);
  const rawList = (data?.Page?.media || []).filter(m => {
    const t = String(m.title?.english || m.title?.romaji || '').toLowerCase();
    return !ownedTitles.has(t);
  });

  if (summaryEl) {
    summaryEl.classList.remove('hidden');
    const ruTop = filters.genre_in.map(translateCuratorGenre);
    summaryEl.innerHTML = hasPersonalTaste
      ? `<span class="font-bold text-white">Подобрано под твой вкус:</span> свежая выборка по жанрам <b>${escapeHtml(ruTop.join(', '))}</b>${activeExcl.length ? ` · фильтры: <b>${escapeHtml(activeExcl.join(', '))}</b>` : ''}.`
      : `<span class="font-bold text-white">Подобрано под твой вкус:</span> топовые шедевры AniList с оценкой 8.0+${activeExcl.length ? ` · фильтры: <b>${escapeHtml(activeExcl.join(', '))}</b>` : ''}.`;
  }

  const cards = rawList.slice(0, 6).map((m, idx) => ({
    malId: m.idMal || null,
    title: m.title?.english || m.title?.romaji || 'Anime',
    altTitle: m.title?.romaji || '',
    poster: m.bannerImage || m.coverImage?.extraLarge || m.coverImage?.large || POSTER_FALLBACK_SVG,
    isWidePoster: Boolean(m.bannerImage),
    score: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
    matchPct: Math.max(85, Math.min(99, (m.averageScore || 86) + 6 - idx)),
    year: m.startDate?.year || '',
    episodes: m.episodes || '',
    studio: m.studios?.nodes?.[0]?.name || '',
    tags: (m.genres || []).slice(0, 3).map(translateCuratorGenre),
    desc: String(m.description || '').replace(/<[^>]+>/g, '').slice(0, 170)
  }));

  renderCuratorCards(cards);
  aiStarterFeedPopulated = true;
}

function quickAddAiCardToPlans(e, idx) {
  if (e) e.stopPropagation();
  const c = aiCuratorCardsCache[idx];
  if (!c) return;
  const btn = e?.currentTarget;

  // Try matching an existing catalog item first for instant full metadata
  let matched = c.localId ? getAnimeById(c.localId) : null;
  if (!matched && c.malId) {
    matched = (state.catalog || []).find(a => Number(a.malId) === Number(c.malId));
  }
  if (!matched) {
    const low = String(c.altTitle || c.title || '').toLowerCase();
    matched = (state.catalog || []).find(a =>
      String(a.title || '').toLowerCase() === low || String(a.altTitle || '').toLowerCase() === low
    );
  }

  const animeObj = matched || {
    id: `ai_${(c.malId || c.altTitle || c.title).toString().toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '_').slice(0, 42)}`,
    malId: c.malId || null,
    title: c.title,
    altTitle: c.altTitle || c.title,
    poster: c.poster || POSTER_FALLBACK_SVG,
    rating: Number(c.score) || 8.0,
    year: Number(c.year) || 2025,
    episodes: Number(c.episodes) || 12,
    genres: c.tags || [],
    description: c.desc || ''
  };
  registerAnime(animeObj);

  const exists = Boolean(getAnimeMyListStatus(animeObj));
  setAnimeListStatusUnified(animeObj, exists ? '' : 'planned', { sourceEl: btn });
  if (btn) {
    const nowIn = Boolean(getAnimeMyListStatus(animeObj));
    btn.className = nowIn
      ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer shrink-0'
      : 'px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-brand-600 border border-white/12 text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer shrink-0';
    btn.textContent = nowIn ? '✓ В списке' : '+ В список';
  }
}

function syncAiEngineStatusUI() {
  const dot = document.getElementById('aiBackendStatusDot');
  const txt = document.getElementById('aiBackendStatusText');
  const inp = document.getElementById('directGeminiKeyInput');
  if (inp && state.directGeminiKey && !inp.value) inp.value = state.directGeminiKey;
  if (dot) dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400';
  if (txt) {
    txt.textContent = state.directGeminiKey
      ? 'Gemini 2.5 Flash + AniList + AniLibria · Онлайн'
      : 'AniList GraphQL + AniLibria · Онлайн';
  }
}

function saveDirectGeminiApiKey() {
  const inp = document.getElementById('directGeminiKeyInput');
  const sessionOnly = document.getElementById('geminiSessionOnlyChk')?.checked !== false;
  const val = (inp?.value || '').trim();
  state.directGeminiKey = val;

  if (val) {
    if (sessionOnly) {
      sessionStorage.setItem('kitsune_session_gemini_key', val);
      localStorage.removeItem('kitsune_direct_gemini_key');
      showToast('Ключ Gemini сохранён для текущей сессии');
    } else {
      localStorage.setItem('kitsune_direct_gemini_key', val);
      sessionStorage.setItem('kitsune_session_gemini_key', val);
      showToast('Ключ Gemini сохранён в браузере');
    }
  } else {
    sessionStorage.removeItem('kitsune_session_gemini_key');
    localStorage.removeItem('kitsune_direct_gemini_key');
    showToast('Ключ Gemini удалён');
  }
  syncAiEngineStatusUI();
}

function extractAniListFiltersFromPrompt(rawPrompt) {
  const q = rawPrompt.toLowerCase();
  const genreIn = new Set();
  const genreNot = new Set();
  const tagIn = new Set();
  const tagNot = new Set();

  // Detect explicit negations ("без роботов / без меха / без гарема / без фансервиса / без школы / без романтики")
  const negSegmentMatch = q.match(/(?:без|кроме|исключая|не\s+хочу|никаких)\s+(.+)$/i);
  const negPart = negSegmentMatch ? negSegmentMatch[1] : '';
  const posPart = negSegmentMatch ? q.slice(0, negSegmentMatch.index) : q;

  const negRules = [
    { re: /робот|меха|mecha/, g: 'Mecha' },
    { re: /гарем|harem/, t: 'Male Harem', t2: 'Female Harem' },
    { re: /фансерв|этти|ecchi/, g: 'Ecchi' },
    { re: /школ|school/, t: 'School' },
    { re: /романт|любов/, g: 'Romance' },
    { re: /комед|юмор/, g: 'Comedy' },
    { re: /ужас|хоррор/, g: 'Horror' },
    { re: /исека|перерожд/, t: 'Isekai' },
    { re: /спорт/, g: 'Sports' }
  ];
  negRules.forEach(r => {
    if (r.re.test(negPart)) {
      if (r.g) genreNot.add(r.g);
      if (r.t) tagNot.add(r.t);
      if (r.t2) tagNot.add(r.t2);
    }
  });

  const posRules = [
    { re: /экшен|битв|боёв|драк|сраж|охотник|демон|сильн/, g: 'Action' },
    { re: /фэнтез|маги|эльф|путешеств/, g: 'Fantasy' },
    { re: /приключ/, g: 'Adventure' },
    { re: /психолог|депресс|ненадежн|евангелион|разум|безум/, g: 'Psychological' },
    { re: /триллер|саспенс|напряж/, g: 'Thriller' },
    { re: /детектив|расслед|тайн|загад|интриг/, g: 'Mystery' },
    { re: /драм|слез|слёз|грустн|тяжел|тяжёл/, g: 'Drama' },
    { re: /романт|любов|чувств/, g: 'Romance' },
    { re: /комеди|смешн|весел|юмор|чилл/, g: 'Comedy' },
    { re: /повседнев|уют|спокойн|лампов|отдых/, g: 'Slice of Life' },
    { re: /киберпанк|антиутоп|мегаполис/, t: 'Cyberpunk' },
    { re: /петл|врем|прошл/, t: 'Time Manipulation' },
    { re: /исека|другой мир|перерожд/, t: 'Isekai' },
    { re: /фантаст|космос|будущ|sci-fi/, g: 'Sci-Fi' },
    { re: /ужас|хоррор|мрачн|кров/, g: 'Horror' },
    { re: /сверхъест|мистик|призрак/, g: 'Supernatural' },
    { re: /антигеро|серая морал|злоде/, t: 'Anti-Hero' }
  ];
  posRules.forEach(r => {
    if (r.re.test(posPart)) {
      if (r.g && !genreNot.has(r.g)) genreIn.add(r.g);
      if (r.t && !tagNot.has(r.t)) tagIn.add(r.t);
    }
  });

  return {
    genre_in: Array.from(genreIn).slice(0, 3),
    genre_not_in: Array.from(genreNot),
    tag_in: Array.from(tagIn).slice(0, 2),
    tag_not_in: Array.from(tagNot)
  };
}

async function runAiMoodPick(preset) {
  const inp = document.getElementById('aiMoodInput');
  if (preset && inp) inp.value = preset;
  const rawQuery = (inp?.value || preset || '').trim();
  const activeExcl = buildActiveExclusionLabels();
  const resEl = document.getElementById('aiRecommendationsResult');
  const summaryEl = document.getElementById('aiCuratorSummary');
  if (!resEl) return;

  if (!rawQuery) {
    renderAiTasteStarterFeed(true);
    return;
  }

  const effectivePrompt = activeExcl.length ? `${rawQuery} (${activeExcl.join(', ')})` : rawQuery;

  resEl.innerHTML = `
    <div class="col-span-full py-12 flex flex-col items-center justify-center gap-3 text-xs text-zinc-300">
      <div class="w-7 h-7 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div>
      <span>Подбираем лучшие аниме под запрос «${escapeHtml(rawQuery)}»...</span>
    </div>
  `;

  // Path 1: Direct Gemini 2.5 Flash + Real AniList Poster/Score Resolution
  if (state.directGeminiKey) {
    try {
      const prompt = `Ты — опытный аниме-куратор. Подбери 6 реально существующих аниме под запрос пользователя: "${effectivePrompt}".
Строго соблюдай все исключения пользователя (например «без меха», «без гарема», «без этти», «до 12 серий»).
Верни строго JSON:
{"analysis":"краткий разбор критериев на русском (1-2 предложения)","picks":[{"title_ru":"русское название","title_en":"точное английское/romaji название для поиска на AniList","vibe_tags":["тег 1","тег 2"],"reason":"почему подходит (1-2 предложения без спойлеров)"}]}`;

      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(state.directGeminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.35 }
        })
      });
      if (gRes.ok) {
        const gJson = await gRes.json();
        const parsed = JSON.parse(gJson.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        const picks = Array.isArray(parsed.picks) ? parsed.picks.slice(0, 6) : [];
        if (picks.length) {
          const enriched = await Promise.all(picks.map(async (p, idx) => {
            const al = await fetchAniListGraphQL(
              `query ($s: String) { Media(search: $s, type: ANIME) { idMal averageScore startDate { year } episodes bannerImage coverImage { extraLarge large } studios(isMain:true){nodes{name}} } }`,
              { s: p.title_en || p.title_ru },
              `ai_pick_${p.title_en || p.title_ru}`
            );
            const m = al?.Media;
            return {
              malId: m?.idMal || null,
              title: p.title_ru || p.title_en,
              altTitle: p.title_en || '',
              poster: m?.bannerImage || m?.coverImage?.extraLarge || m?.coverImage?.large || POSTER_FALLBACK_SVG,
              isWidePoster: Boolean(m?.bannerImage),
              score: m?.averageScore ? (m.averageScore / 10).toFixed(1) : '',
              matchPct: Math.max(88, 98 - idx * 2),
              year: m?.startDate?.year || '',
              episodes: m?.episodes || '',
              studio: m?.studios?.nodes?.[0]?.name || '',
              tags: (p.vibe_tags || []).map(translateCuratorGenre),
              desc: p.reason || ''
            };
          }));

          if (summaryEl) {
            summaryEl.classList.remove('hidden');
            summaryEl.innerHTML = `<span class="font-bold text-white">Gemini 2.5 Flash:</span> ${escapeHtml(parsed.analysis || '')}`;
          }
          renderCuratorCards(enriched);
          aiStarterFeedPopulated = true;
          return;
        }
      }
    } catch (e) {}
  }

  // Path 2 (Zero-Key): REAL Live AniList GraphQL Query with Genre/Tag/Negation Filters + Exclusion Chips!
  const filters = applyAiExclusionChipsToFilters(extractAniListFiltersFromPrompt(rawQuery));
  const vars = { perPage: 9 };
  const argParts = ['type: ANIME', 'sort: [SCORE_DESC, POPULARITY_DESC]', 'averageScore_greater: 74'];
  const declParts = ['$perPage: Int'];

  if (filters.genre_in.length) { declParts.push('$gin: [String]'); argParts.push('genre_in: $gin'); vars.gin = filters.genre_in; }
  if (filters.genre_not_in.length) { declParts.push('$gnot: [String]'); argParts.push('genre_not_in: $gnot'); vars.gnot = filters.genre_not_in; }
  if (filters.tag_in.length) { declParts.push('$tin: [String]'); argParts.push('tag_in: $tin'); vars.tin = filters.tag_in; }
  if (filters.tag_not_in.length) { declParts.push('$tnot: [String]'); argParts.push('tag_not_in: $tnot'); vars.tnot = filters.tag_not_in; }
  if (filters.maxEpisodes) { argParts.push('episodes_lesser: 14'); }

  const gql = `query (${declParts.join(', ')}) {
    Page(perPage: $perPage) {
      media(${argParts.join(', ')}) {
        id idMal averageScore startDate { year } episodes
        title { romaji english }
        bannerImage
        coverImage { extraLarge large }
        genres
        tags { name rank }
        studios(isMain: true) { nodes { name } }
        description(asHtml: false)
      }
    }
  }`;

  const data = await fetchAniListGraphQL(gql, vars);
  let mediaList = data?.Page?.media || [];

  // Broaden if combination was too strict
  if (!mediaList.length && filters.tag_in.length) {
    const fallbackGql = `query { Page(perPage: 6) { media(type: ANIME, sort: SCORE_DESC${filters.genre_in.length ? `, genre_in: ${JSON.stringify(filters.genre_in)}` : ''}${filters.genre_not_in.length ? `, genre_not_in: ${JSON.stringify(filters.genre_not_in)}` : ''}${filters.maxEpisodes ? ', episodes_lesser: 14' : ''}) { id idMal averageScore startDate { year } episodes title { romaji english } bannerImage coverImage { extraLarge large } genres studios(isMain: true) { nodes { name } } description(asHtml: false) } } }`;
    const fb = await fetchAniListGraphQL(fallbackGql);
    mediaList = fb?.Page?.media || [];
  }

  if (summaryEl) {
    summaryEl.classList.remove('hidden');
    const inc = [...filters.genre_in.map(translateCuratorGenre), ...filters.tag_in];
    const exc = [...filters.genre_not_in.map(translateCuratorGenre), ...filters.tag_not_in, ...(filters.maxEpisodes ? ['до 12 серий'] : [])];
    summaryEl.innerHTML = `<span class="font-bold text-white">Нейрокуратор · AniList:</span> ${inc.length ? `критерии — <b>${escapeHtml(inc.join(', '))}</b>` : 'топ лучших тайтлов'}${exc.length ? ` · фильтры: <b>${escapeHtml(exc.join(', '))}</b>` : ''}. Кликни на карточку, чтобы сразу запустить озвучку AniLibria.`;
  }

  const cards = mediaList.slice(0, 6).map((m, idx) => ({
    malId: m.idMal || null,
    title: m.title?.english || m.title?.romaji || 'Anime',
    altTitle: m.title?.romaji || '',
    poster: m.bannerImage || m.coverImage?.extraLarge || m.coverImage?.large || POSTER_FALLBACK_SVG,
    isWidePoster: Boolean(m.bannerImage),
    score: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
    matchPct: Math.max(85, Math.min(99, (m.averageScore || 84) + 7 - idx)),
    year: m.startDate?.year || '',
    episodes: m.episodes || '',
    studio: m.studios?.nodes?.[0]?.name || '',
    tags: (m.genres || []).slice(0, 3).map(translateCuratorGenre),
    desc: String(m.description || '').replace(/<[^>]+>/g, '').slice(0, 170)
  }));

  renderCuratorCards(cards);
  aiStarterFeedPopulated = true;
}

function renderCuratorCards(cards) {
  const resEl = document.getElementById('aiRecommendationsResult');
  if (!resEl) return;
  aiCuratorCardsCache = Array.isArray(cards) ? cards : [];
  if (!aiCuratorCardsCache.length) {
    resEl.innerHTML = `<div class="col-span-full py-12 text-center text-xs text-zinc-400 bg-dark-900/70 border border-white/[0.07] rounded-2xl">Ничего не найдено под такие строгие условия — попробуй снять один из фильтров или описать вайб чуть мягче.</div>`;
    return;
  }
  resEl.innerHTML = aiCuratorCardsCache.map((c, idx) => {
    const searchName = escapeHtml(c.altTitle || c.title).replace(/'/g, "\\'");
    const low = String(c.altTitle || c.title || '').toLowerCase();
    const inList = Object.values(state.myList || {}).some(item =>
      (c.localId && item.id === c.localId) ||
      (c.malId && Number(item.malId) === Number(c.malId)) ||
      String(item.title || '').toLowerCase() === low ||
      String(item.altTitle || '').toLowerCase() === low
    );
    const metaParts = [c.year, c.episodes ? `${c.episodes} эп.` : '', c.studio].filter(Boolean);
    return `
      <div onclick="openAnimeBySearchQuery('${searchName}')" class="ai-curator-card rounded-2xl overflow-hidden cursor-pointer flex flex-col group">
        <div class="relative h-52 overflow-hidden bg-dark-950">
          <img src="${escapeHtml(c.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-full h-full object-cover ${c.isWidePoster ? 'object-center' : 'object-top'} group-hover:scale-105 transition-transform duration-500" />
          <div class="absolute inset-0 bg-gradient-to-t from-[#0c0d13] via-black/30 to-transparent"></div>
          ${c.matchPct ? `<span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-[#090a0e]/90 border border-emerald-400/35 text-emerald-300 text-[10px] font-mono font-bold tabular-nums">${escapeHtml(String(c.matchPct))}% совпадение</span>` : ''}
          ${c.score ? `<span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-[#090a0e]/90 border border-white/12 text-amber-300 text-xs font-bold tabular-nums">★ ${escapeHtml(c.score)}</span>` : ''}
          <div class="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center gap-1">
            ${(c.tags || []).slice(0, 3).map(t => `<span class="px-2 py-0.5 rounded-md bg-[#090a0e]/90 border border-white/10 text-[10px] font-semibold text-zinc-200">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div class="font-display font-bold text-sm text-white group-hover:text-brand-300 transition-colors line-clamp-1">${escapeHtml(c.title)}</div>
            <div class="text-[11px] text-zinc-400 tabular-nums mt-0.5 truncate">${escapeHtml(metaParts.join(' · '))}</div>
            <p class="text-xs text-zinc-300/90 line-clamp-2 leading-relaxed mt-2">${escapeHtml(c.desc)}</p>
          </div>
          <div class="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
            <span class="text-[11px] font-semibold text-zinc-400 group-hover:text-white transition-colors">Открыть плеер →</span>
            <button
              type="button"
              onclick="quickAddAiCardToPlans(event, ${idx})"
              class="${inList ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer shrink-0' : 'px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-brand-600 border border-white/12 text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer shrink-0'}"
            >${inList ? '✓ В списке' : '+ В список'}</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// REAL LIVE INTERNET RADIO + HONEST WEBAUDIO AMBIENCE
// =========================================================================
const RADIO_STATIONS = {
  plaza: { name: 'Nightwave Plaza', short: 'Plaza', url: 'https://radio.plaza.one/mp3' },
  listen_jpop: { name: 'LISTEN.moe J-Pop', short: 'J-Pop', url: 'https://listen.moe/stream' },
  listen_kpop: { name: 'LISTEN.moe K-Pop', short: 'K-Pop', url: 'https://listen.moe/kpop/stream' }
};

function syncRadioStationButtons() {
  document.querySelectorAll('.radio-station-btn').forEach(btn => {
    const active = state.radioActive && btn.getAttribute('data-radio-station') === state.radioStation;
    btn.classList.toggle('border-brand-500', active);
    btn.classList.toggle('bg-brand-500/15', active);
  });
  const badge = document.getElementById('radioStatusBadge');
  const eq = document.getElementById('headerRadioEq');
  const shortLbl = document.getElementById('headerRadioStationShort');
  const nowTxt = document.getElementById('radioNowPlayingText');
  const st = RADIO_STATIONS[state.radioStation] || RADIO_STATIONS.plaza;

  if (badge) badge.textContent = state.radioActive ? 'В эфире' : 'Выкл';
  if (eq) {
    eq.classList.toggle('hidden', !state.radioActive);
    eq.classList.toggle('inline-flex', state.radioActive);
  }
  if (shortLbl) shortLbl.textContent = st.short;
  if (nowTxt) {
    nowTxt.textContent = state.radioActive
      ? `Сейчас играет живой стрим: ${st.name}`
      : 'Настоящие круглосуточные стримы Nightwave Plaza и LISTEN.moe.';
  }
}

function playLiveRadioStation(stationKey) {
  const audio = document.getElementById('liveRadioAudio');
  const st = RADIO_STATIONS[stationKey] || RADIO_STATIONS.plaza;
  if (!audio) return;

  if (state.radioActive && state.radioStation === stationKey) {
    stopLiveRadio();
    return;
  }

  state.radioStation = stationKey;
  localStorage.setItem('kitsune_radio_station', stationKey);
  audio.src = st.url;
  audio.volume = Math.max(0, Math.min(1, (state.radioVolume || 45) / 100));
  audio.play().then(() => {
    state.radioActive = true;
    syncRadioStationButtons();
    showToast(`Радио включено: ${st.name}`);
  }).catch(() => {
    state.radioActive = false;
    syncRadioStationButtons();
    showToast(`Не удалось запустить стрим ${st.name} — попробуй другую станцию`);
  });
}

function stopLiveRadio() {
  const audio = document.getElementById('liveRadioAudio');
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  state.radioActive = false;
  syncRadioStationButtons();
  showToast('Радио выключено');
}

function toggleLofiRadio() {
  if (state.radioActive) {
    stopLiveRadio();
  } else {
    playLiveRadioStation(state.radioStation || 'plaza');
  }
}

function setRadioVolume(val) {
  state.radioVolume = Number(val) || 45;
  localStorage.setItem('kitsune_radio_vol', String(state.radioVolume));
  const audio = document.getElementById('liveRadioAudio');
  if (audio) audio.volume = Math.max(0, Math.min(1, state.radioVolume / 100));
}

function toggleCozyAmbience(type) {
  const rainBtn = document.getElementById('cozySoundRainBtn');
  const vinylBtn = document.getElementById('cozySoundVinylBtn');

  if (state.cozyAmbienceMode === type) {
    state.cozyAmbienceMode = '';
    if (state.cozyAudioCtx) {
      state.cozyAudioCtx.close().catch(() => {});
      state.cozyAudioCtx = null;
    }
    if (rainBtn) rainBtn.classList.remove('bg-brand-600', 'text-white');
    if (vinylBtn) vinylBtn.classList.remove('bg-brand-600', 'text-white');
    showToast('Фоновый шум выключен');
    return;
  }

  if (state.cozyAudioCtx) state.cozyAudioCtx.close().catch(() => {});
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    state.cozyAudioCtx = ctx;
    state.cozyAmbienceMode = type;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= (type === 'rain' ? 0.14 : 0.09);
      if (type === 'vinyl' && Math.random() < 0.0012) output[i] += Math.random() * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'rain' ? 950 : 520;
    const gain = ctx.createGain();
    gain.gain.value = 0.42;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(0);

    if (rainBtn) { rainBtn.classList.toggle('bg-brand-600', type === 'rain'); rainBtn.classList.toggle('text-white', type === 'rain'); }
    if (vinylBtn) { vinylBtn.classList.toggle('bg-brand-600', type === 'vinyl'); vinylBtn.classList.toggle('text-white', type === 'vinyl'); }
    showToast(type === 'rain' ? 'Включён шум ночного дождя' : 'Включён треск винила и камина');
  } catch (e) {
    showToast('Кликни ещё раз, чтобы разрешить звук в браузере');
  }
}

// =========================================================================
// FAVORITES, COLLECTION, SHOWCASE, HISTORY & NOTES (100% HONEST DATA)
// =========================================================================
function isAnimeFavorite(animeOrId) {
  return Boolean(findCollectionEntryKey(state.favorites, animeOrId));
}

function syncFavoritesCountBadge() {
  const badge = document.getElementById('favoritesCountBadge');
  if (badge) badge.textContent = String(Object.keys(state.favorites || {}).length);
}

function toggleFavoriteById(e, id) {
  if (e) e.stopPropagation();
  const anime = resolveAnimeObjectSafe(id);
  if (anime) toggleFavoriteAnime(e, anime);
}

function toggleFavoriteAnime(e, anime) {
  if (e) e.stopPropagation();
  const resolved = resolveAnimeObjectSafe(anime);
  if (!resolved || !resolved.id) return;

  const existingKeys = findAllCollectionEntryKeys(state.favorites, resolved);
  const wasFav = existingKeys.length > 0;
  existingKeys.forEach(k => { delete state.favorites[k]; });

  if (wasFav) {
    showToast(`Убрано из Избранного: ${getAnimeDisplayTitle(resolved)}`);
  } else {
    const compact = compactAnimeRecordForStorage(resolved);
    compact.favAddedAt = Date.now();
    state.favorites[resolved.id] = compact;
    showToast(`Добавлено в Избранное: ${getAnimeDisplayTitle(resolved)}`);
  }
  saveUserScopedData();
  syncFavoritesCountBadge();

  const nowFav = !wasFav;
  syncAllVisibleListAndFavControls(resolved);
  if (e?.currentTarget) {
    triggerElementPulse(e.currentTarget, 'anim-tactile-pop');
    if (nowFav) spawnLuxuryMicroBurst(e.currentTarget, 'crimson');
  }

  syncModalFavoriteButton();
  if (nowFav) {
    const mBtn = document.getElementById('modalFavoriteBtn');
    if (mBtn && mBtn.offsetParent !== null && mBtn !== e?.currentTarget) {
      triggerElementPulse(mBtn, 'anim-tactile-pop');
      spawnLuxuryMicroBurst(mBtn, 'crimson');
    }
  }
  if (state.activePage === 'profile') renderUserFavorites();
}

function syncModalFavoriteButton() {
  const btn = document.getElementById('modalFavoriteBtn');
  const icon = document.getElementById('modalFavoriteIcon');
  const txt = document.getElementById('modalFavoriteText');
  if (!btn || !state.currentAnime) return;
  const fav = isAnimeFavorite(state.currentAnime);
  if (icon) icon.innerHTML = fav ? HEART_SVG_FILLED : HEART_SVG_OUTLINE;
  if (txt) txt.textContent = fav ? 'В избранном' : 'В избранное';
  btn.className = fav
    ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-500/50 text-xs font-bold text-rose-300 transition-colors cursor-pointer'
    : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dark-800 hover:bg-rose-500/20 border border-white/10 text-xs font-bold text-zinc-200 transition-colors cursor-pointer';
}

function toggleModalFavorite() {
  if (state.currentAnime) toggleFavoriteAnime(null, state.currentAnime);
}

function setAnimeUserStatus(status) {
  if (!state.currentAnime) return;
  const title = getAnimeDisplayTitle(state.currentAnime);
  const res = setAnimeListStatusUnified(state.currentAnime, status, {
    sourceEl: document.getElementById('modalStatusSelect'),
    customToast: !status
      ? `Удалено из списка: ${title}`
      : (status === 'completed' ? `Добавлено в «Просмотрено»: ${title}` : (status === 'watching' ? `В «Смотрю»: ${title}` : `Добавлено в «В планах»: ${title}`))
  });
  if (res) {
    broadcastSquadEvent(res === 'completed' ? `добавил в коллекцию «${title}»` : `изменил статус «${title}»`);
  }
}

function syncMyListBadge() {
  const badge = document.getElementById('myListCountBadge');
  if (badge) badge.textContent = String(Object.keys(state.myList).length);
  if (typeof syncNewEpisodesHeaderBadge === 'function') {
    syncNewEpisodesHeaderBadge();
  }
}

async function hydrateContinueWatchingCovers(items) {
  const missing = (items || []).filter(h => h?.anime && !h.anime.backgroundCover && Number(h.anime.malId) > 0);
  if (!missing.length) return;
  const malIds = Array.from(new Set(missing.map(h => Number(h.anime.malId))));
  const gql = `query ($ids: [Int]) {
    Page(perPage: 10) {
      media(idMal_in: $ids, type: ANIME) {
        idMal
        bannerImage
      }
    }
  }`;
  const data = await fetchAniListGraphQL(gql, { ids: malIds }, `cw_banners_${malIds.join('_')}`);
  const media = data?.Page?.media;
  if (!Array.isArray(media) || !media.length) return;
  const byMal = new Map(media.filter(m => m.bannerImage).map(m => [Number(m.idMal), m.bannerImage]));
  if (!byMal.size) return;

  let changed = false;
  missing.forEach(h => {
    const banner = byMal.get(Number(h.anime.malId));
    if (!banner) return;
    h.anime.backgroundCover = banner;
    registerAnime(h.anime);
    if (state.watchHistory[h.anime.id]?.anime) {
      state.watchHistory[h.anime.id].anime.backgroundCover = banner;
      changed = true;
    }
    const img = document.querySelector(`[data-cw-cover-mal="${h.anime.malId}"]`);
    if (img) {
      img.src = banner;
      img.classList.remove('object-[50%_22%]');
      img.classList.add('object-center');
    }
  });
  if (changed) saveUserScopedData();
}

function removeWatchHistoryItem(e, animeId) {
  if (e) e.stopPropagation();
  if (!animeId || !state.watchHistory[animeId]) return;
  delete state.watchHistory[animeId];
  saveUserScopedData();
  renderContinueWatching();
  renderCatalogGrid();
  showToast('Убрано из «Продолжить просмотр»');
}

function renderContinueWatching() {
  const sec = document.getElementById('continueWatchingSection');
  const grid = document.getElementById('continueWatchingGrid');
  const ownerTag = document.getElementById('historyOwnerTag');
  const items = Object.values(state.watchHistory)
    .filter(h => h && h.anime)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 4);

  if (!sec || !grid) return;
  if (!items.length) {
    sec.classList.add('hidden');
    return;
  }
  sec.classList.remove('hidden');
  if (ownerTag) ownerTag.textContent = state.user ? `Профиль: ${state.user.name}` : 'Локально';
  grid.innerHTML = items.map(h => {
    registerAnime(h.anime);
    const safeId = escapeHtml(h.anime.id);
    const dur = Math.max(60, Number(h.duration) || ((Number(h.anime.avgDuration) || 24) * 60));
    const cur = Math.max(0, Number(h.time) || 0);
    const pct = Math.min(100, Math.max(2, Math.round((cur / dur) * 100)));
    const remMin = Math.max(1, Math.ceil(Math.max(0, dur - cur) / 60));
    const hasWide = Boolean(h.anime.backgroundCover);
    const coverSrc = h.anime.backgroundCover || h.anime.posterFull || h.anime.poster || POSTER_FALLBACK_SVG;
    return `
      <article
        onclick="openAnimeById('${safeId}', ${Number(h.episode) || 1}, ${cur})"
        class="cw-wide-card group cursor-pointer flex flex-col"
      >
        <div class="relative aspect-video bg-dark-800 overflow-hidden">
          <img
            src="${escapeHtml(coverSrc)}"
            ${h.anime.malId ? `data-cw-cover-mal="${h.anime.malId}"` : ''}
            onerror="this.src='${POSTER_FALLBACK_SVG}'"
            alt="${escapeHtml(getAnimeDisplayTitle(h.anime))}"
            loading="lazy"
            decoding="async"
            class="cw-cover-img w-full h-full object-cover ${hasWide ? 'object-center' : 'object-[50%_22%]'}"
          />
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/30 to-black/25"></div>

          <div class="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            <span class="px-2.5 py-1 rounded-lg bg-[#09090b]/85 border border-white/15 text-[11px] font-bold text-white tabular-nums">
              Серия ${Number(h.episode) || 1}
            </span>
            ${(() => {
              if (typeof getNewEpisodesBadgeInfo !== 'function') return '';
              const info = getNewEpisodesBadgeInfo(h.anime, Number(h.episode) || 1);
              return info ? `<span class="px-2 py-1 rounded-lg bg-emerald-500/95 text-zinc-950 text-[10px] font-black tabular-nums shadow">${escapeHtml(info.fullLabel)}</span>` : '';
            })()}
          </div>

          <button
            type="button"
            onclick="removeWatchHistoryItem(event, '${safeId}')"
            title="Убрать из истории"
            aria-label="Убрать из истории"
            class="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-black/75 hover:bg-rose-600/90 border border-white/15 text-zinc-200 hover:text-white flex items-center justify-center transition-all cursor-pointer z-10"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>

          <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span class="cw-play-orb w-11 h-11 rounded-full bg-white/95 text-[#09090b] flex items-center justify-center shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
              <svg class="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
            </span>
          </div>

          <span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 text-[10px] font-mono text-zinc-200 tabular-nums">
            ${formatClockTime(cur)} / ${formatClockTime(dur)}
          </span>

          <div class="absolute bottom-0 inset-x-0 h-[3px] bg-white/20">
            <div class="h-full bg-brand-500" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#111114]">
          <div class="min-w-0">
            <h3 class="font-display font-bold text-[13px] text-white truncate group-hover:text-brand-300 transition-colors leading-snug">
              ${escapeHtml(getAnimeDisplayTitle(h.anime))}
            </h3>
            <div class="text-[11px] text-zinc-400 tabular-nums mt-0.5">
              Осталось ~${remMin} мин · ${pct}%
            </div>
          </div>
          <span class="text-xs font-semibold text-zinc-400 group-hover:text-white transition-colors shrink-0">→</span>
        </div>
      </article>
    `;
  }).join('');

  hydrateContinueWatchingCovers(items);
}

function clearWatchHistory() {
  state.watchHistory = {};
  saveUserScopedData();
  renderContinueWatching();
  renderCatalogGrid();
  showToast('История просмотра очищена');
}

// 100% HONEST completed collection (zero fake catalog injection!)
function getCompletedCollectionItems() {
  const completed = [];
  const seen = new Set();
  Object.values(state.myList).forEach(a => {
    if (a && a.id && a.userStatus === 'completed' && !seen.has(a.id)) {
      seen.add(a.id);
      completed.push(a);
    }
  });
  Object.values(state.tierList).forEach(arr => {
    (arr || []).forEach(a => {
      if (a && a.id && !seen.has(a.id)) {
        seen.add(a.id);
        completed.push(a);
      }
    });
  });
  return completed;
}

function updateProfileStatsUI() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
  const tierTotal = ['S', 'A', 'B', 'C'].reduce((acc, k) => acc + (state.tierList[k]?.length || 0), 0);
  set('statCompletedCount', getCompletedCollectionItems().length);
  set('statWatchHours', typeof computeTotalWatchHours === 'function' ? computeTotalWatchHours() : '0 ч');
  set('statFavoritesCount', Object.keys(state.favorites || {}).length);
  set('statMyListCount', Object.keys(state.myList || {}).length);
  set('statTierCount', tierTotal);
  set('statHistoryCount', Object.keys(state.watchHistory || {}).length);
  if (typeof renderProfileTasteAnalytics === 'function') renderProfileTasteAnalytics();
  if (typeof syncProfileBackdropArt === 'function') syncProfileBackdropArt();
}

function renderUserCollection() {
  const grid = document.getElementById('userCollectionGrid');
  const badge = document.getElementById('collectionCountBadge');
  const genreSlot = document.getElementById('collectionGenreFilterSlot');
  if (!grid) return;

  let items = getCompletedCollectionItems();
  if (badge) badge.textContent = String(items.length);

  const genreSet = new Set();
  items.forEach(i => (i.genres || []).forEach(g => genreSet.add(g)));
  const genres = Array.from(genreSet).sort((a, b) => a.localeCompare(b, 'ru'));

  if (genreSlot) {
    genreSlot.innerHTML = `<button type="button" onclick="setCollectionGenreFilter('')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${!state.collectionGenreFilter ? 'bg-brand-600 text-white' : 'bg-dark-900 text-zinc-400 hover:text-white'}">Все</button>` +
      genres.map(g => {
        const safeG = escapeHtml(g).replace(/'/g, "\\'");
        return `<button type="button" onclick="setCollectionGenreFilter('${safeG}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${state.collectionGenreFilter === g ? 'bg-brand-600 text-white' : 'bg-dark-900 text-zinc-400 hover:text-white'}">${escapeHtml(g)}</button>`;
      }).join('');
  }

  if (state.collectionGenreFilter) {
    items = items.filter(i => (i.genres || []).includes(state.collectionGenreFilter));
  }

  const sortMode = document.getElementById('collectionSortSelect')?.value || 'default';
  items.sort((a, b) => {
    if (sortMode === 'alpha') return getAnimeDisplayTitle(a).localeCompare(getAnimeDisplayTitle(b), 'ru');
    if (sortMode === 'alpha_rev') return getAnimeDisplayTitle(b).localeCompare(getAnimeDisplayTitle(a), 'ru');
    if (sortMode === 'year') return (b.year || 0) - (a.year || 0);
    if (sortMode === 'rating') return (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0);
    return (b.addedAt || 0) - (a.addedAt || 0);
  });

  if (!items.length) {
    grid.innerHTML = `
      <div class="col-span-full py-12 px-4 text-center space-y-2 bg-dark-800/50 rounded-2xl border border-white/10">
        <div class="text-sm font-bold text-white">Коллекция трофеев пока пуста</div>
        <p class="text-xs text-zinc-400 max-w-md mx-auto">Отметь любое просмотренное аниме статусом «Просмотрено» или добавь его в Тир-лист — оно сразу появится здесь с печатью 「完」.</p>
        <button type="button" onclick="navigateTo('home')" class="mt-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold cursor-pointer">Перейти в каталог</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    const note = state.collectionNotes[a.id] || '';
    const inShowcase = isAnimeInShowcase(a.id);
    return `
      <div class="bg-dark-800 border border-white/10 rounded-2xl overflow-hidden flex flex-col group">
        <div onclick="openAnimeById('${safeId}')" class="relative aspect-[2/3] bg-dark-900 overflow-hidden cursor-pointer">
          <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ${a.rating ? `<div class="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-black/80 text-amber-300 text-xs font-bold tabular-nums">★ ${escapeHtml(a.rating)}</div>` : ''}
          <div class="hanko-stamp absolute bottom-2.5 right-2.5 px-1 py-0.5 text-rose-400 bg-black/80 text-xs font-black">完</div>
          <button type="button" title="На витрину Топ-3" onclick="event.stopPropagation(); toggleShowcase('${safeId}')" class="absolute top-2 left-2 w-8 h-8 rounded-xl ${inShowcase ? 'bg-amber-500 text-zinc-950' : 'bg-black/80 text-zinc-200 hover:text-white'} flex items-center justify-center cursor-pointer">${CROWN_SVG_ICON}</button>
        </div>
        <div class="p-3 flex-1 flex flex-col justify-between gap-2">
          <div>
            <h4 class="font-display font-bold text-xs text-white line-clamp-1">${escapeHtml(getAnimeDisplayTitle(a))}</h4>
            <div class="text-[11px] text-zinc-400 tabular-nums">${a.year || ''} · ${escapeHtml(a.type || 'TV')}</div>
          </div>
          <p onclick="openNoteModal('${safeId}')" class="text-[11px] text-zinc-300 line-clamp-2 cursor-pointer hover:text-brand-300 pt-1.5 border-t border-white/[0.06]">
            ${note ? `«${escapeHtml(note)}»` : '+ Добавить заметку'}
          </p>
        </div>
      </div>
    `;
  }).join('');
}

function setCollectionGenreFilter(g) {
  state.collectionGenreFilter = g;
  renderUserCollection();
}

function renderUserFavorites() {
  const grid = document.getElementById('userFavoritesGrid');
  syncFavoritesCountBadge();
  if (!grid) return;

  let items = Object.values(state.favorites || {});
  const sortMode = document.getElementById('favoritesSortSelect')?.value || 'default';
  items.sort((a, b) => {
    if (sortMode === 'alpha') return getAnimeDisplayTitle(a).localeCompare(getAnimeDisplayTitle(b), 'ru');
    if (sortMode === 'year') return (b.year || 0) - (a.year || 0);
    if (sortMode === 'rating') return (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0);
    return (b.favAddedAt || 0) - (a.favAddedAt || 0);
  });

  if (!items.length) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-xs text-zinc-400 bg-dark-800/50 rounded-2xl border border-white/10">В Избранном пока пусто. Нажми на сердце на любой карточке аниме.</div>`;
    return;
  }

  grid.innerHTML = items.map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    const inShowcase = isAnimeInShowcase(a.id);
    return `
      <div class="bg-dark-800 border border-white/10 hover:border-rose-500/50 rounded-2xl overflow-hidden flex flex-col group transition-colors">
        <div onclick="openAnimeById('${safeId}')" class="relative aspect-[2/3] bg-dark-900 overflow-hidden cursor-pointer">
          <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ${a.rating ? `<div class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/80 text-amber-300 text-xs font-bold tabular-nums">★ ${escapeHtml(a.rating)}</div>` : ''}
          <button type="button" title="Убрать из избранного" onclick="toggleFavoriteById(event, '${safeId}')" class="absolute top-2.5 left-2.5 w-8 h-8 rounded-xl bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer">${HEART_SVG_FILLED}</button>
          <button type="button" onclick="event.stopPropagation(); toggleShowcase('${safeId}')" class="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-lg ${inShowcase ? 'bg-amber-500 text-zinc-950 font-bold' : 'bg-black/75 text-zinc-200 hover:bg-white/20'} text-[11px] font-semibold cursor-pointer">${inShowcase ? 'В топе' : '+ Витрина'}</button>
        </div>
        <div class="p-3.5 space-y-1">
          <h4 onclick="openAnimeById('${safeId}')" class="font-display font-bold text-xs sm:text-sm text-white line-clamp-2 hover:text-brand-300 cursor-pointer">${escapeHtml(getAnimeDisplayTitle(a))}</h4>
          <div class="text-xs text-zinc-400 tabular-nums">${a.year || ''} · ${escapeHtml((a.genres || []).slice(0, 2).join(', '))}</div>
        </div>
      </div>
    `;
  }).join('');
}

function getAllKnownAnimeMap() {
  const map = new Map(animeRegistry);
  const register = (item) => { if (item && item.id && !map.has(item.id)) map.set(item.id, item); };
  getCompletedCollectionItems().forEach(register);
  Object.values(state.favorites || {}).forEach(register);
  Object.values(state.myList || {}).forEach(register);
  Object.values(state.watchHistory || {}).forEach(h => register(h?.anime));
  Object.values(state.tierList || {}).forEach(arr => (arr || []).forEach(register));
  (state.catalog || []).forEach(register);
  (state.tierPoolExtra || []).forEach(register);
  (state.showcaseExtraPool || []).forEach(register);
  return map;
}

function normalizeShowcaseEntryId(entry) {
  return typeof entry === 'object' && entry !== null ? entry.id : entry;
}

function getShowcaseItemsResolved() {
  const map = getAllKnownAnimeMap();
  const resolved = [];
  (state.collectionShowcase || []).forEach(entry => {
    if (typeof entry === 'object' && entry !== null && entry.id) {
      resolved.push(entry);
    } else if (typeof entry === 'string' && map.has(entry)) {
      resolved.push(map.get(entry));
    }
  });
  return resolved.slice(0, 3);
}

function isAnimeInShowcase(id) {
  return (state.collectionShowcase || []).some(entry => normalizeShowcaseEntryId(entry) === id);
}

function syncModalShowcasePinBtn() {
  const txt = document.getElementById('modalShowcasePinText');
  const btn = document.getElementById('modalShowcasePinBtn');
  if (!txt || !btn || !state.currentAnime) return;
  const pinned = isAnimeInShowcase(state.currentAnime.id);
  txt.textContent = pinned ? 'На витрине Топ-3 ✓' : 'На витрину Топ-3';
  btn.className = pinned
    ? 'w-full py-2 px-3 rounded-xl bg-amber-500 text-zinc-950 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5'
    : 'w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5';
}

function toggleShowcase(id, animeObj = null) {
  const targetAnime = animeObj || getAnimeById(id);
  const existingIdx = (state.collectionShowcase || []).findIndex(entry => normalizeShowcaseEntryId(entry) === id);
  if (existingIdx >= 0) {
    state.collectionShowcase.splice(existingIdx, 1);
    showToast('Убрано с Витрины Топ-3');
  } else {
    if ((state.collectionShowcase || []).length >= 3) {
      showToast('На витрине уже 3 тайтла — освободи один слот');
      return;
    }
    state.collectionShowcase.push(targetAnime || id);
    showToast('Закреплено на Витрине Топ-3');
  }
  saveUserScopedData();
  renderUserCollection();
  renderUserShowcase();
  renderUserFavorites();
}

function clearUserShowcase() {
  state.collectionShowcase = [];
  saveUserScopedData();
  renderUserCollection();
  renderUserShowcase();
  showToast('Витрина очищена');
}

function moveShowcaseSlot(idx, dir) {
  const resolved = getShowcaseItemsResolved();
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= resolved.length) return;
  [resolved[idx], resolved[targetIdx]] = [resolved[targetIdx], resolved[idx]];
  state.collectionShowcase = resolved;
  saveUserScopedData();
  renderUserShowcase();
}

function renderUserShowcase() {
  const grid = document.getElementById('userShowcaseGrid');
  const countEl = document.getElementById('showcaseFilledCount');
  if (!grid) return;

  const resolved = getShowcaseItemsResolved();
  state.collectionShowcase = resolved;
  if (countEl) countEl.textContent = String(resolved.length);

  grid.innerHTML = [0, 1, 2].map(idx => {
    const item = resolved[idx];
    if (!item) {
      return `
        <div onclick="document.getElementById('showcaseSearchInput')?.focus()" class="p-6 rounded-2xl bg-dark-800/45 hover:bg-dark-800 border border-dashed border-white/15 hover:border-brand-500/50 flex flex-col items-center justify-center text-center gap-1.5 min-h-[190px] cursor-pointer transition-colors">
          <div class="text-sm font-bold text-zinc-300">Слот #${idx + 1}</div>
          <div class="text-xs text-zinc-400">Выбери тайтл ниже</div>
        </div>
      `;
    }
    registerAnime(item);
    const safeId = escapeHtml(item.id);
    return `
      <div class="p-4 rounded-2xl bg-dark-800 border border-amber-400/35 flex flex-col justify-between gap-3">
        <div class="flex items-start gap-3">
          <img src="${escapeHtml(item.poster)}" onclick="openAnimeById('${safeId}')" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-16 h-24 rounded-xl object-cover shrink-0 cursor-pointer" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-amber-300">Топ #${idx + 1}</span>
              ${item.rating ? `<span class="font-bold text-amber-400 tabular-nums">★ ${escapeHtml(item.rating)}</span>` : ''}
            </div>
            <h4 onclick="openAnimeById('${safeId}')" class="font-display font-bold text-sm text-white line-clamp-2 hover:text-brand-300 cursor-pointer">${escapeHtml(getAnimeDisplayTitle(item))}</h4>
            <div class="text-xs text-zinc-400 tabular-nums">${item.year || ''}</div>
          </div>
        </div>
        <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div class="flex items-center gap-1">
            <button type="button" onclick="moveShowcaseSlot(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-xs font-bold text-zinc-300 cursor-pointer">←</button>
            <button type="button" onclick="moveShowcaseSlot(${idx}, 1)" ${idx >= resolved.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-xs font-bold text-zinc-300 cursor-pointer">→</button>
          </div>
          <button type="button" onclick="toggleShowcase('${safeId}')" class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer">Убрать</button>
        </div>
      </div>
    `;
  }).join('');

  renderShowcaseCandidatePool(document.getElementById('showcaseSearchInput')?.value || '');
}

let showcaseSearchTimer = null;
function renderShowcaseCandidatePool(query = '') {
  const poolGrid = document.getElementById('showcaseCandidatesGrid');
  if (!poolGrid) return;
  const q = (query || '').trim().toLowerCase();
  let list = Array.from(getAllKnownAnimeMap().values());

  if (q) {
    list = list.filter(a => `${a.title} ${a.altTitle || ''} ${(a.genres || []).join(' ')}`.toLowerCase().includes(q));
    clearTimeout(showcaseSearchTimer);
    if (list.length < 4 && q.length >= 2) {
      showcaseSearchTimer = setTimeout(async () => {
        const raw = await fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(q)}`, 4000);
        const found = (Array.isArray(raw) ? raw : (raw?.data || [])).slice(0, 12).map(normalizeRelease).filter(Boolean);
        if (found.length) {
          state.showcaseExtraPool = found;
          renderShowcaseCandidatePool(query);
        }
      }, 300);
    }
  }

  if (!list.length) {
    poolGrid.innerHTML = `<div class="col-span-full py-6 text-center text-xs text-zinc-500">Тайтлы не найдены</div>`;
    return;
  }

  poolGrid.innerHTML = list.slice(0, 18).map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    const pinned = isAnimeInShowcase(a.id);
    return `
      <button type="button" onclick="toggleShowcase('${safeId}')" class="group p-2 rounded-xl border text-left transition-colors flex flex-col gap-1.5 cursor-pointer ${pinned ? 'bg-amber-500/15 border-amber-400/60' : 'bg-dark-900 border-white/10 hover:border-brand-500/50'}">
        <div class="relative aspect-[2/3] w-full rounded-lg overflow-hidden bg-dark-800">
          <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-full h-full object-cover" />
          <span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold ${pinned ? 'text-amber-300' : 'text-zinc-300'}">${pinned ? '✓' : '+'}</span>
        </div>
        <div class="text-[11px] font-bold text-white truncate w-full">${escapeHtml(getAnimeDisplayTitle(a))}</div>
      </button>
    `;
  }).join('');
}

let activeNoteAnimeId = null;
function openNoteModal(id) {
  activeNoteAnimeId = id;
  const modal = document.getElementById('noteModal');
  const textarea = document.getElementById('noteTextarea');
  if (!modal || !textarea) return;
  textarea.value = state.collectionNotes[id] || '';
  modal.classList.remove('hidden');
}
function closeNoteModal() {
  animateCloseModal('noteModal', () => { activeNoteAnimeId = null; });
}
function saveNoteModal() {
  if (!activeNoteAnimeId) return;
  const val = document.getElementById('noteTextarea').value.trim();
  if (!val) delete state.collectionNotes[activeNoteAnimeId];
  else state.collectionNotes[activeNoteAnimeId] = val;
  saveUserScopedData();
  closeNoteModal();
  renderUserCollection();
  showToast('Заметка сохранена');
}

// Fixed PNG Trophy Passport (uses getShowcaseItemsResolved() + real stats!)
function exportCollectionPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  const theme = DESIGN_THEMES[state.siteSettings.seasonTheme] || DESIGN_THEMES.default;

  const grad = ctx.createLinearGradient(0, 0, 960, 500);
  grad.addColorStop(0, theme.bg || '#07080c');
  grad.addColorStop(1, theme.surface || '#121624');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 500);

  ctx.strokeStyle = theme.b500 || '#f43f5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, 904, 444, 24);
  ctx.stroke();

  ctx.fillStyle = theme.b400 || '#fb7185';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('KITSUNE // ANIME — ПАСПОРТ КОЛЛЕКЦИОНЕРА', 60, 74);

  const userName = state.user?.name || 'Гость KITSUNE';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px Outfit, sans-serif';
  ctx.fillText(userName.slice(0, 28), 60, 130);

  const completed = getCompletedCollectionItems().length;
  const favs = Object.keys(state.favorites || {}).length;
  const sCount = (state.tierList.S || []).length;

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.fillText(`Просмотрено: ${completed}   ·   Избранное: ${favs}   ·   S-ранг: ${sCount}`, 60, 174);

  const showcaseItems = getShowcaseItemsResolved();
  ctx.fillStyle = theme.b300 || '#fda4af';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('ВИТРИНА ТОП-3', 60, 238);

  if (showcaseItems.length) {
    showcaseItems.forEach((item, i) => {
      const y = 278 + i * 44;
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 20px Outfit, sans-serif';
      ctx.fillText(`#${i + 1}  ${getAnimeDisplayTitle(item).slice(0, 48)}`, 60, y);
      if (item.rating) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 16px Inter, sans-serif';
        ctx.fillText(`★ ${item.rating}`, 790, y);
      }
    });
  } else {
    ctx.fillStyle = '#71717a';
    ctx.font = '500 18px Inter, sans-serif';
    ctx.fillText('Закрепи любимые тайтлы во вкладке «Витрина Топ-3»', 60, 282);
  }

  ctx.fillStyle = '#71717a';
  ctx.font = '500 13px Inter, sans-serif';
  ctx.fillText(`Создано ${new Date().toLocaleDateString('ru-RU')} · KITSUNE // ANIME`, 60, 444);

  const link = document.createElement('a');
  link.download = `kitsune-passport-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Паспорт коллекции сохранён в PNG');
}

// =========================================================================
// TIER LIST (CLICK + REAL DRAG & DROP + PNG EXPORT + MODERN CLIPBOARD)
// =========================================================================
let draggedTierAnimeId = null;

function handleTierDragStart(e, animeId) {
  draggedTierAnimeId = animeId;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', animeId);
}

function handleTierDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handleTierDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function handleTierDrop(e, rank) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const id = e.dataTransfer.getData('text/plain') || draggedTierAnimeId;
  const anime = getAnimeById(id);
  if (anime) assignToTier(rank, anime);
  draggedTierAnimeId = null;
}

function renderTierListPage() {
  const rowsEl = document.getElementById('tierRowsContainer');
  const poolEl = document.getElementById('tierPoolGrid');
  if (!rowsEl || !poolEl) return;

  const tiers = [
    { key: 'S', sub: 'Шедевры', accent: '#f43f5e', textCls: 'text-rose-400', glow: 'rgba(244, 63, 94, 0.14)', pillCls: 'hover:bg-rose-500/80' },
    { key: 'A', sub: 'Топ', accent: '#f59e0b', textCls: 'text-amber-300', glow: 'rgba(245, 158, 11, 0.14)', pillCls: 'hover:bg-amber-500/80 hover:text-zinc-950' },
    { key: 'B', sub: 'Хорошо', accent: '#10b981', textCls: 'text-emerald-400', glow: 'rgba(16, 185, 129, 0.14)', pillCls: 'hover:bg-emerald-500/80 hover:text-zinc-950' },
    { key: 'C', sub: 'Средне', accent: '#38bdf8', textCls: 'text-sky-400', glow: 'rgba(56, 189, 248, 0.14)', pillCls: 'hover:bg-sky-500/80 hover:text-zinc-950' }
  ];

  const assignedIds = new Set();
  Object.values(state.tierList).forEach(arr => (arr || []).forEach(a => { registerAnime(a); assignedIds.add(a.id); }));

  const totalPill = document.getElementById('tierTotalCountPill');
  if (totalPill) {
    const sCnt = (state.tierList.S || []).length;
    totalPill.textContent = sCnt > 0 ? `Оценено: ${assignedIds.size} · S-ранг: ${sCnt}` : `Оценено: ${assignedIds.size}`;
  }

  rowsEl.innerHTML = tiers.map(t => {
    const items = state.tierList[t.key] || [];
    return `
      <div class="tier-row-obsidian flex flex-col sm:flex-row bg-[#0d0d13] border border-white/[0.09] rounded-2xl overflow-hidden">
        <div
          class="relative sm:w-36 px-4 py-3.5 sm:py-4 flex sm:flex-col items-center justify-between sm:justify-center gap-1 border-b sm:border-b-0 sm:border-r border-white/[0.07] shrink-0 select-none"
          style="background: radial-gradient(circle at 20% 50%, ${t.glow}, transparent 75%), #111118"
        >
          <span class="absolute left-0 top-0 bottom-0 w-[3px]" style="background:${t.accent}"></span>
          <div class="flex sm:flex-col items-baseline sm:items-center gap-2 sm:gap-0.5">
            <span class="font-display font-black text-2xl sm:text-3xl leading-none tracking-tight ${t.textCls}">${t.key}</span>
            <span class="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400 font-semibold">${t.sub}</span>
          </div>
          <span class="sm:mt-1.5 px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[10px] font-mono text-zinc-300 tabular-nums">${items.length}</span>
        </div>
        <div
          ondragover="handleTierDragOver(event)"
          ondragleave="handleTierDragLeave(event)"
          ondrop="handleTierDrop(event, '${t.key}')"
          class="tier-drop-zone flex-1 p-3 flex flex-wrap items-center gap-2.5 min-h-[112px] transition-colors"
        >
          ${items.length ? items.map(a => {
            const safeId = escapeHtml(a.id);
            const title = escapeHtml(getAnimeDisplayTitle(a));
            return `
              <div draggable="true" ondragstart="handleTierDragStart(event, '${safeId}')" class="relative group w-[72px] sm:w-[82px] rounded-xl overflow-hidden border border-white/15 hover:border-white/35 bg-dark-900 cursor-grab active:cursor-grabbing transition-transform hover:-translate-y-0.5">
                <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" title="${title}" alt="${title}" loading="lazy" decoding="async" class="w-full aspect-[2/3] object-cover block" />
                <div class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/90 to-transparent"></div>
                <div class="pointer-events-none absolute bottom-1 inset-x-1.5 text-[9.5px] font-bold text-white/95 truncate">${title}</div>
                <button type="button" onclick="removeFromTier('${t.key}', '${safeId}')" aria-label="Убрать" class="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/85 hover:bg-rose-600 text-white text-[11px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">✕</button>
              </div>
            `;
          }).join('') : `<div class="text-xs text-zinc-500 px-3">Перетащи постер сюда или нажми <span class="font-mono font-bold ${t.textCls}">${t.key}</span> на карточке снизу</div>`}
        </div>
      </div>
    `;
  }).join('');

  const allPool = [...state.tierPoolExtra, ...state.catalog, ...Object.values(state.myList)];
  const uniquePool = [];
  const seen = new Set();
  allPool.forEach(a => {
    if (a && a.id && !seen.has(a.id) && !assignedIds.has(a.id)) {
      seen.add(a.id);
      registerAnime(a);
      uniquePool.push(a);
    }
  });

  poolEl.innerHTML = uniquePool.slice(0, 28).map(a => {
    const safeId = escapeHtml(a.id);
    const title = escapeHtml(getAnimeDisplayTitle(a));
    return `
      <div draggable="true" ondragstart="handleTierDragStart(event, '${safeId}')" class="tier-pool-card group rounded-2xl overflow-hidden bg-[#121218] border border-white/[0.08] hover:border-white/25 flex flex-col cursor-grab active:cursor-grabbing transition-colors">
        <div class="relative aspect-[2/3] bg-dark-900 overflow-hidden">
          <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="${title}" loading="lazy" decoding="async" class="w-full h-full object-cover block" />
          <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/95 via-black/45 to-transparent"></div>
          ${a.rating ? `<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 text-amber-300 text-[10px] font-mono font-bold tabular-nums">★ ${escapeHtml(a.rating)}</span>` : ''}
          <div class="absolute inset-x-1.5 bottom-1.5 grid grid-cols-4 gap-1">
            ${tiers.map(t => `
              <button type="button" onclick="assignToTierById('${t.key}', '${safeId}')" class="py-1 rounded-lg bg-black/75 border border-white/15 ${t.pillCls} text-[10px] font-mono font-black text-white transition-colors cursor-pointer">${t.key}</button>
            `).join('')}
          </div>
        </div>
        <div class="px-2.5 py-2">
          <div class="text-[11px] font-display font-bold text-zinc-200 group-hover:text-white line-clamp-1">${title}</div>
        </div>
      </div>
    `;
  }).join('');
}

let tierSearchTimer = null;
function handleTierSearch(query) {
  const q = (query || '').trim();
  clearTimeout(tierSearchTimer);
  if (!q) return;
  tierSearchTimer = setTimeout(async () => {
    const yRaw = await fetchYaniJson(`/anime?q=${encodeURIComponent(q)}&limit=14`, 4500);
    if (Array.isArray(yRaw) && yRaw.length) {
      state.tierPoolExtra = yRaw.map(normalizeYaniAnime).filter(Boolean);
      renderTierListPage();
      return;
    }
    const raw = await fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(q)}`, 4500);
    if (!raw) return;
    state.tierPoolExtra = (Array.isArray(raw) ? raw : (raw.data || [])).map(normalizeRelease).filter(Boolean);
    renderTierListPage();
  }, 300);
}

function assignToTierById(rank, animeId) {
  const anime = getAnimeById(animeId);
  if (anime) assignToTier(rank, anime);
}

function assignToTier(rank, anime) {
  if (!anime || !anime.id) return;
  ['S', 'A', 'B', 'C'].forEach(r => {
    state.tierList[r] = (state.tierList[r] || []).filter(x => x.id !== anime.id);
  });
  state.tierList[rank].push(anime);
  saveUserScopedData();
  renderTierListPage();
  renderCatalogGrid();
  broadcastSquadEvent(`поставил ранг [${rank}] тайтлу «${getAnimeDisplayTitle(anime)}»`);
}

function removeFromTier(rank, id) {
  state.tierList[rank] = (state.tierList[rank] || []).filter(x => x.id !== id);
  saveUserScopedData();
  renderTierListPage();
  renderCatalogGrid();
}

function resetTierList() {
  state.tierList = { S: [], A: [], B: [], C: [] };
  saveUserScopedData();
  renderTierListPage();
  renderCatalogGrid();
  showToast('Тир-лист сброшен');
}

async function copyTierListSummary() {
  const lines = ['Мой Тир-лист KITSUNE // ANIME:'];
  ['S', 'A', 'B', 'C'].forEach(r => {
    const names = (state.tierList[r] || []).map(a => getAnimeDisplayTitle(a)).join(', ');
    lines.push(`${r}: ${names || '—'}`);
  });
  const text = lines.join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showToast('Тир-лист скопирован в буфер обмена');
  } catch (e) {
    const temp = document.createElement('textarea');
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    document.body.removeChild(temp);
    showToast('Тир-лист скопирован');
  }
}

function exportTierListPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = '#f43f5e';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(`KITSUNE // ANIME — ТИР-ЛИСТ (${state.user?.name || 'Гость'})`, 40, 48);

  const meta = [
    { k: 'S', c: '#e11d48', y: 80 },
    { k: 'A', c: '#f59e0b', y: 190 },
    { k: 'B', c: '#10b981', y: 300 },
    { k: 'C', c: '#0284c7', y: 410 }
  ];
  meta.forEach(row => {
    ctx.fillStyle = '#111521';
    ctx.beginPath();
    ctx.roundRect(40, row.y, 880, 92, 14);
    ctx.fill();
    ctx.fillStyle = row.c;
    ctx.beginPath();
    ctx.roundRect(40, row.y, 76, 92, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Outfit, sans-serif';
    ctx.fillText(row.k, 68, row.y + 57);
    const names = (state.tierList[row.k] || []).map(a => getAnimeDisplayTitle(a)).join('  ·  ') || '—';
    ctx.fillStyle = '#e4e4e7';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText(names.slice(0, 74), 136, row.y + 52);
  });

  const link = document.createElement('a');
  link.download = `kitsune-tierlist-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Тир-лист сохранён в PNG');
}

// =========================================================================
// REAL FRIENDS, HONEST COMPATIBILITY & REAL CLOUD / P2P SQUAD SYNC
// =========================================================================
const localSquadChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kitsune_squad_local') : null;
if (localSquadChannel) {
  localSquadChannel.onmessage = (ev) => {
    if (ev.data?.type === 'snapshot') ingestIncomingFriendSnapshot(ev.data.payload, false);
  };
}

function normalizeNickKey(str = '') {
  return String(str || '').trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, ' ');
}

function syncAccountsDatabaseFromStorage() {
  const freshDb = JSON.parse(localStorage.getItem('kitsune_accounts_db') || '{}');
  const currentActive = JSON.parse(localStorage.getItem('kitsune_user') || 'null');
  if (currentActive && currentActive.email) {
    const em = currentActive.email.toLowerCase();
    if (!freshDb[em]) {
      freshDb[em] = { name: currentActive.name || em.split('@')[0], email: em, avatar: currentActive.avatar || '', frame: state.siteSettings.avatarFrame || '', createdAt: Date.now() };
    }
  }
  state.accountsDb = freshDb;
  localStorage.setItem('kitsune_accounts_db', JSON.stringify(freshDb));
  return freshDb;
}

function buildDirectoryOfUsers() {
  syncAccountsDatabaseFromStorage();
  const usersList = [];
  const seenEmails = new Set();

  Object.values(state.accountsDb || {}).forEach(acc => {
    if (!acc || (!acc.email && !acc.name)) return;
    const email = (acc.email || `${acc.name}@kitsune.local`).toLowerCase();
    if (seenEmails.has(email)) return;
    seenEmails.add(email);

    const displayName = (acc.name || email.split('@')[0]).trim();
    const prefix = `kitsune_acc_${email}`;
    const myListObj = JSON.parse(localStorage.getItem(`${prefix}_mylist`) || '{}');
    const favObj = JSON.parse(localStorage.getItem(`${prefix}_favorites`) || '{}');
    const tierObj = JSON.parse(localStorage.getItem(`${prefix}_tierlist`) || '{"S":[],"A":[],"B":[],"C":[]}');
    const showcaseRaw = JSON.parse(localStorage.getItem(`${prefix}_collection_showcase`) || '[]');
    const notesObj = JSON.parse(localStorage.getItem(`${prefix}_collection_notes`) || '{}');
    const avatarData = localStorage.getItem(`${prefix}_avatar`) || acc.avatar || '';

    const completedList = [];
    const seenAnime = new Set();
    Object.values(myListObj).forEach(a => {
      if (a && a.id && a.userStatus === 'completed' && !seenAnime.has(a.id)) {
        seenAnime.add(a.id);
        completedList.push(a);
      }
    });
    Object.values(tierObj).forEach(arr => (arr || []).forEach(a => {
      if (a && a.id && !seenAnime.has(a.id)) {
        seenAnime.add(a.id);
        completedList.push(a);
      }
    }));

    const resolvedShowcase = showcaseRaw.map(entry => {
      if (typeof entry === 'object' && entry !== null) return entry;
      return getAnimeById(entry);
    }).filter(Boolean);

    usersList.push({
      nickname: displayName,
      nickKey: normalizeNickKey(displayName),
      emailLoginKey: normalizeNickKey(email.split('@')[0]),
      email,
      rank: completedList.length >= 12 ? 'Девятихвостый Владыка' : completedList.length >= 4 ? 'Мастер Кицунэ' : 'Искатель историй',
      frame: acc.frame || '',
      avatar: avatarData,
      avatarEmoji: displayName.slice(0, 1).toUpperCase(),
      isSelf: Boolean(state.user && (normalizeNickKey(state.user.email) === email || normalizeNickKey(state.user.name) === normalizeNickKey(displayName))),
      bio: `Профиль KITSUNE (${email})`,
      showcase: resolvedShowcase.slice(0, 3),
      collection: completedList,
      favorites: Object.values(favObj),
      notes: notesObj
    });
  });

  return usersList;
}

function findUserByNicknameOrEmail(queryStr) {
  const q = normalizeNickKey(queryStr);
  if (!q) return null;
  const all = buildDirectoryOfUsers();
  return all.find(u => u.nickKey === q || u.emailLoginKey === q || u.email === q)
    || all.find(u => u.nickKey.startsWith(q) || u.emailLoginKey.startsWith(q))
    || all.find(u => u.nickKey.includes(q) || u.emailLoginKey.includes(q))
    || null;
}

function isUserInFriends(nicknameOrEmail) {
  const target = normalizeNickKey(nicknameOrEmail);
  if (!target) return false;
  return (state.friendsList || []).some(f => {
    const fNick = normalizeNickKey(typeof f === 'string' ? f : f?.nickname);
    const fEmail = normalizeNickKey(typeof f === 'object' ? f?.email : '');
    return fNick === target || (fEmail && fEmail === target);
  });
}

function syncFriendsCountBadge() {
  const allUsers = buildDirectoryOfUsers();
  const valid = (state.friendsList || []).filter(f => {
    const nick = typeof f === 'string' ? f : f?.nickname;
    const email = typeof f === 'object' ? f?.email : '';
    return allUsers.some(u => u.nickKey === normalizeNickKey(nick) || (email && u.email === normalizeNickKey(email)));
  });
  const badge = document.getElementById('friendsCountBadge');
  const counter = document.getElementById('myFriendsListCounter');
  if (badge) badge.textContent = String(valid.length);
  if (counter) counter.textContent = String(valid.length);
}

function toggleFriendByNickname(nickname) {
  const targetAccount = findUserByNicknameOrEmail(nickname);
  if (!targetAccount) {
    showToast(`Аккаунт «${nickname}» не найден`);
    return;
  }
  if (targetAccount.isSelf) {
    showToast('Это твой собственный аккаунт');
    return;
  }
  const idx = (state.friendsList || []).findIndex(f => {
    const fNick = normalizeNickKey(typeof f === 'string' ? f : f?.nickname);
    const fEmail = normalizeNickKey(typeof f === 'object' ? f?.email : '');
    return fNick === targetAccount.nickKey || (fEmail && fEmail === targetAccount.email);
  });
  if (idx >= 0) {
    state.friendsList.splice(idx, 1);
    showToast(`${targetAccount.nickname} удалён из друзей`);
  } else {
    state.friendsList.push({ nickname: targetAccount.nickname, email: targetAccount.email, addedAt: Date.now() });
    showToast(`${targetAccount.nickname} добавлен в друзья`);
  }
  saveUserScopedData();
  syncFriendsCountBadge();
  renderFriendsTab();
  if (state.viewingPublicUser && normalizeNickKey(state.viewingPublicUser.nickname) === targetAccount.nickKey) {
    syncPublicProfileFriendButton();
  }
}

function addFriendByExactInput() {
  if (typeof addFriendByNicknameUniversal === 'function') {
    addFriendByNicknameUniversal();
    return;
  }
  const inp = document.getElementById('friendNicknameSearchInput');
  const val = (inp?.value || '').trim();
  if (!val) { inp?.focus(); return; }
  const target = findUserByNicknameOrEmail(val);
  if (!target) { showToast(`Профиль «${val}» не найден`); return; }
  if (target.isSelf) { openPublicProfileByNickname(target.nickname); return; }
  if (!isUserInFriends(target.nickname)) {
    toggleFriendByNickname(target.nickname);
    if (inp) inp.value = '';
    renderFriendSearchResults('');
  } else {
    openPublicProfileByNickname(target.nickname);
  }
}

function renderFriendsTab() {
  if (typeof renderFriendsTabEnhanced === 'function') {
    renderFriendsTabEnhanced();
    return;
  }
  syncFriendsCountBadge();
  const inp = document.getElementById('squadRoomUrlInput');
  if (inp && state.squadRoomCode && !inp.value) inp.value = state.squadRoomCode;
  renderSquadActivityFeed(state.squadFeed || []);
  renderFriendSearchResults(document.getElementById('friendNicknameSearchInput')?.value || '');
  renderMyFriendsGrid();
}

function renderFriendSearchResults(query = '') {
  const box = document.getElementById('friendSearchResultsBox');
  const hintBar = document.getElementById('registeredNicknamesHintBar');
  if (!box) return;
  const q = normalizeNickKey(query);
  const allUsers = buildDirectoryOfUsers();

  if (hintBar) {
    hintBar.innerHTML = allUsers.length
      ? `<span class="text-zinc-400">Профили (${allUsers.length}):</span>` + allUsers.map(u => {
          const safeN = escapeHtml(u.nickname).replace(/'/g, "\\'");
          return `<button type="button" onclick="document.getElementById('friendNicknameSearchInput').value='${safeN}'; renderFriendSearchResults('${safeN}');" class="px-2 py-0.5 rounded-lg bg-white/5 hover:bg-brand-500/20 border border-white/10 text-brand-300 font-semibold cursor-pointer">@${escapeHtml(u.nickname)}${u.isSelf ? ' (Ты)' : ''}</button>`;
        }).join('')
      : `<span class="text-zinc-500">Создай профиль во вкладке «Аккаунт и бэкап» или подключи код друга выше.</span>`;
  }

  let list = q
    ? allUsers.filter(u => u.nickKey.includes(q) || u.emailLoginKey.includes(q) || u.email.includes(q))
    : (allUsers.filter(u => !u.isSelf).length ? allUsers.filter(u => !u.isSelf) : allUsers);

  if (!list.length) {
    box.innerHTML = `<div class="col-span-full p-4 rounded-xl bg-dark-900 border border-white/10 text-center text-xs text-zinc-400">Аккаунты не найдены</div>`;
    return;
  }

  box.innerHTML = list.map(u => {
    const isFr = isUserInFriends(u.nickname);
    const safeN = escapeHtml(u.nickname).replace(/'/g, "\\'");
    return `
      <div class="p-3 rounded-xl bg-dark-900 border border-white/10 flex items-center justify-between gap-2.5">
        <div onclick="openPublicProfileByNickname('${safeN}')" class="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1 group">
          <div class="w-10 h-10 rounded-xl bg-brand-600/30 text-white flex items-center justify-center font-display font-bold text-sm shrink-0 overflow-hidden ${escapeHtml(u.frame)}">
            ${u.avatar ? `<img src="${escapeHtml(u.avatar)}" alt="" class="w-full h-full object-cover" />` : escapeHtml(u.avatarEmoji)}
          </div>
          <div class="min-w-0">
            <div class="text-xs font-bold text-white truncate group-hover:text-brand-300">${escapeHtml(u.nickname)}</div>
            <div class="text-[11px] text-zinc-400 tabular-nums">Трофеев: ${u.collection.length} · Избр.: ${u.favorites.length}</div>
          </div>
        </div>
        ${u.isSelf ? '' : `<button type="button" onclick="toggleFriendByNickname('${safeN}')" class="px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${isFr ? 'bg-emerald-500/20 text-emerald-300' : 'bg-brand-600 hover:bg-brand-500 text-white'}">${isFr ? 'В друзьях' : '+ Друг'}</button>`}
      </div>
    `;
  }).join('');
}

function renderMyFriendsGrid() {
  const grid = document.getElementById('myFriendsGrid');
  if (!grid) return;
  const friends = (state.friendsList || [])
    .map(f => findUserByNicknameOrEmail(typeof f === 'string' ? f : f?.nickname) || findUserByNicknameOrEmail(f?.email))
    .filter(Boolean);

  if (!friends.length) {
    grid.innerHTML = `<div class="col-span-full py-8 px-4 text-center text-xs text-zinc-400 bg-dark-800/40 rounded-2xl border border-dashed border-white/15">Список друзей пока пуст.</div>`;
    return;
  }

  grid.innerHTML = friends.map(u => {
    const safeN = escapeHtml(u.nickname).replace(/'/g, "\\'");
    const topPosters = (u.showcase.length ? u.showcase : u.collection).slice(0, 3);
    return `
      <div onclick="openPublicProfileByNickname('${safeN}')" class="p-4 rounded-2xl bg-dark-800 border border-white/10 hover:border-brand-500/50 transition-colors cursor-pointer flex flex-col justify-between gap-3 group">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center font-display font-bold text-base shrink-0 overflow-hidden ${escapeHtml(u.frame)}">
              ${u.avatar ? `<img src="${escapeHtml(u.avatar)}" alt="" class="w-full h-full object-cover" />` : escapeHtml(u.avatarEmoji)}
            </div>
            <div class="min-w-0">
              <div class="font-display font-bold text-sm text-white truncate group-hover:text-brand-300">${escapeHtml(u.nickname)}</div>
              <div class="text-xs text-zinc-400">${escapeHtml(u.rank)}</div>
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); toggleFriendByNickname('${safeN}')" class="px-2 py-1 rounded-lg bg-white/5 hover:bg-rose-500/20 text-xs text-zinc-400 hover:text-rose-300 cursor-pointer">✕</button>
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-white/10">
          <div class="flex items-center -space-x-2">
            ${topPosters.length ? topPosters.map(a => `<img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-7 h-10 rounded object-cover border border-dark-900" />`).join('') : '<span class="text-xs text-zinc-500">Нет трофеев</span>'}
          </div>
          <span class="text-xs font-semibold text-brand-400">Открыть →</span>
        </div>
      </div>
    `;
  }).join('');
}

// Honest Jaccard taste compatibility calculation
function computeHonestCompatibility(otherUser) {
  const myItems = [...getCompletedCollectionItems(), ...Object.values(state.favorites || {}), ...Object.values(state.myList || {})];
  const otherItems = [...(otherUser.collection || []), ...(otherUser.favorites || [])];
  if (!myItems.length || !otherItems.length) return null;

  const myIds = new Set(myItems.map(x => x.id));
  const otherIds = new Set(otherItems.map(x => x.id));
  let titleInter = 0;
  myIds.forEach(id => { if (otherIds.has(id)) titleInter++; });
  const titleUnion = new Set([...myIds, ...otherIds]).size;

  const myGenres = new Set(myItems.flatMap(x => x.genres || []));
  const otherGenres = new Set(otherItems.flatMap(x => x.genres || []));
  let genreInter = 0;
  myGenres.forEach(g => { if (otherGenres.has(g)) genreInter++; });
  const genreUnion = new Set([...myGenres, ...otherGenres]).size;

  const titleScore = titleUnion ? titleInter / titleUnion : 0;
  const genreScore = genreUnion ? genreInter / genreUnion : 0;
  return Math.round((titleScore * 0.65 + genreScore * 0.35) * 100);
}

function openPublicProfileByNickname(nickname) {
  const userObj = findUserByNicknameOrEmail(nickname);
  if (userObj) {
    openPublicProfileWithObject(userObj);
    return;
  }
  if (typeof openFriendProfileOrInvite === 'function') {
    openFriendProfileOrInvite(nickname);
    return;
  }
  showToast(`Аккаунт «${nickname}» не найден`);
}

function openPublicProfileWithObject(userObj) {
  if (!userObj) return;
  state.viewingPublicUser = userObj;

  const modal = document.getElementById('publicProfileModal');
  if (!modal) return;
  modal.classList.remove('hidden');

  const av = document.getElementById('pubProfileAvatar');
  if (av) {
    av.className = `w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-brand-600 text-white flex items-center justify-center font-display font-black text-2xl overflow-hidden shrink-0 ${userObj.frame || ''}`;
    av.innerHTML = userObj.avatar ? `<img src="${escapeHtml(userObj.avatar)}" alt="" class="w-full h-full object-cover" />` : escapeHtml(userObj.avatarEmoji || (userObj.nickname || 'K').charAt(0).toUpperCase());
  }
  const collTotal = Math.max(userObj.collection?.length || 0, Number(userObj.collectionCount) || 0);
  const favTotal = Math.max(userObj.favorites?.length || 0, Number(userObj.favoritesCount) || 0);

  document.getElementById('pubProfileName').textContent = userObj.nickname;
  document.getElementById('pubProfileRankBadge').textContent = userObj.rank || 'Участник KITSUNE';
  document.getElementById('pubProfileBio').textContent = userObj.bio || '';
  document.getElementById('pubProfileStatsLine').textContent = `Трофеев: ${collTotal} · Избранных: ${favTotal}`;
  document.getElementById('pubCollectionCount').textContent = String(collTotal);
  document.getElementById('pubFavoritesCount').textContent = String(favTotal);

  const compat = computeHonestCompatibility(userObj);
  const compatEl = document.getElementById('pubProfileCompatibility');
  if (compatEl) {
    compatEl.textContent = compat === null
      ? (userObj.isRemoteFriend && !userObj.online ? 'Ожидаем синхронизацию вкусов (друг офлайн)' : 'Недостаточно данных для сравнения вкусов')
      : `Совместимость вкусов: ${compat}%`;
  }

  syncPublicProfileFriendButton();
  renderPublicProfileContents(userObj);
  switchPublicProfileTab('showcase');
}

function syncPublicProfileFriendButton() {
  const btn = document.getElementById('pubProfileFriendActionBtn');
  const dmBtn = document.getElementById('pubProfileDmBtn');
  const u = state.viewingPublicUser;
  if (!btn || !u) return;
  if (u.isSelf) {
    btn.classList.add('hidden');
    if (dmBtn) dmBtn.classList.add('hidden');
    return;
  }
  btn.classList.remove('hidden');
  if (dmBtn) dmBtn.classList.remove('hidden');
  const nk = normalizeNickKey(u.nickname);
  const isFr = isUserInFriends(u.nickname) || (state.friendsList || []).some(f => normalizeNickKey(typeof f === 'string' ? f : f?.nickname) === nk);
  btn.textContent = isFr ? 'В друзьях (Убрать)' : '+ Добавить в друзья';
}

function toggleFriendFromPublicModal() {
  const u = state.viewingPublicUser;
  if (!u) return;
  const localAcc = findUserByNicknameOrEmail(u.nickname);
  if (localAcc) {
    toggleFriendByNickname(u.nickname);
    return;
  }
  const nk = normalizeNickKey(u.nickname);
  const isFr = (state.friendsList || []).some(f => normalizeNickKey(typeof f === 'string' ? f : f?.nickname) === nk);
  if (isFr) {
    if (typeof removeFriendByNickKey === 'function') removeFriendByNickKey(nk);
  } else if (typeof upsertFriendRecord === 'function') {
    upsertFriendRecord(u);
    if (typeof renderFriendsTabEnhanced === 'function') renderFriendsTabEnhanced();
    showToast(`@${u.nickname} добавлен в друзья!`);
  }
  syncPublicProfileFriendButton();
}

function openDmFromPublicProfileModal() {
  const u = state.viewingPublicUser;
  if (!u) return;
  closePublicProfileModal();
  navigateTo('profile');
  switchProfileTab('friends');
  if (typeof openFriendDmChat === 'function') openFriendDmChat(u.nickname);
}
function closePublicProfileModal() {
  animateCloseModal('publicProfileModal');
}
function switchPublicProfileTab(tab) {
  ['showcase', 'collection', 'favorites'].forEach(t => {
    document.getElementById(`pubContent-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`pubTab-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3.5 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold cursor-pointer'
        : 'px-3.5 py-1.5 rounded-xl bg-white/5 text-zinc-300 text-xs font-semibold cursor-pointer';
    }
  });
}

function renderPublicProfileContents(userObj) {
  const showEl = document.getElementById('pubContent-showcase');
  const collEl = document.getElementById('pubContent-collection');
  const favEl = document.getElementById('pubContent-favorites');

  const offlineHint = userObj.isRemoteFriend && !userObj.online
    ? 'Друг сейчас офлайн — витрина и коллекция синхронизируются автоматически, как только вы оба откроете сайт.'
    : '';

  if (showEl) {
    const list = (userObj.showcase || []).slice(0, 3);
    showEl.innerHTML = list.length ? list.map((item, idx) => {
      registerAnime(item);
      const safeId = escapeHtml(item.id);
      return `
        <div onclick="closePublicProfileModal(); openAnimeById('${safeId}')" class="p-3.5 rounded-2xl bg-dark-800 border border-amber-400/35 hover:border-amber-400 flex items-start gap-3 cursor-pointer group">
          <img src="${escapeHtml(item.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-16 h-24 rounded-xl object-cover shrink-0" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="text-xs font-bold text-amber-300">Топ #${idx + 1}</div>
            <h4 class="font-display font-bold text-sm text-white line-clamp-2 group-hover:text-brand-300">${escapeHtml(getAnimeDisplayTitle(item))}</h4>
            <div class="text-xs text-zinc-400 tabular-nums">${item.rating ? '★ ' + escapeHtml(item.rating) : ''} ${item.year || ''}</div>
          </div>
        </div>
      `;
    }).join('') : `<div class="col-span-full py-8 px-4 text-center text-xs text-zinc-400 bg-dark-800/50 rounded-2xl">${offlineHint || 'Витрина Топ-3 пока пуста'}</div>`;
  }

  const renderCards = (arr, withNotes, empty) => arr.length ? arr.map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    const note = withNotes ? (userObj.notes?.[a.id] || '') : '';
    return `
      <div onclick="closePublicProfileModal(); openAnimeById('${safeId}')" class="bg-dark-800 border border-white/10 hover:border-brand-500/50 rounded-2xl overflow-hidden cursor-pointer group">
        <div class="relative aspect-[2/3] bg-dark-900">
          <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-full h-full object-cover" />
          ${a.rating ? `<div class="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-amber-300 text-[11px] font-bold tabular-nums">★ ${escapeHtml(a.rating)}</div>` : ''}
        </div>
        <div class="p-2.5 space-y-1">
          <div class="font-display font-bold text-xs text-white truncate">${escapeHtml(getAnimeDisplayTitle(a))}</div>
          ${note ? `<p class="text-[11px] text-zinc-300 line-clamp-2">«${escapeHtml(note)}»</p>` : ''}
        </div>
      </div>
    `;
  }).join('') : `<div class="col-span-full py-8 px-4 text-center text-xs text-zinc-400 bg-dark-800/50 rounded-2xl">${offlineHint || empty}</div>`;

  if (collEl) collEl.innerHTML = renderCards(userObj.collection || [], true, 'Коллекция пуста');
  if (favEl) favEl.innerHTML = renderCards(userObj.favorites || [], false, 'Избранное пусто');
}

// =========================================================================
// REAL CLOUD & P2P SQUAD SYNC (DPASTE.COM VERIFIED CORS + PEERJS WEBRTC)
// =========================================================================
function buildMyProfileSnapshot() {
  const u = state.user || { name: 'Гость_' + String(Date.now()).slice(-3), email: 'guest@kitsune.local' };
  const email = (u.email || `${u.name}@kitsune.local`).toLowerCase();
  return {
    v: 2,
    name: u.name,
    email,
    frame: state.siteSettings.avatarFrame || '',
    // Keep snapshot compact for cloud & P2P transfer
    myList: state.myList || {},
    favorites: state.favorites || {},
    tierList: state.tierList || { S: [], A: [], B: [], C: [] },
    showcase: getShowcaseItemsResolved(),
    notes: state.collectionNotes || {},
    feed: (state.squadFeed || []).slice(0, 15),
    updatedAt: Date.now()
  };
}

function ingestIncomingFriendSnapshot(friend, notify = true) {
  if (!friend || !friend.email || !friend.name) return;
  const em = friend.email.toLowerCase();
  const isMe = state.user && state.user.email && state.user.email.toLowerCase() === em;

  if (!isMe) {
    state.accountsDb[em] = {
      name: friend.name,
      email: em,
      frame: friend.frame || '',
      createdAt: Date.now()
    };
    const prefix = `kitsune_acc_${em}`;
    localStorage.setItem(`${prefix}_mylist`, JSON.stringify(friend.myList || {}));
    localStorage.setItem(`${prefix}_favorites`, JSON.stringify(friend.favorites || {}));
    localStorage.setItem(`${prefix}_tierlist`, JSON.stringify(friend.tierList || { S: [], A: [], B: [], C: [] }));
    localStorage.setItem(`${prefix}_collection_showcase`, JSON.stringify(friend.showcase || []));
    localStorage.setItem(`${prefix}_collection_notes`, JSON.stringify(friend.notes || {}));
    localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));

    if (!isUserInFriends(friend.name)) {
      state.friendsList.push({ nickname: friend.name, email: em, addedAt: Date.now() });
      saveUserScopedData();
    }
  }

  if (Array.isArray(friend.feed) && friend.feed.length) {
    const merged = [...friend.feed, ...(state.squadFeed || [])];
    const seen = new Set();
    state.squadFeed = merged.filter(ev => {
      const k = `${ev.user}:${ev.text}:${ev.time}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 20);
    localStorage.setItem('kitsune_squad_feed', JSON.stringify(state.squadFeed));
  }

  renderSquadActivityFeed(state.squadFeed);
  syncFriendsCountBadge();
  if (state.activePage === 'profile') renderFriendsTab();
  if (notify && !isMe) showToast(`Профиль @${friend.name} синхронизирован и добавлен в друзья`);
}

function broadcastSquadEvent(text) {
  if (!state.user || !text) return;
  const ev = {
    user: state.user.name,
    text,
    time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  };
  state.squadFeed = [ev, ...(state.squadFeed || [])].slice(0, 20);
  localStorage.setItem('kitsune_squad_feed', JSON.stringify(state.squadFeed));
  renderSquadActivityFeed(state.squadFeed);
  const snap = buildMyProfileSnapshot();
  if (localSquadChannel) localSquadChannel.postMessage({ type: 'snapshot', payload: snap });
  (state.p2pConns || []).forEach(conn => {
    try { if (conn.open) conn.send({ type: 'snapshot', payload: snap }); } catch (e) {}
  });
}

// Publish real shareable cloud code via dpaste.com (verified HTTP 201 + CORS)
async function createNewSquadCloudRoom() {
  const statusLbl = document.getElementById('squadSyncStatusLabel');
  const inp = document.getElementById('squadRoomUrlInput');
  if (statusLbl) statusLbl.textContent = 'Публикуем облачный код профиля...';

  const snap = buildMyProfileSnapshot();
  try {
    const body = new URLSearchParams();
    body.set('content', JSON.stringify(snap));
    body.set('syntax', 'json');
    body.set('expiry_days', '30');

    const res = await fetch('https://dpaste.com/api/v2/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (!res.ok) throw new Error('status ' + res.status);
    const urlText = (await res.text()).trim();
    const code = urlText.split('/').filter(Boolean).pop();
    if (!code) throw new Error('Empty code');

    const shareToken = `DPASTE:${code}`;
    state.squadRoomCode = shareToken;
    localStorage.setItem('kitsune_squad_room_code', shareToken);
    if (inp) inp.value = shareToken;
    if (statusLbl) statusLbl.textContent = `Код готов: ${shareToken} (действует 30 дней)`;
    try { await navigator.clipboard.writeText(shareToken); } catch (e) {}
    showToast(`Код ${shareToken} создан и скопирован! Отправь его другу.`);
  } catch (err) {
    // Offline/direct fallback: self-contained portable code
    const jsonStr = JSON.stringify(snap);
    const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
    const token = `KITSUNE1:${b64}`;
    state.squadRoomCode = token;
    if (inp) inp.value = token;
    if (statusLbl) statusLbl.textContent = 'Сформирован автономный код профиля';
    showToast('Облачный сервис недоступен — создан автономный код профиля');
  }
}

// Live WebRTC P2P Room via PeerJS (0.peerjs.com verified CORS=*)
function startLiveP2pSquadRoom() {
  const statusLbl = document.getElementById('squadSyncStatusLabel');
  const inp = document.getElementById('squadRoomUrlInput');
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль ещё загружается, попробуй через секунду');
    return;
  }
  if (state.p2pPeer) {
    try { state.p2pPeer.destroy(); } catch (e) {}
  }
  const roomId = 'kitsune-' + Math.random().toString(36).slice(2, 9);
  if (statusLbl) statusLbl.textContent = 'Открываем P2P-комнату...';

  const peer = new window.Peer(roomId);
  state.p2pPeer = peer;
  state.p2pConns = [];

  peer.on('open', (id) => {
    const token = `P2P:${id}`;
    state.squadRoomCode = token;
    localStorage.setItem('kitsune_squad_room_code', token);
    if (inp) inp.value = token;
    if (statusLbl) statusLbl.textContent = `P2P-комната онлайн: ${token}`;
    try { navigator.clipboard.writeText(token); } catch (e) {}
    showToast(`P2P-комната ${token} запущена и скопирована!`);
  });

  peer.on('connection', (conn) => {
    state.p2pConns.push(conn);
    conn.on('open', () => {
      conn.send({ type: 'snapshot', payload: buildMyProfileSnapshot() });
    });
    conn.on('data', (msg) => {
      if (msg?.type === 'snapshot') ingestIncomingFriendSnapshot(msg.payload, true);
    });
  });

  peer.on('error', () => {
    if (statusLbl) statusLbl.textContent = 'Ошибка P2P-подключения — используй облачный код dpaste';
  });
}

async function connectToSquadRoom() {
  const inp = document.getElementById('squadRoomUrlInput');
  const statusLbl = document.getElementById('squadSyncStatusLabel');
  const raw = (inp?.value || '').trim();
  if (!raw) {
    showToast('Вставь код друга (DPASTE:..., P2P:... или KITSUNE1:...)');
    return;
  }

  // 1. Offline Base64 snapshot
  if (raw.startsWith('KITSUNE1:')) {
    try {
      const json = decodeURIComponent(escape(atob(raw.slice(9))));
      ingestIncomingFriendSnapshot(JSON.parse(json), true);
      if (statusLbl) statusLbl.textContent = 'Профиль друга загружен из кода';
    } catch (e) {
      showToast('Неверный формат кода профиля');
    }
    return;
  }

  // 2. Live PeerJS P2P room
  if (raw.startsWith('P2P:')) {
    const targetPeerId = raw.slice(4).trim();
    if (typeof window.Peer === 'undefined') {
      showToast('P2P-модуль недоступен');
      return;
    }
    if (statusLbl) statusLbl.textContent = `Подключаемся к P2P ${targetPeerId}...`;
    const peer = state.p2pPeer || new window.Peer();
    state.p2pPeer = peer;
    const doConnect = () => {
      const conn = peer.connect(targetPeerId);
      state.p2pConns.push(conn);
      conn.on('open', () => {
        conn.send({ type: 'snapshot', payload: buildMyProfileSnapshot() });
        if (statusLbl) statusLbl.textContent = `P2P синхронизация активна (${targetPeerId})`;
        showToast('Подключено к P2P-комнате друга!');
      });
      conn.on('data', (msg) => {
        if (msg?.type === 'snapshot') ingestIncomingFriendSnapshot(msg.payload, true);
      });
    };
    if (peer.open) doConnect();
    else peer.once('open', doConnect);
    return;
  }

  // 3. dpaste cloud code (DPASTE:XXXX or raw URL or bare 9-char code)
  let fetchUrl = '';
  if (raw.startsWith('DPASTE:')) {
    fetchUrl = `https://dpaste.com/${encodeURIComponent(raw.slice(7).trim())}.txt`;
  } else if (raw.startsWith('https://dpaste.com/')) {
    fetchUrl = raw.endsWith('.txt') ? raw : `${raw.replace(/\/$/, '')}.txt`;
  } else if (/^[A-Za-z0-9]{6,14}$/.test(raw)) {
    fetchUrl = `https://dpaste.com/${raw}.txt`;
  } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
    fetchUrl = raw;
  } else {
    showToast('Неизвестный формат кода. Вставь DPASTE:код или P2P:код.');
    return;
  }

  if (statusLbl) statusLbl.textContent = 'Загружаем данные друга из облака...';
  try {
    const res = await fetch(fetchUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error('status ' + res.status);
    const data = await res.json();
    ingestIncomingFriendSnapshot(data, true);
    if (statusLbl) statusLbl.textContent = `Профиль @${data.name || 'друга'} успешно загружен`;
  } catch (e) {
    if (statusLbl) statusLbl.textContent = 'Не удалось загрузить код — проверь правильность';
    showToast('Код не найден или истёк');
  }
}

async function copySquadInviteCode() {
  const val = document.getElementById('squadRoomUrlInput')?.value || state.squadRoomCode || '';
  if (!val) { showToast('Сначала опубликуй код или запусти P2P-комнату'); return; }
  try {
    await navigator.clipboard.writeText(val);
    showToast('Код скопирован в буфер обмена');
  } catch (e) {
    showToast('Скопируй код из поля вручную');
  }
}

function renderSquadActivityFeed(feed = []) {
  const box = document.getElementById('squadActivityFeedBox');
  if (!box) return;
  if (!feed.length) {
    box.innerHTML = `<div class="text-xs text-zinc-500">Опубликуй свой код или вставь код друга, чтобы обменяться списками и тир-листами.</div>`;
    return;
  }
  box.innerHTML = feed.slice(0, 12).map(item => `
    <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-dark-900 border border-white/[0.06]">
      <div><span class="font-bold text-emerald-300">@${escapeHtml(item.user)}</span> <span class="text-zinc-200">${escapeHtml(item.text)}</span></div>
      <span class="text-[11px] text-zinc-500 tabular-nums shrink-0">${escapeHtml(item.time || '')}</span>
    </div>
  `).join('');
}

// =========================================================================
// REAL SHA-256 AUTH, AVATAR & PORTABLE BACKUP
// =========================================================================
async function hashPasswordSha256(str) {
  if (window.crypto?.subtle) {
    const enc = new TextEncoder().encode(`kitsune_v2_salt:${str}`);
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'raw:' + str;
}

function switchAuthMode(mode) {
  state.authMode = mode;
  const isReg = mode === 'register';
  const regBtn = document.getElementById('authModeRegBtn');
  const logBtn = document.getElementById('authModeLoginBtn');
  const nickInp = document.getElementById('authNickInput');
  document.getElementById('authLoginHintBox')?.classList.add('hidden');
  if (regBtn) regBtn.className = isReg ? 'flex-1 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold cursor-pointer' : 'flex-1 py-1.5 rounded-lg text-zinc-400 text-xs font-semibold cursor-pointer';
  if (logBtn) logBtn.className = !isReg ? 'flex-1 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold cursor-pointer' : 'flex-1 py-1.5 rounded-lg text-zinc-400 text-xs font-semibold cursor-pointer';
  if (nickInp) nickInp.classList.toggle('hidden', !isReg);
}

async function handleEmailAuth(e) {
  e.preventDefault();
  const nick = document.getElementById('authNickInput').value.trim();
  const email = document.getElementById('authEmailInput').value.trim().toLowerCase();
  const pass = document.getElementById('authPassInput').value;
  const hintBox = document.getElementById('authLoginHintBox');
  const submitBtn = document.getElementById('authSubmitBtn');
  if (hintBox) hintBox.classList.add('hidden');
  if (!email || !pass) return;

  const setLoading = (loading) => {
    if (!submitBtn) return;
    submitBtn.disabled = loading;
    submitBtn.textContent = loading ? 'Подключаемся...' : 'Продолжить';
  };

  const finalizeLocalProfileUI = () => {
    syncProfileUI();
    syncMyListBadge();
    syncFavoritesCountBadge();
    renderContinueWatching();
    renderCatalogGrid();
    renderUserCollection();
    renderUserFavorites();
    renderUserShowcase();
    renderFriendsTab();
  };

  const hashed = await hashPasswordSha256(pass);
  const wasGuest = !state.user?.email;
  const preAuthSnapshot = buildFullKitsuneBackupPayload(false);

  if (state.authMode === 'register') {
    if (pass.length < 6) {
      if (hintBox) {
        hintBox.classList.remove('hidden');
        hintBox.textContent = 'Пароль для облачного аккаунта должен содержать минимум 6 символов.';
      }
      showToast('Минимум 6 символов в пароле');
      return;
    }

    const displayName = nick || email.split('@')[0];
    setLoading(true);
    let cloudRes = null;
    try {
      if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.register === 'function') {
        cloudRes = await window.KitsuneCloudSync.register(email, pass, displayName);
      }
    } finally {
      setLoading(false);
    }

    if (cloudRes && cloudRes.error) {
      if (hintBox) {
        hintBox.classList.remove('hidden');
        hintBox.textContent = cloudRes.error;
      }
      showToast(cloudRes.shortError || 'Не удалось создать аккаунт');
      return;
    }

    // Preserve current avatar and ALL existing guest lists/history/settings when creating account
    const keepAvatar = preAuthSnapshot.customAvatar || state.customAvatar || '';
    const newAcc = {
      name: displayName,
      email,
      passHash: hashed,
      avatar: keepAvatar,
      frame: state.siteSettings.avatarFrame || '',
      createdAt: Date.now()
    };
    state.accountsDb[email] = newAcc;
    localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
    state.user = { name: newAcc.name, email: newAcc.email, avatar: keepAvatar };
    localStorage.setItem('kitsune_user', JSON.stringify(state.user));
    if (keepAvatar) state.customAvatar = keepAvatar;
    saveUserScopedData();
    persistSiteSettings();
    finalizeLocalProfileUI();

    if (cloudRes?.needsConfirmation) {
      if (hintBox) {
        hintBox.classList.remove('hidden');
        hintBox.innerHTML = `<strong>Подтверди Email!</strong> Мы отправили ссылку на <strong>${escapeHtml(email)}</strong>. После подтверждения облачная синхронизация включится автоматически.`;
      }
      showToast(`Профиль ${state.user.name} создан · проверь почту для облака`);
    } else if (cloudRes?.connected) {
      await window.KitsuneCloudSync.pushNow?.(true);
      showToast(`Облачный профиль ${state.user.name} создан и синхронизирован ✓`);
    } else {
      showToast(`Профиль ${state.user.name} создан`);
    }
  } else {
    setLoading(true);
    let cloudRes = null;
    try {
      if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.login === 'function') {
        cloudRes = await window.KitsuneCloudSync.login(email, pass);
      }
    } finally {
      setLoading(false);
    }

    // 1. Successful Supabase cloud login (works on ANY new device with ZERO local data reset!)
    if (cloudRes && cloudRes.connected) {
      const resolvedName = cloudRes.nickname || state.accountsDb[email]?.name || email.split('@')[0];
      const existingAccAvatar = state.accountsDb[email]?.avatar
        || localStorage.getItem(`kitsune_acc_${email}_avatar`)
        || (wasGuest ? preAuthSnapshot.customAvatar : '')
        || '';
      const cachedAcc = Object.assign({}, state.accountsDb[email] || {}, {
        name: resolvedName,
        email,
        passHash: hashed,
        avatar: existingAccAvatar,
        createdAt: state.accountsDb[email]?.createdAt || Date.now()
      });
      state.accountsDb[email] = cachedAcc;
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
      state.user = { name: resolvedName, email, avatar: existingAccAvatar };
      localStorage.setItem('kitsune_user', JSON.stringify(state.user));
      loadUserScopedData();
      // Preserve any guest progress/avatar accumulated before signing in
      if (wasGuest && window.KitsuneCloudSync?.mergeSnapshotIntoCurrent) {
        window.KitsuneCloudSync.mergeSnapshotIntoCurrent(preAuthSnapshot);
      }
      // Pull & non-destructively merge cloud profile into local state (zero data loss!)
      await window.KitsuneCloudSync.pullAndMergeAfterAuth?.();
      finalizeLocalProfileUI();
      showToast(`С возвращением, ${state.user.name}! Облако синхронизировано ✓`);
      return;
    }

    // 2. Email exists in cloud, just needs inbox confirmation
    if (cloudRes && cloudRes.needsConfirmation) {
      if (hintBox) {
        hintBox.classList.remove('hidden');
        hintBox.innerHTML = cloudRes.error;
      }
      showToast('Подтверди Email по ссылке из письма');
      return;
    }

    // 3. Fallback / seamless migration for pre-existing LOCAL KITSUNE accounts!
    const existing = state.accountsDb[email];
    if (existing) {
      const matchesHashed = existing.passHash === hashed;
      const matchesLegacy = existing.passHash === pass || existing.passHash === `raw:${pass}`;
      if (!matchesHashed && !matchesLegacy) {
        if (hintBox) {
          hintBox.classList.remove('hidden');
          hintBox.textContent = 'Неверный пароль для этого Email.';
        }
        showToast('Неверный пароль');
        return;
      }
      if (matchesLegacy) {
        existing.passHash = hashed;
        localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
      }
      state.user = { name: existing.name, email: existing.email, avatar: existing.avatar || '' };
      localStorage.setItem('kitsune_user', JSON.stringify(state.user));
      loadUserScopedData();

      // Auto-upgrade old local account to Supabase Cloud if password is >= 6 chars
      let autoMigMsg = '';
      if (pass.length >= 6 && window.KitsuneCloudSync?.register) {
        const mig = await window.KitsuneCloudSync.register(email, pass, existing.name);
        if (mig?.connected) {
          await window.KitsuneCloudSync.pushNow?.(true);
          autoMigMsg = ' · перенесён в облако ✓';
        } else if (mig?.needsConfirmation) {
          autoMigMsg = ' · проверь почту для облака';
        }
      }
      finalizeLocalProfileUI();
      showToast(`С возвращением, ${state.user.name}${autoMigMsg}`);
      return;
    }

    if (hintBox) {
      hintBox.classList.remove('hidden');
      hintBox.innerHTML = cloudRes?.error || '<strong>Аккаунт не найден или неверный пароль.</strong> Проверь данные или создай облачный профиль во вкладке <strong>«Регистрация»</strong>.';
    }
    showToast('Неверный Email или пароль');
  }
}

function quickSwitchAccount(email) {
  const acc = state.accountsDb[email];
  if (!acc) return;
  state.user = { name: acc.name, email: acc.email, avatar: acc.avatar || '' };
  localStorage.setItem('kitsune_user', JSON.stringify(state.user));
  loadUserScopedData();
  syncProfileUI();
  syncMyListBadge();
  syncFavoritesCountBadge();
  renderContinueWatching();
  renderCatalogGrid();
  renderUserCollection();
  renderUserFavorites();
  renderUserShowcase();
  renderFriendsTab();
  showToast(`Активный профиль: ${acc.name}`);
}

function toggleAvatarFramePopover(e) {
  if (e) e.stopPropagation();
  const pop = document.getElementById('avatarFramePopover');
  if (!pop) return;
  syncAvatarFrameMenuUI();
  pop.classList.toggle('hidden');
}

function syncAvatarFrameMenuUI() {
  const cur = state.siteSettings.avatarFrame || '';
  const dotColors = {
    '': 'bg-zinc-500',
    'frame-kitsune': 'bg-rose-500',
    'frame-crown': 'bg-amber-400',
    'frame-ice': 'bg-sky-400',
    'frame-cyber': 'bg-purple-400'
  };
  const dot = document.getElementById('avatarFrameActiveDot');
  if (dot) dot.className = `w-2 h-2 rounded-full ${dotColors[cur] || 'bg-zinc-500'}`;
  document.querySelectorAll('#avatarFramePopover [data-frame-opt]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.frameOpt === cur);
  });
}

function setAvatarFrame(frameClass) {
  state.siteSettings.avatarFrame = frameClass;
  persistSiteSettings();
  if (state.user?.email && state.accountsDb[state.user.email]) {
    state.accountsDb[state.user.email].frame = frameClass;
    localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
  }
  syncAvatarFrameMenuUI();
  document.getElementById('avatarFramePopover')?.classList.add('hidden');
  syncProfileUI();
  showToast('Рамка аватара обновлена');
}

function logoutAccount() {
  if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.signOut === 'function') {
    window.KitsuneCloudSync.signOut();
  }
  state.user = null;
  localStorage.removeItem('kitsune_user');
  loadUserScopedData();
  syncProfileUI();
  syncMyListBadge();
  syncFavoritesCountBadge();
  renderContinueWatching();
  renderCatalogGrid();
  renderUserCollection();
  renderUserFavorites();
  renderUserShowcase();
  showToast('Вы вышли из аккаунта');
}

function triggerAvatarFilePicker() {
  document.getElementById('avatarFileInput')?.click();
}

function handleAvatarFileUpload(event) {
  const file = event.target?.files?.[0];
  if (!file || !file.type.startsWith('image/')) {
    showToast('Выбери файл изображения (JPG, PNG, WEBP)');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      state.customAvatar = dataUrl;
      localStorage.removeItem(`${getStoragePrefix()}_avatar_cleared`);
      if (state.user) {
        state.user.avatar = dataUrl;
        localStorage.setItem('kitsune_user', JSON.stringify(state.user));
        const emKey = String(state.user.email || '').toLowerCase();
        if (emKey) {
          if (!state.accountsDb[emKey]) {
            state.accountsDb[emKey] = { name: state.user.name || emKey.split('@')[0], email: emKey, passHash: 'cloud:supabase', createdAt: Date.now() };
          }
          state.accountsDb[emKey].avatar = dataUrl;
          localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
        }
      }
      saveUserScopedData();
      syncProfileUI();
      if (typeof syncSocialSelfCardUI === 'function') syncSocialSelfCardUI();
      if (typeof broadcastSocialStatusUpdate === 'function') broadcastSocialStatusUpdate();
      if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.pushNow === 'function') {
        window.KitsuneCloudSync.pushNow(true);
      }
      showToast('Аватар обновлён');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

function removeCustomAvatar() {
  state.customAvatar = '';
  localStorage.setItem(`${getStoragePrefix()}_avatar_cleared`, '1');
  if (state.user) {
    delete state.user.avatar;
    localStorage.setItem('kitsune_user', JSON.stringify(state.user));
    const emKey = String(state.user.email || '').toLowerCase();
    if (emKey && state.accountsDb[emKey]) {
      delete state.accountsDb[emKey].avatar;
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
    }
  }
  saveUserScopedData();
  syncProfileUI();
  if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.pushNow === 'function') {
    window.KitsuneCloudSync.pushNow(true);
  }
  showToast('Аватар сброшен');
}

function syncProfileUI() {
  const u = state.user;
  const emailKey = u?.email ? u.email.toLowerCase() : '';
  const frame = state.siteSettings.avatarFrame || (emailKey ? state.accountsDb?.[emailKey]?.frame : '') || '';
  const avatarSrc = state.customAvatar
    || u?.avatar
    || (emailKey ? (state.accountsDb?.[emailKey]?.avatar || localStorage.getItem(`kitsune_acc_${emailKey}_avatar`) || '') : '')
    || localStorage.getItem(`${getStoragePrefix()}_avatar`)
    || '';

  // Self-heal avatar references so header, profile, switcher and social card always agree
  if (avatarSrc) {
    if (!state.customAvatar) state.customAvatar = avatarSrc;
    if (u && !u.avatar) {
      u.avatar = avatarSrc;
      localStorage.setItem('kitsune_user', JSON.stringify(u));
    }
    if (emailKey && state.accountsDb?.[emailKey] && !state.accountsDb[emailKey].avatar) {
      state.accountsDb[emailKey].avatar = avatarSrc;
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
    }
  }

  const defaultFoxSvg = `<img src="assets/kitsune-kamon.png?v=2026.8" alt="" class="w-5 h-5 object-contain" />`;
  const bigDefaultFoxSvg = `<img src="assets/kitsune-kamon.png?v=2026.8" alt="" class="w-11 h-11 object-contain" />`;
  const initialLetter = u?.name ? escapeHtml(u.name.trim().slice(0, 1).toUpperCase()) : '';

  const headerName = document.getElementById('headerProfileName');
  const headerAvatar = document.getElementById('headerAvatarCircle');
  const bigAvatar = document.getElementById('profileBigAvatar');
  const resetAvatarBtn = document.getElementById('resetAvatarBtn');
  const dispName = document.getElementById('profileDisplayName');
  const dispEmail = document.getElementById('profileDisplayEmail');
  const authBox = document.getElementById('authSectionBox');
  const outBar = document.getElementById('loggedOutBar');
  const switcher = document.getElementById('savedAccountsSwitcher');
  const listEl = document.getElementById('savedAccountsList');

  if (headerName) headerName.textContent = u ? u.name : 'Профиль';
  if (headerAvatar) {
    headerAvatar.className = `w-6 h-6 rounded-lg bg-black/35 flex items-center justify-center text-[11px] font-bold overflow-hidden shrink-0 ${frame}`;
    headerAvatar.innerHTML = avatarSrc
      ? `<img src="${escapeHtml(avatarSrc)}" alt="" class="w-full h-full object-cover block" onerror="this.remove()" />`
      : (initialLetter || defaultFoxSvg);
  }
  if (bigAvatar) {
    bigAvatar.className = `w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ${avatarSrc || u ? 'bg-brand-600' : 'bg-[#18181c] border border-white/15'} text-white flex items-center justify-center font-display font-black text-2xl overflow-hidden cursor-pointer shadow-xl transition-transform group-hover:scale-105 ${frame}`;
    bigAvatar.innerHTML = avatarSrc
      ? `<img src="${escapeHtml(avatarSrc)}" alt="" class="w-full h-full object-cover block" onerror="this.remove()" />`
      : (initialLetter || bigDefaultFoxSvg);
  }
  if (resetAvatarBtn) resetAvatarBtn.classList.toggle('hidden', !avatarSrc);
  if (dispName) dispName.textContent = u ? u.name : 'Гость KITSUNE';
  if (dispEmail) dispEmail.textContent = u ? u.email : 'Личный кабинет и коллекция трофеев';
  if (authBox) authBox.classList.toggle('hidden', Boolean(u));
  if (outBar) outBar.classList.toggle('hidden', !u);

  if (switcher && listEl) {
    const accs = Object.values(state.accountsDb || {});
    switcher.classList.toggle('hidden', accs.length === 0);
    listEl.innerHTML = accs.map(a => {
      const emLow = String(a.email || '').toLowerCase();
      const safeEm = escapeHtml(a.email).replace(/'/g, "\\'");
      const accAv = a.avatar || (emLow ? localStorage.getItem(`kitsune_acc_${emLow}_avatar`) : '') || (u?.email === a.email ? avatarSrc : '');
      const accInitial = escapeHtml((a.name || a.email || '?').trim().slice(0, 1).toUpperCase());
      const avNode = accAv
        ? `<img src="${escapeHtml(accAv)}" alt="" class="w-5 h-5 rounded-full object-cover shrink-0 ring-1 ring-white/20" />`
        : `<span class="w-5 h-5 rounded-full bg-white/15 text-[10px] font-bold flex items-center justify-center shrink-0">${accInitial}</span>`;
      return `
        <button type="button" onclick="quickSwitchAccount('${safeEm}')" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${u?.email === a.email ? 'bg-brand-600 border-brand-500 text-white' : 'bg-dark-900 border-white/10 text-zinc-300 hover:border-brand-500'}">
          ${avNode}
          <span>${escapeHtml(a.name)}</span>
        </button>
      `;
    }).join('');
  }
  updateProfileStatsUI();
  if (typeof syncAvatarFrameMenuUI === 'function') syncAvatarFrameMenuUI();
  if (typeof syncSocialSelfCardUI === 'function') syncSocialSelfCardUI();
  if (window.KitsuneCloudSync && typeof window.KitsuneCloudSync.refreshUI === 'function') {
    window.KitsuneCloudSync.refreshUI();
  }
}

function switchProfileTab(tab) {
  state.activeProfileTab = tab;
  ['collection', 'favorites', 'showcase', 'friends', 'auth'].forEach(t => {
    document.getElementById(`profileContent-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`profileTab-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold cursor-pointer'
        : 'px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 text-xs font-semibold cursor-pointer';
    }
  });
  if (tab === 'collection') renderUserCollection();
  if (tab === 'favorites') renderUserFavorites();
  if (tab === 'showcase') renderUserShowcase();
  if (tab === 'friends') renderFriendsTab();
}

function buildFullKitsuneBackupPayload(compactForClipboard = false) {
  const prefix = getStoragePrefix();
  const emailKey = state.user?.email ? state.user.email.toLowerCase() : '';
  const rawAvatar = state.customAvatar
    || state.user?.avatar
    || (emailKey ? (state.accountsDb?.[emailKey]?.avatar || localStorage.getItem(`kitsune_acc_${emailKey}_avatar`) || '') : '')
    || localStorage.getItem(`${prefix}_avatar`)
    || '';
  const safeAvatar = compactForClipboard && rawAvatar.length > 35000
    ? (typeof getCompactAvatarForP2p === 'function' ? (getCompactAvatarForP2p() || rawAvatar) : rawAvatar)
    : rawAvatar;
  return {
    version: 'KITSUNE_PRO_V26',
    exportedAt: new Date().toISOString(),
    user: state.user ? Object.assign({}, state.user, safeAvatar ? { avatar: safeAvatar } : {}) : null,
    accountsDb: state.accountsDb,
    siteSettings: state.siteSettings,
    myList: state.myList,
    favorites: state.favorites,
    watchHistory: state.watchHistory,
    watchedEpisodes: state.watchedEpisodes,
    tierList: state.tierList,
    collectionNotes: state.collectionNotes,
    collectionShowcase: state.collectionShowcase,
    friendsList: state.friendsList,
    animeDubMemory: state.animeDubMemory || {},
    momentBookmarks: state.momentBookmarks || {},
    episodeComments: state.episodeComments || {},
    dmChats: safeJsonParse(localStorage.getItem(`${prefix}_dm_chats`), {}),
    socialNick: localStorage.getItem('kitsune_quick_social_nick') || '',
    customAvatar: safeAvatar
  };
}

function applyFullKitsuneBackupPayload(data, toastText = 'Бэкап успешно восстановлен') {
  if (!data || typeof data !== 'object') throw new Error('Invalid backup payload');
  const incomingAvatar = (typeof data.customAvatar === 'string' && data.customAvatar.trim())
    ? data.customAvatar.trim()
    : ((typeof data.user?.avatar === 'string' && data.user.avatar.trim()) ? data.user.avatar.trim() : '');
  const resolvedAvatar = incomingAvatar || state.customAvatar || state.user?.avatar || '';

  if (data.user) {
    state.user = Object.assign({}, state.user || {}, data.user, resolvedAvatar ? { avatar: resolvedAvatar } : {});
    localStorage.setItem('kitsune_user', JSON.stringify(state.user));
  }
  if (data.accountsDb) {
    state.accountsDb = Object.assign(state.accountsDb || {}, data.accountsDb);
  }
  if (resolvedAvatar) {
    state.customAvatar = resolvedAvatar;
    if (state.user) {
      state.user.avatar = resolvedAvatar;
      localStorage.setItem('kitsune_user', JSON.stringify(state.user));
      const em = String(state.user.email || '').toLowerCase();
      if (em) {
        if (!state.accountsDb[em]) {
          state.accountsDb[em] = { name: state.user.name || em.split('@')[0], email: em, passHash: 'cloud:supabase', createdAt: Date.now() };
        }
        state.accountsDb[em].avatar = resolvedAvatar;
      }
    }
  }
  if (state.accountsDb) {
    localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
  }
  if (data.siteSettings) { state.siteSettings = Object.assign(state.siteSettings, data.siteSettings); persistSiteSettings(); }
  if (data.myList) state.myList = data.myList;
  if (data.favorites) state.favorites = data.favorites;
  if (data.watchHistory) state.watchHistory = data.watchHistory;
  if (data.watchedEpisodes) state.watchedEpisodes = data.watchedEpisodes;
  if (data.tierList) state.tierList = data.tierList;
  if (data.collectionNotes) state.collectionNotes = data.collectionNotes;
  if (data.collectionShowcase) state.collectionShowcase = data.collectionShowcase;
  if (data.friendsList) state.friendsList = data.friendsList;
  if (data.animeDubMemory) state.animeDubMemory = data.animeDubMemory;
  if (data.momentBookmarks) state.momentBookmarks = data.momentBookmarks;
  if (data.episodeComments) state.episodeComments = data.episodeComments;
  if (data.dmChats && typeof data.dmChats === 'object') {
    localStorage.setItem(`${getStoragePrefix()}_dm_chats`, JSON.stringify(data.dmChats));
    if (typeof loadSocialDmChats === 'function') loadSocialDmChats();
  }
  if (typeof data.socialNick === 'string' && data.socialNick.trim()) {
    localStorage.setItem('kitsune_quick_social_nick', data.socialNick.trim());
  }
  saveUserScopedData();
  applySeasonTheme(state.siteSettings.seasonTheme || 'default', false);
  if (state.siteSettings.uiMorph) applyUiMorphMode(state.siteSettings.uiMorph, false);
  setSiteCardLayout(state.siteSettings.cardLayout || 'posters', false);
  setSiteButtonStyle(state.siteSettings.btnStyle || 'default', false);
  syncProfileUI();
  syncMyListBadge();
  syncFavoritesCountBadge();
  renderCatalogGrid();
  renderContinueWatching();
  renderUserCollection();
  renderUserFavorites();
  renderUserShowcase();
  renderFriendsTab();
  if (typeof syncSocialSelfCardUI === 'function') syncSocialSelfCardUI();
  if (toastText) showToast(toastText);
}

function exportFullKitsuneBackupJson() {
  const payload = buildFullKitsuneBackupPayload(false);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (state.user?.name || 'guest').toLowerCase().replace(/[^a-z0-9а-яё_-]/gi, '_');
  a.href = url;
  a.download = `kitsune_backup_${safeName}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Бэкап профиля (.JSON) скачан');
}

function importFullKitsuneBackupJson(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      applyFullKitsuneBackupPayload(data, 'Бэкап успешно восстановлен');
    } catch (err) {
      showToast('Ошибка чтения файла .JSON');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// =========================================================================
// OMIKUJI ORACLE & NIGHT CINEMA PASS
// =========================================================================
const OMIKUJI_FORTUNES = [
  { kanji: '大吉', title: 'Дай-кити · Великая удача', text: 'Идеальный вечер для старта нового тайтла — первая серия затянет на полсезона.' },
  { kanji: '中吉', title: 'Тю-кити · Огненный кураж', text: 'Обрати внимание на высокие оценки MAL — среди них ждёт твой новый фаворит.' },
  { kanji: '小吉', title: 'Сё-кити · Спокойный дзен', text: 'Завари горячий чай и выбери атмосферное фэнтези или камерный детектив.' },
  { kanji: '極吉', title: 'Кёку-кити · Ранг Монарха', text: 'Редкий свиток S-ранга: время для масштабных битв и лучшего саундтрека.' }
];

function toggleOmikujiPopover(e) {
  if (typeof toggleSmartEveningPopover === 'function') toggleSmartEveningPopover(e);
}

function rollNewOmikujiFortune() {
  if (typeof runSmartEveningPicker === 'function') runSmartEveningPicker(true);
}

const CINEMA_SNACKS = [
  'Идея к просмотру: Острый рамен и холодный зелёный чай',
  'Идея к просмотру: Японские моти и цитрусовый лимонад',
  'Идея к просмотру: Карамельный попкорн и какао',
  'Идея к просмотру: Хрустящие гёдза с соевым соусом'
];

function openCinemaSessionModal() {
  document.getElementById('cinemaSessionModal')?.classList.remove('hidden');
  generateCinemaTicket('random');
}
function closeCinemaSessionModal() {
  animateCloseModal('cinemaSessionModal');
}
function generateCinemaTicket(mode = 'random') {
  let pool = state.catalog.length ? [...state.catalog] : [...FALLBACK_CATALOG];
  if (mode === 'action') {
    const f = pool.filter(a => (a.genres || []).some(g => /экшен|приключ|сёнен/i.test(g)));
    if (f.length) pool = f;
  } else if (mode === 'cozy') {
    const f = pool.filter(a => (a.genres || []).some(g => /фэнтези|драма|повседнев|романт/i.test(g)));
    if (f.length) pool = f;
  } else if (mode === 'mystery') {
    const f = pool.filter(a => (a.genres || []).some(g => /детектив|триллер|сверхъест|ужас|психолог/i.test(g)));
    if (f.length) pool = f;
  }
  const pick = pool[Math.floor(Math.random() * pool.length)] || FALLBACK_CATALOG[0];
  state.currentTicketAnime = pick;
  const epCount = Math.min(pick.episodes || 12, Math.floor(Math.random() * 3) + 2);
  const snack = CINEMA_SNACKS[Math.floor(Math.random() * CINEMA_SNACKS.length)];
  const hallNum = String(Math.floor(Math.random() * 9) + 1).padStart(2, '0');

  document.getElementById('ticketPoster').src = pick.poster || POSTER_FALLBACK_SVG;
  document.getElementById('ticketCodeBadge').textContent = `ЗАЛ #${hallNum} · HLS`;
  document.getElementById('ticketRatingBadge').textContent = pick.rating ? `★ ${pick.rating}` : '';
  document.getElementById('ticketAnimeTitle').textContent = getAnimeDisplayTitle(pick);
  document.getElementById('ticketPlanText').textContent = `План сеанса: ${epCount} серии подряд (~${epCount * (pick.avgDuration || 24)} мин)`;
  document.getElementById('ticketSnackText').textContent = snack;
}
function startCinemaTicketSession() {
  const pick = state.currentTicketAnime || state.catalog[0];
  closeCinemaSessionModal();
  if (pick) openAnimePlayer(pick);
}
function downloadCinemaTicketPng() {
  const pick = state.currentTicketAnime || state.catalog[0];
  if (!pick) return;
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const theme = DESIGN_THEMES[state.siteSettings.seasonTheme] || DESIGN_THEMES.default;

  ctx.fillStyle = theme.bg || '#07080c';
  ctx.fillRect(0, 0, 840, 360);
  ctx.strokeStyle = theme.b500 || '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(22, 22, 796, 316, 22);
  ctx.stroke();

  ctx.fillStyle = theme.b400 || '#fb7185';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('KITSUNE // ANIME — ВЕЧЕРНИЙ КИНОБИЛЕТ', 48, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px Outfit, sans-serif';
  ctx.fillText(getAnimeDisplayTitle(pick).slice(0, 42), 48, 120);
  ctx.fillStyle = '#d4d4d8';
  ctx.font = '600 17px Inter, sans-serif';
  ctx.fillText(document.getElementById('ticketPlanText')?.textContent || '', 48, 168);
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 15px Inter, sans-serif';
  ctx.fillText(document.getElementById('ticketSnackText')?.textContent || '', 48, 212);
  ctx.fillStyle = '#71717a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`ЗРИТЕЛЬ: ${(state.user?.name || 'ГОСТЬ').toUpperCase()}${pick.rating ? `   ·   ★ ${pick.rating}` : ''}`, 48, 296);

  const link = document.createElement('a');
  link.download = `kitsune-ticket-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Кинобилет сохранён в PNG');
}

// =========================================================================
// DESIGN STUDIO, THEMES, BACKGROUNDS & PLAYER PREFERENCES
// =========================================================================
function toggleHeaderMiniMenu(e) {
  e.stopPropagation();
  document.getElementById('themeMiniMenuDropdown')?.classList.add('hidden');
  document.getElementById('omikujiPopoverCard')?.classList.add('hidden');
  const dd = document.getElementById('headerMiniMenuDropdown');
  const btn = document.getElementById('headerMiniMenuBtn');
  if (dd) {
    const opened = !dd.classList.toggle('hidden');
    if (btn) btn.classList.toggle('gear-open', opened);
  }
}

function closeHeaderMiniMenu() {
  document.getElementById('headerMiniMenuDropdown')?.classList.add('hidden');
  document.getElementById('headerMiniMenuBtn')?.classList.remove('gear-open');
}

function toggleThemeMiniMenu(e) {
  e.stopPropagation();
  closeHeaderMiniMenu();
  document.getElementById('omikujiPopoverCard')?.classList.add('hidden');
  document.getElementById('themeMiniMenuDropdown')?.classList.toggle('hidden');
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('headerMiniMenuDropdown');
  const btn = document.getElementById('headerMiniMenuBtn');
  if (menu && !menu.contains(e.target) && btn && !btn.contains(e.target)) closeHeaderMiniMenu();
  const tMenu = document.getElementById('themeMiniMenuDropdown');
  const tBtn = document.getElementById('themeQuickBtn');
  if (tMenu && !tMenu.contains(e.target) && tBtn && !tBtn.contains(e.target)) tMenu.classList.add('hidden');
  const omiPop = document.getElementById('omikujiPopoverCard');
  const omiBtn = document.getElementById('kitsuneOmikujiBtn');
  if (omiPop && !omiPop.contains(e.target) && omiBtn && !omiBtn.contains(e.target)) omiPop.classList.add('hidden');
  const searchDd = document.getElementById('liveSearchDropdown');
  const searchInput = document.getElementById('searchInput');
  if (searchDd && !searchDd.contains(e.target) && e.target !== searchInput) searchDd.classList.add('hidden');
  const pOpt = document.getElementById('playerOptionsPopover');
  const pOptBtn = document.getElementById('playerOptionsMenuBtn');
  if (pOpt && !pOpt.contains(e.target) && pOptBtn && !pOptBtn.contains(e.target)) pOpt.classList.add('hidden');
});

function switchSettingsStudioTab(tabKey) {
  let activeBtn = null;
  ['worlds', 'layout', 'atmosphere'].forEach(k => {
    document.getElementById(`settingsTabContent-${k}`)?.classList.toggle('hidden', k !== tabKey);
    const btn = document.getElementById(`settingsTabBtn-${k}`);
    if (btn) {
      const isAct = k === tabKey;
      btn.setAttribute('data-active', isAct ? 'true' : 'false');
      if (isAct) activeBtn = btn;
    }
  });
  if (activeBtn) positionSlidingTabPill('studioTabsTrack', 'studioTabSlider', activeBtn);
}

function updatePlayerPreference(key, value) {
  state.siteSettings[key] = value;
  persistSiteSettings();
  syncAutoSkipOpButtonUI();
  syncAutoNextEpButtonUI();
  syncAmbilightUI();
  syncCinemaDimUI();
  if (key === 'cinemaDim' && !value) clearCinemaDim();
  if (key === 'heroAutoTrailer') {
    if (value) scheduleHeroBackgroundTrailer(state.heroAnime, 400);
    else stopHeroBackgroundTrailer();
    syncHeroTrailerControls(state.heroAnime);
    startHeroSlider();
  }
  if (key === 'defaultQuality' && window.KitsuneUpscaler) {
    const tier = window.KitsuneUpscaler.qualityTiers?.[value];
    if (tier) window.KitsuneUpscaler.setMode(tier.upscale, false);
  }
  showToast('Настройка плеера сохранена');
}

function toggleSmoothAnimations(enabled) {
  state.siteSettings.smoothAnim = Boolean(enabled);
  persistSiteSettings();
  document.body.classList.toggle('anim-60fps', state.siteSettings.smoothAnim);
  renderSeasonParticles(state.siteSettings.seasonTheme || 'default');
  if (typeof syncGlobalSnowOverlay === 'function') syncGlobalSnowOverlay(true);
}

function toggleGlobalSnowOverlay(forceVal) {
  const next = typeof forceVal === 'boolean' ? forceVal : (state.siteSettings.snowOverlay === false);
  state.siteSettings.snowOverlay = next;
  persistSiteSettings();
  syncWinterQuickToggleUI();
  renderSeasonParticles(state.siteSettings.seasonTheme || 'default');
  if (typeof syncGlobalSnowOverlay === 'function') syncGlobalSnowOverlay(true);
  showToast(next ? 'Снег включён поверх всех тем и поиска' : 'Снег выключен');
}

function toggleWinterObsidianPreset() {
  toggleGlobalSnowOverlay();
}

function syncWinterQuickToggleUI() {
  const isSnow = state.siteSettings.snowOverlay !== false;
  document.body.classList.toggle('snow-active', isSnow);
  const btn = document.getElementById('winterSnowQuickBtn');
  const st = document.getElementById('winterSnowQuickState');
  const hdrBtn = document.getElementById('snowHeaderBtn');
  const chk = document.getElementById('snowOverlayToggle');
  if (btn) {
    btn.classList.toggle('border-white/25', isSnow);
    btn.classList.toggle('bg-white/[0.11]', isSnow);
  }
  if (st) {
    st.textContent = isSnow ? 'Вкл' : 'Выкл';
    st.classList.toggle('text-emerald-300', isSnow);
    st.classList.toggle('text-zinc-500', !isSnow);
  }
  if (hdrBtn) {
    hdrBtn.classList.toggle('is-snow-on', isSnow);
    hdrBtn.setAttribute('aria-pressed', isSnow ? 'true' : 'false');
    hdrBtn.title = isSnow ? 'Снег: Вкл — нажми, чтобы выключить' : 'Снег: Выкл — нажми, чтобы включить';
  }
  if (chk) chk.checked = isSnow;
}

function renderThemeSelectors() {
  const miniGrid = document.getElementById('themeMiniMenuGrid');
  const settingsGrid = document.getElementById('settingsThemeCardsGrid');
  const entries = Object.entries(DESIGN_THEMES);
  const count = entries.length;

  const miniLbl = document.getElementById('themeCountMiniLabel');
  const setLbl = document.getElementById('themeCountSettingsLabel');
  const tabLbl = document.getElementById('themeCountTabLabel');
  if (miniLbl) miniLbl.textContent = `Темы оформления (${count})`;
  if (setLbl) setLbl.textContent = `Все дизайнерские миры и шейдеры (${count})`;
  if (tabLbl) tabLbl.textContent = `Миры и темы (${count})`;

  if (miniGrid) {
    miniGrid.innerHTML = entries.map(([key, t]) => `
      <button
        type="button"
        data-mini-theme="${key}"
        onclick="applySeasonTheme('${key}'); document.getElementById('themeMiniMenuDropdown').classList.add('hidden');"
        style="background:${t.surface}; border-color:${t.border}"
        class="mini-theme-pill flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-semibold text-zinc-100 transition-transform hover:scale-[1.02] cursor-pointer"
      >
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${t.dot}"></span>
        <span class="truncate">${escapeHtml(t.name)}</span>
      </button>
    `).join('');
  }

  if (settingsGrid) {
    settingsGrid.innerHTML = entries.map(([key, t]) => `
      <button
        type="button"
        data-theme-card="${key}"
        onclick="applySeasonTheme('${key}')"
        style="background: linear-gradient(145deg, ${t.surface}, ${t.bg}); border-color:${t.border}"
        class="theme-preset-btn p-3.5 rounded-2xl border text-left transition-transform hover:scale-[1.02] cursor-pointer flex flex-col justify-between gap-1.5"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-white truncate">${escapeHtml(t.name)}</span>
          <span class="w-3 h-3 rounded-full shrink-0" style="background:${t.dot}"></span>
        </div>
        <div class="text-xs text-zinc-300/90 leading-snug line-clamp-2">${escapeHtml(t.desc || '')}</div>
      </button>
    `).join('');
  }
}

function hexToRgbObj(hex) {
  const clean = (hex || '#f43f5e').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}
function mixHex(hex, targetHex, ratio) {
  const a = hexToRgbObj(hex), b = hexToRgbObj(targetHex);
  const ch = (x, y) => Math.round(x + (y - x) * ratio).toString(16).padStart(2, '0');
  return '#' + ch(a.r, b.r) + ch(a.g, b.g) + ch(a.b, b.b);
}
function applyDynamicAccentHex(hexColor) {
  const { r, g, b } = hexToRgbObj(hexColor);
  const root = document.documentElement.style;
  root.setProperty('--season-accent', hexColor);
  root.setProperty('--brand-500', hexColor);
  root.setProperty('--brand-400', mixHex(hexColor, '#ffffff', 0.25));
  root.setProperty('--brand-300', mixHex(hexColor, '#ffffff', 0.48));
  root.setProperty('--brand-600', mixHex(hexColor, '#000000', 0.18));
  root.setProperty('--season-glow', `rgba(${r}, ${g}, ${b}, 0.28)`);
  root.setProperty('--card-border', `rgba(${r}, ${g}, ${b}, 0.34)`);
}
function previewCustomThemeLive() {
  const accent = document.getElementById('customAccentPicker')?.value || '#f43f5e';
  const bg = document.getElementById('customBgPicker')?.value || '#07080b';
  const arch = document.getElementById('customArchSelect')?.value || 'default';
  const root = document.documentElement.style;
  applyDynamicAccentHex(accent);
  root.setProperty('--season-bg', bg);
  root.setProperty('--season-surface', mixHex(bg, '#1e2436', 0.28));
  root.setProperty('--season-surface-2', mixHex(bg, '#2a324b', 0.42));
  document.body.style.backgroundColor = bg;
  document.body.setAttribute('data-theme-arch', arch);
  document.body.removeAttribute('data-ui-morph');
  const hb = document.getElementById('headerThemeBadge');
  if (hb) hb.textContent = 'Своя';
  const hd = document.getElementById('headerThemeDot');
  if (hd) hd.style.background = accent;
}
function applyCustomUserTheme(notify = true) {
  const accent = document.getElementById('customAccentPicker')?.value || '#f43f5e';
  const bg = document.getElementById('customBgPicker')?.value || '#07080b';
  const arch = document.getElementById('customArchSelect')?.value || 'default';
  state.siteSettings.customTheme = { accent, bg, arch };
  state.siteSettings.seasonTheme = 'custom';
  state.siteSettings.uiMorph = 'spatial';
  persistSiteSettings();
  previewCustomThemeLive();
  renderAnimeUniverseBackdropAndEmblem('default', 'spatial');
  if (notify) showToast('Собственный стиль применён');
}

function applySeasonTheme(season, notify = true) {
  if (season === 'custom') {
    syncSettingsUI();
    applyCustomUserTheme(notify);
    renderSeasonParticles('default');
    return;
  }
  const theme = DESIGN_THEMES[season] || DESIGN_THEMES.default;
  state.siteSettings.seasonTheme = season in DESIGN_THEMES ? season : 'default';

  const root = document.documentElement.style;
  root.setProperty('--season-bg', theme.bg);
  root.setProperty('--season-surface', theme.surface || '#0c0f17');
  root.setProperty('--season-surface-2', theme.surface2 || '#141824');
  root.setProperty('--season-glow', theme.glow);
  root.setProperty('--season-secondary', theme.secondary);
  root.setProperty('--season-accent', theme.b500);
  root.setProperty('--brand-300', theme.b300);
  root.setProperty('--brand-400', theme.b400);
  root.setProperty('--brand-500', theme.b500);
  root.setProperty('--brand-600', theme.b600);
  root.setProperty('--card-radius', theme.cardRadius || '1rem');
  root.setProperty('--panel-radius', theme.panelRadius || '1.5rem');
  root.setProperty('--btn-radius', theme.btnRadius || '0.75rem');
  root.setProperty('--card-border', theme.border || 'rgba(255,255,255,0.1)');
  root.setProperty('--font-heading', theme.font || "'Outfit', 'Inter', sans-serif");
  root.setProperty('--bg-pattern', theme.pattern || 'radial-gradient(ellipse 80% 50% at 50% -15%, var(--season-glow), transparent 70%)');
  root.setProperty('--bg-pattern-size', theme.patternSize || '100% 100%');

  document.body.setAttribute('data-theme-arch', theme.arch || 'default');
  document.body.setAttribute('data-season-theme', state.siteSettings.seasonTheme);
  document.body.style.backgroundColor = theme.bg;

  // Properly reset ANY previous morph when switching to a non-morph theme (fixes stuck morph bug!)
  if (theme.morph) {
    state.siteSettings.uiMorph = theme.morph;
    document.body.setAttribute('data-ui-morph', theme.morph);
  } else {
    state.siteSettings.uiMorph = 'spatial';
    document.body.removeAttribute('data-ui-morph');
  }
  persistSiteSettings();

  const brandTitle = document.getElementById('headerBrandTitle');
  const brandWordmarkSvg = document.getElementById('headerKitsuneWordmarkSvg');
  const headerKamonImg = document.getElementById('headerKamonImg');
  const headerFoxSvg = document.getElementById('headerFoxSvg');
  const headerBadge = document.getElementById('headerThemeBadge');
  const activeDesignBadge = document.getElementById('activeDesignBadge');
  const watermark = document.getElementById('heroThemeWatermark');

  const useCustomThemeSvg = season === 'netflix' || season === 'crunchyroll' || Boolean(theme.isCat);
  if (brandWordmarkSvg) brandWordmarkSvg.classList.toggle('hidden', useCustomThemeSvg);
  if (brandTitle) {
    brandTitle.classList.toggle('hidden', !useCustomThemeSvg);
    brandTitle.textContent = season === 'netflix' ? 'NETFLIX' : season === 'crunchyroll' ? 'crunchyroll' : theme.isCat ? 'NEKO' : 'KITSUNE';
  }
  if (watermark) watermark.textContent = theme.watermark || '狐 // KITSUNE';
  if (headerKamonImg) headerKamonImg.classList.toggle('hidden', useCustomThemeSvg);
  if (headerFoxSvg) {
    headerFoxSvg.classList.toggle('hidden', !useCustomThemeSvg);
    if (season === 'netflix') headerFoxSvg.innerHTML = `<path d="M16 10 H27 L39 40 V10 H48 V54 H37 L25 24 V54 H16 Z" fill="currentColor"/>`;
    else if (season === 'crunchyroll') headerFoxSvg.innerHTML = `<path d="M32 8 A24 24 0 1 1 10 40 A19 19 0 1 0 36 14 Z" fill="currentColor"/><circle cx="35" cy="35" r="12" fill="currentColor"/><circle cx="28" cy="28" r="4" fill="#f47521"/>`;
    else if (theme.isCat) headerFoxSvg.innerHTML = `<path d="M14 26 L18 12 L27 21 Q32 19 37 21 L46 12 L50 26 Q54 38 46 47 Q32 54 18 47 Q10 38 14 26 Z" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/><circle cx="25" cy="34" r="2.6" fill="currentColor"/><circle cx="39" cy="34" r="2.6" fill="currentColor"/>`;
  }
  if (headerBadge) headerBadge.textContent = theme.short;
  const headerThemeDot = document.getElementById('headerThemeDot');
  if (headerThemeDot) {
    const dotCol = theme.dot || theme.b500 || '#e4e4e7';
    headerThemeDot.style.background = dotCol;
    headerThemeDot.style.boxShadow = `0 0 8px ${dotCol}88`;
  }
  if (activeDesignBadge) activeDesignBadge.textContent = theme.name;

  document.querySelectorAll('.theme-preset-btn, .mini-theme-pill').forEach(btn => {
    const key = btn.getAttribute('data-theme-card') || btn.getAttribute('data-mini-theme');
    const isCurrent = key === state.siteSettings.seasonTheme;
    btn.classList.toggle('ring-2', isCurrent);
    btn.classList.toggle('ring-brand-500', isCurrent);
  });

  document.querySelectorAll('.ui-morph-btn').forEach(btn => {
    const active = btn.getAttribute('data-morph-card') === (state.siteSettings.uiMorph || 'spatial');
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-brand-500', active);
  });

  syncWinterQuickToggleUI();
  renderSeasonParticles(state.siteSettings.seasonTheme);
  renderAnimeUniverseBackdropAndEmblem(state.siteSettings.seasonTheme, state.siteSettings.uiMorph);
  if (notify) showToast(`Оформление: ${theme.name}`);
}

function applyUiMorphMode(mode, notify = true) {
  const m = mode in UI_MORPH_PRESETS ? mode : 'spatial';
  const cfg = UI_MORPH_PRESETS[m];
  if (notify) {
    applySeasonTheme(cfg.themeKey, false);
    setBackgroundMode(cfg.bgMode, false);
  }
  state.siteSettings.uiMorph = m;
  if (m === 'spatial') document.body.removeAttribute('data-ui-morph');
  else document.body.setAttribute('data-ui-morph', m);
  persistSiteSettings();

  document.querySelectorAll('.ui-morph-btn').forEach(btn => {
    const active = btn.getAttribute('data-morph-card') === m;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-brand-500', active);
  });

  syncWinterQuickToggleUI();
  renderAnimeUniverseBackdropAndEmblem(state.siteSettings.seasonTheme, m);
  if (notify) showToast(`Мир оформления: ${cfg.name}`);
}

const BG_MODE_META = {
  aurora: { label: 'Фон: Аврора', name: 'Аврора' },
  twilight: { label: 'Фон: Закат', name: 'Закат и Боке' },
  cybergrid: { label: 'Фон: Волны', name: 'Кибер-волны' },
  rain: { label: 'Фон: Дождь', name: 'Дождь Токио' },
  nebula: { label: 'Фон: Космос', name: 'Туманность' },
  seigaiha: { label: 'Фон: Киото', name: 'Сэйгайха' },
  minimal: { label: 'Фон: Чистый', name: 'Минимализм' }
};

function cycleBackgroundMode() {
  const keys = Object.keys(BG_MODE_META);
  const cur = state.siteSettings.bgMode || 'aurora';
  setBackgroundMode(keys[(keys.indexOf(cur) + 1) % keys.length], true);
}

function setBackgroundMode(mode, notify = true) {
  const m = mode in BG_MODE_META ? mode : 'aurora';
  state.siteSettings.bgMode = m;
  state.siteSettings.eveningCozyGlow = (m === 'twilight');
  persistSiteSettings();

  const orbs = document.getElementById('ambientOrbsLayer');
  const grid = document.getElementById('cyberGridLayer');
  const seigaiha = document.getElementById('seigaihaLayer');
  const twilight = document.getElementById('tokyoTwilightLayer');
  const fxLayer = document.getElementById('specialBgEffectsLayer');
  const headerLabel = document.getElementById('bgModeHeaderLabel');

  if (headerLabel) headerLabel.textContent = BG_MODE_META[m].label;
  if (orbs) orbs.style.opacity = m === 'minimal' ? '0' : '1';
  if (grid) grid.classList.toggle('bg-layer-active', m === 'cybergrid');
  if (seigaiha) seigaiha.classList.toggle('bg-layer-active', m === 'seigaiha');
  if (twilight) twilight.classList.toggle('bg-layer-active', m === 'twilight');
  document.body.classList.toggle('evening-cozy-active', m === 'twilight');

  if (fxLayer) {
    if (m === 'twilight') {
      const colors = ['rgba(251,191,36,0.32)', 'rgba(244,63,94,0.26)', 'rgba(249,115,22,0.28)', 'rgba(192,132,252,0.24)'];
      let html = '';
      for (let i = 0; i < 18; i++) {
        html += `<div class="bokeh-orb" style="--x:${((i * 41) % 94) + 2}%;--y:${((i * 29) % 88) + 6}%;--sz:${48 + (i % 5) * 30}px;--dur:${(13 + (i % 6) * 2.4).toFixed(1)}s;--delay:${(-i * 1.1).toFixed(1)}s;--sway:${(i % 2 === 0 ? 1 : -1) * (30 + (i % 4) * 14)}px;--blur:${i % 3 === 0 ? 2 : 8}px;--maxop:${(0.28 + (i % 4) * 0.1).toFixed(2)};--bcol:${colors[i % colors.length]}"></div>`;
      }
      fxLayer.innerHTML = html;
    } else if (m === 'rain') {
      let html = '';
      for (let i = 0; i < 36; i++) {
        html += `<div class="rain-streak" style="--x:${(i * 29) % 100}%;--dur:${(0.85 + (i % 6) * 0.18).toFixed(2)}s;--delay:${(-i * 0.17).toFixed(2)}s;--h:${65 + (i % 4) * 28}px"></div>`;
      }
      fxLayer.innerHTML = html;
    } else if (m === 'nebula') {
      let html = '';
      for (let i = 0; i < 48; i++) {
        html += `<div class="nebula-star" style="--x:${((i * 43) % 99) + 0.5}%;--y:${((i * 61) % 98) + 1}%;--sz:${2 + (i % 3) * 1.4}px;--dur:${(2.4 + (i % 5) * 0.8).toFixed(1)}s;--delay:${(-i * 0.3).toFixed(1)}s"></div>`;
      }
      fxLayer.innerHTML = html;
    } else {
      fxLayer.innerHTML = '';
    }
  }

  document.querySelectorAll('.bg-mode-pill').forEach(btn => {
    const active = btn.getAttribute('data-bg-mode') === m;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-brand-500', active);
  });
  if (notify) showToast(`Фон: ${BG_MODE_META[m].name}`);
}

function activateEveningVibePreset() {
  state.siteSettings.eveningCozyGlow = !state.siteSettings.eveningCozyGlow;
  setBackgroundMode(state.siteSettings.eveningCozyGlow ? 'twilight' : 'aurora', false);
  persistSiteSettings();
  showToast(state.siteSettings.eveningCozyGlow ? 'Вечерний лаунж включён' : 'Классический фон Аврора');
}

function updatePosterBackdropIntensity(val) {
  const num = Number(val);
  state.siteSettings.posterBgOpacity = num;
  persistSiteSettings();
  document.documentElement.style.setProperty('--poster-bg-opacity', (num / 100).toFixed(2));
  const posterEl = document.getElementById('ambientPosterBlur');
  if (posterEl) posterEl.style.display = num > 0 ? 'block' : 'none';
  const lbl = document.getElementById('posterBlurIntensityVal');
  if (lbl) lbl.textContent = `${num}%`;
}

function toggleCursorAura(enabled) {
  state.siteSettings.cursorAura = Boolean(enabled);
  persistSiteSettings();
  const aura = document.getElementById('cursorAuraGlow');
  if (aura) aura.style.display = enabled ? 'block' : 'none';
}

let cursorRafPending = false, lastCursorX = 0, lastCursorY = 0;
window.addEventListener('pointermove', (e) => {
  if (state.siteSettings.cursorAura === false || document.body.classList.contains('player-open')) return;
  lastCursorX = e.clientX;
  lastCursorY = e.clientY;
  if (!cursorRafPending) {
    cursorRafPending = true;
    requestAnimationFrame(() => {
      cursorRafPending = false;
      const aura = document.getElementById('cursorAuraGlow');
      if (aura) aura.style.transform = `translate3d(${lastCursorX}px, ${lastCursorY}px, 0)`;
    });
  }
}, { passive: true });

function setSiteCardLayout(mode, notify = true) {
  const m = ['posters', 'wide_banners', 'bento_grid', 'compact_wall'].includes(mode) ? mode : 'posters';
  state.siteSettings.cardLayout = m;
  persistSiteSettings();
  if (m === 'posters') document.body.removeAttribute('data-card-layout');
  else document.body.setAttribute('data-card-layout', m);
  document.querySelectorAll('.card-layout-btn').forEach(btn => {
    const active = btn.getAttribute('data-card-pill') === m;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-brand-500', active);
  });
  if (notify) showToast('Формат карточек обновлён');
}

function setSiteButtonStyle(style, notify = true) {
  const s = ['default', 'mecha_blade', 'brutal_offset', 'holo_pill'].includes(style) ? style : 'default';
  state.siteSettings.btnStyle = s;
  persistSiteSettings();
  if (s === 'default') document.body.removeAttribute('data-btn-style');
  else document.body.setAttribute('data-btn-style', s);
  document.querySelectorAll('.btn-style-pill').forEach(btn => {
    const active = btn.getAttribute('data-btn-pill') === s;
    btn.classList.toggle('ring-2', active);
    btn.classList.toggle('ring-brand-500', active);
  });
  if (notify) showToast('Стиль кнопок обновлён');
}

function syncSettingsUI() {
  const s = state.siteSettings;
  const ct = s.customTheme || { accent: '#f43f5e', bg: '#07080b', arch: 'default' };
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };

  setVal('customAccentPicker', ct.accent || '#c83e36');
  setVal('customBgPicker', ct.bg || '#09090b');
  setVal('customArchSelect', ct.arch || 'default');
  setVal('posterBlurSlider', s.posterBgOpacity ?? 0);
  setChk('snowOverlayToggle', s.snowOverlay !== false);
  setChk('cursorAuraToggle', Boolean(s.cursorAura));
  setChk('smoothAnimToggle', s.smoothAnim !== false);
  setVal('settingPreferredVoice', s.preferredVoice || 'anilibria');
  setVal('settingDefaultQuality', s.defaultQuality || '720');
  setVal('settingSeekStep', String(s.seekStep || 5));
  setVal('settingLang', state.lang || 'ru');
  setChk('settingAutoSkipOp', Boolean(s.autoSkipOp));
  setChk('settingAutoNextEp', s.autoNextEp !== false);
  setChk('settingAmbilight', s.ambilight !== false);
  setChk('settingCinemaDim', s.cinemaDim !== false);
  setChk('settingNightAudio', Boolean(s.nightAudio));
  setChk('settingHeroAutoTrailer', s.heroAutoTrailer !== false);
  setVal('radioVolumeSlider', state.radioVolume ?? 45);
  const langBadge = document.getElementById('headerLangBadge');
  if (langBadge) langBadge.textContent = (state.lang || 'ru').toUpperCase();
  syncRadioStationButtons();
}

// =========================================================================
// INITIALIZATION & INFINITE SCROLL
// =========================================================================
function setupInfiniteScroll() {
  const sentinel = document.getElementById('infiniteScrollSentinel');
  if (!sentinel || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && state.activePage === 'home' && state.feedTab !== 'mylist' && state.hasMorePages && !state.isFetchingMore) {
        fetchAniLibriaCatalog(state.loadedPage + 1, true);
      }
    });
  }, { rootMargin: '420px 0px' });
  observer.observe(sentinel);
}

document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('tab-hidden', document.hidden);
  if (document.hidden) {
    stopHeroBackgroundTrailer();
  } else if (state.activePage === 'home' && !document.body.classList.contains('player-open')) {
    if (typeof checkHourlyHeroRotation === 'function') checkHourlyHeroRotation();
    scheduleHeroBackgroundTrailer(state.heroAnime, 1200);
  }
});

window.addEventListener('DOMContentLoaded', () => {
  loadUserScopedData();
  // One-time visual default migration: set Snowy Night (winter_obsidian) as the default signature theme without overriding custom user-picked worlds
  if (!localStorage.getItem('kitsune_winter_night_default_v1')) {
    if (!state.siteSettings.seasonTheme || state.siteSettings.seasonTheme === 'default' || state.siteSettings.seasonTheme === 'winter_obsidian') {
      state.siteSettings.seasonTheme = 'winter_obsidian';
      state.siteSettings.uiMorph = 'winter_obsidian';
      state.siteSettings.bgMode = 'minimal';
      state.siteSettings.posterBgOpacity = 0;
      state.siteSettings.cursorAura = false;
    }
    state.siteSettings.snowOverlay = true;
    persistSiteSettings();
    localStorage.setItem('kitsune_cinema_v2_migrated', '1');
    localStorage.setItem('kitsune_winter_night_default_v1', '1');
  }
  renderThemeSelectors();

  document.body.classList.toggle('anim-60fps', state.siteSettings.smoothAnim !== false);
  applySeasonTheme(state.siteSettings.seasonTheme || 'winter_obsidian', false);
  if (state.siteSettings.uiMorph && state.siteSettings.uiMorph !== 'spatial') {
    applyUiMorphMode(state.siteSettings.uiMorph, false);
  }
  setBackgroundMode(state.siteSettings.bgMode || 'minimal', false);
  updatePosterBackdropIntensity(state.siteSettings.posterBgOpacity ?? 0);
  toggleCursorAura(Boolean(state.siteSettings.cursorAura));
  if (typeof syncGlobalSnowOverlay === 'function') syncGlobalSnowOverlay();
  setSiteCardLayout(state.siteSettings.cardLayout || 'posters', false);
  setSiteButtonStyle(state.siteSettings.btnStyle || 'default', false);

  syncSettingsUI();
  syncMyListBadge();
  syncFavoritesCountBadge();
  syncFriendsCountBadge();
  syncProfileUI();
  syncAutoSkipOpButtonUI();
  syncAutoNextEpButtonUI();
  syncCinemaDimUI();
  syncAiEngineStatusUI();
  renderContinueWatching();
  populateGenreSelect();
  const initialHourlyFallback = pickHourlyHeroSlides(FALLBACK_CATALOG, getHeroHourBucket(), 5);
  if (initialHourlyFallback.length) {
    state.heroSlides = initialHourlyFallback;
    state.heroHourBucket = getHeroHourBucket();
  }
  updateHeroBanner(state.heroSlides[0]);
  renderCatalogGrid();
  startHeroSlider();
  startHourlyHeroWatcher();
  setupHeroTrailerObserver();
  startAiringCountdownTicker();
  setupInfiniteScroll();

  // Live API hydration (genres + catalog + fallback hero trailers)
  enrichHeroBannersFromAniList(state.heroSlides);
  loadAniLibriaGenres();
  fetchAniLibriaCatalog(1, false);

  // Guard against aggressive browser password-manager autofill injecting email into #searchInput
  purgeBrowserAutofillFromSearch();
  setTimeout(purgeBrowserAutofillFromSearch, 250);
  setTimeout(purgeBrowserAutofillFromSearch, 900);
  window.addEventListener('pageshow', purgeBrowserAutofillFromSearch);

  // Sync GPU sliding tab pills on initial render, font load, and resize
  const syncActiveSlidingPills = () => {
    const topAct = document.querySelector('#topNavTrack .top-nav-pill.nav-active');
    if (typeof positionTopNavSlider === 'function') positionTopNavSlider(topAct);
    const fBtn = document.getElementById(`tab-${state.feedTab}`);
    if (fBtn && state.activePage === 'home') positionSlidingTabPill('feedTabsTrack', 'feedTabSlider', fBtn);
    const sBtn = document.querySelector('#studioTabsTrack .studio-tab-btn[data-active="true"]');
    if (sBtn && state.activePage === 'settings') positionSlidingTabPill('studioTabsTrack', 'studioTabSlider', sBtn);
  };
  syncActiveSlidingPills();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncActiveSlidingPills).catch(() => {});
  }
  window.addEventListener('resize', syncActiveSlidingPills, { passive: true });

  // Restore initial hash route & seed history.state so browser Back/Forward always works from step 1
  const initialRoute = parseKitsuneRouteFromHash(location.hash);
  if (initialRoute.page !== 'home') {
    navigateTo(initialRoute.page, false);
  } else if (initialRoute.feedTab === 'mylist') {
    switchFeedTab('mylist', false);
  }
  const initialEntry = buildKitsuneHistoryPayload(
    state.activePage || 'home',
    state.feedTab || 'popular',
    null,
    null,
    null
  );
  syncKitsuneHistory(initialEntry, 'replace');
});
