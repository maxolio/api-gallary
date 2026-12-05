# Архитектура и реестр решений — «Музей в кармане» (`demo/`)

> Живой документ: обновляется при каждом значимом изменении логики или исправлении бага.

## 1. Карта модулей (`demo/js/`)
- `main.js` — точка входа, запускает `Gallery` и регистрирует Service Worker (`sw.js`).
- `modules/Gallery.js` — главный контроллер UI: состояние (`museum`, `category`, `mode`, `query`, `history`), рендер карточки, навигация, поиск, избранное, перевод, «Поделиться», раскрытие описания.
- `modules/ArtApi.js` — тонкий роутер (~50 строк), проксирует вызовы в модули музеев.
- `modules/museums/` — независимые адаптеры музеев (каждый содержит `categories`, `searchCatalog`, `normalize`, `fetchRandom`, `fetchById`):
  - `utils.js` — общие хелперы (`stripHtml`, `getCategoryConfig`).
  - `met.js` — The Met (`v1.1/search`, строго `openAccess=true`).
  - `cleveland.js` — Cleveland Museum of Art (`cc0=1`).
  - `smk.js` — Statens Museum for Kunst, Дания (`[public_domain:true]`).
  - `rijks.js` — Rijksmuseum, Амстердам (`data.rijksmuseum.nl` Search API + `edm-framed` JSON-LD + IIIF `iiif.micr.io`, строго Public Domain / `CC0`).
  - `japan.js` — Japan Search, Япония (`jpsearch.go.jp/api/item/search/jps-cross`, источники `apmoa_mapps` и IIIF `ukansai`, строго Public Domain Mark 1.0 / `CC0`).
  - `nga.js` — National Gallery of Art, Вашингтон (локальный индекс `demo/data/nga-paintings.json` из официального CC0-датасета `NationalGalleryOfArt/opendata` + IIIF `api.nga.gov/iiif`, 2 934 картины, строго `openaccess = 1`).
  - `mia.js` — Minneapolis Institute of Art, Миннеаполис (`search.artsmia.org` Elasticsearch API + `1.api.artsmia.org`, 2 591 картина, строго `rights_type:"Public Domain"` / `CC0`).
- `modules/SearchCatalog.js` — собирает `SEARCH_CATALOG` напрямую из модулей музеев.
- `modules/TranslatorApi.js` — переводчик (Google Translate `client=gtx`, фолбэк на MyMemory) + кэш в `localStorage`.
- `modules/ArtworkModal.js` — нативная `<dialog>`-модалка с зумом (`+`/`−`, колесо, pinch-to-zoom), перетаскиванием, скачиванием (`CC0`) и адаптивным фоном (`--modal-backdrop` через offscreen `<canvas>`).
- `modules/InfoModal.js` — окна «О проекте» и «Музеи галереи» (единое окно для всех музеев) + установка PWA.
- `modules/CustomSelect.js` — кастомный селект (открывается вверх по центру, фиксированная ширина триггера).
- `modules/FavoritesStore.js` — хранилище избранного в `localStorage`.
- `modules/ThemeSwitcher.js` — переключение 7 тем (`light`, `sepia`, `stone`, `sage`, `slate`, `espresso`, `dark`).

## 2. Ключевая логика и инварианты
- **Лицензии (`CC0` only):** все 7 музеев отдают только Public Domain (`CC0` / `PDM`) — безопасно для публикации в Google Play / RuStore.
- **Защита от гонки запросов:** `Gallery.loadRequestId` инкрементируется при каждом новом запросе/переходе «Назад»/открытии из избранного; устаревшие ответы отбрасываются.
- **Режимы показа (`random` / `sequential`) и `excludeIds`:**
  - В `random` уже показанные ID передаются в `excludeIds`, чтобы не повторяться.
  - **Фолбэк по кругу:** если в маленькой выборке (`total <= 10`) или после 2+ попыток (`attempts >= 2`) непросмотренных картин не осталось, модуль музея разрешает повторный показ из текущей выборки, чтобы кнопка «Вперёд» никогда не уходила в тупик.
- **Кэширование, буфер страницы и префетч (`utils.js`, `met.js`, `cleveland.js`, `smk.js`):**
  - Все 3 музея кэшируют `total` поисковых запросов в `totalCache` (убран лишний `probe`-запрос на каждый клик).
  - Каждый модуль держит свой `pageBuffer` (`setBuffer` / `takeFromBuffer` в `utils.js`, лимит 3 последних ключа FIFO): Cleveland и SMK сохраняют оставшиеся 9 картин из страницы (`limit=10`/`rows=10`), The Met сохраняет оставшиеся валидные объекты из батча `Promise.all` (до 4 шт.). Следующие клики «Вперёд» выполняются мгновенно без сетевых запросов к API, а память не растёт в долгой сессии.
  - При выдаче картины из буфера/ответа вызывается `prefetchImage(rest[0].imageWeb)` — браузер в фоне подгружает следующую картинку (отключается при `navigator.connection.saveData`).
  - **Low-watermark рефилл (`scheduleRefill` в `utils.js`):** в Cleveland и SMK при остатке `<= 3` картин в буфере (и `total > 10`) в фоне без дублей (`refillingKeys`) догружается следующая пачка из 10 картин.
- **«★ Шедевры коллекции»:** спецзапрос `__highlights__` в каталоге поиска маппится на `isHighlight=true` (Met), `highlight=1` (Cleveland), `[on_display:true]` (SMK).
- **Блок описания и «Читать дальше» (`info.css` + `Gallery.js`):**
  - `.artwork__info` имеет `min-height: clamp(420px, 62vh, 560px)` — кнопки действий всегда прижаты к низу.
  - `.artwork__info-content` ограничен по высоте `max-height: clamp(320px, 48vh, 460px)` с градиентным затемнением `.artwork__fade` и кнопкой «Читать дальше ↓».
  - По клику плавно анимируется `max-height` за `0.3s ease` до `scrollHeight`, после чего ставится `.is-expanded` (`max-height: none`). При смене `artwork.id` состояние и таймер сбрасываются; при переводе той же картины раскрытое состояние сохраняется.
- **Service Worker (`sw.js`):** кэширует только локальную статику, внешние домены (API музеев, переводчик) пропускаются напрямую в сеть.

## 3. Реестр важных фиксов
- **2026-12-05 — Фикс фонового рефилла рандомайзера (`cleveland.js`, `smk.js`) и 3 промежуточные темы (`variables.css`, `ThemeSwitcher.js`):**
  - *Причина:* в `fetchPageChunk` использовалась несуществующая `categoryId` вместо `category.id`, из-за чего фоновая дозагрузка падала с `ReferenceError` и буфер показывал по 10 соседних картин из одной страницы.
  - *Фикс:* заменено на `category.id` в `cleveland.js` и `smk.js`. Также добавлены 3 промежуточные темы (`stone`, `sage`, `slate`), всего 7 тем.
- **2026-12-05 — Подключение Minneapolis Institute of Art (`mia.js`, `ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`):**
  - *Добавлено:* 7-й музей `Minneapolis Institute of Art` (США) через открытый Elasticsearch API `search.artsmia.org` без ключа (`Access-Control-Allow-Origin: *`). Строго `rights_type:"Public Domain"` (2 591 картина: сильный блок Азии — Япония 1 326, Китай 380, Индия 102 — + Европа 524 и Америки 186; «★ Шедевры коллекции» через `room:G*` — 503 картины в залах).
  - *Исправлено в ходе проверки:* добавлена проверка доступности картинок через `new Image()` (`probeImage` + `brokenImageIds`), чтобы отсеивать редкие новые поступления с `403` на `1.api.artsmia.org` без CORS-ошибок браузера.
  - *Отклонено в ходе разведки:* Victoria and Albert Museum (Лондон) отклонён из-за некоммерческой лицензии (`© V&A`, без CC0), Paris Musées — из-за требования API-ключа.
- **2026-12-05 — Подключение National Gallery of Art (`nga.js`, `demo/data/nga-paintings.json`, `ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`):**
  - *Добавлено:* 6-й музей `National Gallery of Art` (Вашингтон, США). Так как у NGA нет live REST Search API, собран компактный индекс `demo/data/nga-paintings.json` (2 934 картины живописи строго `openaccess = 1` / CC0, `583 КБ` gzip) из официального репозитория `NationalGalleryOfArt/opendata`, а картинки грузятся напрямую через IIIF `api.nga.gov/iiif` (`Access-Control-Allow-Origin: *`).
  - *Исправлено в ходе проверки:* добавлены точные `count` для всех 7 категорий (эпохи + 302 шедевра), поправлен относительный путь `DATA_URL` (`../../../data/nga-paintings.json`), приведены к реальным именам в базе NGA `Auguste Renoir`, `Paul Cezanne`, `Edouard Manet`, `Joseph Mallord William Turner`, `Francisco Goya`.
- **2026-12-04 — Подключение Japan Search (`japan.js`, `ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`):**
  - *Добавлено:* 5-й музей `Japan Search` (Япония) через открытый API `jpsearch.go.jp` без ключа (`Access-Control-Allow-Origin: *`). Подключены источники `apmoa_mapps` (Музей искусств Айти, 716 картин) и `ukansai` (IIIF-архив Университета Кансай, 634 картины с апскейлом `/full/1200,/` и `/full/full/`). Источник `tokyomuseumcolection` исключён из-за `403` на картинках.
- **2026-12-04 — Улучшение рандомайзера (`utils.js`, все 4 музея):**
  - *Причина:* `.sort(() => Math.random() - 0.5)` даёт смещённое перемешивание, а сырой `Math.random()` по `offset` повторял страницы и показывал одного художника подряд.
  - *Фикс:* добавлены честный **Fisher-Yates** (`shuffleArray`), «колода страниц» без повторов (`nextRandomOffset`, FIFO 10 колод) и анти-повтор того же художника подряд в `takeFromBuffer` (лайт-версия Spotify Shuffle).
- **2026-12-04 — Подключение Rijksmuseum и сброс поиска по категории (`rijks.js`, `Gallery.js`):**
  - *Добавлено:* 4-й музей `Rijksmuseum` (Амстердам) через открытый `data.rijksmuseum.nl` + `edm-framed` JSON-LD + IIIF `iiif.micr.io` (строго `Public Domain / CC0`), с выводом годов жизни художника, кураторского описания и очищенного провенанса.
  - *Фикс:* в `Gallery.changeCategory()` добавлен автоматический сброс активного поиска (`query`, `queryLabel`, `artistOnly`, поле ввода и подсветка), чтобы при выборе категории («Пейзажи», «Портреты» и др.) старый поисковый запрос не перебивал категорию.
- **2026-12-04 — Тупик кнопки «Вперёд» в маленьких подборках (`cleveland.js`, `smk.js`, `met.js`):**
  - *Причина:* после просмотра всех картин маленького поиска (например, «Эдгар Дега» в Cleveland — 3 шт.) `excludeIds` блокировал всю выборку, 5 попыток завершались ошибкой, и «Вперёд» переставала работать.
  - *Фикс:* добавлен фолбэк по кругу при `total <= 10 || attempts >= 2`, если `validArtworks` / `availableIds` пуст, но есть картины с изображением.
- **2026-12-04 — Вложенный скролл в описании (`index.html`, `info.css`, `Gallery.js`):**
  - *Причина:* фиксированный `height` + внутренний `overflow-y: auto` мешали свайпу страницы на мобильном.
  - *Фикс:* заменено на `min-height` + сворачивание длинного текста с градиентом и плавным раскрытием «Читать дальше ↓» (`0.3s ease`).
- **2026-12-04 — Пустые картинки и rate-limit в The Met (`met.js`):**
  - *Причина:* запросы без `openAccess=true` возвращали защищённые работы без `primaryImage`.
  - *Фикс:* добавлен обязательный параметр `openAccess=true` и батч-загрузка с отсевом битых ID (`met-broken-*`).

## 4. Чек-лист добавления нового музея (`CC0`)
1. **Разведка API (до кода):**
   - Проверить работу без ключа (или условия бесплатного ключа) и наличие `Access-Control-Allow-Origin: *` **и на API, и на самих картинках** (нужно для `<canvas>`-фона и скачивания `fetch → blob`).
   - Проверить реальные права (`CC0` / `Public Domain Mark 1.0`) на 5+ тестовых объектах.
   - Найти самый быстрый профиль/эндпоинт (1 запрос на объект) и посмотреть, какие богатые поля доступны (годы жизни автора, кураторское описание, провенанс, размеры).
2. **Создать адаптер `demo/js/modules/museums/<id>.js`:**
   - Короткий `name` на английском без города в скобках (чтобы не переносился в селекте).
   - `categories`: первой — `all` («Вся живопись»), последней — `highlights` («★ Шедевры коллекции»).
   - В `fetchRandom` обязательно возвращать для **обоих** режимов (`random` и `sequential`):
     - `categoryLabel` (название текущей категории, иначе не отобразится в статус-баре),
     - `position` (индекс картины, иначе исчезнет счётчик),
     - реальный `total` (`totalItems` из API, а не длину одной страницы).
   - Жёсткий фильтр прав (`if (!artwork.imageWeb || !artwork.isPublicDomain) return null`), `imageWeb` (~1200px) + `imageFull` (max).
   - Оптимизация: кэш списков/`total`, `pageBuffer` (`setBuffer`/`takeFromBuffer`), `prefetchImage`, фолбэк по кругу при `total <= 10 || attempts >= 2`, `searchCatalog` с `__highlights__` и `fetchById`.
3. **Подключить в 4 файла:**
   - `ArtApi.js` (импорт, `MUSEUM_MODULES`, regex префиксов в `fetchArtworkById`).
   - `SearchCatalog.js` (импорт + запись).
   - `Gallery.js` (страна в `museumCountries`).
   - `InfoModal.js` (описание в `INFO_CONTENT` + ключ в списке музеев).
4. **Проверка и фиксация:**
   - `node --check` по всем затронутым JS-файлам.
   - Проверка в браузере: статус-бар (`Музей · Категория · N / M`), переключение категорий/музеев, «★ Шедевры коллекции», перевод, зум и скачивание.
   - Обновить `ARCHITECTURE.md` и `logs/main.md`, закоммитить и запушить.
