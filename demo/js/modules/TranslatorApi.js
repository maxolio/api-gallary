export default class TranslatorApi {
  static API_BASE = 'https://api.mymemory.translated.net/get';
  static MAX_CHUNK_LENGTH = 450;

  /**
   * Делит длинный текст на части до MAX_CHUNK_LENGTH символов,
   * стараясь не разрывать предложения и слова.
   */
  splitText(text) {
    const cleanText = text.trim();
    if (cleanText.length <= TranslatorApi.MAX_CHUNK_LENGTH) {
      return [cleanText];
    }

    const sentences = cleanText.match(/[^.!?]+[.!?]*\s*/g) || [cleanText];
    const chunks = [];
    let current = '';

    for (const sentence of sentences) {
      if ((current + sentence).length <= TranslatorApi.MAX_CHUNK_LENGTH) {
        current += sentence;
        continue;
      }

      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }

      if (sentence.length <= TranslatorApi.MAX_CHUNK_LENGTH) {
        current = sentence;
      } else {
        // Если одно предложение длиннее лимита, режем по словам
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if ((current + ' ' + word).trim().length <= TranslatorApi.MAX_CHUNK_LENGTH) {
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
   * Переводит один фрагмент текста через MyMemory API.
   */
  async translateChunk(chunk, langPair = 'en|ru') {
    const params = new URLSearchParams({ q: chunk, langpair: langPair });
    const response = await fetch(`${TranslatorApi.API_BASE}?${params}`);

    if (!response.ok) {
      throw new Error(`Ошибка сервера перевода: ${response.status}`);
    }

    const data = await response.json();
    if (data.responseStatus !== 200) {
      throw new Error(data.responseDetails || 'Превышен лимит или ошибка перевода');
    }

    return data.responseData?.translatedText || chunk;
  }

  /**
   * Переводит текст целиком (с автоматической разбивкой на части).
   */
  async translate(text, langPair = 'en|ru') {
    if (!text || !text.trim()) return '';

    const chunks = this.splitText(text);
    const translatedChunks = [];

    for (const chunk of chunks) {
      const translated = await this.translateChunk(chunk, langPair);
      translatedChunks.push(translated);
    }

    return translatedChunks.join(' ');
  }
}
