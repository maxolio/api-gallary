import Gallery from './modules/Gallery.js';

document.addEventListener('DOMContentLoaded', () => {
  new Gallery();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
