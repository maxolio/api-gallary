import ArtApi from './ArtApi.js';
import ArtworkModal from './ArtworkModal.js';
import CustomSelect from './CustomSelect.js';
import FavoritesStore from './FavoritesStore.js';
import InfoModal from './InfoModal.js';
import { SEARCH_CATALOG } from './SearchCatalog.js';
import ThemeSwitcher from './ThemeSwitcher.js';
import TranslatorApi from './TranslatorApi.js';

export default class Gallery {
  static STATE_STORAGE_KEY = 'quiet-museum-state';

  selectors = {
    museumSelect: '[data-js="museum-select"]',
    categorySelect: '[data-js="category-select"]',
    filtersReset: '[data-js="filters-reset"]',
    searchToggle: '[data-js="search-toggle"]',
    searchModal: '[data-js="search-modal"]',
    searchTitle: '[data-js="search-title"]',
    searchClose: '[data-js="search-close"]',
    searchForm: '[data-js="search-form"]',
    searchInput: '[data-js="search-input"]',
    searchTags: '[data-js="search-tags"]',
    searchReset: '[data-js="search-reset"]',
    favoritesToggle: '[data-js="favorites-toggle"]',
    favoritesCount: '[data-js="favorites-count"]',
    favoritesModal: '[data-js="favorites-modal"]',
    favoritesClose: '[data-js="favorites-close"]',
    favoritesList: '[data-js="favorites-list"]',
    shareBtn: '[data-js="share-btn"]',
    favoriteBtn: '[data-js="favorite-btn"]',
    translateBtn: '[data-js="translate-btn"]',
    image: '[data-js="artwork-image"]',
    museum: '[data-js="artwork-museum"]',
    status: '[data-js="artwork-status"]',
    modeToggle: '[data-js="mode-toggle"]',
    badge: '[data-js="artwork-badge"]',
    infoContent: '[data-js="artwork-info-content"]',
    infoFade: '[data-js="artwork-fade"]',
    infoExpandBtn: '[data-js="artwork-expand-btn"]',
    title: '[data-js="artwork-title"]',
    artist: '[data-js="artwork-artist"]',
    meta: '[data-js="artwork-meta"]',
    description: '[data-js="artwork-description"]',
    link: '[data-js="artwork-link"]',
    prevBtn: '[data-js="prev-btn"]',
    nextBtn: '[data-js="next-btn"]',
    aboutProjectBtn: '[data-js="about-project-btn"]',
    aboutMuseumBtn: '[data-js="about-museum-btn"]',
    themeToggle: '[data-js="theme-toggle"]',
  };

  constructor() {
    this.api = new ArtApi();
    this.translator = new TranslatorApi();
    this.favorites = new FavoritesStore();
    this.modal = new ArtworkModal();
    this.infoModal = new InfoModal();
    this.loadRequestId = 0;
    this.shareTimer = null;
    this.renderedArtworkId = null;
    this.expandTimer = null;
    const urlParams = new URLSearchParams(window.location.search);
    const sharedMuseum = urlParams.get('museum');
    const sharedId = urlParams.get('id');
    const hasSharedArtwork = Boolean(sharedId && sharedMuseum && ArtApi.MUSEUMS[sharedMuseum]);
    const saved = hasSharedArtwork ? null : this.loadSavedState();

    this.state = {
      museum: hasSharedArtwork ? sharedMuseum : (saved?.museum || 'met'),
      category: saved?.category || 'all',
      mode: saved?.mode || 'random',
      nextIndex: 0,
      query: saved?.query || '',
      queryLabel: saved?.queryLabel || '',
      artistOnly: Boolean(saved?.artistOnly),
      history: [],
      currentIndex: -1,
    };

    this.elements = {
      museumSelect: document.querySelector(this.selectors.museumSelect),
      categorySelect: document.querySelector(this.selectors.categorySelect),
      filtersReset: document.querySelector(this.selectors.filtersReset),
      searchToggle: document.querySelector(this.selectors.searchToggle),
      searchModal: document.querySelector(this.selectors.searchModal),
      searchTitle: document.querySelector(this.selectors.searchTitle),
      searchClose: document.querySelector(this.selectors.searchClose),
      searchForm: document.querySelector(this.selectors.searchForm),
      searchInput: document.querySelector(this.selectors.searchInput),
      searchTags: document.querySelector(this.selectors.searchTags),
      searchReset: document.querySelector(this.selectors.searchReset),
      favoritesToggle: document.querySelector(this.selectors.favoritesToggle),
      favoritesCount: document.querySelector(this.selectors.favoritesCount),
      favoritesModal: document.querySelector(this.selectors.favoritesModal),
      favoritesClose: document.querySelector(this.selectors.favoritesClose),
      favoritesList: document.querySelector(this.selectors.favoritesList),
      shareBtn: document.querySelector(this.selectors.shareBtn),
      favoriteBtn: document.querySelector(this.selectors.favoriteBtn),
      translateBtn: document.querySelector(this.selectors.translateBtn),
      image: document.querySelector(this.selectors.image),
      museum: document.querySelector(this.selectors.museum),
      status: document.querySelector(this.selectors.status),
      modeToggle: document.querySelector(this.selectors.modeToggle),
      badge: document.querySelector(this.selectors.badge),
      infoContent: document.querySelector(this.selectors.infoContent),
      infoFade: document.querySelector(this.selectors.infoFade),
      infoExpandBtn: document.querySelector(this.selectors.infoExpandBtn),
      title: document.querySelector(this.selectors.title),
      artist: document.querySelector(this.selectors.artist),
      meta: document.querySelector(this.selectors.meta),
      description: document.querySelector(this.selectors.description),
      link: document.querySelector(this.selectors.link),
      prevBtn: document.querySelector(this.selectors.prevBtn),
      nextBtn: document.querySelector(this.selectors.nextBtn),
      aboutProjectBtn: document.querySelector(this.selectors.aboutProjectBtn),
      aboutMuseumBtn: document.querySelector(this.selectors.aboutMuseumBtn),
      themeToggle: document.querySelector(this.selectors.themeToggle),
    };

    this.themeSwitcher = new ThemeSwitcher(this.elements.themeToggle);

    this.museumCountries = {
      met: 'США',
      cleveland: 'США',
      nga: 'США',
      mia: 'США',
      smk: 'Дания',
      rijks: 'Нидерланды',
      japan: 'Япония',
    };

    this.museumSelect = new CustomSelect(this.elements.museumSelect, {
      options: Object.entries(ArtApi.MUSEUMS).map(([id, label]) => ({
        id,
        label,
        meta: this.museumCountries[id] || '',
      })),
      value: this.state.museum,
      label: 'Музей',
      onChange: (museum) => this.changeMuseum(museum),
    });

    this.categorySelect = new CustomSelect(this.elements.categorySelect, {
      label: 'Категория',
      onChange: (category) => this.changeCategory(category),
    });

    this.renderCategoryOptions(this.state.museum);
    this.renderSearchCatalog(this.state.museum);
    this.syncSavedUiState();
    this.updateFavoritesCounter();
    this.bindEvents();
    if (hasSharedArtwork) {
      this.loadSharedArtwork(sharedMuseum, sharedId);
    } else {
      this.loadNextArtwork();
    }
  }

  loadSavedState() {
    try {
      const raw = localStorage.getItem(Gallery.STATE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const museum = ArtApi.MUSEUMS[parsed?.museum] ? parsed.museum : 'met';
      const validCategories = (ArtApi.CATEGORIES[museum] || []).map((c) => c.id);
      const category = validCategories.includes(parsed?.category) ? parsed.category : 'all';
      const mode = parsed?.mode === 'sequential' ? 'sequential' : 'random';
      return {
        museum,
        category,
        mode,
        query: typeof parsed?.query === 'string' ? parsed.query : '',
        queryLabel: typeof parsed?.queryLabel === 'string' ? parsed.queryLabel : '',
        artistOnly: Boolean(parsed?.artistOnly),
      };
    } catch {
      return null;
    }
  }

  saveState() {
    try {
      localStorage.setItem(
        Gallery.STATE_STORAGE_KEY,
        JSON.stringify({
          museum: this.state.museum,
          category: this.state.category,
          mode: this.state.mode,
          query: this.state.query,
          queryLabel: this.state.queryLabel,
          artistOnly: this.state.artistOnly,
        })
      );
    } catch {
      // Игнорируем ограничения приватного режима
    }
  }

  syncSavedUiState() {
    const hasQuery = Boolean(this.state.query);
    this.elements.searchInput.value = this.state.queryLabel || this.state.query;
    this.elements.searchToggle.classList.toggle('is-active', hasQuery);
    this.elements.searchReset.hidden = !hasQuery;
    this.elements.modeToggle.classList.toggle('is-sequential', this.state.mode === 'sequential');
    this.updateResetButton();
  }

  updateResetButton() {
    const isModified =
      this.state.category !== 'all' ||
      this.state.mode !== 'random' ||
      Boolean(this.state.query);
    this.elements.filtersReset.disabled = !isModified;
  }

  resetAllFilters() {
    this.state.category = 'all';
    this.state.mode = 'random';
    this.state.query = '';
    this.state.queryLabel = '';
    this.state.artistOnly = false;
    this.state.nextIndex = 0;
    this.state.currentIndex = this.state.history.length - 1;

    this.categorySelect.setValue('all');
    this.updateActiveSearchTag('', false);
    this.saveState();
    this.syncSavedUiState();
    this.loadNextArtwork();
  }

  renderCategoryOptions(museum) {
    const categories = (ArtApi.CATEGORIES[museum] || []).map((item) => ({
      id: item.id,
      label: item.label,
      meta: item.count.toLocaleString('ru-RU'),
    }));

    this.categorySelect.setOptions(categories, this.state.category);
  }

  renderSearchCatalog(museum) {
    const museumName = ArtApi.MUSEUMS[museum] || '';
    if (this.elements.searchTitle) {
      this.elements.searchTitle.textContent = museumName
        ? `Поиск · ${museumName}`
        : 'Поиск и каталог';
    }
    if (this.elements.searchInput) {
      this.elements.searchInput.placeholder = museumName
        ? `Поиск · ${museumName}`
        : 'Поиск...';
    }

    const groups = SEARCH_CATALOG[museum] || [];
    const fragment = document.createDocumentFragment();

    groups.forEach((group) => {
      const section = document.createElement('section');
      section.className = 'search-modal__group';
      section.setAttribute('aria-labelledby', `cat-${group.id}`);

      const title = document.createElement('h3');
      title.className = 'search-modal__group-title';
      title.id = `cat-${group.id}`;
      title.textContent = group.title;

      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'search-modal__tags';

      group.tags.forEach(({ query, label, onlyMentions }) => {
        if (group.hasRelated) {
          const mentionsBtn = document.createElement('button');
          mentionsBtn.className = 'search-modal__tag';
          mentionsBtn.type = 'button';
          mentionsBtn.dataset.query = query;
          mentionsBtn.textContent = `${label} / Упоминания`;

          if (onlyMentions) {
            tagsWrap.appendChild(mentionsBtn);
            return;
          }

          const mainBtn = document.createElement('button');
          mainBtn.className = 'search-modal__tag';
          mainBtn.type = 'button';
          mainBtn.dataset.query = query;
          mainBtn.dataset.artistOnly = 'true';
          mainBtn.textContent = label;

          tagsWrap.append(mainBtn, mentionsBtn);
          return;
        }

        const btn = document.createElement('button');
        btn.className = 'search-modal__tag';
        btn.type = 'button';
        btn.dataset.query = query;
        btn.textContent = label;
        tagsWrap.appendChild(btn);
      });

      section.append(title, tagsWrap);
      fragment.appendChild(section);
    });

    this.elements.searchTags.replaceChildren(fragment);
    this.updateActiveSearchTag(this.state.queryLabel ? this.state.query : '', this.state.artistOnly);
  }

  bindEvents() {
    this.elements.prevBtn.addEventListener('click', () => this.showPrevArtwork());
    this.elements.nextBtn.addEventListener('click', () => this.loadNextArtwork());
    this.elements.modeToggle.addEventListener('click', () => this.toggleMode());
    this.elements.filtersReset.addEventListener('click', () => this.resetAllFilters());
    this.elements.shareBtn.addEventListener('click', () => this.shareCurrentArtwork());
    this.elements.favoriteBtn.addEventListener('click', () => this.toggleFavoriteCurrentArtwork());
    this.elements.translateBtn.addEventListener('click', () => this.toggleTranslation());
    this.elements.infoExpandBtn.addEventListener('click', () => this.expandArtworkInfo());
    this.elements.image.addEventListener('click', () => this.openCurrentArtworkModal());

    this.elements.searchToggle.addEventListener('click', () => {
      this.openSearchModal();
    });

    this.elements.searchClose.addEventListener('click', () => {
      this.closeSearchModal();
    });

    this.elements.searchModal.addEventListener('click', (event) => {
      if (event.target === this.elements.searchModal) {
        this.closeSearchModal();
      }
    });

    this.elements.searchModal.addEventListener('close', () => {
      this.elements.searchToggle.setAttribute('aria-expanded', 'false');
    });

    this.elements.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.applySearch(this.elements.searchInput.value);
    });

    this.elements.searchTags.addEventListener('click', (event) => {
      const tagBtn = event.target.closest('[data-query]');
      if (tagBtn) {
        const customLabel = tagBtn.dataset.label || tagBtn.textContent;
        const artistOnly = tagBtn.dataset.artistOnly === 'true';
        this.applySearch(tagBtn.dataset.query, customLabel, artistOnly);
      }
    });

    this.elements.searchReset.addEventListener('click', () => this.resetSearch());

    this.elements.favoritesToggle.addEventListener('click', () => {
      this.openFavoritesModal();
    });

    this.elements.favoritesClose.addEventListener('click', () => {
      this.closeFavoritesModal();
    });

    this.elements.favoritesModal.addEventListener('click', (event) => {
      if (event.target === this.elements.favoritesModal) {
        this.closeFavoritesModal();
      }
    });

    this.elements.favoritesModal.addEventListener('close', () => {
      this.elements.favoritesToggle.setAttribute('aria-expanded', 'false');
    });

    this.elements.favoritesList.addEventListener('click', (event) => {
      const removeBtn = event.target.closest('[data-remove-id]');
      if (removeBtn) {
        this.removeFavoriteArtwork(removeBtn.dataset.removeId);
        return;
      }

      const openBtn = event.target.closest('[data-open-id]');
      if (openBtn) {
        this.openFavoriteArtwork(openBtn.dataset.openId);
      }
    });
    this.elements.aboutProjectBtn.addEventListener('click', () => {
      this.infoModal.open('project');
    });
    this.elements.aboutMuseumBtn.addEventListener('click', () => {
      const currentArtwork = this.state.history[this.state.currentIndex];
      this.infoModal.open(currentArtwork?.museum || this.state.museum);
    });
  }

  openSearchModal() {
    if (!this.elements.searchModal.open) {
      this.elements.searchModal.showModal();
      this.elements.searchToggle.setAttribute('aria-expanded', 'true');
      this.elements.searchInput.focus();
    }
  }

  closeSearchModal() {
    if (this.elements.searchModal.open) {
      this.elements.searchModal.close();
    }
  }

  updateActiveSearchTag(activeQuery = '', artistOnly = false) {
    const tags = this.elements.searchTags.querySelectorAll('[data-query]');
    tags.forEach((tag) => {
      const isSameQuery = Boolean(activeQuery) && tag.dataset.query === activeQuery;
      const isSameMode = (tag.dataset.artistOnly === 'true') === artistOnly;
      tag.classList.toggle('is-active', isSameQuery && isSameMode);
    });
  }

  async applySearch(rawQuery, customLabel = '', artistOnly = false) {
    const clean = rawQuery.trim();
    if (!clean) return;

    this.closeSearchModal();
    this.updateActiveSearchTag(customLabel ? clean : '', artistOnly);
    let apiQuery = clean;
    if (!customLabel && /[а-яё]/i.test(clean)) {
      try {
        apiQuery = await this.translator.translate(clean, 'ru|en');
      } catch {
        apiQuery = clean;
      }
    }

    this.state.category = 'all';
    this.categorySelect.setValue('all');
    this.state.query = apiQuery;
    this.state.queryLabel = customLabel || clean;
    this.state.artistOnly = artistOnly;
    this.state.nextIndex = 0;
    this.state.currentIndex = this.state.history.length - 1;
    this.elements.searchToggle.classList.add('is-active');
    this.elements.searchReset.hidden = false;
    this.saveState();
    this.updateResetButton();
    this.loadNextArtwork();
  }

  resetSearch() {
    this.closeSearchModal();
    this.updateActiveSearchTag('', false);
    this.state.query = '';
    this.state.queryLabel = '';
    this.state.artistOnly = false;
    this.state.nextIndex = 0;
    this.elements.searchInput.value = '';
    this.elements.searchToggle.classList.remove('is-active');
    this.elements.searchReset.hidden = true;
    this.state.currentIndex = this.state.history.length - 1;
    this.saveState();
    this.updateResetButton();
    this.loadNextArtwork();
  }

  toggleMode() {
    this.state.mode = this.state.mode === 'random' ? 'sequential' : 'random';
    const currentArtwork = this.state.history[this.state.currentIndex];
    if (this.state.mode === 'sequential') {
      this.state.nextIndex = currentArtwork?.position || 0;
    }
    this.saveState();
    this.updateResetButton();
    this.updateStatusBar(currentArtwork);
  }

  updateStatusBar(artwork) {
    if (!artwork) return;
    const isSequential = this.state.mode === 'sequential';
    const museumName = ArtApi.MUSEUMS[artwork.museum] || '';
    const museumCountry = this.museumCountries[artwork.museum] || '';

    if (this.elements.museum) {
      const museumFragment = document.createDocumentFragment();
      if (museumName) {
        museumFragment.appendChild(document.createTextNode('Музей · '));
        const nameEl = document.createElement('span');
        nameEl.className = 'artwork__museum-name';
        nameEl.textContent = museumName;
        museumFragment.appendChild(nameEl);
      }
      if (museumCountry) {
        if (museumName) {
          museumFragment.appendChild(document.createTextNode(' · '));
        }
        museumFragment.appendChild(document.createTextNode(museumCountry));
      }
      this.elements.museum.replaceChildren(museumFragment);
    }

    const counter = artwork.position && artwork.total
      ? `${artwork.position} / ${artwork.total}`
      : '';

    const sectionLabel = artwork.queryLabel
      ? `«${artwork.queryLabel}»`
      : artwork.categoryLabel;

    const parts = [];
    if (sectionLabel) {
      const sectionEl = document.createElement('span');
      sectionEl.className = 'artwork__status-section';
      sectionEl.textContent = sectionLabel;
      parts.push(sectionEl);
    }
    if (counter) {
      parts.push(document.createTextNode(counter));
    }

    const fragment = document.createDocumentFragment();
    parts.forEach((node, index) => {
      if (index > 0) {
        fragment.appendChild(document.createTextNode(' · '));
      }
      fragment.appendChild(node);
    });

    this.elements.status.replaceChildren(fragment);
    this.elements.modeToggle.classList.toggle('is-sequential', isSequential);
    this.elements.modeToggle.setAttribute('aria-pressed', String(isSequential));
    this.elements.modeToggle.setAttribute(
      'aria-label',
      isSequential ? 'Режим: по порядку' : 'Режим: случайно',
    );
    this.elements.modeToggle.title = isSequential
      ? 'Режим: по порядку (нажмите для случайного показа)'
      : 'Режим: случайно (нажмите для показа по порядку)';
  }

  changeMuseum(museum) {
    if (!ArtApi.MUSEUMS[museum] || this.state.museum === museum) return;

    this.state.museum = museum;
    this.state.category = 'all';
    this.state.query = '';
    this.state.queryLabel = '';
    this.state.artistOnly = false;
    this.state.nextIndex = 0;
    this.elements.searchInput.value = '';
    this.elements.searchToggle.classList.remove('is-active');
    this.elements.searchReset.hidden = true;
    this.renderCategoryOptions(museum);
    this.renderSearchCatalog(museum);
    this.state.currentIndex = this.state.history.length - 1;
    this.saveState();
    this.updateResetButton();
    this.loadNextArtwork();
  }

  changeCategory(category) {
    if (this.state.category === category && !this.state.query) return;

    this.state.category = category;
    this.state.query = '';
    this.state.queryLabel = '';
    this.state.artistOnly = false;
    this.state.nextIndex = 0;
    this.elements.searchInput.value = '';
    this.elements.searchToggle.classList.remove('is-active');
    this.elements.searchReset.hidden = true;
    this.state.currentIndex = this.state.history.length - 1;
    this.saveState();
    this.updateResetButton();
    this.loadNextArtwork();
  }

  openCurrentArtworkModal() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    const fullUrl = artwork.imageFull || artwork.imageWeb;
    this.modal.open(fullUrl, this.elements.image.alt, {
      canDownload: artwork.isPublicDomain,
      filename: `${artwork.id}.jpg`,
      colorSrc: artwork.imageWeb,
    });
  }

  formatMeta(artwork) {
    return [artwork.technique, artwork.date, artwork.dimensions, artwork.gallery]
      .filter(Boolean)
      .join(' · ');
  }

  render(artwork) {
    const isTranslated = Boolean(artwork.isTranslated && artwork.translation);
    const view = isTranslated
      ? artwork.translation
      : {
          title: artwork.title,
          artist: artwork.artist,
          meta: this.formatMeta(artwork),
          description: artwork.description,
        };

    this.elements.image.hidden = false;
    this.elements.image.src = artwork.imageWeb;
    this.elements.image.alt = view.title;
    this.elements.image.classList.remove('is-loading');

    this.updateStatusBar(artwork);

    this.elements.badge.hidden = !artwork.isHighlight;
    this.elements.title.textContent = view.title;
    this.elements.artist.textContent = view.artist;
    this.elements.meta.textContent = view.meta;
    this.elements.description.textContent = view.description;
    this.elements.description.hidden = !view.description;
    this.elements.link.href = artwork.url || '';
    this.elements.link.hidden = !artwork.url;

    this.elements.translateBtn.textContent = isTranslated
      ? 'Перевод / EN'
      : 'Перевод / RU';
    this.elements.translateBtn.disabled = false;
    this.elements.shareBtn.disabled = false;
    this.elements.favoriteBtn.disabled = false;
    this.updateFavoriteButton(artwork);
    this.elements.prevBtn.disabled = this.state.currentIndex <= 0;

    if (artwork.id !== this.renderedArtworkId) {
      this.renderedArtworkId = artwork.id;
      this.resetArtworkInfoExpand();
    }
    this.updateInfoOverflow();
  }

  resetArtworkInfoExpand() {
    if (this.expandTimer) {
      clearTimeout(this.expandTimer);
      this.expandTimer = null;
    }
    this.elements.infoContent.classList.remove('is-expanded');
    this.elements.infoContent.style.maxHeight = '';
    this.elements.infoFade.classList.remove('is-hiding');
  }

  updateInfoOverflow() {
    if (this.elements.infoContent.classList.contains('is-expanded')) {
      this.elements.infoFade.hidden = true;
      return;
    }

    requestAnimationFrame(() => {
      const content = this.elements.infoContent;
      if (content.classList.contains('is-expanded')) {
        this.elements.infoFade.hidden = true;
        return;
      }
      const isOverflowing = content.scrollHeight > content.clientHeight + 4;
      this.elements.infoFade.hidden = !isOverflowing;
    });
  }

  expandArtworkInfo() {
    const content = this.elements.infoContent;
    const fade = this.elements.infoFade;
    if (content.classList.contains('is-expanded')) return;

    const startHeight = content.clientHeight;
    const endHeight = content.scrollHeight;

    fade.classList.add('is-hiding');
    content.style.maxHeight = `${startHeight}px`;
    content.offsetHeight;
    content.style.maxHeight = `${endHeight}px`;

    if (this.expandTimer) {
      clearTimeout(this.expandTimer);
    }
    this.expandTimer = setTimeout(() => {
      this.expandTimer = null;
      content.classList.add('is-expanded');
      content.style.maxHeight = '';
      fade.hidden = true;
      fade.classList.remove('is-hiding');
    }, 320);
  }

  updateFavoriteButton(artwork) {
    const isSaved = this.favorites.has(artwork?.id);
    const label = isSaved ? 'Убрать из избранного' : 'В избранное';
    this.elements.favoriteBtn.classList.toggle('is-active', isSaved);
    this.elements.favoriteBtn.setAttribute('aria-pressed', String(isSaved));
    this.elements.favoriteBtn.setAttribute('aria-label', label);
    this.elements.favoriteBtn.title = label;
  }

  toggleFavoriteCurrentArtwork() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    this.favorites.toggle(artwork);
    this.updateFavoriteButton(artwork);
    this.updateFavoritesCounter();
  }

  updateFavoritesCounter() {
    const count = this.favorites.count();
    this.elements.favoritesCount.textContent = String(count);
    this.elements.favoritesCount.hidden = count === 0;
    this.elements.favoritesToggle.classList.toggle('has-items', count > 0);
  }

  openFavoritesModal() {
    this.renderFavoritesList();
    if (!this.elements.favoritesModal.open) {
      this.elements.favoritesModal.showModal();
      this.elements.favoritesToggle.setAttribute('aria-expanded', 'true');
    }
  }

  closeFavoritesModal() {
    if (this.elements.favoritesModal.open) {
      this.elements.favoritesModal.close();
    }
  }

  renderFavoritesList() {
    const items = this.favorites.getAll();
    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'favorites-modal__empty';
      empty.textContent = 'Пока пусто. Нажмите «В избранное» под любой картиной, чтобы сохранить её сюда.';
      this.elements.favoritesList.replaceChildren(empty);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'favorites-modal__grid';

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'favorites-item';

      const view = item.isTranslated && item.translation ? item.translation : item;

      const openBtn = document.createElement('button');
      openBtn.className = 'favorites-item__open';
      openBtn.type = 'button';
      openBtn.dataset.openId = item.id;

      const img = document.createElement('img');
      img.className = 'favorites-item__thumb';
      img.src = item.imageWeb;
      img.alt = view.title;
      img.loading = 'lazy';

      const info = document.createElement('div');
      info.className = 'favorites-item__info';

      const title = document.createElement('h3');
      title.className = 'favorites-item__title';
      title.textContent = view.title;

      const artist = document.createElement('p');
      artist.className = 'favorites-item__artist';
      artist.textContent = view.artist;

      info.append(title, artist);
      openBtn.append(img, info);

      const removeBtn = document.createElement('button');
      removeBtn.className = 'favorites-item__remove';
      removeBtn.type = 'button';
      removeBtn.dataset.removeId = item.id;
      removeBtn.setAttribute('aria-label', `Удалить «${view.title}» из избранного`);
      removeBtn.textContent = '✕';

      card.append(openBtn, removeBtn);
      grid.appendChild(card);
    });

    this.elements.favoritesList.replaceChildren(grid);
  }

  openFavoriteArtwork(id) {
    const saved = this.favorites.getAll().find((item) => item.id === id);
    if (!saved) return;

    this.loadRequestId += 1;
    this.elements.nextBtn.disabled = false;

    const existingIndex = this.state.history.findIndex((item) => item.id === id);
    if (existingIndex !== -1) {
      this.state.currentIndex = existingIndex;
      this.render(this.state.history[existingIndex]);
    } else {
      const artwork = {
        ...saved,
        categoryLabel: 'Избранное',
      };
      this.state.history.push(artwork);
      this.state.currentIndex = this.state.history.length - 1;
      this.render(artwork);
    }

    this.closeFavoritesModal();
  }

  removeFavoriteArtwork(id) {
    this.favorites.remove(id);
    this.updateFavoritesCounter();
    this.renderFavoritesList();

    const currentArtwork = this.state.history[this.state.currentIndex];
    if (currentArtwork?.id === id) {
      this.updateFavoriteButton(currentArtwork);
    }
  }

  async shareCurrentArtwork() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    const title = artwork.isTranslated && artwork.translation?.title
      ? artwork.translation.title
      : artwork.title;
    const artist = artwork.isTranslated && artwork.translation?.artist
      ? artwork.translation.artist
      : artwork.artist;
    const shareUrl = new URL(window.location.href);
    shareUrl.search = '';
    shareUrl.hash = '';
    shareUrl.searchParams.set('museum', artwork.museum);
    shareUrl.searchParams.set('id', artwork.id);
    const url = shareUrl.toString();
    const text = `${title} — ${artist}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Музей в кармане', text, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      this.elements.shareBtn.classList.add('is-copied');
      this.elements.shareBtn.setAttribute('aria-label', 'Ссылка скопирована');
      this.elements.shareBtn.title = 'Ссылка скопирована';
      clearTimeout(this.shareTimer);
      this.shareTimer = setTimeout(() => {
        this.elements.shareBtn.classList.remove('is-copied');
        this.elements.shareBtn.setAttribute('aria-label', 'Поделиться');
        this.elements.shareBtn.title = 'Поделиться';
      }, 2000);
    } catch (error) {
      console.error('Ошибка копирования:', error);
    }
  }

  async toggleTranslation() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    if (artwork.translation) {
      artwork.isTranslated = !artwork.isTranslated;
      this.favorites.update(artwork);
      this.render(artwork);
      return;
    }

    this.elements.translateBtn.disabled = true;
    this.elements.translateBtn.textContent = 'Переводим…';

    try {
      const originalMeta = this.formatMeta(artwork);

      const title = await this.translator.translate(artwork.title);
      const artist = artwork.artist && artwork.artist !== 'Автор неизвестен'
        ? await this.translator.translate(artwork.artist)
        : artwork.artist;
      const meta = originalMeta ? await this.translator.translate(originalMeta) : '';
      const description = artwork.description
        ? await this.translator.translate(artwork.description)
        : '';

      artwork.translation = { title, artist, meta, description };
      artwork.isTranslated = true;
      this.favorites.update(artwork);

      if (this.state.history[this.state.currentIndex]?.id === artwork.id) {
        this.render(artwork);
      }
    } catch (error) {
      console.error('Ошибка перевода:', error);
      if (this.state.history[this.state.currentIndex]?.id === artwork.id) {
        this.elements.translateBtn.textContent = 'Ошибка перевода';
        this.elements.translateBtn.disabled = false;
      }
    }
  }

  preloadImage(url, timeoutMs = 2500) {
    return new Promise((resolve) => {
      if (!url) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, timeoutMs);
      const img = new Image();
      img.onload = done;
      img.onerror = done;
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      }
    });
  }

  showPrevArtwork() {
    if (this.state.currentIndex > 0) {
      this.loadRequestId += 1;
      this.elements.nextBtn.disabled = false;
      this.state.currentIndex -= 1;
      this.render(this.state.history[this.state.currentIndex]);
    }
  }

  async loadSharedArtwork(museum, id) {
    const requestId = ++this.loadRequestId;
    this.elements.nextBtn.disabled = true;
    this.elements.shareBtn.disabled = true;
    this.elements.translateBtn.disabled = true;
    this.elements.favoriteBtn.disabled = true;
    this.elements.image.classList.add('is-loading');

    try {
      const artwork = await this.api.fetchArtworkById(museum, id);
      if (requestId !== this.loadRequestId) return;

      await this.preloadImage(artwork.imageWeb);
      if (requestId !== this.loadRequestId) return;

      this.state.history.push(artwork);
      this.state.currentIndex = this.state.history.length - 1;
      this.render(artwork);
    } catch {
      if (requestId !== this.loadRequestId) return;
      this.loadNextArtwork();
    } finally {
      if (requestId === this.loadRequestId) {
        this.elements.nextBtn.disabled = false;
      }
    }
  }

  async loadNextArtwork() {
    if (this.state.currentIndex < this.state.history.length - 1) {
      this.loadRequestId += 1;
      this.elements.nextBtn.disabled = false;
      this.state.currentIndex += 1;
      this.render(this.state.history[this.state.currentIndex]);
      return;
    }

    const requestId = ++this.loadRequestId;
    this.elements.nextBtn.disabled = true;
    this.elements.shareBtn.disabled = true;
    this.elements.translateBtn.disabled = true;
    this.elements.favoriteBtn.disabled = true;
    this.elements.image.classList.add('is-loading');

    try {
      const excludeIds = new Set(this.state.history.map((item) => item.id));
      const artwork = await this.api.fetchRandomArtwork({
        museum: this.state.museum,
        category: this.state.category,
        mode: this.state.mode,
        index: this.state.nextIndex,
        query: this.state.query,
        artistOnly: this.state.artistOnly,
        excludeIds,
      });

      if (requestId !== this.loadRequestId) return;

      await this.preloadImage(artwork.imageWeb);
      if (requestId !== this.loadRequestId) return;

      artwork.queryLabel = this.state.queryLabel;
      if (this.state.mode === 'sequential' && artwork.position) {
        this.state.nextIndex = artwork.position;
      }
      this.state.history.push(artwork);
      this.state.currentIndex = this.state.history.length - 1;
      this.render(artwork);
    } catch (error) {
      if (requestId !== this.loadRequestId) return;

      const museumName = ArtApi.MUSEUMS[this.state.museum] || 'музея';
      const isNetworkOrServerError = /failed to fetch|networkerror|load failed|ошибка api|ошибка поиска|5\d\d/i.test(
        error.message || ''
      );

      this.elements.image.classList.remove('is-loading');
      this.elements.image.hidden = true;
      this.elements.badge.hidden = true;
      this.elements.title.textContent = isNetworkOrServerError
        ? 'Музей временно недоступен'
        : 'Не удалось загрузить картину';
      this.elements.artist.textContent = '';
      this.elements.meta.textContent = '';
      this.elements.description.textContent = isNetworkOrServerError
        ? `Сервер музея ${museumName} сейчас не отвечает. Подождите немного и попробуйте позже — или выберите другой музей.`
        : error.message;
      this.elements.description.hidden = false;
      this.elements.link.hidden = true;
      this.elements.prevBtn.disabled = this.state.currentIndex <= 0;
    } finally {
      if (requestId === this.loadRequestId) {
        this.elements.nextBtn.disabled = false;
      }
    }
  }
}
