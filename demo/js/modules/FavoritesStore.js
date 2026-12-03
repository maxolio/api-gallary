const STORAGE_KEY = 'quiet-museum-favorites';

export default class FavoritesStore {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  /**
   * Возвращает список сохранённых картин из localStorage.
   */
  getAll() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Ошибка чтения избранного:', error);
      return [];
    }
  }

  saveAll(items) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch (error) {
      console.error('Ошибка сохранения избранного:', error);
    }
  }

  count() {
    return this.getAll().length;
  }

  has(id) {
    if (!id) return false;
    return this.getAll().some((item) => item.id === id);
  }

  toCompactArtwork(artwork) {
    const compact = {
      id: artwork.id,
      museum: artwork.museum,
      title: artwork.title,
      artist: artwork.artist,
      technique: artwork.technique || '',
      date: artwork.date || '',
      dimensions: artwork.dimensions || '',
      gallery: artwork.gallery || '',
      description: artwork.description || '',
      imageWeb: artwork.imageWeb || '',
      imageFull: artwork.imageFull || '',
      isPublicDomain: Boolean(artwork.isPublicDomain),
      isHighlight: Boolean(artwork.isHighlight),
      url: artwork.url || '',
    };

    if (artwork.translation) {
      compact.translation = artwork.translation;
      compact.isTranslated = Boolean(artwork.isTranslated);
    }

    return compact;
  }

  add(artwork) {
    if (!artwork?.id) return false;
    const items = this.getAll();
    if (items.some((item) => item.id === artwork.id)) return true;

    items.unshift(this.toCompactArtwork(artwork));
    this.saveAll(items);
    return true;
  }

  remove(id) {
    if (!id) return false;
    const items = this.getAll();
    const nextItems = items.filter((item) => item.id !== id);
    if (nextItems.length === items.length) return false;

    this.saveAll(nextItems);
    return true;
  }

  update(artwork) {
    if (!artwork?.id) return false;
    const items = this.getAll();
    const index = items.findIndex((item) => item.id === artwork.id);
    if (index === -1) return false;

    items[index] = this.toCompactArtwork(artwork);
    this.saveAll(items);
    return true;
  }

  /**
   * Переключает статус картины в избранном.
   * Возвращает true, если картина теперь в избранном, и false — если удалена.
   */
  toggle(artwork) {
    if (!artwork?.id) return false;
    if (this.has(artwork.id)) {
      this.remove(artwork.id);
      return false;
    }

    this.add(artwork);
    return true;
  }
}
