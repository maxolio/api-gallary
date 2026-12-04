import { getCategoryConfig, nextRandomOffset, prefetchImage, setBuffer, shuffleArray, takeFromBuffer } from './utils.js';

const SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
const OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects/';

const totalCache = new Map();
const pageBuffer = new Map();

const categories = [
  { id: 'all', label: 'Вся живопись', count: 9070, param: '' },
  { id: '6', label: 'Азиатская живопись', count: 3733, param: '6' },
  { id: '11', label: 'Европейская живопись', count: 2317, param: '11' },
  { id: '17', label: 'Средневековье', count: 381, param: '17' },
  { id: '15', label: 'Коллекция Лемана', count: 236, param: '15' },
  { id: '21', label: 'Современное искусство', count: 43, param: '21' },
  { id: '14', label: 'Исламская живопись', count: 43, param: '14' },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 350, param: '' },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    hasRelated: true,
    tags: [
      { query: 'Claude Monet', label: 'Клод Моне', onlyMentions: true },
      { query: 'Vincent van Gogh', label: 'Винсент Ван Гог' },
      { query: 'Rembrandt', label: 'Рембрандт' },
      { query: 'Edgar Degas', label: 'Эдгар Дега' },
      { query: 'Hokusai', label: 'Кацусика Хокусай' },
      { query: 'Renoir', label: 'Пьер Огюст Ренуар' },
      { query: 'Cezanne', label: 'Поль Сезанн' },
      { query: 'Seurat', label: 'Жорж Сёра' },
      { query: 'Vermeer', label: 'Ян Вермеер' },
      { query: 'Velazquez', label: 'Диего Веласкес' },
      { query: 'Rubens', label: 'Питер Пауль Рубенс' },
      { query: 'Goya', label: 'Франсиско Гойя' },
      { query: 'Titian', label: 'Тициан' },
      { query: 'Caravaggio', label: 'Караваджо' },
      { query: 'El Greco', label: 'Эль Греко' },
      { query: 'Botticelli', label: 'Сандро Боттичелли' },
      { query: 'Manet', label: 'Эдуар Мане' },
      { query: 'Pissarro', label: 'Камиль Писсарро' },
      { query: 'Turner', label: 'Уильям Тёрнер' },
      { query: 'Winslow Homer', label: 'Уинслоу Хомер' },
      { query: 'Whistler', label: 'Джеймс Уистлер' },
      { query: 'Corot', label: 'Камиль Коро' },
      { query: 'Courbet', label: 'Гюстав Курбе' },
      { query: 'Delacroix', label: 'Эжен Делакруа' },
      { query: 'Ingres', label: 'Жан Огюст Энгр' },
      { query: 'Boucher', label: 'Франсуа Буше' },
      { query: 'Tiepolo', label: 'Джованни Тьеполо' },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'landscape', label: 'Пейзажи' },
      { query: 'portrait', label: 'Портреты' },
      { query: 'still life', label: 'Натюрморты' },
      { query: 'sea', label: 'Море' },
      { query: 'ships', label: 'Корабли' },
      { query: 'boats', label: 'Лодки' },
      { query: 'flowers', label: 'Цветы' },
      { query: 'fruit', label: 'Фрукты' },
      { query: 'trees', label: 'Деревья и леса' },
      { query: 'mountains', label: 'Горы' },
      { query: 'river', label: 'Реки' },
      { query: 'architecture', label: 'Архитектура' },
      { query: 'interior', label: 'Интерьер' },
      { query: 'bridge', label: 'Мосты' },
      { query: 'church', label: 'Храмы' },
      { query: 'street', label: 'Улицы' },
      { query: 'horses', label: 'Лошади' },
      { query: 'dogs', label: 'Собаки' },
      { query: 'cats', label: 'Кошки' },
      { query: 'music', label: 'Музыка' },
      { query: 'dance', label: 'Танец' },
      { query: 'theater', label: 'Театр' },
      { query: 'angels', label: 'Ангелы' },
      { query: 'mythology', label: 'Мифология' },
    ],
  },
  {
    id: 'styles',
    title: 'Стили и эпохи',
    tags: [
      { query: 'Renaissance', label: 'Ренессанс' },
      { query: 'Baroque', label: 'Барокко' },
      { query: 'Rococo', label: 'Рококо' },
      { query: 'Neoclassicism', label: 'Неоклассицизм' },
      { query: 'Romanticism', label: 'Романтизм' },
      { query: 'Realism', label: 'Реализм' },
      { query: 'Impressionism', label: 'Импрессионизм' },
      { query: 'Symbolism', label: 'Символизм' },
      { query: 'Modernism', label: 'Модернизм' },
      { query: 'Expressionism', label: 'Экспрессионизм' },
      { query: 'Cubism', label: 'Кубизм' },
      { query: 'Surrealism', label: 'Сюрреализм' },
      { query: 'Abstract', label: 'Абстракционизм' },
      { query: 'Gothic', label: 'Готика' },
      { query: 'Ukiyo-e', label: 'Укиё-э' },
    ],
  },
  {
    id: 'places',
    title: 'Места и культуры',
    tags: [
      { query: 'china', label: 'Китай' },
      { query: 'japan', label: 'Япония' },
      { query: 'paris', label: 'Париж' },
      { query: 'venice', label: 'Венеция' },
    ],
  },
  {
    id: 'mood',
    title: 'Настроение, свет и сезоны',
    tags: [
      { query: 'night', label: 'Ночь' },
      { query: 'moon', label: 'Луна' },
      { query: 'shadow', label: 'Тень' },
      { query: 'gold', label: 'Золото' },
      { query: 'fire', label: 'Огонь' },
      { query: 'morning', label: 'Утро' },
      { query: 'sunset', label: 'Закат' },
      { query: 'spring', label: 'Весна' },
      { query: 'summer', label: 'Лето' },
      { query: 'autumn', label: 'Осень' },
      { query: 'winter', label: 'Зима' },
      { query: 'snow', label: 'Снег' },
      { query: 'rain', label: 'Дождь' },
      { query: 'storm', label: 'Буря' },
      { query: 'fog', label: 'Туман' },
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

function normalize(item) {
  const artist = item.artistDisplayName
    ? item.artistDisplayBio
      ? `${item.artistDisplayName} (${item.artistDisplayBio})`
      : item.artistDisplayName
    : 'Автор неизвестен';

  const sizeCm = item.dimensions?.match(/\(([\d.,\s×x]+cm)\)/i)?.[1] || '';

  const details = [];
  if (item.objectName && item.objectName.toLowerCase() !== 'painting') {
    details.push(`Format: ${item.objectName}`);
  }

  const origin = [item.culture, item.period, item.dynasty]
    .filter(Boolean)
    .join(', ');
  if (origin) {
    details.push(`Origin: ${origin}`);
  }

  const place = [item.city, item.region, item.country]
    .filter(Boolean)
    .join(', ');
  if (place && place !== origin) {
    details.push(`Place: ${place}`);
  }

  if (item.department) {
    details.push(`Department: ${item.department}`);
  }

  const tags = (item.tags || []).map((t) => t.term).filter(Boolean);
  if (tags.length > 0) {
    details.push(`Subjects: ${tags.join(', ')}`);
  }

  if (item.GalleryNumber) {
    details.push(`Gallery: ${item.GalleryNumber}`);
  }

  if (item.creditLine) {
    details.push(`Collection: ${item.creditLine}`);
  }

  return {
    id: `met-${item.objectID}`,
    museum: 'met',
    title: item.title || 'Без названия',
    artist,
    technique: item.medium || '',
    date: item.objectDate || '',
    dimensions: sizeCm,
    gallery: '',
    description: details.join('\n'),
    imageWeb: item.primaryImageSmall || item.primaryImage || '',
    imageFull: item.primaryImage || item.primaryImageSmall || '',
    isPublicDomain: Boolean(item.isPublicDomain),
    isHighlight: Boolean(item.isHighlight),
    url: item.objectURL || '',
  };
}

async function fetchRandom(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
  const bufferKey = `${mode}|${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
  if (attempts === 0) {
    const buffered = takeFromBuffer(pageBuffer, bufferKey, mode, index, excludeIds);
    if (buffered) return buffered;
  }

  if (attempts >= 5) {
    throw new Error('Не удалось подобрать картину из коллекции The Met.');
  }

  const category = getCategoryConfig(categories, categoryId);
  const isHighlights = query === '__highlights__';
  const searchQuery = isHighlights ? '*' : (query || '*');
  let total = category.count;

  if (query) {
    const cacheKey = `${categoryId}:${isHighlights ? 'highlights' : artistOnly ? 'artist' : 'all'}:${searchQuery}`;
    if (totalCache.has(cacheKey)) {
      total = totalCache.get(cacheKey);
    } else {
      const probeParams = new URLSearchParams({
        hasImages: 'true',
        openAccess: 'true',
        medium: 'Paintings',
        q: searchQuery,
        limit: '1',
      });
      if (isHighlights) probeParams.set('isHighlight', 'true');
      if (artistOnly && !isHighlights) probeParams.set('artistOrCulture', 'true');
      if (category.param) probeParams.set('departmentId', category.param);
      const probeRes = await fetch(`${SEARCH_BASE}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска The Met: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.total || 0;
      totalCache.set(cacheKey, total);
    }
    if (total === 0) throw new Error('По этому запросу ничего не найдено.');
  }

  const maxOffset = Math.max(0, total - 10);
  const offset =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`met|${categoryId}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const params = new URLSearchParams({
    hasImages: 'true',
    openAccess: 'true',
    medium: 'Paintings',
    q: searchQuery,
    offset: String(offset),
    limit: '10',
  });
  if (isHighlights) {
    params.set('isHighlight', 'true');
  }
  if (artistOnly && !isHighlights) {
    params.set('artistOrCulture', 'true');
  }
  if (category.param) {
    params.set('departmentId', category.param);
  }

  const searchResponse = await fetch(`${SEARCH_BASE}?${params}`);
  if (!searchResponse.ok) {
    throw new Error(`Ошибка поиска The Met: ${searchResponse.status}`);
  }

  const searchJson = await searchResponse.json();
  const allIds = searchJson.objectIDs || [];
  const nonBrokenIds = allIds.filter((id) => !excludeIds.has(`met-broken-${id}`));
  let availableIds =
    mode === 'sequential'
      ? nonBrokenIds
      : nonBrokenIds.filter((id) => !excludeIds.has(`met-${id}`));

  if (availableIds.length === 0 && nonBrokenIds.length > 0 && (total <= 10 || attempts >= 2)) {
    availableIds = nonBrokenIds;
  }

  if (availableIds.length === 0) {
    return fetchRandom(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
  }

  const candidates =
    mode === 'sequential'
      ? availableIds
      : shuffleArray(availableIds);

  const nextExcludeIds = new Set(excludeIds);
  const batchSize = mode === 'sequential' ? 1 : 5;

  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (candidateId) => {
        try {
          const objectResponse = await fetch(`${OBJECT_BASE}${candidateId}`);
          if (!objectResponse.ok) return { candidateId, item: null };
          const item = await objectResponse.json();
          return { candidateId, item };
        } catch {
          return { candidateId, item: null };
        }
      })
    );

    const validBatch = [];
    for (const { candidateId, item } of results) {
      if (item && (item.primaryImageSmall || item.primaryImage)) {
        const indexInPage = allIds.indexOf(candidateId);
        const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);

        validBatch.push({
          ...normalize(item),
          categoryLabel: category.label,
          position,
          total,
        });
      } else {
        nextExcludeIds.add(`met-${candidateId}`);
        nextExcludeIds.add(`met-broken-${candidateId}`);
      }
    }

    if (validBatch.length > 0) {
      const [chosen, ...rest] = validBatch;
      if (rest.length > 0) {
        setBuffer(pageBuffer, bufferKey, rest);
        prefetchImage(rest[0].imageWeb);
      }
      return chosen;
    }
  }

  return fetchRandom(categoryId, mode, index + 10, query, artistOnly, nextExcludeIds, attempts + 1);
}

async function fetchById(rawId) {
  const response = await fetch(`${OBJECT_BASE}${encodeURIComponent(rawId)}`);
  if (!response.ok) throw new Error(`Ошибка загрузки The Met: ${response.status}`);
  const item = await response.json();
  if (!item?.primaryImageSmall && !item?.primaryImage) {
    throw new Error('У этой картины нет изображения.');
  }
  return {
    ...normalize(item),
    categoryLabel: 'Вся живопись',
  };
}

export default {
  id: 'met',
  name: 'The Met',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
