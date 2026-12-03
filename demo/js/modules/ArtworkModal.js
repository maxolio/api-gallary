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
    closeBtn: '[data-js="modal-close"]',
  };

  constructor() {
    this.elements = {
      dialog: document.querySelector(this.selectors.dialog),
      stage: document.querySelector(this.selectors.stage),
      image: document.querySelector(this.selectors.image),
      zoomInBtn: document.querySelector(this.selectors.zoomInBtn),
      zoomOutBtn: document.querySelector(this.selectors.zoomOutBtn),
      closeBtn: document.querySelector(this.selectors.closeBtn),
    };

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
    const { dialog, stage, zoomInBtn, zoomOutBtn, closeBtn } = this.elements;

    closeBtn.addEventListener('click', () => this.close());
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
      this.close();
    });
  }

  open(src, alt = 'Произведение искусства') {
    if (!src) return;
    this.resetState();
    this.elements.image.src = src;
    this.elements.image.alt = alt;
    this.elements.dialog.showModal();
  }

  close() {
    if (this.elements.dialog.open) {
      this.elements.dialog.close();
    }
  }

  resetState() {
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
