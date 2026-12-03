import ArtApi from './ArtApi.js';

export default class Gallery {
  selectors = {
    headerMeta: '[data-js="header-meta"]',
    image: '[data-js="artwork-image"]',
    title: '[data-js="artwork-title"]',
    artist: '[data-js="artwork-artist"]',
    meta: '[data-js="artwork-meta"]',
    description: '[data-js="artwork-description"]',
    prevBtn: '[data-js="prev-btn"]',
    nextBtn: '[data-js="next-btn"]',
  };

  constructor() {
    this.api = new ArtApi();
    this.state = {
      history: [],
      currentIndex: -1,
    };

    this.elements = {
      headerMeta: document.querySelector(this.selectors.headerMeta),
      image: document.querySelector(this.selectors.image),
      title: document.querySelector(this.selectors.title),
      artist: document.querySelector(this.selectors.artist),
      meta: document.querySelector(this.selectors.meta),
      description: document.querySelector(this.selectors.description),
      prevBtn: document.querySelector(this.selectors.prevBtn),
      nextBtn: document.querySelector(this.selectors.nextBtn),
    };

    this.bindEvents();
    this.loadNextArtwork();
  }

  bindEvents() {
    this.elements.prevBtn.addEventListener('click', () => this.showPrevArtwork());
    this.elements.nextBtn.addEventListener('click', () => this.loadNextArtwork());
  }

  /**
   * Убирает HTML-теги из описания, которое иногда приходит из API.
   */
  stripHtml(html) {
    if (!html) return 'Описание отсутствует.';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent.trim() || 'Описание отсутствует.';
  }

  render(artwork) {
    this.elements.headerMeta.textContent =
      artwork.creation_date || 'Cleveland Museum of Art';
    this.elements.image.src = artwork.images?.web?.url || '';
    this.elements.image.alt = artwork.title || 'Картина из коллекции';

    this.elements.title.textContent = artwork.title || 'Без названия';
    this.elements.artist.textContent =
      artwork.creators?.[0]?.description || 'Автор неизвестен';
    this.elements.meta.textContent = artwork.technique || '';
    this.elements.description.textContent = this.stripHtml(
      artwork.description || artwork.wall_description
    );

    this.elements.prevBtn.disabled = this.state.currentIndex <= 0;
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
    this.elements.headerMeta.textContent = 'Загружаем шедевр…';

    try {
      const artwork = await this.api.fetchRandomArtwork();
      this.state.history.push(artwork);
      this.state.currentIndex = this.state.history.length - 1;
      this.render(artwork);
    } catch (error) {
      this.elements.headerMeta.textContent = 'Не удалось загрузить картину';
      this.elements.description.textContent = `Ошибка: ${error.message}`;
    } finally {
      this.elements.nextBtn.disabled = false;
    }
  }
}
