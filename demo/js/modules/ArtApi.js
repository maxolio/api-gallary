export default class ArtApi {
  static CLEVELAND_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';
  static CLEVELAND_MAX_SKIP = 3950;

  static MET_SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
  static MET_OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects/';
  static MET_MAX_OFFSET = 2700;

  metTotalCache = new Map();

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
    const details = [];
    const mainText = this.stripHtml(
      item.description || item.wall_description || item.artlens_description
    );
    if (mainText) {
      details.push(mainText);
    }

    const fact = this.stripHtml(item.did_you_know);
    if (fact) {
      details.push(`Did you know: ${fact}`);
    }

    const inscriptionsList = Array.isArray(item.inscriptions)
      ? item.inscriptions
          .map((entry) => this.stripHtml(entry?.inscription || (typeof entry === 'string' ? entry : '')))
          .filter(Boolean)
      : item.inscriptions
        ? [this.stripHtml(String(item.inscriptions))]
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

    const place = [item.city, item.region, item.country]
      .filter(Boolean)
      .join(', ');
    if (place && place !== origin) {
      details.push(`Place: ${place}`);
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
      details.push(`Collection: ${item.creditLine}`);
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
      isHighlight: Boolean(item.isHighlight),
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
    artistOnly = false,
    excludeIds = new Set(),
  } = {}) {
    if (museum === 'met') {
      return this.fetchRandomMetArtwork(category, mode, index, query, artistOnly, excludeIds);
    }
    return this.fetchRandomClevelandArtwork(category, mode, index, query, artistOnly, excludeIds);
  }

  async fetchRandomClevelandArtwork(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции Cleveland.');
    }

    const category = this.getCategoryConfig('cleveland', categoryId);
    let total = category.count;
    const queryParam = artistOnly ? 'artists' : 'q';

    if (query) {
      const probeParams = new URLSearchParams({ has_image: '1', type: 'Painting', limit: '1' });
      probeParams.set(queryParam, query);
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
    if (query) params.set(queryParam, query);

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
      return this.fetchRandomClevelandArtwork(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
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

  async fetchRandomMetArtwork(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции The Met.');
    }

    const category = this.getCategoryConfig('met', categoryId);
    const searchQuery = query || '*';
    let total = category.count;

    if (query) {
      const cacheKey = `${categoryId}:${artistOnly ? 'artist' : 'all'}:${searchQuery}`;
      if (this.metTotalCache.has(cacheKey)) {
        total = this.metTotalCache.get(cacheKey);
      } else {
        const probeParams = new URLSearchParams({
          hasImages: 'true',
          medium: 'Paintings',
          q: searchQuery,
          limit: '1',
        });
        if (artistOnly) probeParams.set('artistOrCulture', 'true');
        if (category.param) probeParams.set('departmentId', category.param);
        const probeRes = await fetch(`${ArtApi.MET_SEARCH_BASE}?${probeParams}`);
        if (!probeRes.ok) throw new Error(`Ошибка поиска The Met: ${probeRes.status}`);
        const probeJson = await probeRes.json();
        total = probeJson.total || 0;
        this.metTotalCache.set(cacheKey, total);
      }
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
    if (artistOnly) {
      params.set('artistOrCulture', 'true');
    }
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
        : allIds.filter((id) => !excludeIds.has(`met-${id}`) && !excludeIds.has(`met-broken-${id}`));

    if (availableIds.length === 0) {
      return this.fetchRandomMetArtwork(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
    }

    const candidates =
      mode === 'sequential'
        ? availableIds
        : [...availableIds].sort(() => Math.random() - 0.5);

    const nextExcludeIds = new Set(excludeIds);
    const batchSize = mode === 'sequential' ? 1 : 5;

    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (candidateId) => {
          try {
            const objectResponse = await fetch(`${ArtApi.MET_OBJECT_BASE}${candidateId}`);
            if (!objectResponse.ok) return { candidateId, item: null };
            const item = await objectResponse.json();
            return { candidateId, item };
          } catch {
            return { candidateId, item: null };
          }
        })
      );

      for (const { candidateId, item } of results) {
        if (item && (item.primaryImageSmall || item.primaryImage)) {
          const indexInPage = allIds.indexOf(candidateId);
          const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);

          return {
            ...this.normalizeMet(item),
            categoryLabel: category.label,
            position,
            total,
          };
        }

        nextExcludeIds.add(`met-${candidateId}`);
        nextExcludeIds.add(`met-broken-${candidateId}`);
      }
    }

    return this.fetchRandomMetArtwork(categoryId, mode, index + 10, query, artistOnly, nextExcludeIds, attempts + 1);
  }
}
