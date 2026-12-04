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

const BASE_URL = 'https://search.artsmia.org/';
const BASE_FILTER = 'classification:Paintings AND rights_type:"Public Domain" AND image:valid';
const totalCache = new Map();
const pageBuffer = new Map();
const refillingKeys = new Set();

const categories = [
  { id: 'all', label: 'Вся живопись', count: 2591, filter: '' },
  { id: 'japanese', label: 'Японская живопись', count: 1326, filter: 'country:Japan' },
  { id: 'european', label: 'Европейская живопись', count: 524, filter: 'department:"European Art"' },
  { id: 'chinese', label: 'Китайская живопись', count: 380, filter: 'country:China' },
  { id: 'americas', label: 'Искусство Америк', count: 186, filter: 'department:"Arts of the Americas"' },
  { id: 'indian', label: 'Индийские миниатюры', count: 102, filter: 'country:India' },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 503, filter: 'room:G*' },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    hasRelated: true,
    tags: [
      { query: 'Rembrandt', label: 'Рембрандт' },
      { query: 'Gogh', label: 'Винсент Ван Гог' },
      { query: 'Monet', label: 'Клод Моне' },
      { query: 'El Greco', label: 'Эль Греко' },
      { query: 'Poussin', label: 'Никола Пуссен' },
      { query: 'Goya', label: 'Франсиско Гойя' },
      { query: 'Courbet', label: 'Гюстав Курбе' },
      { query: 'Corot', label: 'Камиль Коро' },
      { query: 'Delacroix', label: 'Эжен Делакруа' },
      { query: 'Pissarro', label: 'Камиль Писсарро' },
      { query: 'Degas', label: 'Эдгар Дега' },
      { query: 'Renoir', label: 'Пьер Огюст Ренуар' },
      { query: 'Cezanne', label: 'Поль Сезанн' },
      { query: 'Gauguin', label: 'Поль Гоген' },
      { query: 'Sargent', label: 'Джон Сингер Сарджент' },
      { query: 'Boudin', label: 'Эжен Буден' },
      { query: 'Hokusai', label: 'Кацусика Хокусай' },
      { query: 'Hiroshige', label: 'Утагава Хиросигэ' },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'landscape', label: 'Пейзажи' },
      { query: 'portrait', label: 'Портреты' },
      { query: 'still life', label: 'Натюрморты' },
      { query: 'flowers', label: 'Цветы' },
      { query: 'birds', label: 'Птицы' },
      { query: 'mountains', label: 'Горы' },
      { query: 'river', label: 'Реки' },
      { query: 'sea', label: 'Море' },
      { query: 'snow', label: 'Снег и зима' },
      { query: 'autumn', label: 'Осень' },
      { query: 'screen', label: 'Японские ширмы' },
      { query: 'scroll', label: 'Свитки' },
      { query: 'mythology', label: 'Мифология' },
    ],
  },
  {
    id: 'places',
    title: 'Культуры и регионы',
    tags: [
      { query: 'Japan', label: 'Япония' },
      { query: 'China', label: 'Китай' },
      { query: 'India', label: 'Индия' },
      { query: 'France', label: 'Франция' },
      { query: 'Italy', label: 'Италия' },
      { query: 'Netherlands', label: 'Нидерланды' },
      { query: 'United States', label: 'США' },
      { query: 'Mexico', label: 'Мексика' },
    ],
  },
];

function escapeQueryTerm(value) {
  return String(value || '').replace(/["\\]/g, ' ').trim();
}

function buildSearchQuery(category, query, artistOnly) {
  const parts = [BASE_FILTER];
  const isHighlights = query === '__highlights__';

  if (category.filter && !isHighlights) {
    parts.push(category.filter);
  }

  if (isHighlights) {
    parts.push('room:G*');
  } else if (query) {
    const clean = escapeQueryTerm(query);
    if (clean) {
      parts.push(artistOnly ? `artist:"${clean}"` : `"${clean}"`);
    }
  }

  return parts.join(' AND ');
}

function normalize(item) {
  const isPublicDomain = item.rights_type === 'Public Domain';
  const hasImage = item.image === 'valid' && Boolean(item.id);
  if (!isPublicDomain || !hasImage) return null;

  const artistName = (item.artist || '').trim();
  const lifeDate = (item.life_date || '').trim();
  let artist = artistName || 'Автор неизвестен';
  if (artistName && lifeDate) {
    artist = `${artistName} (${lifeDate})`;
  }

  const details = [];
  const mainText = stripHtml(item.text || '');
  if (mainText) details.push(mainText);

  const provenance = stripHtml(item.provenance || '');
  if (provenance && provenance.length <= 450) {
    details.push(`Провенанс: ${provenance}`);
  }

  const dimensions = (item.dimension || '')
    .replace(/\r?\n+/g, ' · ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const room = (item.room || '').trim();
  const gallery = room && room !== 'Not on View' ? `Зал ${room}` : '';

  return {
    id: `mia-${item.id}`,
    museum: 'mia',
    title: (item.title || '').trim() || 'Без названия',
    artist,
    technique: (item.medium || '').trim(),
    date: (item.dated || '').trim(),
    dimensions,
    gallery,
    description: details.join('\n\n'),
    imageWeb: `https://1.api.artsmia.org/800/${item.id}.jpg`,
    imageFull: `https://1.api.artsmia.org/full/${item.id}.jpg`,
    isPublicDomain: true,
    isHighlight: Boolean(item.highlights || room.startsWith('G')),
    url: `https://collections.artsmia.org/art/${item.id}`,
  };
}

function getTotalFromResponse(json) {
  const total = json?.hits?.total;
  if (typeof total === 'number') return total;
  return total?.value || 0;
}

const brokenImageIds = new Set();

function probeImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), 5000);
    img.onload = () => {
      clearTimeout(timer);
      done(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(false);
    };
    img.src = url;
  });
}

async function filterReachableImages(artworks) {
  const candidates = artworks.filter((item) => !brokenImageIds.has(item.id));
  if (candidates.length === 0) return [];

  const checked = await Promise.all(
    candidates.map(async (item) => {
      const ok = await probeImage(item.imageWeb);
      if (ok) return item;
      brokenImageIds.add(item.id);
      return null;
    })
  );
  return checked.filter(Boolean);
}

async function fetchPageChunk(category, mode, index, query, artistOnly, excludeIds, total) {
  const from =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`mia|${category.id}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const esQuery = buildSearchQuery(category, query, artistOnly);
  const url = `${BASE_URL}${encodeURIComponent(esQuery)}?size=10&from=${from}`;
  const response = await fetch(url);
  if (!response.ok) return [];

  const json = await response.json();
  const hits = json?.hits?.hits || [];
  const normalized = hits
    .map((hit, idx) => {
      const artwork = normalize(hit._source || {});
      if (!artwork) return null;
      return {
        ...artwork,
        categoryLabel: category.label,
        position: Math.min(total, from + idx + 1),
        total,
      };
    })
    .filter(Boolean);

  const valid = await filterReachableImages(
    mode === 'sequential'
      ? normalized
      : normalized.filter((item) => !excludeIds.has(item.id))
  );

  if (mode !== 'sequential') {
    valid.splice(0, valid.length, ...shuffleArray(valid));
  }
  return valid;
}

async function fetchRandom(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
  const bufferKey = `${mode}|${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
  if (attempts === 0) {
    const buffered = takeFromBuffer(pageBuffer, bufferKey, mode, index, excludeIds);
    if (buffered) {
      if (buffered.total > 10) {
        const category = getCategoryConfig(categories, categoryId);
        const remaining = pageBuffer.get(bufferKey)?.length || 0;
        const nextIndex = index + remaining + 1;
        scheduleRefill(pageBuffer, refillingKeys, bufferKey, 9, () =>
          fetchPageChunk(category, mode, nextIndex, query, artistOnly, excludeIds, buffered.total)
        );
      }
      return buffered;
    }
  }

  if (attempts >= 5) {
    throw new Error('Не удалось подобрать картину из коллекции Minneapolis Institute of Art.');
  }

  const category = getCategoryConfig(categories, categoryId);
  const esQuery = buildSearchQuery(category, query, artistOnly);
  let total = category.count;

  if (query) {
    const cacheKey = `${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
    if (totalCache.has(cacheKey)) {
      total = totalCache.get(cacheKey);
    } else {
      const probeRes = await fetch(`${BASE_URL}${encodeURIComponent(esQuery)}?size=1`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска Mia: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = getTotalFromResponse(probeJson);
      totalCache.set(cacheKey, total);
    }
    if (total === 0) throw new Error('По этому запросу ничего не найдено.');
  }

  // Elasticsearch ограничивает from + size <= 10000; наша выборка <= 2591, безопасно.
  const from =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`mia|${categoryId}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const response = await fetch(`${BASE_URL}${encodeURIComponent(esQuery)}?size=10&from=${from}`);
  if (!response.ok) {
    throw new Error(`Ошибка API Mia: ${response.status}`);
  }

  const json = await response.json();
  const realTotal = getTotalFromResponse(json) || total;
  const hits = json?.hits?.hits || [];

  const withImage = hits
    .map((hit, idx) => {
      const artwork = normalize(hit._source || {});
      if (!artwork) return null;
      return {
        ...artwork,
        categoryLabel: category.label,
        position: Math.min(realTotal, from + idx + 1),
        total: realTotal,
      };
    })
    .filter(Boolean);

  let validArtworks = await filterReachableImages(
    mode === 'sequential'
      ? withImage
      : withImage.filter((item) => !excludeIds.has(item.id))
  );

  if (validArtworks.length === 0 && withImage.length > 0 && (realTotal <= 10 || attempts >= 2)) {
    validArtworks = await filterReachableImages(withImage);
  }

  if (validArtworks.length === 0) {
    return fetchRandom(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
  }

  if (mode !== 'sequential') {
    validArtworks = shuffleArray(validArtworks);
  }

  const [chosen, ...rest] = validArtworks;
  if (rest.length > 0) {
    setBuffer(pageBuffer, bufferKey, rest);
    prefetchImage(rest[0].imageWeb);
  }

  return chosen;
}

async function fetchById(rawId) {
  const response = await fetch(`${BASE_URL}id/${encodeURIComponent(rawId)}`);
  if (!response.ok) throw new Error(`Ошибка загрузки Mia: ${response.status}`);
  const item = await response.json();
  const artwork = normalize(item);
  if (!artwork) {
    throw new Error('Картина недоступна или не входит в Public Domain.');
  }
  return {
    ...artwork,
    categoryLabel: 'Вся живопись',
  };
}

export default {
  id: 'mia',
  name: 'Minneapolis',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
