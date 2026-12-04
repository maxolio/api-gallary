/**
 * Убирает HTML-теги из описания, которое иногда приходит из API.
 */
export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent.trim();
}

/**
 * Возвращает конфиг категории по её id (или первую категорию по умолчанию).
 */
export function getCategoryConfig(categories, categoryId) {
  return categories.find((item) => item.id === categoryId) || categories[0];
}

/**
 * Тихо предзагружает картинку в кэш браузера (с учётом режима экономии трафика).
 */
export function prefetchImage(url) {
  if (!url || typeof Image === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return;
  const img = new Image();
  img.src = url;
}

/**
 * Честное перемешивание массива алгоритмом Фишера — Йетса (возвращает копию).
 */
export function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const offsetDecks = new Map();
const lastArtistByKey = new Map();

/**
 * «Колода страниц» (Fisher-Yates): выдаёт случайный offset без повторов страниц до конца колоды.
 */
export function nextRandomOffset(deckKey, total, pageSize = 10, maxDecks = 10) {
  const maxOffset = Math.max(0, total - pageSize);
  if (maxOffset === 0) return 0;

  let deck = offsetDecks.get(deckKey);
  if (!deck || deck.length === 0) {
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const pages = Array.from({ length: pageCount }, (_, i) => i);
    deck = shuffleArray(pages);
    if (offsetDecks.has(deckKey)) offsetDecks.delete(deckKey);
    offsetDecks.set(deckKey, deck);
    while (offsetDecks.size > maxDecks) {
      const oldest = offsetDecks.keys().next().value;
      offsetDecks.delete(oldest);
    }
  }

  const page = deck.pop();
  return Math.min(maxOffset, page * pageSize);
}

/**
 * Сохраняет буфер страницы с ограничением числа ключей (FIFO), чтобы память не росла в долгой сессии.
 */
export function setBuffer(buffer, key, items, maxKeys = 3) {
  if (buffer.has(key)) {
    buffer.delete(key);
  }
  buffer.set(key, items);
  while (buffer.size > maxKeys) {
    const oldestKey = buffer.keys().next().value;
    buffer.delete(oldestKey);
  }
}

/**
 * Фоново догружает следующую пачку в хвост буфера, когда остаётся <= threshold картин (low-watermark).
 */
export function scheduleRefill(buffer, refillingKeys, key, threshold, fetchChunk) {
  const queue = buffer.get(key);
  if (!queue || queue.length > threshold || refillingKeys.has(key)) return;

  refillingKeys.add(key);
  fetchChunk()
    .then((items) => {
      if (!Array.isArray(items) || items.length === 0) return;
      const current = buffer.get(key);
      if (!current) return;
      const existingIds = new Set(current.map((item) => item.id));
      const fresh = items.filter((item) => !existingIds.has(item.id));
      if (fresh.length > 0) {
        current.push(...fresh);
        if (String(key).startsWith('random|')) {
          current.splice(0, current.length, ...shuffleArray(current));
        }
      }
    })
    .catch(() => {
      // Фоновая дозагрузка не должна ломать UI
    })
    .finally(() => {
      refillingKeys.delete(key);
    });
}

/**
 * Достаёт следующую готовую картину из локального буфера страницы (если есть).
 */
export function takeFromBuffer(buffer, key, mode, index, excludeIds) {
  const queue = buffer.get(key);
  if (!queue || queue.length === 0) return null;

  if (mode === 'sequential') {
    const first = queue[0];
    const expectedPos = (index % first.total) + 1;
    if (first.position !== expectedPos) {
      buffer.delete(key);
      return null;
    }
    const next = queue.shift();
    if (queue[0]?.imageWeb) prefetchImage(queue[0].imageWeb);
    return next;
  }

  // Режим random: избегаем повтора того же художника подряд (эффект Spotify Shuffle)
  const lastArtist = lastArtistByKey.get(key) || '';
  let pickedIndex = -1;

  for (let i = 0; i < queue.length; i++) {
    const candidate = queue[i];
    if (excludeIds.has(candidate.id)) continue;
    if (pickedIndex === -1) pickedIndex = i;
    if (!lastArtist || candidate.artist !== lastArtist) {
      pickedIndex = i;
      break;
    }
  }

  if (pickedIndex !== -1) {
    const [next] = queue.splice(pickedIndex, 1);
    if (next.artist) lastArtistByKey.set(key, next.artist);
    if (queue[0]?.imageWeb) prefetchImage(queue[0].imageWeb);
    return next;
  }

  buffer.delete(key);
  return null;
}
