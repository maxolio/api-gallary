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

  while (queue.length > 0) {
    const next = queue.shift();
    if (!excludeIds.has(next.id)) {
      if (queue[0]?.imageWeb) prefetchImage(queue[0].imageWeb);
      return next;
    }
  }

  buffer.delete(key);
  return null;
}
