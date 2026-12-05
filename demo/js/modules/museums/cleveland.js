import { stripHtml, getCategoryConfig, nextRandomOffset, prefetchImage, scheduleRefill, setBuffer, shuffleArray, takeFromBuffer } from './utils.js';

const BASE_URL = 'https://openaccess-api.clevelandart.org/api/artworks/';
const totalCache = new Map();
const pageBuffer = new Map();
const refillingKeys = new Set();

const categories = [
  { id: 'all', label: 'Вся живопись', count: 3964, param: '' },
  { id: 'chinese', label: 'Китайская живопись', count: 561, param: 'Chinese Art' },
  { id: 'japanese', label: 'Японская живопись', count: 492, param: 'Japanese Art' },
  { id: 'modern', label: 'Модернизм Европы', count: 321, param: 'Modern European Painting and Sculpture' },
  { id: 'european', label: 'Европейская живопись', count: 310, param: 'European Painting and Sculpture' },
  { id: 'american', label: 'Американская живопись', count: 243, param: 'American Painting and Sculpture' },
  { id: 'medieval', label: 'Средневековье', count: 103, param: 'Medieval Art' },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 200, param: '' },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    hasRelated: true,
    tags: [
      { query: 'Monet', label: 'Клод Моне' },
      { query: 'Gogh', label: 'Винсент Ван Гог' },
      { query: 'Homer', label: 'Уинслоу Хомер' },
      { query: 'Corot', label: 'Камиль Коро' },
      { query: 'Renoir', label: 'Пьер Огюст Ренуар' },
      { query: 'Delacroix', label: 'Эжен Делакруа' },
      { query: 'Boucher', label: 'Франсуа Буше' },
      { query: 'Rembrandt', label: 'Рембрандт' },
      { query: 'Rubens', label: 'Питер Пауль Рубенс' },
      { query: 'Degas', label: 'Эдгар Дега' },
      { query: 'Cezanne', label: 'Поль Сезанн' },
      { query: 'Pissarro', label: 'Камиль Писсарро' },
      { query: 'Courbet', label: 'Гюстав Курбе' },
      { query: 'Gauguin', label: 'Поль Гоген' },
      { query: 'Tiepolo', label: 'Джованни Тьеполо' },
      { query: 'Hokusai', label: 'Кацусика Хокусай' },
      { query: 'Goya', label: 'Франсиско Гойя' },
      { query: 'Titian', label: 'Тициан' },
      { query: 'Manet', label: 'Эдуар Мане' },
      { query: 'Turner', label: 'Уильям Тёрнер' },
      { query: 'El Greco', label: 'Эль Греко' },
      { query: 'Sargent', label: 'Джон Сингер Сарджент' },
      { query: 'Hiroshige', label: 'Утагава Хиросигэ' },
      { query: 'Veronese', label: 'Паоло Веронезе' },
      { query: 'Caravaggio', label: 'Караваджо' },
      { query: 'Picasso', label: 'Пабло Пикассо', onlyMentions: true },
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
      { query: 'Gothic', label: 'Готика' },
      { query: 'Renaissance', label: 'Ренессанс' },
      { query: 'Baroque', label: 'Барокко' },
      { query: 'Rococo', label: 'Рококо' },
      { query: 'Realism', label: 'Реализм' },
      { query: 'Impressionism', label: 'Импрессионизм' },
      { query: 'Symbolism', label: 'Символизм' },
      { query: 'Cubism', label: 'Кубизм' },
      { query: 'Abstract', label: 'Абстракционизм' },
      { query: 'Ukiyo-e', label: 'Укиё-э' },
    ],
  },
  {
    id: 'places',
    title: 'Места и культуры',
    tags: [
      { query: 'india', label: 'Индия' },
      { query: 'china', label: 'Китай' },
      { query: 'japan', label: 'Япония' },
      { query: 'france', label: 'Франция' },
      { query: 'italy', label: 'Италия' },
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
  const details = [];
  const mainText = stripHtml(
    item.description || item.wall_description || item.artlens_description
  );
  if (mainText) {
    details.push(mainText);
  }

  const fact = stripHtml(item.did_you_know);
  if (fact) {
    details.push(`Did you know: ${fact}`);
  }

  const inscriptionsList = Array.isArray(item.inscriptions)
    ? item.inscriptions
        .map((entry) => stripHtml(entry?.inscription || (typeof entry === 'string' ? entry : '')))
        .filter(Boolean)
    : item.inscriptions
      ? [stripHtml(String(item.inscriptions))]
      : [];
  if (inscriptionsList.length > 0) {
    details.push(`Inscriptions: ${inscriptionsList.join('; ')}`);
  }

  return {
    id: `cma-${item.id}`,
    museum: 'cleveland',
    title: item.title || 'Без названия',
    artist: item.creators?.[0]?.description || 'Автор неизвестен',
    technique: item.technique || '',
    date: item.creation_date || '',
    dimensions: typeof item.measurements === 'string' ? item.measurements : '',
    gallery: item.current_location || '',
    description: details.join('\n\n'),
    imageWeb: item.images?.web?.url || '',
    imageFull: item.images?.print?.url || item.images?.web?.url || '',
    isPublicDomain: item.share_license_status === 'CC0',
    isHighlight: Boolean(item.is_highlight),
    url: item.url || '',
  };
}

async function fetchPageChunk(category, mode, index, query, artistOnly, excludeIds, total) {
  const isHighlights = query === '__highlights__';
  const queryParam = artistOnly ? 'artists' : 'q';
  const maxSkip = Math.max(0, total - 10);
  const skip =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`cma|${category.id}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const params = new URLSearchParams({
    has_image: '1',
    type: 'Painting',
    cc0: '1',
    skip: String(skip),
    limit: '10',
  });
  if (category.param) params.set('department', category.param);
  if (isHighlights) {
    params.set('highlight', '1');
  } else if (query) {
    params.set(queryParam, query);
  }

  const response = await fetch(`${BASE_URL}?${params}`);
  if (!response.ok) return [];
  const json = await response.json();
  const list = json.data || [];
  const withImage = list.filter((item) => item.images?.web?.url);
  const valid =
    mode === 'sequential'
      ? withImage
      : withImage.filter((item) => !excludeIds.has(`cma-${item.id}`));

  const prepared = valid.map((item) => {
    const indexInPage = list.indexOf(item);
    const position = Math.min(total, skip + Math.max(0, indexInPage) + 1);
    return {
      ...normalize(item),
      categoryLabel: category.label,
      position,
      total,
    };
  });

  if (mode !== 'sequential') {
    prepared.splice(0, prepared.length, ...shuffleArray(prepared));
  }
  return prepared;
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
    throw new Error('Не удалось подобрать картину из коллекции Cleveland.');
  }

  const category = getCategoryConfig(categories, categoryId);
  const isHighlights = query === '__highlights__';
  let total = category.count;
  const queryParam = artistOnly ? 'artists' : 'q';

  if (query) {
    const cacheKey = `${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
    if (totalCache.has(cacheKey)) {
      total = totalCache.get(cacheKey);
    } else {
      const probeParams = new URLSearchParams({ has_image: '1', type: 'Painting', cc0: '1', limit: '1' });
      if (isHighlights) {
        probeParams.set('highlight', '1');
      } else {
        probeParams.set(queryParam, query);
      }
      if (category.param) probeParams.set('department', category.param);
      const probeRes = await fetch(`${BASE_URL}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска Cleveland: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.info?.total || 0;
      totalCache.set(cacheKey, total);
    }
    if (total === 0) throw new Error('По этому запросу ничего не найдено.');
  }

  const maxSkip = Math.max(0, total - 10);
  const skip =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`cma|${category.id}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const params = new URLSearchParams({
    has_image: '1',
    type: 'Painting',
    cc0: '1',
    skip: String(skip),
    limit: '10',
  });
  if (category.param) params.set('department', category.param);
  if (isHighlights) {
    params.set('highlight', '1');
  } else if (query) {
    params.set(queryParam, query);
  }

  const response = await fetch(`${BASE_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Ошибка API Cleveland: ${response.status}`);
  }

  const json = await response.json();
  const list = json.data || [];
  const withImage = list.filter((item) => item.images?.web?.url);
  let validArtworks =
    mode === 'sequential'
      ? withImage
      : withImage.filter((item) => !excludeIds.has(`cma-${item.id}`));

  if (validArtworks.length === 0 && withImage.length > 0 && (total <= 10 || attempts >= 2)) {
    validArtworks = withImage;
  }

  if (validArtworks.length === 0) {
    return fetchRandom(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
  }

  const prepared = validArtworks.map((item) => {
    const indexInPage = list.indexOf(item);
    const position = Math.min(total, skip + Math.max(0, indexInPage) + 1);
    return {
      ...normalize(item),
      categoryLabel: category.label,
      position,
      total,
    };
  });

  if (mode !== 'sequential') {
    prepared.splice(0, prepared.length, ...shuffleArray(prepared));
  }

  const [chosen, ...rest] = prepared;
  if (rest.length > 0) {
    setBuffer(pageBuffer, bufferKey, rest);
    prefetchImage(rest[0].imageWeb);
  }

  return chosen;
}

async function fetchById(rawId) {
  const response = await fetch(`${BASE_URL}${encodeURIComponent(rawId)}`);
  if (!response.ok) throw new Error(`Ошибка загрузки Cleveland: ${response.status}`);
  const json = await response.json();
  if (!json?.data?.images?.web?.url) {
    throw new Error('У этой картины нет изображения.');
  }
  return {
    ...normalize(json.data),
    categoryLabel: 'Вся живопись',
  };
}

export default {
  id: 'cleveland',
  name: 'Cleveland',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
