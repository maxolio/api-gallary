import {
  getCategoryConfig,
  prefetchImage,
  shuffleArray,
} from './utils.js';

const DATA_URL = new URL('../../../data/nga-paintings.json', import.meta.url);
const IIIF_BASE = 'https://api.nga.gov/iiif/';

const HIGHLIGHT_ARTISTS = [
  'leonardo da vinci',
  'claude monet',
  'vincent van gogh',
  'johannes vermeer',
  'rembrandt',
  'sandro botticelli',
  'raphael',
  'titian',
  'el greco',
  'peter paul rubens',
  'edgar degas',
  'auguste renoir',
  'paul cezanne',
  'edouard manet',
  'joseph mallord william turner',
  'francisco goya',
  'diego velázquez',
  'winslow homer',
  'john singer sargent',
  'james mcneill whistler',
];

const categories = [
  { id: 'all', label: 'Вся живопись', count: 2934 },
  { id: 'renaissance', label: 'Ренессанс (до 1600)', count: 476 },
  { id: 'baroque', label: 'Барокко и XVII век', count: 330 },
  { id: 'eighteenth', label: 'XVIII век', count: 374 },
  { id: 'nineteenth', label: 'XIX век и импрессионизм', count: 1559 },
  { id: 'twentieth', label: 'XX век', count: 195 },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 302 },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    tags: [
      { query: 'Leonardo da Vinci', label: 'Леонардо да Винчи' },
      { query: 'Claude Monet', label: 'Клод Моне' },
      { query: 'Vincent van Gogh', label: 'Винсент Ван Гог' },
      { query: 'Johannes Vermeer', label: 'Ян Вермеер' },
      { query: 'Rembrandt', label: 'Рембрандт' },
      { query: 'Edgar Degas', label: 'Эдгар Дега' },
      { query: 'Auguste Renoir', label: 'Пьер Огюст Ренуар' },
      { query: 'Sandro Botticelli', label: 'Сандро Боттичелли' },
      { query: 'El Greco', label: 'Эль Греко' },
      { query: 'Peter Paul Rubens', label: 'Питер Пауль Рубенс' },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'landscape', label: 'Пейзаж' },
      { query: 'portrait', label: 'Портрет' },
      { query: 'still life', label: 'Натюрморт' },
      { query: 'sea', label: 'Море' },
      { query: 'flower', label: 'Цветы' },
      { query: 'night', label: 'Ночь' },
      { query: 'winter', label: 'Зима' },
      { query: 'river', label: 'Река' },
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

let datasetPromise = null;
const deckCache = new Map();
const lastArtistByKey = new Map();

async function loadDataset() {
  if (!datasetPromise) {
    datasetPromise = fetch(DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`NGA data HTTP ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        datasetPromise = null;
        throw err;
      });
  }
  return datasetPromise;
}

function isHighlight(item) {
  const artist = (item.a || '').toLowerCase();
  if (!artist) return false;
  return HIGHLIGHT_ARTISTS.some((name) => artist.includes(name));
}

function matchesCategory(item, categoryId) {
  const year = item.y;
  switch (categoryId) {
    case 'renaissance':
      return typeof year === 'number' && year < 1600;
    case 'baroque':
      return typeof year === 'number' && year >= 1600 && year < 1700;
    case 'eighteenth':
      return typeof year === 'number' && year >= 1700 && year < 1800;
    case 'nineteenth':
      return typeof year === 'number' && year >= 1800 && year < 1900;
    case 'twentieth':
      return typeof year === 'number' && year >= 1900;
    case 'highlights':
      return isHighlight(item);
    default:
      return true;
  }
}

function filterItems(allItems, categoryId, query, artistOnly) {
  const trimmed = String(query || '').trim();
  if (trimmed === '__highlights__') {
    return allItems.filter(isHighlight);
  }
  if (trimmed) {
    const q = trimmed.toLowerCase();
    return allItems.filter((item) => {
      const artist = (item.a || '').toLowerCase();
      if (artistOnly) {
        return artist.includes(q);
      }
      return (
        artist.includes(q) ||
        (item.t || '').toLowerCase().includes(q) ||
        (item.m || '').toLowerCase().includes(q) ||
        (item.desc || '').toLowerCase().includes(q)
      );
    });
  }
  return allItems.filter((item) => matchesCategory(item, categoryId));
}

function normalize(item) {
  if (!item || !item.u) return null;

  const imageWeb = `${IIIF_BASE}${item.u}/full/!1200,1200/0/default.jpg`;
  const imageFull = `${IIIF_BASE}${item.u}/full/full/0/default.jpg`;

  const metaParts = [item.d, item.m, item.dim].filter(Boolean);

  return {
    id: `nga-${item.id}`,
    museum: 'nga',
    title: item.t || 'Без названия',
    artist: item.a || 'Неизвестный художник',
    date: item.d || '',
    medium: item.m || '',
    dimensions: item.dim || '',
    meta: metaParts.join(' · '),
    description: item.desc || '',
    credit: item.cr || '',
    imageWeb,
    imageFull,
    url: `https://www.nga.gov/collection/art-object-page.${item.id}.html`,
    isPublicDomain: true,
    license: 'CC0',
  };
}

function getDeck(key, list) {
  let deck = deckCache.get(key);
  if (!deck || deck.length === 0) {
    deck = shuffleArray(list);
    if (deckCache.has(key)) deckCache.delete(key);
    deckCache.set(key, deck);
    while (deckCache.size > 6) {
      const oldest = deckCache.keys().next().value;
      deckCache.delete(oldest);
    }
  }
  return deck;
}

async function fetchRandom(
  categoryId = 'all',
  mode = 'random',
  index = 0,
  query = '',
  artistOnly = false,
  excludeIds = new Set()
) {
  const allItems = await loadDataset();
  const category = getCategoryConfig(categories, categoryId);
  const filtered = filterItems(allItems, category.id, query, artistOnly);
  const total = filtered.length;

  if (total === 0) {
    throw new Error('По этому запросу в National Gallery of Art ничего не найдено.');
  }

  const categoryLabel = query === '__highlights__' ? '★ Шедевры коллекции' : category.label;

  if (mode === 'sequential') {
    const posIndex = ((index % total) + total) % total;
    const picked = filtered[posIndex];
    const nextItem = filtered[(posIndex + 1) % total];
    const artwork = normalize(picked);
    if (nextItem?.u) {
      prefetchImage(`${IIIF_BASE}${nextItem.u}/full/!1200,1200/0/default.jpg`);
    }
    return {
      ...artwork,
      categoryLabel,
      position: posIndex + 1,
      total,
    };
  }

  const deckKey = `${category.id}|${query}|${artistOnly ? 'a' : 'all'}`;
  let deck = getDeck(deckKey, filtered);
  const lastArtist = lastArtistByKey.get(deckKey) || '';

  let pickedIdx = -1;
  for (let i = 0; i < deck.length; i++) {
    const candidate = deck[i];
    if (excludeIds.has(`nga-${candidate.id}`)) continue;
    if (pickedIdx === -1) pickedIdx = i;
    if (!lastArtist || candidate.a !== lastArtist) {
      pickedIdx = i;
      break;
    }
  }

  // Если колода исчерпана или все в excludeIds — фолбэк по кругу
  if (pickedIdx === -1) {
    deckCache.delete(deckKey);
    deck = getDeck(deckKey, filtered);
    pickedIdx = deck.findIndex((c) => !lastArtist || c.a !== lastArtist);
    if (pickedIdx === -1) pickedIdx = 0;
  }

  const [picked] = deck.splice(pickedIdx, 1);
  if (picked.a) lastArtistByKey.set(deckKey, picked.a);

  const nextCandidate = deck[0];
  if (nextCandidate?.u) {
    prefetchImage(`${IIIF_BASE}${nextCandidate.u}/full/!1200,1200/0/default.jpg`);
  }

  const position = filtered.indexOf(picked) + 1;
  const artwork = normalize(picked);

  return {
    ...artwork,
    categoryLabel,
    position,
    total,
  };
}

async function fetchById(rawId) {
  const numericId = Number(rawId);
  if (!Number.isFinite(numericId)) {
    throw new Error('Некорректный ID картины National Gallery of Art.');
  }
  const allItems = await loadDataset();
  const found = allItems.find((item) => item.id === numericId);
  if (!found) {
    throw new Error('Картина не найдена в коллекции National Gallery of Art.');
  }
  const artwork = normalize(found);
  return {
    ...artwork,
    categoryLabel: 'Вся живопись',
    position: allItems.indexOf(found) + 1,
    total: allItems.length,
  };
}

export default {
  id: 'nga',
  name: 'National Gallery of Art',
  categories,
  searchCatalog,
  normalize,
  fetchRandom,
  fetchById,
};
