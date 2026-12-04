import { getCategoryConfig, prefetchImage, setBuffer, shuffleArray, takeFromBuffer } from './utils.js';

const SEARCH_BASE = 'https://data.rijksmuseum.nl/search/collection';
const OBJECT_BASE = 'https://data.rijksmuseum.nl/';

const idListCache = new Map();
const pageBuffer = new Map();

const categories = [
  { id: 'all', label: 'Вся живопись', count: 4929, params: { type: 'painting' } },
  { id: 'golden-age', label: 'Золотой век (XVII в.)', count: 1416, params: { type: 'painting', creationDate: '16*' } },
  { id: 'portraits', label: 'Портреты', count: 1117, params: { type: 'painting', title: 'portrait' } },
  { id: 'landscapes', label: 'Пейзажи', count: 115, params: { type: 'painting', description: 'landscape' } },
  { id: 'drawings', label: 'Рисунки', count: 49025, params: { type: 'drawing' } },
  { id: 'prints', label: 'Гравюры', count: 390989, params: { type: 'print' } },
  { id: 'highlights', label: '★ Шедевры коллекции', count: 43, params: { type: 'painting' } },
];

const searchCatalog = [
  {
    id: 'artists',
    title: 'Художники',
    hasRelated: true,
    tags: [
      { query: 'Rembrandt', label: 'Рембрандт' },
      { query: 'Vermeer', label: 'Ян Вермеер' },
      { query: 'Frans Hals', label: 'Франс Халс' },
      { query: 'Gogh', label: 'Винсент Ван Гог' },
      { query: 'Jan Steen', label: 'Ян Стен' },
      { query: 'Ruisdael', label: 'Якоб ван Рёйсдал' },
      { query: 'Pieter de Hooch', label: 'Питер де Хох' },
      { query: 'Avercamp', label: 'Хендрик Аверкамп' },
      { query: 'Cuyp', label: 'Алберт Кёйп' },
      { query: 'Rubens', label: 'Питер Пауль Рубенс' },
      { query: 'Goya', label: 'Франсиско Гойя' },
      { query: 'Breitner', label: 'Георг Брейтнер' },
    ],
  },
  {
    id: 'genres',
    title: 'Жанры и сюжеты',
    tags: [
      { query: 'portrait', label: 'Портреты' },
      { query: 'landscape', label: 'Пейзажи' },
      { query: 'still life', label: 'Натюрморты' },
      { query: 'sea', label: 'Море' },
      { query: 'ship', label: 'Корабли' },
      { query: 'flowers', label: 'Цветы' },
      { query: 'interior', label: 'Интерьер' },
      { query: 'amsterdam', label: 'Амстердам' },
      { query: 'church', label: 'Храмы' },
      { query: 'music', label: 'Музыка' },
      { query: 'dog', label: 'Собаки' },
      { query: 'horse', label: 'Лошади' },
    ],
  },
  {
    id: 'mood',
    title: 'Настроение и сезоны',
    tags: [
      { query: 'winter', label: 'Зима' },
      { query: 'ice', label: 'Лёд и коньки' },
      { query: 'night', label: 'Ночь' },
      { query: 'moon', label: 'Луна' },
      { query: 'storm', label: 'Буря' },
      { query: 'gold', label: 'Золото' },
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

/**
 * Извлекает строку на предпочитаемом языке (en → nl → первое доступное) из JSON-LD поля.
 */
function pickLang(field) {
  if (!field) return '';
  if (typeof field === 'string') return field.trim();

  if (Array.isArray(field)) {
    const en = field.find((item) => item?.['@language'] === 'en');
    if (en?.['@value']) return String(en['@value']).trim();
    const nl = field.find((item) => item?.['@language'] === 'nl');
    if (nl?.['@value']) return String(nl['@value']).trim();
    for (const item of field) {
      if (typeof item === 'string' && item.trim()) return item.trim();
      if (item?.['@value']) return String(item['@value']).trim();
    }
    return '';
  }

  if (typeof field === 'object') {
    if (field.en) return Array.isArray(field.en) ? String(field.en[0]).trim() : String(field.en).trim();
    if (field.nl) return Array.isArray(field.nl) ? String(field.nl[0]).trim() : String(field.nl).trim();
    if (field['@value']) return String(field['@value']).trim();
  }

  return '';
}

function extractYear(dateField) {
  const raw = pickLang(dateField);
  const match = raw.match(/\d{4}/);
  return match ? match[0] : '';
}

function formatArtist(creators) {
  if (!creators) return 'Автор неизвестен';
  const list = Array.isArray(creators) ? creators : [creators];
  const names = list
    .map((creator) => {
      if (typeof creator === 'string') return creator.trim();
      const name = pickLang(creator?.['http://www.w3.org/2004/02/skos/core#prefLabel']);
      if (!name) return '';
      const birth = extractYear(creator?.['http://rdvocab.info/ElementsGr2/dateOfBirth']);
      const death = extractYear(creator?.['http://rdvocab.info/ElementsGr2/dateOfDeath']);
      if (birth || death) {
        return `${name} (${birth || '?'}–${death || '?'})`;
      }
      return name;
    })
    .filter(Boolean);

  return names.length > 0 ? names.join(', ') : 'Автор неизвестен';
}

function formatTechnique(mediums) {
  if (!mediums) return '';
  const list = Array.isArray(mediums) ? mediums : [mediums];
  const items = list
    .map((m) => {
      if (typeof m === 'string') return m.trim();
      const label = pickLang(m?.['http://www.w3.org/2004/02/skos/core#prefLabel']);
      return label.replace(/\s*\([^)]*\)/g, '').trim();
    })
    .filter(Boolean);

  return [...new Set(items)].join(', ');
}

function formatDimensions(extent) {
  const raw = pickLang(extent);
  if (!raw) return '';
  // Оставляем только высоту и ширину, отбрасывая вес и длинные скобки
  const cleaned = raw.replace(/\s*\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s*x\s*/i).filter((p) => !/weight|gewicht/i.test(p));
  return parts.slice(0, 2).join(' × ').trim();
}

function cleanProvenance(raw) {
  if (!raw) return '';
  // Убираем громоздкие архивные ссылки в фигурных скобках {...}
  const cleaned = raw.replace(/\{[^}]*\}/g, '').replace(/\s{2,}/g, ' ').trim();
  return cleaned.length > 360 ? `${cleaned.slice(0, 357).trim()}...` : cleaned;
}

function isPublicDomainRights(rights) {
  if (!rights) return false;
  const val = typeof rights === 'string' ? rights : rights?.id || '';
  return /publicdomain|creativecommons\.org\/publicdomain|cc0/i.test(val);
}

function normalize(data, rawId, isHighlight = false) {
  const cho = data?.aggregatedCHO || {};
  const title = pickLang(cho.title) || 'Без названия';
  const artist = formatArtist(cho.creator);
  const technique = formatTechnique(cho.medium);
  const date = pickLang(cho.created);
  const dimensions = formatDimensions(cho.extent);

  // Картинка: берём IIIF-сервис для быстрой web-версии (1200px) и max для скачивания
  const shownBy = data?.isShownBy || data?.object || {};
  const serviceId = shownBy?.['http://rdfs.org/sioc/services#has_service']?.id || '';
  const fallbackImg = shownBy?.id || '';

  const imageWeb = serviceId ? `${serviceId}/full/1200,/0/default.jpg` : fallbackImg;
  const imageFull = serviceId ? `${serviceId}/full/max/0/default.jpg` : fallbackImg;

  // Собираем богатое и читаемое описание
  const details = [];
  const mainDesc = pickLang(cho.description);
  if (mainDesc) {
    details.push(mainDesc);
  }

  const altTitle = pickLang(cho.alternative);
  if (altTitle && altTitle.toLowerCase() !== title.toLowerCase()) {
    details.push(`Also known as: ${altTitle}`);
  }

  const provenance = cleanProvenance(pickLang(cho.provenance));
  if (provenance) {
    details.push(`Provenance: ${provenance}`);
  }

  const webUrl = data?.isShownAt?.id || '';

  return {
    id: `rijks-${rawId}`,
    museum: 'rijks',
    title,
    artist,
    technique,
    date,
    dimensions,
    gallery: '',
    description: details.join('\n\n'),
    imageWeb,
    imageFull,
    isPublicDomain: isPublicDomainRights(data?.edmRights),
    isHighlight,
    url: webUrl,
  };
}

function extractRawId(uri) {
  const match = String(uri || '').match(/\/(\d+)$/);
  return match ? match[1] : '';
}

async function fetchObject(rawId, isHighlight = false) {
  const url = `${OBJECT_BASE}${encodeURIComponent(rawId)}?_profile=edm-framed&_media_type=application/ld+json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const artwork = normalize(data, rawId, isHighlight);
  if (!artwork.imageWeb || !artwork.isPublicDomain) return null;
  return artwork;
}

function expandIdPool(entry, maxPages = 8) {
  if (!entry || !entry.nextUrl || entry.loadingMore) return;
  entry.loadingMore = true;

  (async () => {
    let pagesLoaded = 0;
    try {
      while (entry.nextUrl && pagesLoaded < maxPages) {
        const res = await fetch(entry.nextUrl);
        if (!res.ok) break;
        const data = await res.json();
        const moreIds = (data.orderedItems || []).map((item) => extractRawId(item.id)).filter(Boolean);
        if (moreIds.length === 0) {
          entry.nextUrl = '';
          break;
        }
        const existing = new Set(entry.ids);
        for (const id of moreIds) {
          if (!existing.has(id)) entry.ids.push(id);
        }
        entry.nextUrl = data.next?.id || '';
        pagesLoaded++;
      }
    } catch {
      // Фоновая подгрузка страниц ID не должна ломать UI
    } finally {
      entry.loadingMore = false;
    }
  })();
}

async function fetchIdsForQuery(categoryId, query, artistOnly) {
  const cacheKey = `${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
  if (idListCache.has(cacheKey)) {
    return idListCache.get(cacheKey);
  }

  // Спецподборка «Шедевры коллекции»: объединяем работы главных мастеров Rijksmuseum
  if (query === '__highlights__') {
    const masters = ['Rembrandt', 'Vermeer', 'Frans Hals', 'Gogh'];
    const responses = await Promise.all(
      masters.map(async (creator) => {
        const params = new URLSearchParams({
          type: 'painting',
          imageAvailable: 'true',
          creator,
        });
        const res = await fetch(`${SEARCH_BASE}?${params}`);
        if (!res.ok) return [];
        const data = await res.json();
        return (data.orderedItems || []).map((item) => extractRawId(item.id)).filter(Boolean);
      })
    );
    const ids = [...new Set(responses.flat())];
    const result = { ids, total: ids.length, isHighlight: true };
    idListCache.set(cacheKey, result);
    return result;
  }

  const params = new URLSearchParams({ imageAvailable: 'true' });
  const trimmedQuery = query.trim();

  if (trimmedQuery) {
    params.set('type', 'painting');
    if (artistOnly) {
      params.set('creator', trimmedQuery);
    } else {
      params.set('description', trimmedQuery);
    }
  } else {
    const config = getCategoryConfig(categories, categoryId);
    Object.entries(config.params || {}).forEach(([k, v]) => params.set(k, v));
  }

  const res = await fetch(`${SEARCH_BASE}?${params}`);
  if (!res.ok) {
    throw new Error(`Ошибка Rijksmuseum API: ${res.status}`);
  }
  const data = await res.json();
  let ids = (data.orderedItems || []).map((item) => extractRawId(item.id)).filter(Boolean);
  let total = data.partOf?.totalItems || ids.length;
  let nextUrl = data.next?.id || '';

  // Если по description ничего не нашлось — пробуем поиск по title
  if (ids.length === 0 && trimmedQuery && !artistOnly) {
    const fallbackParams = new URLSearchParams({
      type: 'painting',
      imageAvailable: 'true',
      title: trimmedQuery,
    });
    const fbRes = await fetch(`${SEARCH_BASE}?${fallbackParams}`);
    if (fbRes.ok) {
      const fbData = await fbRes.json();
      ids = (fbData.orderedItems || []).map((item) => extractRawId(item.id)).filter(Boolean);
      total = fbData.partOf?.totalItems || ids.length;
      nextUrl = fbData.next?.id || '';
    }
  }

  const result = { ids, total: total || ids.length, nextUrl, isHighlight: false, loadingMore: false };
  idListCache.set(cacheKey, result);
  if (nextUrl) {
    expandIdPool(result, 8);
  }
  return result;
}

async function fetchRandom(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
  const bufferKey = `${mode}|${categoryId}|${query}|${artistOnly ? '1' : '0'}`;
  if (attempts === 0) {
    const buffered = takeFromBuffer(pageBuffer, bufferKey, mode, index, excludeIds);
    if (buffered) return buffered;
  }

  if (attempts >= 5) {
    throw new Error('Не удалось найти картину с изображением в Rijksmuseum. Попробуйте ещё раз.');
  }

  const entry = await fetchIdsForQuery(categoryId, query, artistOnly);
  const { ids, total, isHighlight } = entry;
  if (entry.nextUrl && !entry.loadingMore && ids.length < 5000) {
    expandIdPool(entry, 6);
  }
  if (ids.length === 0) {
    throw new Error(query ? `По запросу «${query}» ничего не найдено.` : 'В этой категории не найдено картин.');
  }

  const batchSize = 4;
  let candidateIds = [];

  if (mode === 'sequential') {
    const startIdx = index % ids.length;
    for (let i = 0; i < Math.min(batchSize, ids.length); i++) {
      candidateIds.push(ids[(startIdx + i) % ids.length]);
    }
  } else {
    let available = ids.filter((id) => !excludeIds.has(`rijks-${id}`));
    // Фолбэк по кругу для маленьких подборок
    if (available.length === 0 && (ids.length <= 10 || attempts >= 2)) {
      available = [...ids];
    }
    if (available.length === 0) {
      return fetchRandom(categoryId, mode, index, query, artistOnly, excludeIds, attempts + 1);
    }

    candidateIds = shuffleArray(available).slice(0, batchSize);
  }

  const categoryLabel = query.trim() ? '' : getCategoryConfig(categories, categoryId).label;
  const fetched = await Promise.all(candidateIds.map((id) => fetchObject(id, isHighlight)));
  const valid = fetched
    .filter(Boolean)
    .map((art, i) => {
      const rawId = art.id.replace('rijks-', '');
      const pos = mode === 'sequential'
        ? ((index + i) % ids.length) + 1
        : Math.max(1, ids.indexOf(rawId) + 1);
      return {
        ...art,
        categoryLabel,
        position: pos,
        total,
      };
    });

  if (valid.length === 0) {
    return fetchRandom(categoryId, mode, index, query, artistOnly, excludeIds, attempts + 1);
  }

  const [first, ...rest] = valid;
  if (rest.length > 0) {
    setBuffer(pageBuffer, bufferKey, rest);
    if (rest[0]?.imageWeb) prefetchImage(rest[0].imageWeb);
  }

  return first;
}

async function fetchById(rawId) {
  const artwork = await fetchObject(rawId);
  if (!artwork) {
    throw new Error('Картина не найдена или недоступна в открытом доступе.');
  }
  return artwork;
}

export default {
  id: 'rijks',
  name: 'Rijksmuseum',
  categories,
  searchCatalog,
  fetchRandom,
  fetchById,
};
