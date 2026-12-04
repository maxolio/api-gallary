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
