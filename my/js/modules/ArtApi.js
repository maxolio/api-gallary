export default class ArtApi {
  static API_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';

  /**
   * Загружает одну случайную картину с гарантией наличия изображения.
   */
  async fetchRandomArtwork() {
    const randomSkip = Math.floor(Math.random() * 2000);
    const url = `${ArtApi.API_BASE}?has_image=1&type=Painting&skip=${randomSkip}&limit=10`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`);
    }

    const json = await response.json();
    const validArtworks = (json.data || []).filter((item) => item.images?.web?.url);

    if (validArtworks.length === 0) {
      return this.fetchRandomArtwork();
    }

    const randomIndex = Math.floor(Math.random() * validArtworks.length);
    return validArtworks[randomIndex];
  }
}
