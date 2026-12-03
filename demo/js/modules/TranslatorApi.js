const CACHE_KEY = 'quiet-museum-translations';
const MAX_CACHE_ENTRIES = 200;

export default class TranslatorApi {
  static GOOGLE_BASE = 'https://translate.googleapis.com/translate_a/single';
  static MYMEMORY_BASE = 'https://api.mymemory.translated.net/get';
  static GOOGLE_CHUNK_LENGTH = 1400;
  static MYMEMORY_CHUNK_LENGTH = 450;

  constructor() {
    this.cache = this.loadCache();
  }

  loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return new Map();
      const entries = JSON.parse(raw);
      return Array.isArray(entries) ? new Map(entries) : new Map();
    } catch {
      return new Map();
    }
  }

  saveCache() {
    try {
      const entries = Array.from(this.cache.entries()).slice(-MAX_CACHE_ENTRIES);
      localStorage.setItem(CACHE_KEY, JSON.stringify(entries));
    } catch {
      // Игнорируем переполнение localStorage
    }
  }

  /**
   * Делит длинный текст на части до maxLength символов,
   * стараясь не разрывать предложения и слова.
   */
  splitText(text, maxLength = TranslatorApi.GOOGLE_CHUNK_LENGTH) {
    const cleanText = text.trim();
    if (cleanText.length <= maxLength) {
      return [cleanText];
    }

    const sentences = cleanText.match(/[^.!?]+[.!?]*\s*/g) || [cleanText];
    const chunks = [];
    let current = '';

    for (const sentence of sentences) {
      if ((current + sentence).length <= maxLength) {
        current += sentence;
        continue;
      }

      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }

      if (sentence.length <= maxLength) {
        current = sentence;
      } else {
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if ((current + ' ' + word).trim().length <= maxLength) {
            current = `${current} ${word}`.trim();
          } else {
            if (current) chunks.push(current);
            current = word;
          }
        }
      }
    }

    if (current.trim()) {
      chunks.push(current.trim());
    }

    return chunks;
  }

  /**
   * Основной переводчик: Google Translate (client=gtx).
   */
  async translateWithGoogle(text, langPair = 'en|ru') {
    const [rawSl, tl] = langPair.split('|');
    const sl = tl === 'ru' && rawSl === 'en' ? 'auto' : rawSl;
    const chunks = this.splitText(text, TranslatorApi.GOOGLE_CHUNK_LENGTH);
    const translatedChunks = [];

    for (const chunk of chunks) {
      const params = new URLSearchParams({
        client: 'gtx',
        sl,
        tl,
        dt: 't',
        q: chunk,
      });
      const response = await fetch(`${TranslatorApi.GOOGLE_BASE}?${params}`);
      if (!response.ok) {
        throw new Error(`Ошибка Google Translate: ${response.status}`);
      }

      const data = await response.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((part) => part?.[0] || '').join('')
        : '';

      if (!translated) {
        throw new Error('Пустой ответ Google Translate');
      }

      translatedChunks.push(translated);
    }

    return translatedChunks.join(' ');
  }

  /**
   * Резервный переводчик: MyMemory API.
   */
  async translateWithMyMemory(text, langPair = 'en|ru') {
    const chunks = this.splitText(text, TranslatorApi.MYMEMORY_CHUNK_LENGTH);
    const translatedChunks = [];

    for (const chunk of chunks) {
      const params = new URLSearchParams({ q: chunk, langpair: langPair });
      const response = await fetch(`${TranslatorApi.MYMEMORY_BASE}?${params}`);

      if (!response.ok) {
        throw new Error(`Ошибка сервера перевода: ${response.status}`);
      }

      const data = await response.json();
      if (data.responseStatus !== 200) {
        throw new Error(data.responseDetails || 'Превышен лимит или ошибка перевода');
      }

      translatedChunks.push(data.responseData?.translatedText || chunk);
    }

    return translatedChunks.join(' ');
  }

  /**
   * Переводит текст целиком: сначала проверяет кэш, затем пробует Google,
   * а при сбое автоматически откатывается на MyMemory.
   */
  async translate(text, langPair = 'en|ru') {
    const cleanText = text?.trim();
    if (!cleanText) return '';

    const cacheKey = `${langPair}:${cleanText}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    let result;
    try {
      result = await this.translateWithGoogle(cleanText, langPair);
    } catch {
      result = await this.translateWithMyMemory(cleanText, langPair);
    }

    if (result) {
      this.cache.set(cacheKey, result);
      this.saveCache();
    }

    return result;
  }
}
