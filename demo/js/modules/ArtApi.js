export default class ArtApi {
  static CLEVELAND_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';
  static CLEVELAND_MAX_SKIP = 3950;

  static MET_SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
  static MET_OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects/';
  static MET_MAX_OFFSET = 2700;

  static MUSEUMS = {
    met: 'The Met',
    cleveland: 'Cleveland',
  };

  static CATEGORIES = {
    cleveland: [
      { id: 'all', label: 'Вся живопись', count: 3964, param: '' },
      { id: 'chinese', label: 'Китайская живопись', count: 561, param: 'Chinese Art' },
      { id: 'japanese', label: 'Японская живопись', count: 492, param: 'Japanese Art' },
      { id: 'modern', label: 'Модернизм Европы', count: 321, param: 'Modern European Painting and Sculpture' },
      { id: 'european', label: 'Европейская живопись', count: 310, param: 'European Painting and Sculpture' },
      { id: 'american', label: 'Американская живопись', count: 243, param: 'American Painting and Sculpture' },
      { id: 'medieval', label: 'Средневековье', count: 103, param: 'Medieval Art' },
    ],
    met: [
      { id: 'all', label: 'Вся живопись', count: 14424, param: '' },
      { id: '6', label: 'Азиатская живопись', count: 4748, param: '6' },
      { id: '21', label: 'Современное искусство', count: 2889, param: '21' },
      { id: '11', label: 'Европейская живопись', count: 2642, param: '11' },
      { id: '17', label: 'Средневековье', count: 416, param: '17' },
      { id: '15', label: 'Коллекция Лемана', count: 364, param: '15' },
      { id: '14', label: 'Исламская живопись', count: 101, param: '14' },
    ],
  };

  /**
   * Убирает HTML-теги из описания, которое иногда приходит из API.
   */
  stripHtml(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent.trim();
  }

  /**
   * Адаптер: приводит ответ Cleveland API к единому формату картины.
   */
  normalizeCleveland(item) {
    return {
      id: `cma-${item.id}`,
      museum: 'cleveland',
      title: item.title || 'Без названия',
      artist: item.creators?.[0]?.description || 'Автор неизвестен',
      technique: item.technique || '',
      date: item.creation_date || '',
      description: this.stripHtml(item.description || item.wall_description),
      imageWeb: item.images?.web?.url || '',
      imageFull: item.images?.print?.url || item.images?.web?.url || '',
      isPublicDomain: item.share_license_status === 'CC0',
      url: item.url || '',
    };
  }

  /**
   * Адаптер: приводит ответ The Met API к единому формату картины.
   */
  normalizeMet(item) {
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
      details.push(`Provenance: ${item.creditLine}`);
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
      url: item.objectURL || '',
    };
  }

  getCategoryConfig(museum, categoryId) {
    const list = ArtApi.CATEGORIES[museum] || [];
    return list.find((item) => item.id === categoryId) || list[0];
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
    excludeIds = new Set(),
  } = {}) {
    if (museum === 'met') {
      return this.fetchRandomMetArtwork(category, mode, index, query, excludeIds);
    }
    return this.fetchRandomClevelandArtwork(category, mode, index, query, excludeIds);
  }

  async fetchRandomClevelandArtwork(categoryId, mode, index, query, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции Cleveland.');
    }

    const category = this.getCategoryConfig('cleveland', categoryId);
    let total = category.count;

    if (query) {
      const probeParams = new URLSearchParams({ has_image: '1', type: 'Painting', q: query, limit: '1' });
      if (category.param) probeParams.set('department', category.param);
      const probeRes = await fetch(`${ArtApi.CLEVELAND_BASE}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска Cleveland: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.info?.total || 0;
      if (total === 0) throw new Error('По этому запросу ничего не найдено.');
    }

    const maxSkip = Math.max(0, total - 10);
    const skip =
      mode === 'sequential'
        ? index % total
        : Math.floor(Math.random() * (maxSkip + 1));

    const params = new URLSearchParams({
      has_image: '1',
      type: 'Painting',
      skip: String(skip),
      limit: '10',
    });
    if (category.param) params.set('department', category.param);
    if (query) params.set('q', query);

    const response = await fetch(`${ArtApi.CLEVELAND_BASE}?${params}`);
    if (!response.ok) {
      throw new Error(`Ошибка API Cleveland: ${response.status}`);
    }

    const json = await response.json();
    const list = json.data || [];
    const validArtworks = list.filter(
      (item) => item.images?.web?.url && (mode === 'sequential' || !excludeIds.has(`cma-${item.id}`))
    );

    if (validArtworks.length === 0) {
      return this.fetchRandomClevelandArtwork(categoryId, mode, index + 10, query, excludeIds, attempts + 1);
    }

    const chosen =
      mode === 'sequential'
        ? validArtworks[0]
        : validArtworks[Math.floor(Math.random() * validArtworks.length)];
    const indexInPage = list.indexOf(chosen);
    const position = Math.min(total, skip + Math.max(0, indexInPage) + 1);

    return {
      ...this.normalizeCleveland(chosen),
      categoryLabel: category.label,
      position,
      total,
    };
  }

  async fetchRandomMetArtwork(categoryId, mode, index, query, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции The Met.');
    }

    const category = this.getCategoryConfig('met', categoryId);
    const searchQuery = query || '*';
    let total = category.count;

    if (query) {
      const probeParams = new URLSearchParams({
        hasImages: 'true',
        medium: 'Paintings',
        q: searchQuery,
        limit: '1',
      });
      if (category.param) probeParams.set('departmentId', category.param);
      const probeRes = await fetch(`${ArtApi.MET_SEARCH_BASE}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска The Met: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.total || 0;
      if (total === 0) throw new Error('По этому запросу ничего не найдено.');
    }

    const maxOffset = Math.max(0, total - 10);
    const offset =
      mode === 'sequential'
        ? index % total
        : Math.floor(Math.random() * (maxOffset + 1));

    const params = new URLSearchParams({
      hasImages: 'true',
      medium: 'Paintings',
      q: searchQuery,
      offset: String(offset),
      limit: '10',
    });
    if (category.param) {
      params.set('departmentId', category.param);
    }

    const searchResponse = await fetch(`${ArtApi.MET_SEARCH_BASE}?${params}`);
    if (!searchResponse.ok) {
      throw new Error(`Ошибка поиска The Met: ${searchResponse.status}`);
    }

    const searchJson = await searchResponse.json();
    const allIds = searchJson.objectIDs || [];
    const availableIds =
      mode === 'sequential'
        ? allIds.filter((id) => !excludeIds.has(`met-broken-${id}`))
        : allIds.filter((id) => !excludeIds.has(`met-${id}`));

    if (availableIds.length === 0) {
      return this.fetchRandomMetArtwork(categoryId, mode, index + 10, query, excludeIds, attempts + 1);
    }

    const randomId =
      mode === 'sequential'
        ? availableIds[0]
        : availableIds[Math.floor(Math.random() * availableIds.length)];
    const objectResponse = await fetch(`${ArtApi.MET_OBJECT_BASE}${randomId}`);
    if (!objectResponse.ok) {
      return this.fetchRandomMetArtwork(categoryId, mode, index + 1, query, excludeIds, attempts + 1);
    }

    const item = await objectResponse.json();
    if (!item.primaryImageSmall && !item.primaryImage) {
      const nextExcludeIds = new Set(excludeIds);
      nextExcludeIds.add(`met-${randomId}`);
      nextExcludeIds.add(`met-broken-${randomId}`);
      return this.fetchRandomMetArtwork(categoryId, mode, index + 1, query, nextExcludeIds, attempts + 1);
    }

    const indexInPage = allIds.indexOf(randomId);
    const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);

    return {
      ...this.normalizeMet(item),
      categoryLabel: category.label,
      position,
      total,
    };
  }
}
