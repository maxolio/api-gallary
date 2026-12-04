import {
  stripHtml,
  getCategoryConfig,
  nextRandomOffset,
  prefetchImage,
  scheduleRefill,
  setBuffer,
  shuffleArray,
  takeFromBuffer,
} from './utils.js';

const SEARCH_BASE = 'https://jpsearch.go.jp/api/item/search/jps-cross';
const ITEM_BASE = 'https://jpsearch.go.jp/api/item/';
const totalCache = new Map();
const pageBuffer = new Map();
const refillingKeys = new Set();

const categories = [
  { id: 'all', label: 'Вся живопись', count: 716, db: 'apmoa_mapps', tempo: '' },
  { id: 'ukansai', label: 'Свитки и гравюры (Кансай)', count: 634, db: 'ukansai', tempo: '' },
  { id: 'edo', label: 'Эпоха Эдо (1603–1868)', count: 128, db: 'apmoa_mapps', tempo: 'edo' },
  { id: 'meiji', label: 'Эпоха Мэйдзи (1868–1912)', count: 51, db: 'apmoa_mapps', tempo: 'meiji' },
  { id: 'taisyo', label: 'Эпоха Тайсё (1912–1926)', count: 83, db: 'apmoa_mapps', tempo: 'taisyo' },
  { id: 'showa', label: 'Эпоха Сёва (XX век)', count: 138, db: 'apmoa_mapps', tempo: 'showa' },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 128, db: 'apmoa_mapps', tempo: 'edo' },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    tags: [
      { query: 'Hokusai', label: 'Кацусика Хокусай' },
      { query: 'Hiroshige', label: 'Утагава Хиросигэ' },
      { query: 'Yokoyama Taikan', label: 'Ёкояма Тайкан' },
      { query: 'Kawai Gyokudo', label: 'Каваи Гёкудо' },
      { query: 'Hishida Shunso', label: 'Хисида Сюнсо' },
      { query: 'Takeuchi Seiho', label: 'Такэути Сэйхо' },
      { query: 'Kuroda Seiki', label: 'Курода Сэйки' },
      { query: 'Fujishima Takeji', label: 'Фудзисима Такэдзи' },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'landscape', label: 'Пейзаж' },
      { query: 'portrait', label: 'Портрет' },
      { query: 'flower', label: 'Цветы' },
      { query: 'bird', label: 'Птицы' },
      { query: 'mountain', label: 'Горы' },
      { query: 'river', label: 'Река' },
      { query: 'sea', label: 'Море' },
      { query: 'screen', label: 'Ширма' },
    ],
  },
  {
    id: 'mood',
    title: 'Природа и сезоны',
    tags: [
      { query: 'spring', label: 'Весна' },
      { query: 'summer', label: 'Лето' },
      { query: 'autumn', label: 'Осень' },
      { query: 'winter', label: 'Зима' },
      { query: 'moon', label: 'Луна' },
      { query: 'snow', label: 'Снег' },
      { query: 'cherry', label: 'Сакура' },
      { query: 'Fuji', label: 'Гора Фудзи' },
    ],
  },
  {
    id: 'highlights',
    title: 'Шедевры коллекции',
    tags: [
      { query: '__highlights__', label: '★ Шедевры коллекции' },
    ],
  },
];

function pickPreferredText(list) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const cleaned = list
    .map((v) => String(v || '').replace(/\/画$/, '').trim())
    .filter(Boolean);
  if (cleaned.length === 0) return '';
  const latin = cleaned.find((v) => /[A-Za-z]/.test(v));
  return latin || cleaned[0];
}

function buildImageUrls(common) {
  const candidates = [
    ...(Array.isArray(common.contentsUrl) ? common.contentsUrl : []),
    ...(Array.isArray(common.thumbnailUrl) ? common.thumbnailUrl : []),
  ];

  const raw = candidates.find((url) => {
    const s = String(url || '').trim();
    if (!s || s.includes('museumcollection.tokyo')) return false;
    if (/manifest(\.json)?(\?|$)/i.test(s) || /\.json(\?|$)/i.test(s)) return false;
    return true;
  }) || '';

  if (!raw) {
    return { imageWeb: '', imageFull: '' };
  }

  // Апскейл IIIF-картинок (например, Kansai University)
  if (/\/full\/\d+,\//i.test(raw)) {
    return {
      imageWeb: raw.replace(/\/full\/\d+,\//i, '/full/1200,/'),
      imageFull: raw.replace(/\/full\/\d+,\//i, '/full/full/'),
    };
  }

  return { imageWeb: raw, imageFull: raw };
}

function normalize(item) {
  if (!item || !item.common) return null;
  const common = item.common;

  const rights = String(common.contentsRightsType || '').toLowerCase();
  if (rights !== 'pdm' && rights !== 'cc0') return null;

  const { imageWeb, imageFull } = buildImageUrls(common);
  if (!imageWeb) return null;

  const titleEn = String(common.titleEn || '').trim();
  const titleJp = String(common.title || '').trim();
  const title = titleEn || titleJp || 'Без названия';

  const artist = pickPreferredText(common.contributor) || 'Неизвестный художник';
  const date = pickPreferredText(common.temporal) || '';

  const descParts = [];
  if (titleEn && titleJp && titleEn !== titleJp) {
    descParts.push(`Оригинальное название: ${titleJp}`);
  }
  if (common.description) {
    descParts.push(stripHtml(String(common.description)));
  }

  const dbLabel = common.database === 'ukansai'
    ? 'Kansai University Digital Archive'
    : 'Aichi Prefectural Museum of Art';

  return {
    id: `jps-${item.id}`,
    museum: 'japan',
    museumName: 'Japan Search',
    title,
    artist,
    date,
    medium: dbLabel,
    description: descParts.join('\n\n'),
    imageWeb,
    imageFull: imageFull || imageWeb,
    isPublicDomain: true,
    museumUrl: common.linkUrl || `https://jpsearch.go.jp/item/${item.id}`,
  };
}

function buildSearchUrl({ db, tempo, query, from, size }) {
  const params = new URLSearchParams();
  params.set('f-rights', 'pdm');
  params.set('f-type', '絵画');
  params.set('f-contents', 'internet');
  if (db) params.set('f-db', db);
  if (tempo) params.set('f-tempo', tempo);
  if (query && query !== '__highlights__') {
    params.set('keyword', query);
  }
  params.set('from', String(Math.max(0, from)));
  params.set('size', String(size));
  return `${SEARCH_BASE}?${params.toString()}`;
}

async function fetchRandom(categoryId, mode = 'random', index = 0, query = '', _artistOnly = false, excludeIds = new Set()) {
  const category = getCategoryConfig(categories, categoryId);
  const trimmedQuery = query.trim();
  const isHighlights = trimmedQuery === '__highlights__';

  const db = isHighlights ? 'apmoa_mapps' : category.db;
  const tempo = isHighlights ? 'edo' : (trimmedQuery ? '' : category.tempo);
  const searchQuery = isHighlights ? '' : trimmedQuery;
  const cacheKey = `${db}|${tempo}|${searchQuery.toLowerCase()}`;
  const bufferKey = `${mode}|${cacheKey}`;

  const buffered = takeFromBuffer(pageBuffer, bufferKey, mode, index, excludeIds);
  if (buffered) {
    const cachedTotal = totalCache.get(cacheKey) || buffered.total || 0;
    if (mode === 'random' && cachedTotal > 10) {
      scheduleRefill(pageBuffer, refillingKeys, bufferKey, 3, async () => {
        const refillFrom = nextRandomOffset(bufferKey, cachedTotal, 10);
        const res = await fetch(buildSearchUrl({ db, tempo, query: searchQuery, from: refillFrom, size: 10 }));
        if (!res.ok) return [];
        const data = await res.json();
        return (data.list || [])
          .map((item, idx) => {
            const normalized = normalize(item);
            if (!normalized) return null;
            return {
              ...normalized,
              categoryLabel: category.label,
              position: refillFrom + idx + 1,
              total: cachedTotal,
            };
          })
          .filter(Boolean);
      });
    }
    return buffered;
  }

  let total = totalCache.get(cacheKey);
  if (typeof total !== 'number') {
    const probeRes = await fetch(buildSearchUrl({ db, tempo, query: searchQuery, from: 0, size: 1 }));
    if (!probeRes.ok) {
      throw new Error(`Ошибка Japan Search API: ${probeRes.status}`);
    }
    const probeData = await probeRes.json();
    total = Number(probeData.hit) || 0;
    if (total === 0) {
      throw new Error('По этому запросу в Japan Search ничего не найдено.');
    }
    totalCache.set(cacheKey, total);
  }

  const pageSize = 10;
  const maxAttempts = mode === 'random' ? 4 : 2;

  for (let attempts = 0; attempts < maxAttempts; attempts++) {
    const from = mode === 'sequential'
      ? Math.floor((index % total) / pageSize) * pageSize
      : nextRandomOffset(bufferKey, total, pageSize);

    const res = await fetch(buildSearchUrl({ db, tempo, query: searchQuery, from, size: pageSize }));
    if (!res.ok) {
      throw new Error(`Ошибка Japan Search API: ${res.status}`);
    }
    const data = await res.json();
    const rawList = Array.isArray(data.list) ? data.list : [];

    const normalizedList = rawList
      .map((item, idx) => {
        const artwork = normalize(item);
        if (!artwork) return null;
        return {
          ...artwork,
          categoryLabel: category.label,
          position: from + idx + 1,
          total,
        };
      })
      .filter(Boolean);

    if (normalizedList.length === 0) continue;

    if (mode === 'sequential') {
      const targetPos = (index % total) + 1;
      const startIdx = Math.max(0, normalizedList.findIndex((a) => a.position >= targetPos));
      const [chosen, ...rest] = normalizedList.slice(startIdx);
      if (chosen) {
        if (rest.length > 0) {
          setBuffer(pageBuffer, bufferKey, rest);
          prefetchImage(rest[0].imageWeb);
        }
        return chosen;
      }
      return normalizedList[0];
    }

    const fresh = normalizedList.filter((a) => !excludeIds.has(a.id));
    const pool = fresh.length > 0
      ? fresh
      : (total <= 10 || attempts >= 2 ? normalizedList : []);

    if (pool.length === 0) continue;

    const shuffled = shuffleArray(pool);
    const [chosen, ...rest] = shuffled;
    if (rest.length > 0) {
      setBuffer(pageBuffer, bufferKey, rest);
      prefetchImage(rest[0].imageWeb);
    }
    return chosen;
  }

  throw new Error('Не удалось загрузить картину из Japan Search. Попробуйте ещё раз.');
}

async function fetchById(rawId) {
  const res = await fetch(`${ITEM_BASE}${encodeURIComponent(rawId)}`);
  if (!res.ok) {
    throw new Error(`Картина не найдена в Japan Search (${res.status}).`);
  }
  const data = await res.json();
  const artwork = normalize(data);
  if (!artwork) {
    throw new Error('У этой работы нет открытого изображения в Public Domain.');
  }
  return {
    ...artwork,
    categoryLabel: 'Из ссылки',
    position: 1,
    total: 1,
  };
}

export default {
  id: 'japan',
  name: 'Japan Search',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
