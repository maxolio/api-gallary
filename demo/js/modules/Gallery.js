import ArtApi from './ArtApi.js';
import ArtworkModal from './ArtworkModal.js';
import CustomSelect from './CustomSelect.js';
import InfoModal from './InfoModal.js';
import ThemeSwitcher from './ThemeSwitcher.js';
import TranslatorApi from './TranslatorApi.js';

export default class Gallery {
  selectors = {
    museumSelect: '[data-js="museum-select"]',
    categorySelect: '[data-js="category-select"]',
    searchToggle: '[data-js="search-toggle"]',
    searchPopover: '[data-js="search-popover"]',
    searchForm: '[data-js="search-form"]',
    searchInput: '[data-js="search-input"]',
    searchTags: '[data-js="search-tags"]',
    searchReset: '[data-js="search-reset"]',
    translateBtn: '[data-js="translate-btn"]',
    image: '[data-js="artwork-image"]',
    status: '[data-js="artwork-status"]',
    title: '[data-js="artwork-title"]',
    artist: '[data-js="artwork-artist"]',
    meta: '[data-js="artwork-meta"]',
    description: '[data-js="artwork-description"]',
    prevBtn: '[data-js="prev-btn"]',
    nextBtn: '[data-js="next-btn"]',
    aboutProjectBtn: '[data-js="about-project-btn"]',
    aboutMuseumBtn: '[data-js="about-museum-btn"]',
    themeToggle: '[data-js="theme-toggle"]',
  };

  constructor() {
    this.api = new ArtApi();
    this.translator = new TranslatorApi();
    this.modal = new ArtworkModal();
    this.infoModal = new InfoModal();
    this.state = {
      museum: 'met',
      category: 'all',
      mode: 'random',
      nextIndex: 0,
      query: '',
      queryLabel: '',
      history: [],
      currentIndex: -1,
    };

    this.elements = {
      museumSelect: document.querySelector(this.selectors.museumSelect),
      categorySelect: document.querySelector(this.selectors.categorySelect),
      searchToggle: document.querySelector(this.selectors.searchToggle),
      searchPopover: document.querySelector(this.selectors.searchPopover),
      searchForm: document.querySelector(this.selectors.searchForm),
      searchInput: document.querySelector(this.selectors.searchInput),
      searchTags: document.querySelector(this.selectors.searchTags),
      searchReset: document.querySelector(this.selectors.searchReset),
      translateBtn: document.querySelector(this.selectors.translateBtn),
      image: document.querySelector(this.selectors.image),
      status: document.querySelector(this.selectors.status),
      title: document.querySelector(this.selectors.title),
      artist: document.querySelector(this.selectors.artist),
      meta: document.querySelector(this.selectors.meta),
      description: document.querySelector(this.selectors.description),
      prevBtn: document.querySelector(this.selectors.prevBtn),
      nextBtn: document.querySelector(this.selectors.nextBtn),
      aboutProjectBtn: document.querySelector(this.selectors.aboutProjectBtn),
      aboutMuseumBtn: document.querySelector(this.selectors.aboutMuseumBtn),
      themeToggle: document.querySelector(this.selectors.themeToggle),
    };

    this.themeSwitcher = new ThemeSwitcher(this.elements.themeToggle);

    this.museumSelect = new CustomSelect(this.elements.museumSelect, {
      options: Object.entries(ArtApi.MUSEUMS).map(([id, label]) => ({ id, label })),
      value: this.state.museum,
      label: 'Музей',
      onChange: (museum) => this.changeMuseum(museum),
    });

    this.categorySelect = new CustomSelect(this.elements.categorySelect, {
      label: 'Раздел',
      onChange: (category) => this.changeCategory(category),
    });

    this.renderCategoryOptions(this.state.museum);
    this.bindEvents();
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

  bindEvents() {
    this.elements.prevBtn.addEventListener('click', () => this.showPrevArtwork());
    this.elements.nextBtn.addEventListener('click', () => this.loadNextArtwork());
    this.elements.status.addEventListener('click', () => this.toggleMode());
    this.elements.translateBtn.addEventListener('click', () => this.toggleTranslation());
    this.elements.image.addEventListener('click', () => this.openCurrentArtworkModal());

    this.elements.searchToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      this.toggleSearchPopover();
    });

    this.elements.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.applySearch(this.elements.searchInput.value);
    });

    this.elements.searchTags.addEventListener('click', (event) => {
      const tagBtn = event.target.closest('[data-query]');
      if (tagBtn) {
        this.applySearch(tagBtn.dataset.query, tagBtn.textContent);
      }
    });

    this.elements.searchReset.addEventListener('click', () => this.resetSearch());

    document.addEventListener('click', (event) => {
      if (
        !this.elements.searchPopover.hidden &&
        !this.elements.searchPopover.contains(event.target) &&
        !this.elements.searchToggle.contains(event.target)
      ) {
        this.closeSearchPopover();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.closeSearchPopover();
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

  toggleSearchPopover() {
    if (this.elements.searchPopover.hidden) {
      this.elements.searchPopover.hidden = false;
      this.elements.searchToggle.setAttribute('aria-expanded', 'true');
      this.elements.searchInput.focus();
    } else {
      this.closeSearchPopover();
    }
  }

  closeSearchPopover() {
    this.elements.searchPopover.hidden = true;
    this.elements.searchToggle.setAttribute('aria-expanded', 'false');
  }

  async applySearch(rawQuery, customLabel = '') {
    const clean = rawQuery.trim();
    if (!clean) return;

    this.closeSearchPopover();
    let apiQuery = clean;
    if (!customLabel && /[а-яё]/i.test(clean)) {
      try {
        apiQuery = await this.translator.translate(clean, 'ru|en');
      } catch {
        apiQuery = clean;
      }
    }

    this.state.query = apiQuery;
    this.state.queryLabel = customLabel || clean;
    this.state.nextIndex = 0;
    this.state.currentIndex = this.state.history.length - 1;
    this.elements.searchToggle.classList.add('is-active');
    this.elements.searchReset.hidden = false;
    this.loadNextArtwork();
  }

  resetSearch() {
    this.closeSearchPopover();
    this.state.query = '';
    this.state.queryLabel = '';
    this.state.nextIndex = 0;
    this.elements.searchInput.value = '';
    this.elements.searchToggle.classList.remove('is-active');
    this.elements.searchReset.hidden = true;
    this.state.currentIndex = this.state.history.length - 1;
    this.loadNextArtwork();
  }

  toggleMode() {
    this.state.mode = this.state.mode === 'random' ? 'sequential' : 'random';
    const currentArtwork = this.state.history[this.state.currentIndex];
    if (this.state.mode === 'sequential') {
      this.state.nextIndex = currentArtwork?.position || 0;
    }
    this.updateStatusBar(currentArtwork);
  }

  updateStatusBar(artwork) {
    if (!artwork) return;
    const isSequential = this.state.mode === 'sequential';
    const museumName = ArtApi.MUSEUMS[artwork.museum] || '';
    const counter = artwork.position && artwork.total
      ? `${artwork.position.toLocaleString('ru-RU')} / ${artwork.total.toLocaleString('ru-RU')}`
      : '';

    const sectionLabel = artwork.queryLabel
      ? `«${artwork.queryLabel}»`
      : artwork.categoryLabel;

    this.elements.status.textContent = [museumName, sectionLabel, counter]
      .filter(Boolean)
      .join(' · ');
    this.elements.status.classList.toggle('is-sequential', isSequential);
    this.elements.status.title = isSequential
      ? 'Режим: по порядку (нажмите для случайного показа)'
      : 'Режим: случайно (нажмите для показа по порядку)';
  }

  changeMuseum(museum) {
    if (!ArtApi.MUSEUMS[museum] || this.state.museum === museum) return;

    this.state.museum = museum;
    this.state.category = 'all';
    this.state.nextIndex = 0;
    this.renderCategoryOptions(museum);
    this.state.currentIndex = this.state.history.length - 1;
    this.loadNextArtwork();
  }

  changeCategory(category) {
    if (this.state.category === category) return;

    this.state.category = category;
    this.state.nextIndex = 0;
    this.state.currentIndex = this.state.history.length - 1;
    this.loadNextArtwork();
  }

  openCurrentArtworkModal() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    const fullUrl = artwork.imageFull || artwork.imageWeb;
    this.modal.open(fullUrl, this.elements.image.alt);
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
          meta: this.formatMeta(artwork),
          description: artwork.description,
        };

    this.elements.image.src = artwork.imageWeb;
    this.elements.image.alt = view.title;

    this.updateStatusBar(artwork);

    this.elements.title.textContent = view.title;
    this.elements.artist.textContent = artwork.artist;
    this.elements.meta.textContent = view.meta;
    this.elements.description.textContent = view.description;
    this.elements.description.hidden = !view.description;

    this.elements.translateBtn.textContent = isTranslated
      ? 'Оригинал / EN'
      : 'Перевести / RU';
    this.elements.translateBtn.disabled = false;
    this.elements.prevBtn.disabled = this.state.currentIndex <= 0;
  }

  async toggleTranslation() {
    const artwork = this.state.history[this.state.currentIndex];
    if (!artwork) return;

    if (artwork.translation) {
      artwork.isTranslated = !artwork.isTranslated;
      this.render(artwork);
      return;
    }

    this.elements.translateBtn.disabled = true;
    this.elements.translateBtn.textContent = 'Переводим…';

    try {
      const originalMeta = this.formatMeta(artwork);

      const title = await this.translator.translate(artwork.title);
      const meta = originalMeta ? await this.translator.translate(originalMeta) : '';
      const description = artwork.description
        ? await this.translator.translate(artwork.description)
        : '';

      artwork.translation = { title, meta, description };
      artwork.isTranslated = true;
      this.render(artwork);
    } catch (error) {
      console.error('Ошибка перевода:', error);
      this.elements.translateBtn.textContent = 'Ошибка перевода';
      this.elements.translateBtn.disabled = false;
    }
  }

  showPrevArtwork() {
    if (this.state.currentIndex > 0) {
      this.state.currentIndex -= 1;
      this.render(this.state.history[this.state.currentIndex]);
    }
  }

  async loadNextArtwork() {
    if (this.state.currentIndex < this.state.history.length - 1) {
      this.state.currentIndex += 1;
      this.render(this.state.history[this.state.currentIndex]);
      return;
    }

    this.elements.nextBtn.disabled = true;
    this.elements.translateBtn.disabled = true;
    this.elements.title.textContent = 'Загружаем шедевр…';

    try {
      const excludeIds = new Set(this.state.history.map((item) => item.id));
      const artwork = await this.api.fetchRandomArtwork({
        museum: this.state.museum,
        category: this.state.category,
        mode: this.state.mode,
        index: this.state.nextIndex,
        query: this.state.query,
        excludeIds,
      });
      artwork.queryLabel = this.state.queryLabel;
      if (this.state.mode === 'sequential' && artwork.position) {
        this.state.nextIndex = artwork.position;
      }
      this.state.history.push(artwork);
      this.state.currentIndex = this.state.history.length - 1;
      this.render(artwork);
    } catch (error) {
      this.elements.title.textContent = 'Не удалось загрузить картину';
      this.elements.description.textContent = `Ошибка: ${error.message}`;
    } finally {
      this.elements.nextBtn.disabled = false;
    }
  }
}
