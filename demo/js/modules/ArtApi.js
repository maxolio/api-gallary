export default class ArtApi {
  static CLEVELAND_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';
  static CLEVELAND_MAX_SKIP = 3950;

  static MET_SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
  static MET_OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects/';
  static MET_MAX_OFFSET = 2700;

  static SMK_BASE = 'https://api.smk.dk/api/v1/art/search/';

  metTotalCache = new Map();

  static MUSEUMS = {
    met: 'The Met',
    cleveland: 'Cleveland',
    smk: 'SMK',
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
      { id: 'all', label: 'Вся живопись', count: 9070, param: '' },
      { id: '6', label: 'Азиатская живопись', count: 3733, param: '6' },
      { id: '11', label: 'Европейская живопись', count: 2317, param: '11' },
      { id: '17', label: 'Средневековье', count: 381, param: '17' },
      { id: '15', label: 'Коллекция Лемана', count: 236, param: '15' },
      { id: '21', label: 'Современное искусство', count: 43, param: '21' },
      { id: '14', label: 'Исламская живопись', count: 43, param: '14' },
    ],
    smk: [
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
    if (museum === 'smk') {
      return this.fetchRandomSmkArtwork(category, mode, index, query, artistOnly, excludeIds);
    }
    return this.fetchRandomClevelandArtwork(category, mode, index, query, artistOnly, excludeIds);
  }

  /**
   * Адаптер: приводит ответ SMK API (Копенгаген) к единому формату картины.
   */
  normalizeSmk(item) {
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
      ? item.labels.map((entry) => this.stripHtml(entry?.text)).filter(Boolean)
      : [];
    if (labels.length > 0) {
      details.push(...new Set(labels));
    }

    if (Array.isArray(item.content_description) && item.content_description.length > 0) {
      const contentText = item.content_description
        .map((text) => this.stripHtml(text))
        .filter(Boolean)
        .join('\n');
      if (contentText) details.push(contentText);
    }

    if (details.length === 0 && prod?.creator_history) {
      const bioText = this.stripHtml(prod.creator_history);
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
        .map((entry) => this.stripHtml(entry?.content))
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
      details.push(item.notes.map((text) => this.stripHtml(text)).join('\n'));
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

  async fetchRandomSmkArtwork(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции SMK.');
    }

    const category = this.getCategoryConfig('smk', categoryId);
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
      const probeParams = new URLSearchParams({
        keys,
        filters: filtersParam,
        rows: '0',
        lang: 'en',
      });
      const probeRes = await fetch(`${ArtApi.SMK_BASE}?${probeParams}`);
      if (!probeRes.ok) throw new Error(`Ошибка поиска SMK: ${probeRes.status}`);
      const probeJson = await probeRes.json();
      total = probeJson.found || 0;
      if (total === 0) throw new Error('По этому запросу ничего не найдено.');
    }

    const maxOffset = Math.max(0, total - 10);
    const offset =
      mode === 'sequential'
        ? index % total
        : Math.floor(Math.random() * (maxOffset + 1));

    const params = new URLSearchParams({
      keys,
      filters: filtersParam,
      offset: String(offset),
      rows: '10',
      lang: 'en',
    });

    const response = await fetch(`${ArtApi.SMK_BASE}?${params}`);
    if (!response.ok) {
      throw new Error(`Ошибка API SMK: ${response.status}`);
    }

    const json = await response.json();
    const list = json.items || [];
    const validArtworks = list.filter(
      (item) =>
        item.image_thumbnail &&
        (mode === 'sequential' || !excludeIds.has(`smk-${item.object_number || item.id}`))
    );

    if (validArtworks.length === 0) {
      return this.fetchRandomSmkArtwork(categoryId, mode, index + 10, query, artistOnly, excludeIds, attempts + 1);
    }

    const chosen =
      mode === 'sequential'
        ? validArtworks[0]
        : validArtworks[Math.floor(Math.random() * validArtworks.length)];
    const indexInPage = list.indexOf(chosen);
    const position = Math.min(total, offset + Math.max(0, indexInPage) + 1);

    return {
      ...this.normalizeSmk(chosen),
      categoryLabel: category.label,
      position,
      total,
    };
  }

  async fetchRandomClevelandArtwork(categoryId, mode, index, query, artistOnly, excludeIds, attempts = 0) {
    if (attempts >= 5) {
      throw new Error('Не удалось подобрать картину из коллекции Cleveland.');
    }

    const category = this.getCategoryConfig('cleveland', categoryId);
    const isHighlights = query === '__highlights__';
    let total = category.count;
    const queryParam = artistOnly ? 'artists' : 'q';

    if (query) {
      const probeParams = new URLSearchParams({ has_image: '1', type: 'Painting', cc0: '1', limit: '1' });
      if (isHighlights) {
        probeParams.set('highlight', '1');
      } else {
        probeParams.set(queryParam, query);
      }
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
      cc0: '1',
      skip: String(skip),
      limit: '10',
    });
    if (category.param) params.set('department', category.param);
    if (isHighlights) {
      params.set('highlight', '1');
    } else if (query) {
      params.set(queryParam, query);
    }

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
    const isHighlights = query === '__highlights__';
    const searchQuery = isHighlights ? '*' : (query || '*');
    let total = category.count;

    if (query) {
      const cacheKey = `${categoryId}:${isHighlights ? 'highlights' : artistOnly ? 'artist' : 'all'}:${searchQuery}`;
      if (this.metTotalCache.has(cacheKey)) {
        total = this.metTotalCache.get(cacheKey);
      } else {
        const probeParams = new URLSearchParams({
          hasImages: 'true',
          openAccess: 'true',
          medium: 'Paintings',
          q: searchQuery,
          limit: '1',
        });
        if (isHighlights) probeParams.set('isHighlight', 'true');
        if (artistOnly && !isHighlights) probeParams.set('artistOrCulture', 'true');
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
      openAccess: 'true',
      medium: 'Paintings',
      q: searchQuery,
      offset: String(offset),
      limit: '10',
    });
    if (isHighlights) {
      params.set('isHighlight', 'true');
    }
    if (artistOnly && !isHighlights) {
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

  async fetchArtworkById(museum, fullId) {
    const rawId = String(fullId || '').replace(/^(met|cma|smk)-/, '');
    if (!rawId) {
      throw new Error('Некорректный ID картины.');
    }

    if (museum === 'met') {
      const response = await fetch(`${ArtApi.MET_OBJECT_BASE}${encodeURIComponent(rawId)}`);
      if (!response.ok) throw new Error(`Ошибка загрузки The Met: ${response.status}`);
      const item = await response.json();
      if (!item?.primaryImageSmall && !item?.primaryImage) {
        throw new Error('У этой картины нет изображения.');
      }
      return {
        ...this.normalizeMet(item),
        categoryLabel: 'Вся живопись',
      };
    }

    if (museum === 'cleveland') {
      const response = await fetch(`${ArtApi.CLEVELAND_BASE}${encodeURIComponent(rawId)}`);
      if (!response.ok) throw new Error(`Ошибка загрузки Cleveland: ${response.status}`);
      const json = await response.json();
      if (!json?.data?.images?.web?.url) {
        throw new Error('У этой картины нет изображения.');
      }
      return {
        ...this.normalizeCleveland(json.data),
        categoryLabel: 'Вся живопись',
      };
    }

    if (museum === 'smk') {
      const params = new URLSearchParams({ object_number: rawId, lang: 'en' });
      const response = await fetch(`https://api.smk.dk/api/v1/art/?${params}`);
      if (!response.ok) throw new Error(`Ошибка загрузки SMK: ${response.status}`);
      const json = await response.json();
      const item = json?.items?.[0];
      if (!item?.image_thumbnail) {
        throw new Error('У этой картины нет изображения.');
      }
      return {
        ...this.normalizeSmk(item),
        categoryLabel: 'Вся живопись',
      };
    }

    throw new Error('Неизвестный музей.');
  }
}
