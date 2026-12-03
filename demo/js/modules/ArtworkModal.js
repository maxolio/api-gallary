export default class ArtworkModal {
  static MIN_SCALE = 1;
  static MAX_SCALE = 4;
  static ZOOM_STEP = 0.5;

  selectors = {
    dialog: '[data-js="modal"]',
    stage: '[data-js="modal-stage"]',
    image: '[data-js="modal-image"]',
    zoomInBtn: '[data-js="zoom-in"]',
    zoomOutBtn: '[data-js="zoom-out"]',
    downloadBtn: '[data-js="modal-download"]',
    downloadLabel: '[data-js="modal-download-label"]',
    closeBtn: '[data-js="modal-close"]',
  };

  constructor() {
    this.elements = {
      dialog: document.querySelector(this.selectors.dialog),
      stage: document.querySelector(this.selectors.stage),
      image: document.querySelector(this.selectors.image),
      zoomInBtn: document.querySelector(this.selectors.zoomInBtn),
      zoomOutBtn: document.querySelector(this.selectors.zoomOutBtn),
      downloadBtn: document.querySelector(this.selectors.downloadBtn),
      downloadLabel: document.querySelector(this.selectors.downloadLabel),
      closeBtn: document.querySelector(this.selectors.closeBtn),
    };

    this.currentSrc = '';
    this.currentFilename = 'artwork.jpg';
    this.colorRequestId = 0;

    this.state = {
      scale: 1,
      translateX: 0,
      translateY: 0,
    };

    this.pointers = new Map();
    this.pinchStartDistance = null;
    this.pinchStartScale = 1;
    this.downPoint = null;
    this.hasMoved = false;

    this.bindEvents();
  }

  bindEvents() {
    const { dialog, stage, zoomInBtn, zoomOutBtn, downloadBtn, closeBtn } = this.elements;

    closeBtn.addEventListener('click', () => this.close());
    downloadBtn.addEventListener('click', () => this.downloadCurrentImage());
    zoomInBtn.addEventListener('click', () => this.zoomBy(ArtworkModal.ZOOM_STEP));
    zoomOutBtn.addEventListener('click', () => this.zoomBy(-ArtworkModal.ZOOM_STEP));

    dialog.addEventListener('close', () => this.resetState());

    stage.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.25 : -0.25;
        this.zoomBy(delta);
      },
      { passive: false }
    );

    stage.addEventListener('pointerdown', (e) => this.handlePointerDown(e));
    stage.addEventListener('pointermove', (e) => this.handlePointerMove(e));
    stage.addEventListener('pointerup', (e) => this.handlePointerUp(e));
    stage.addEventListener('pointercancel', (e) => this.handlePointerUp(e));

    stage.addEventListener('click', () => {
      if (this.hasMoved) {
        this.hasMoved = false;
        return;
      }
      if (this.state.scale > ArtworkModal.MIN_SCALE) {
        return;
      }
      this.close();
    });
  }

  open(
    src,
    alt = 'Произведение искусства',
    { canDownload = false, filename = 'artwork.jpg', colorSrc = '' } = {}
  ) {
    if (!src) return;
    this.resetState();
    this.currentSrc = src;
    this.currentFilename = filename;
    this.elements.downloadBtn.hidden = !canDownload;
    this.elements.downloadBtn.disabled = false;
    this.elements.downloadLabel.textContent = 'Скачать';
    this.elements.image.src = src;
    this.elements.image.alt = alt;
    this.elements.dialog.showModal();
    this.applyBackdropColor(colorSrc || src);
  }

  async applyBackdropColor(url) {
    const requestId = ++this.colorRequestId;
    const color = await this.extractDominantColor(url);
    if (requestId !== this.colorRequestId || !this.elements.dialog.open) return;

    if (color) {
      this.elements.dialog.style.setProperty('--modal-backdrop', color);
    }
  }

  extractDominantColor(url) {
    return new Promise((resolve) => {
      if (!url) {
        resolve(null);
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const size = 24;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            resolve(null);
            return;
          }

          ctx.drawImage(img, 0, 0, size, size);
          const { data } = ctx.getImageData(0, 0, size, size);

          let rSum = 0;
          let gSum = 0;
          let bSum = 0;
          let weightSum = 0;

          for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a < 128) continue;

            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const saturation = max === 0 ? 0 : (max - min) / max;

            // Отдаём небольшой приоритет более насыщенным цветам картины
            const weight = 0.35 + saturation * 1.65;
            rSum += r * weight;
            gSum += g * weight;
            bSum += b * weight;
            weightSum += weight;
          }

          if (weightSum === 0) {
            resolve(null);
            return;
          }

          // Делаем оттенок глубоким и приглушённым для комфортного просмотра
          const darkFactor = 0.28;
          const r = Math.round((rSum / weightSum) * darkFactor);
          const g = Math.round((gSum / weightSum) * darkFactor);
          const b = Math.round((bSum / weightSum) * darkFactor);

          resolve(`rgba(${r}, ${g}, ${b}, 0.92)`);
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async downloadCurrentImage() {
    if (!this.currentSrc) return;

    this.elements.downloadBtn.disabled = true;
    this.elements.downloadLabel.textContent = 'Скачиваем…';

    try {
      const response = await fetch(this.currentSrc);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = this.currentFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(this.currentSrc, '_blank', 'noopener,noreferrer');
    } finally {
      this.elements.downloadBtn.disabled = false;
      this.elements.downloadLabel.textContent = 'Скачать';
    }
  }

  close() {
    if (this.elements.dialog.open) {
      this.elements.dialog.close();
    }
  }

  resetState() {
    this.colorRequestId += 1;
    this.elements.dialog.style.removeProperty('--modal-backdrop');
    this.state.scale = 1;
    this.state.translateX = 0;
    this.state.translateY = 0;
    this.pointers.clear();
    this.pinchStartDistance = null;
    this.downPoint = null;
    this.hasMoved = false;
    this.applyTransform();
  }

  zoomBy(delta) {
    this.setScale(this.state.scale + delta);
  }

  setScale(nextScale) {
    const clamped = Math.min(
      ArtworkModal.MAX_SCALE,
      Math.max(ArtworkModal.MIN_SCALE, nextScale)
    );
    this.state.scale = clamped;

    if (clamped === ArtworkModal.MIN_SCALE) {
      this.state.translateX = 0;
      this.state.translateY = 0;
    }

    this.applyTransform();
  }

  applyTransform() {
    const { translateX, translateY, scale } = this.state;
    this.elements.image.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    this.elements.zoomOutBtn.disabled = scale <= ArtworkModal.MIN_SCALE;
    this.elements.zoomInBtn.disabled = scale >= ArtworkModal.MAX_SCALE;
  }

  getPinchDistance() {
    const [p1, p2] = Array.from(this.pointers.values());
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }

  handlePointerDown(e) {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.pointers.size === 1) {
      this.hasMoved = false;
      this.downPoint = { x: e.clientX, y: e.clientY };
    } else if (this.pointers.size === 2) {
      this.pinchStartDistance = this.getPinchDistance();
      this.pinchStartScale = this.state.scale;
      this.hasMoved = true;
    }
  }

  handlePointerMove(e) {
    if (!this.pointers.has(e.pointerId)) return;

    const prev = this.pointers.get(e.pointerId);
    const current = { x: e.clientX, y: e.clientY };
    this.pointers.set(e.pointerId, current);

    if (this.pointers.size === 2 && this.pinchStartDistance) {
      const distance = this.getPinchDistance();
      this.setScale(this.pinchStartScale * (distance / this.pinchStartDistance));
      return;
    }

    if (this.pointers.size === 1 && this.state.scale > ArtworkModal.MIN_SCALE) {
      this.state.translateX += current.x - prev.x;
      this.state.translateY += current.y - prev.y;
      this.applyTransform();

      if (
        this.downPoint &&
        Math.hypot(current.x - this.downPoint.x, current.y - this.downPoint.y) > 6
      ) {
        this.hasMoved = true;
      }
    }
  }

  handlePointerUp(e) {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) {
      this.pinchStartDistance = null;
    }
  }
}
