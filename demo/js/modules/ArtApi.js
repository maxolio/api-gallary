import met from './museums/met.js';
import cleveland from './museums/cleveland.js';
import smk from './museums/smk.js';
import rijks from './museums/rijks.js';
import japan from './museums/japan.js';
import nga from './museums/nga.js';
import mia from './museums/mia.js';
import { getCategoryConfig } from './museums/utils.js';

const MUSEUM_MODULES = {
  met,
  cleveland,
  nga,
  mia,
  smk,
  rijks,
  japan,
};

export default class ArtApi {
  static MUSEUMS = Object.fromEntries(
    Object.values(MUSEUM_MODULES).map((m) => [m.id, m.name])
  );

  static CATEGORIES = Object.fromEntries(
    Object.values(MUSEUM_MODULES).map((m) => [m.id, m.categories])
  );

  getCategoryConfig(museum, categoryId) {
    const list = ArtApi.CATEGORIES[museum] || [];
    return getCategoryConfig(list, categoryId);
  }

  /**
   * Загружает одну картину (случайно или по порядку) из выбранного музея и категории.
   */
  async fetchRandomArtwork({
    museum = 'met',
    category = 'all',
    mode = 'random',
    index = 0,
    query = '',
    artistOnly = false,
    excludeIds = new Set(),
  } = {}) {
    const adapter = MUSEUM_MODULES[museum] || MUSEUM_MODULES.cleveland;
    const isHighlightsCategory = !query && category === 'highlights';
    const artwork = await adapter.fetchRandom(
      category,
      mode,
      index,
      isHighlightsCategory ? '__highlights__' : query,
      artistOnly,
      excludeIds
    );
    if (isHighlightsCategory && artwork) {
      artwork.categoryLabel = '★ Шедевры коллекции';
    }
    return artwork;
  }

  /**
   * Загружает конкретную картину по её ID (для deep-link «Поделиться»).
   */
  async fetchArtworkById(museum, fullId) {
    const rawId = String(fullId || '').replace(/^(met|cma|smk|rijks|jps|nga|mia)-/, '');
    if (!rawId) {
      throw new Error('Некорректный ID картины.');
    }

    const adapter = MUSEUM_MODULES[museum];
    if (!adapter) {
      throw new Error('Неизвестный музей.');
    }

    return adapter.fetchById(rawId);
  }
}
