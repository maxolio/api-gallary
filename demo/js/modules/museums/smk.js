import { stripHtml, getCategoryConfig, nextRandomOffset, prefetchImage, scheduleRefill, setBuffer, shuffleArray, takeFromBuffer } from './utils.js';

const SEARCH_BASE = 'https://api.smk.dk/api/v1/art/search/';
const totalCache = new Map();
const pageBuffer = new Map();
const refillingKeys = new Set();
const OBJECT_BASE = 'https://api.smk.dk/api/v1/art/';

const categories = [
  { id: 'all', label: 'Вся живопись', count: 4632, param: '' },
  { id: 'on_display', label: 'В залах музея', count: 383, param: '[on_display:true]' },
  { id: 'danish', label: 'Датская живопись', count: 2369, param: '[creator_nationality:danish]' },
  { id: 'dutch', label: 'Голландская живопись', count: 745, param: '[creator_nationality:dutch]' },
  { id: 'flemish', label: 'Фламандская живопись', count: 322, param: '[creator_nationality:flemish]' },
  { id: 'italian', label: 'Итальянская живопись', count: 271, param: '[creator_nationality:italian]' },
  { id: 'german', label: 'Немецкая живопись', count: 259, param: '[creator_nationality:german]' },
  { id: 'french', label: 'Французская живопись', count: 192, param: '[creator_nationality:french]' },
  { id: 'swedish', label: 'Шведская живопись', count: 105, param: '[creator_nationality:swedish]' },
  { id: 'norwegian', label: 'Норвежская живопись', count: 87, param: '[creator_nationality:norwegian]' },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 383, param: '[on_display:true]' },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    hasRelated: true,
    tags: [
      { query: 'Vilhelm Hammershøi', label: 'Вильгельм Хаммерсхёй' },
      { query: 'P.S. Krøyer', label: 'П. С. Кройер' },
      { query: 'C.W. Eckersberg', label: 'К. В. Эккерсберг' },
      { query: 'Christen Købke', label: 'Кристен Кёбке' },
      { query: 'Jens Juel', label: 'Йенс Юль' },
      { query: 'L.A. Ring', label: 'Л. А. Ринг' },
      { query: 'P.C. Skovgaard', label: 'П. К. Сковгор' },
      { query: 'Wilhelm Marstrand', label: 'Вильгельм Марстранн' },
      { query: 'J.C. Dahl', label: 'Йохан Кристиан Даль' },
      { query: 'Constantin Hansen', label: 'Константин Хансен' },
      { query: 'Nicolai Abildgaard', label: 'Николай Абильдгор' },
      { query: 'Vilhelm Kyhn', label: 'Вильгельм Кюн' },
      { query: 'Johan Thomas Lundbye', label: 'Йохан Томас Лундбю' },
      { query: 'Theodor Philipsen', label: 'Теодор Филипсен' },
      { query: 'Henri Matisse', label: 'Анри Матисс' },
      { query: 'Peter Paul Rubens', label: 'Питер Пауль Рубенс' },
      { query: 'Rembrandt', label: 'Рембрандт', onlyMentions: true },
      { query: 'Jacob van Ruisdael', label: 'Якоб ван Рёйсдал', onlyMentions: true },
      { query: 'Tizian', label: 'Тициан', onlyMentions: true },
      { query: 'Frans Hals', label: 'Франс Халс', onlyMentions: true },
      { query: 'Pieter Brueghel', label: 'Питер Брейгель', onlyMentions: true },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'landscape', label: 'Пейзаж' },
      { query: 'portrait', label: 'Портрет' },
      { query: 'still life', label: 'Натюрморт' },
      { query: 'interior', label: 'Интерьер' },
      { query: 'sea', label: 'Море' },
      { query: 'forest', label: 'Лес' },
      { query: 'flowers', label: 'Цветы' },
      { query: 'mythology', label: 'Мифология' },
      { query: 'coast', label: 'Побережье' },
      { query: 'ships', label: 'Корабли' },
      { query: 'animals', label: 'Животные' },
      { query: 'woman', label: 'Женский портрет' },
      { query: 'children', label: 'Дети' },
    ],
  },
  {
    id: 'styles',
    title: 'Эпохи и школы',
    tags: [
      { query: 'baroque', label: 'Барокко' },
      { query: 'renaissance', label: 'Возрождение' },
      { query: 'impressionism', label: 'Импрессионизм' },
    ],
  },
  {
    id: 'places',
    title: 'Места и города',
    tags: [
      { query: 'Copenhagen', label: 'Копенгаген' },
      { query: 'Skagen', label: 'Скаген' },
      { query: 'Italy', label: 'Италия' },
      { query: 'Rome', label: 'Рим' },
      { query: 'Venice', label: 'Венеция' },
      { query: 'Paris', label: 'Париж' },
      { query: 'Norway', label: 'Норвегия' },
      { query: 'Sweden', label: 'Швеция' },
    ],
  },
  {
    id: 'mood',
    title: 'Настроение, свет и сезоны',
    tags: [
      { query: 'evening', label: 'Вечер' },
      { query: 'night', label: 'Ночь' },
      { query: 'moon', label: 'Луна' },
      { query: 'morning', label: 'Утро' },
      { query: 'summer', label: 'Лето' },
      { query: 'autumn', label: 'Осень' },
      { query: 'winter', label: 'Зима' },
      { query: 'snow', label: 'Снег' },
      { query: 'storm', label: 'Буря' },
      { query: 'sunlight', label: 'Солнечный свет' },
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
  const titles = Array.isArray(item.titles) ? item.titles : [];
  const enTitle = titles.find((t) => t.language === 'engelsk')?.title;
  const title = enTitle || titles[0]?.title || 'Без названия';

  const prod = item.production?.[0];
  const baseName = item.artist?.[0] ||
    [prod?.creator_forename, prod?.creator_surname].filter(Boolean).join(' ') ||
    'Автор неизвестен';

  const birthYear = prod?.creator_date_of_birth?.slice(0, 4);
  const deathYear = prod?.creator_date_of_death?.slice(0, 4);
  const years = birthYear || deathYear ? `${birthYear || '?'}–${deathYear || ''}` : '';
  const bio = [prod?.creator_nationality, years].filter(Boolean).join(', ');
  const artist = baseName !== 'Автор неизвестен' && baseName !== 'Unknown' && bio
    ? `${baseName} (${bio})`
    : baseName === 'Unknown'
      ? 'Автор неизвестен'
      : baseName;

  const dims = Array.isArray(item.dimensions) ? item.dimensions : [];
  const height = dims.find((d) => d.type === 'height');
  const width = dims.find((d) => d.type === 'width');
  const dimensions = height && width
    ? `${height.value} × ${width.value} ${height.unit || 'cm'}`
    : '';

  const details = [];

  const labels = Array.isArray(item.labels)
    ? item.labels.map((entry) => stripHtml(entry?.text)).filter(Boolean)
    : [];
  if (labels.length > 0) {
    details.push(...new Set(labels));
  }

  if (Array.isArray(item.content_description) && item.content_description.length > 0) {
    const contentText = item.content_description
      .map((text) => stripHtml(text))
      .filter(Boolean)
      .join('\n');
    if (contentText) details.push(contentText);
  }

  if (details.length === 0 && prod?.creator_history) {
    const bioText = stripHtml(prod.creator_history);
    const sentences = bioText.match(/[^.!?]+[.!?]+/g) || [bioText];
    let shortBio = '';
    for (const sentence of sentences) {
      if ((shortBio + sentence).length > 420 && shortBio) break;
      shortBio += sentence;
    }
    if (shortBio.trim()) {
      details.push(`About the artist: ${shortBio.trim()}`);
    }
  }

  if (Array.isArray(item.inscriptions) && item.inscriptions.length > 0) {
    const inscriptions = item.inscriptions
      .map((entry) => stripHtml(entry?.content))
      .filter(Boolean);
    if (inscriptions.length > 0) {
      details.push(`Inscriptions: ${[...new Set(inscriptions)].join('; ')}`);
    }
  }

  if (Array.isArray(item.exhibitions) && item.exhibitions.length > 0) {
    const formattedExhibitions = [];
    const seen = new Set();
    for (const ex of item.exhibitions) {
      const name = ex?.exhibition?.trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const year = ex.date_start?.slice(0, 4);
      const place = [ex.venue, year].filter(Boolean).join(', ');
      formattedExhibitions.push(place ? `${name} (${place})` : name);
      if (formattedExhibitions.length >= 2) break;
    }
    if (formattedExhibitions.length > 0) {
      details.push(`Exhibitions: ${formattedExhibitions.join('; ')}`);
    }
  }

  if (Array.isArray(item.notes) && item.notes.length > 0) {
    details.push(item.notes.map((text) => stripHtml(text)).join('\n'));
  }

  const acquiredYear = item.acquisition_date?.slice(0, 4);
  if (acquiredYear) {
    details.push(`Acquired: ${acquiredYear}`);
  }

  if (Array.isArray(item.credit_line) && item.credit_line.length > 0) {
    details.push(`Collection: ${item.credit_line.join('; ')}`);
  }

  const imageWeb = item.image_thumbnail || '';
  const imageFull = item.image_iiif_id
    ? `${item.image_iiif_id}/full/!2048,/0/default.jpg`
    : imageWeb;

  return {
    id: `smk-${item.object_number || item.id}`,
    museum: 'smk',
    title,
    artist,
    technique: Array.isArray(item.techniques) ? item.techniques.join(', ') : '',
    date: item.production_date?.[0]?.period || item.production_dates_notes?.[0] || '',
    dimensions,
    gallery: item.current_location_name || '',
    description: details.filter(Boolean).join('\n\n'),
    imageWeb,
    imageFull,
    isPublicDomain: Boolean(item.public_domain),
    isHighlight: Boolean(item.on_display),
    url: item.frontend_url || '',
  };
}

async function fetchPageChunk(category, mode, index, query, artistOnly, excludeIds, total) {
  const isHighlights = query === '__highlights__';
  const filters = ['[has_image:true]', '[object_names:painting]', '[public_domain:true]'];
  if (category.param) filters.push(category.param);
  if (isHighlights && !filters.includes('[on_display:true]')) {
    filters.push('[on_display:true]');
  }

  let keys = '*';
  if (query && !isHighlights) {
    if (artistOnly) {
      filters.push(`[artist:${query}]`);
    } else {
      keys = query;
    }
  }

  const maxOffset = Math.max(0, total - 10);
  const offset =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`smk|${category.id}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const params = new URLSearchParams({
    keys,
    filters: filters.join(','),
    offset: String(offset),
    rows: '10',
    lang: 'en',
  });

  const response = await fetch(`${SEARCH_BASE}?${params}`);
  if (!response.ok) return [];
  const json = await response.json();
  const list = json.items || [];
  const withImage = list.filter((item) => item.image_thumbnail);
  const valid =
    mode === 'sequential'
      ? withImage
      : withImage.filter((item) => !excludeIds.has(`smk-${item.object_number || item.id}`));

  const prepared = valid.map((item) => {
    const indexInPage = list.indexOf(item);
    const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);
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
    throw new Error('Не удалось подобрать картину из коллекции SMK.');
  }

  const category = getCategoryConfig(categories, categoryId);
  const isHighlights = query === '__highlights__';
  const filters = ['[has_image:true]', '[object_names:painting]', '[public_domain:true]'];
  if (category.param) {
    filters.push(category.param);
  }
  if (isHighlights && !filters.includes('[on_display:true]')) {
    filters.push('[on_display:true]');
  }

  let keys = '*';
  if (query && !isHighlights) {
    if (artistOnly) {
      filters.push(`[artist:${query}]`);
    } else {
      keys = query;
    }
  }

  const filtersParam = filters.join(',');
  let total = category.count;

  if (query) {
    const cacheKey = `${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
    if (totalCache.has(cacheKey)) {
      total = totalCache.get(cacheKey);
    } else {
      const probeParams = new URLSearchParams({
        keys,
        filters: filtersParam,
        rows: '0',
        lang: 'en',
      });
      const probeRes = await fetch(`${SEARCH_BASE}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска SMK: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.found || 0;
      totalCache.set(cacheKey, total);
    }
    if (total === 0) throw new Error('По этому запросу ничего не найдено.');
  }

  const maxOffset = Math.max(0, total - 10);
  const offset =
    mode === 'sequential'
      ? index % total
      : nextRandomOffset(`smk|${category.id}|${query}|${artistOnly ? '1' : '0'}`, total, 10);

  const params = new URLSearchParams({
    keys,
    filters: filtersParam,
    offset: String(offset),
    rows: '10',
    lang: 'en',
  });

  const response = await fetch(`${SEARCH_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Ошибка API SMK: ${response.status}`);
  }

  const json = await response.json();
  const list = json.items || [];
  const withImage = list.filter((item) => item.image_thumbnail);
  let validArtworks =
    mode === 'sequential'
      ? withImage
      : withImage.filter((item) => !excludeIds.has(`smk-${item.object_number || item.id}`));

  if (validArtworks.length === 0 && withImage.length > 0 && (total <= 10 || attempts >= 2)) {
    validArtworks = withImage;
  }

  if (validArtworks.length === 0) {
    return fetchRandom(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
  }

  const prepared = validArtworks.map((item) => {
    const indexInPage = list.indexOf(item);
    const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);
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
  const params = new URLSearchParams({ object_number: rawId, lang: 'en' });
  const response = await fetch(`${OBJECT_BASE}?${params}`);
  if (!response.ok) throw new Error(`Ошибка загрузки SMK: ${response.status}`);
  const json = await response.json();
  const item = json?.items?.[0];
  if (!item?.image_thumbnail) {
    throw new Error('У этой картины нет изображения.');
  }
  return {
    ...normalize(item),
    categoryLabel: 'Вся живопись',
  };
}

export default {
  id: 'smk',
  name: 'SMK',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
