const THEMES = [
  {
    id: 'light',
    label: 'Тема: Дневной зал',
    themeColor: '#f2f0eb',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M6.34 17.66l-1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/></svg>`,
  },
  {
    id: 'sepia',
    label: 'Тема: Пергамент',
    themeColor: '#eee5d4',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1.5 2 2.5 3.5 2.5 5a2.5 2.5 0 1 1-5 0c0-1.5 1-3 2.5-5z"/><path d="M9 13h6v7a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-7z"/><path d="M7 21h10"/></svg>`,
  },
  {
    id: 'stone',
    label: 'Тема: Музейный камень',
    themeColor: '#d6d3cb',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>`,
  },
  {
    id: 'sage',
    label: 'Тема: Шалфейный зал',
    themeColor: '#38443e',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  },
  {
    id: 'slate',
    label: 'Тема: Сумеречный зал',
    themeColor: '#3b3d42',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 10V6"/><path d="M4.93 13.07l1.41 1.41"/><path d="M19.07 13.07l-1.41 1.41"/><path d="M3 18h18"/><path d="M8 18a4 4 0 0 1 8 0"/></svg>`,
  },
  {
    id: 'espresso',
    label: 'Тема: Кабинет',
    themeColor: '#1f1b18',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10h12l-2-6H8l-2 6z"/><path d="M12 10v10"/><path d="M8 20h8"/></svg>`,
  },
  {
    id: 'dark',
    label: 'Тема: Ночной зал',
    themeColor: '#1c2128',
    icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/><path d="M19 3v4"/><path d="M21 5h-4"/></svg>`,
  },
];

const STORAGE_KEY = 'quiet-museum-theme';

export default class ThemeSwitcher {
  constructor(button) {
    this.button = button;
    const savedTheme = localStorage.getItem(STORAGE_KEY) || 'light';
    this.currentIndex = Math.max(
      0,
      THEMES.findIndex((item) => item.id === savedTheme)
    );

    this.applyTheme();
    this.button.addEventListener('click', () => this.nextTheme());
  }

  nextTheme() {
    this.currentIndex = (this.currentIndex + 1) % THEMES.length;
    this.applyTheme();
  }

  applyTheme() {
    const theme = THEMES[this.currentIndex];
    if (theme.id === 'light') {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme.id;
    }

    localStorage.setItem(STORAGE_KEY, theme.id);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme.themeColor);
    }
    this.button.innerHTML = theme.icon;
    this.button.setAttribute('aria-label', theme.label);
    this.button.title = theme.label;
  }
}
