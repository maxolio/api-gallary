# Worklog — Main

## 2026-12-05 — 3 промежуточные темы и фикс рандомайзера (Cleveland / SMK)
- **Сделано:**
  - Добавлены 3 промежуточные темы между светлыми и тёмными (`stone` — «Музейный камень», `sage` — «Шалфейный зал», `slate` — «Сумеречный зал»), всего 7 тем (`variables.css`, `ThemeSwitcher.js`).
  - Исправлен тихий баг фонового рефилла рандомайзера в `cleveland.js` и `smk.js` (`categoryId` → `category.id` в `fetchPageChunk`), из-за которого буфер не подмешивал новые случайные страницы.
- **Файлы:** `demo/styles/0-global/variables.css`, `demo/js/modules/ThemeSwitcher.js`, `demo/js/modules/museums/{cleveland,smk}.js`, `ARCHITECTURE.md`.
- **Дальше:** упаковка PWA → TWA под Android (RuStore / Google Play) или следующий CC0-музей.

## 2026-12-05 — Подключение 7-го музея: Minneapolis Institute of Art (США, CC0)
- **Сделано:**
  - Проведена разведка по чек-листу: Victoria and Albert Museum (Лондон) отклонён из-за некоммерческой лицензии (`© V&A`, без CC0), Paris Musées — из-за требования API-ключа.
  - Выбран и подключён **Minneapolis Institute of Art (Mia)** — 2 591 картина живописи строго `rights_type:"Public Domain"` (CC0), без ключа, с мощным азиатским блоком (Япония 1 326, Китай 380, Индия 102), Европой (524), Америками (186) и 503 шедеврами в залах (`room:G*`).
  - Создан адаптер `demo/js/modules/museums/mia.js` (кэш `total`, `pageBuffer`, low-watermark рефилл, `prefetchImage`, `probeImage` через `new Image()` для отсева редких `403`-картинок без CORS-ошибок, `searchCatalog`, `fetchById`).
  - Подключён в `ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`, обновлён `ARCHITECTURE.md`, проверено в браузере.
- **Файлы:** `demo/js/modules/museums/mia.js`, `demo/js/modules/{ArtApi,SearchCatalog,Gallery,InfoModal}.js`, `ARCHITECTURE.md`.
- **Дальше:** подготовка PWA → TWA под Android (RuStore / Google Play) или следующий CC0-музей.

## 2026-12-05 — Подключение 6-го музея: National Gallery of Art (США, CC0)
- **Сделано:**
  - Проведена разведка NGA: live REST Search API отсутствует, но официальный датасет `NationalGalleryOfArt/opendata` (CC0) + IIIF `api.nga.gov/iiif` отдают картинки с `Access-Control-Allow-Origin: *`.
  - Собран компактный локальный индекс `demo/data/nga-paintings.json` (2 934 картины живописи строго `openaccess = 1`, `583 КБ` gzip) с описаниями из `assistivetext`.
  - Создан адаптер `demo/js/modules/museums/nga.js` (ленивая загрузка JSON, 7 категорий по эпохам + 302 шедевра, поиск по художникам и жанрам, Fisher-Yates с анти-повтором художника, `prefetchImage`, `fetchById`).
  - Подключён во все 4 модуля (`ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`), обновлён `ARCHITECTURE.md`, проверено в браузере (исправлены `count` категорий, путь `DATA_URL` и точные имена художников в базе NGA).
- **Файлы:** `demo/data/nga-paintings.json`, `demo/js/modules/museums/nga.js`, `demo/js/modules/{ArtApi,SearchCatalog,Gallery,InfoModal}.js`, `ARCHITECTURE.md`.
- **Дальше:** подготовка PWA → TWA под Android (RuStore / Google Play) и продумывание модели Pro навсегда.

## 2026-12-04 — Ребрендинг «Музей в кармане», полировка UI, «Шедевры» и модульная архитектура музеев
- **Сделано:**
  - Переименовали приложение в **«Музей в кармане»** (`index.html`, `manifest.webmanifest`, `Gallery.js`, `InfoModal.js`), логотип раскрашен на `Музей` + `в кармане`.
  - Зафиксирована высота карточки описания `.artwork__info` (`clamp(420px, 62vh, 560px)`) с внутренним скроллом `.artwork__info-content` без полосы прокрутки и закреплёнными снизу кнопками `.artwork__actions`.
  - Отполированы статус-бар и кнопки: в статусе и селектах музей выделен акцентным цветом (`--logo-second`, `font-weight: 600`), шрифт статуса переведён на `Jost` (`--font-ui`), счётчик без пробелов (`3582 / 3733`), на кнопках селектов выводятся выбранные музей/раздел с фиксированной шириной (`96px` / `108px`, без многоточия), выпадающий список открывается вверх по центру.
  - Нижние кнопки выровнены (`min-width: 132px`), «Поделиться» получила акцентный цвет во всех темах, перевод переименован в `Перевод / RU` ↔ `Перевод / EN`.
  - Окно **«О музеях»** («Музеи галереи») стало единым для всех трёх музеев подряд без скроллбара; обновлён текст и двухцветная карточка фактов в «О проекте».
  - В Cleveland API явно закреплён `cc0=1` (все 3 музея теперь строго `CC0`), добавлен фильтр **«★ Шедевры коллекции»** в поиск всех 3 музеев (`isHighlight=true` / `highlight=1` / `[on_display:true]`), добавлены понятные сообщения об ошибке при сбое сервера музея.
  - Проведён рефакторинг: логика каждого музея вынесена в независимые ES6-модули `demo/js/modules/museums/{utils,met,cleveland,smk}.js`; `ArtApi.js` стал тонким роутером (~50 строк). Запушено в `main` (`3028a34`..`4f34ca3`).
- **Файлы:** `demo/index.html`, `demo/manifest.webmanifest`, `demo/styles/blocks/{artwork,info,select,info-modal}.css`, `demo/js/modules/{ArtApi,SearchCatalog,CustomSelect,Gallery,InfoModal}.js`, `demo/js/modules/museums/**`.
- **Дальше:** упаковка в Android-приложение (PWA → TWA для RuStore / Google Play, модель Freemium + Робокасса), добавление новых музеев (Rijksmuseum / National Gallery of Art) или практика в `my/`.

## 2026-12-04 — Фикс The Met (`openAccess=true`), аудит поиска и полировка UI
- **Сделано:**
  - В `ArtApi.js` добавлен `openAccess=true` для The Met (`v1.1/search`), обновлены счётчики `CATEGORIES.met` (исчезли пустые картинки и rate-limit в «Современном искусстве»).
  - Проведён полный аудит всех разделов и тегов поиска по 3 музеям: удалены 6 пустых тегов SMK, добавлены 4 топ-мастера SMK и открыты оригиналы Рубенса/Матисса; в шапке поиска выводится текущий музей, «Влияние» переименовано в «Упоминания».
  - Обновлён UI: кнопка темы перенесена в шапку (`gap: 20px`), статус-бар и фильтры объединены в рамку `.artwork__toolbar`, выровнены отступы вокруг `.controls` и `.artwork__info`, кнопка «Поделиться» с текстом справа (`44px`), перевод слева. Запушено в `main` (`987c683`, `9ffaf2d`).
- **Файлы:** `demo/index.html`, `demo/js/modules/ArtApi.js`, `demo/js/modules/Gallery.js`, `demo/js/modules/SearchCatalog.js`, `demo/styles/blocks/header.css`, `demo/styles/blocks/footer.css`, `demo/styles/blocks/artwork.css`, `demo/styles/blocks/controls.css`, `demo/styles/blocks/info.css`.
- **Дальше:** кнопка «Поблагодарить» в «О проекте», подготовка PWA → Google Play (TWA) или учебная практика в `my/`.

## 2026-12-04 — Избранное, адаптивный фон модалки, 4 темы, Jost, Google Translate и музей SMK
- **Сделано:**
  - Реализовано «Избранное» (`FavoritesStore.js` + `localStorage`): кнопка в карточке, кнопка со счётчиком в шапке (слева от поиска), `<dialog>`-каталог с сеткой 2 колонки на мобильных, мгновенным открытием и синхронизацией перевода.
  - Проведён аудит и исправлены баги: защита от гонки запросов (`loadRequestId`), сброс поиска при смене музея и сброс раздела при поиске, чистое состояние при ошибке, `theme-color` для PWA, пропуск внешних доменов в `sw.js`, запрет закрытия модалки при клике с зумом.
  - Добавлен адаптивный фон модалки просмотра под главный цвет картины (offscreen `<canvas>` + `--modal-backdrop`).
  - Подключён локальный шрифт **Jost 500** для кнопок; обновлены светлые темы («Дневной зал», «Пергамент»), тёмная тема («Вечерний сланец») и добавлена 4-я тема «Кабинет» (`espresso`).
  - `TranslatorApi.js` переведён на Google Translate (`client=gtx`, `sl=auto`) с фолбэком на MyMemory и кэшем в `localStorage`.
  - Подключён 3-й музей — **SMK** (Дания, 4 632 картины CC0, 10 разделов, свой каталог поиска, богатые описания `labels`/`inscriptions`/`exhibitions`/`creator_history`, страны в выпадающем списке музеев). Запушено в `main` (`bed2725`, `c7f71eb`).
- **Файлы:** `demo/index.html`, `demo/manifest.webmanifest`, `demo/sw.js`, `demo/fonts/jost-*.woff2`, `demo/styles/**`, `demo/js/modules/**`.
- **Дальше:** при желании добавить кнопку «Поблагодарить» в «О проекте», либо упаковать PWA в Google Play (TWA с фильтром `CC0 only`), либо продолжить учебную практику в `my/`.

## 2026-12-03 — Два музея (The Met + Cleveland), кастомные селекты, 3 темы, PWA и поиск
- **Сделано:**
  - Внедрён паттерн «Адаптер» в `ArtApi.js` для **The Met** (`v1.1/search`, по умолчанию) и **Cleveland** (`openaccess-api`), обогащены метаданные The Met (`artistDisplayBio`, `dimensions` в см, `objectName`, `culture`, `period`, `tags`, `GalleryNumber`, `creditLine`).
  - Добавлены кастомные выпадающие списки `CustomSelect.js` («Музей» и динамический «Раздел» с количеством картин).
  - Кнопка «Перевести / RU» перенесена под описание картины; добавлена интерактивная плашка-счётчик (переключает режим показа **Случайно ↔ По порядку**).
  - Обновлён футер: «О проекте», «О музее» (`InfoModal.js`) и круглая кнопка смены 3 музейных тем (`ThemeSwitcher.js`: Дневной зал, Пергамент, Ночной зал) с двухцветным логотипом «Тихий музей».
  - Настроен PWA (`manifest.webmanifest`, `sw.js`, иконки по мотивам «Звёздной ночи» Ван Гога, кнопка установки в «О проекте»).
  - Добавлен поповер поиска по запросу (с автопереводом `ru → en`) и 4 быстрыми тегами.
- **Файлы:** `demo/index.html`, `demo/manifest.webmanifest`, `demo/sw.js`, `demo/icons/**`, `demo/styles/**`, `demo/js/main.js`, `demo/js/modules/**`.
- **Дальше:** в новом чате расширить поиск в полноценное окно-каталог со скроллом и категориями (художники, жанры, эпохи, настроение), затем перейти к «Скачать / Поделиться».

## 2026-12-03 — БЭМ/data-js, копия в my/, переводчик MyMemory и модалка с зумом
- **Сделано:** перевели `demo/` на БЭМ и `data-js` (`class` первым), разобрали весь код базы по блокам, скопировали базу в `my/` для практики JS, уменьшили мобильные `padding`, обновили охват `ArtApi.MAX_SKIP = 3950`, добавили переводчик MyMemory (`Перевести / RU` ↔ `Оригинал / EN` с кэшем) и нативную модалку `<dialog>` с зумом (кнопки, колесо, pinch-to-zoom, перетаскивание, `images.print.url`).
- **Файлы:** `demo/index.html`, `demo/styles/**`, `demo/js/modules/ArtApi.js`, `demo/js/modules/TranslatorApi.js`, `demo/js/modules/ArtworkModal.js`, `demo/js/modules/Gallery.js`, `my/**`.
- **Дальше:** добавить поиск и быстрые теги (*Натюрморты*, *Импрессионизм*, *Пейзажи*, *Ночь*) + кнопку «Случайный шедевр» (и при необходимости фичи скачивания/поделиться).

## 2026-12-03 — Деплой на GitHub Pages и handoff
- **Сделано:** репозиторий запушен в `github.com/maxolio/api-gallary`, добавлен корневой `index.html` с редиректом на `demo/`, включён GitHub Pages, подготовлен `HANDOFF-main.md`.
- **Файлы:** `index.html`, `.gitignore`, `HANDOFF-main.md`.
- **Дальше:** в новом чате разобрать и перенести базу из `demo/` в `my/` (начиная с HTML и CSS).

## 2026-12-03 — Sticky Footer и переход на Cleveland Museum of Art API
- **Сделано:** добавлен Sticky Footer на Flexbox (`min-height: 100dvh`, `flex: 1` для `main`), `api.artic.edu` заменён на открытый `openaccess-api.clevelandart.org` (из-за 403 Cloudflare CORS на `artic.edu`).
- **Файлы:** `demo/index.html`, `demo/styles/**`, `demo/js/modules/ArtApi.js`, `demo/js/modules/Gallery.js`, `AGENTS.md`.
- **Дальше:** проверить загрузку картин в браузере (`npm run demo`), сделать `/handoff` при переходе к самостоятельной работе в `my/`.

## 2026-12-03 — Модульная структура CSS и JS в demo/
- **Сделано:** подключены локальные шрифты (`Inter`, `Cormorant Garamond`), CSS разбит по блокам (`styles/0-global/`, `styles/blocks/`, `styles.css`), JS переведён на классы (`modules/ArtApi.js`, `modules/Gallery.js`, `main.js`) по образцу `cross-fit-site`.
- **Файлы:** `demo/index.html`, `demo/styles/**`, `demo/js/modules/**`, `demo/js/main.js`, `demo/fonts/**`.
- **Дальше:** проверить работу в Live Server (`npm run demo`) и начать перенос/разбор в `my/`.

## 2026-12-03 — Инициализация Git и package.json
- **Сделано:** инициализирован Git-репозиторий, добавлены `.gitignore` и `package.json` со скриптами `demo` и `my` для запуска глобального `live-server`.
- **Файлы:** `.gitignore`, `package.json`.
- **Дальше:** запустить `npm run demo`, проверить работу первой картины и начать перенос/разбор в `my/`.

## 2026-12-03 — Каркас MVP в demo/ и папка my/
- **Сделано:** добавлено правило работы в паре (`demo/` + `my/`) в `AGENTS.md`, создана пустая папка `my/`, собран рабочий одноэкранный MVP в `demo/` (случайная картина через `fetch`, история «Назад/Вперёд», светлая тема `1024px`).
- **Файлы:** `AGENTS.md`, `demo/index.html`, `demo/css/style.css`, `demo/js/api.js`, `demo/js/main.js`.
- **Дальше:** открыть `demo/index.html` через Live Server, проверить работу API и перенести/разобрать первый шаг в `my/`.

## 2026-12-03 — Старт проекта и настройка структуры управления
- **Сделано:** создан паспорт проекта `AGENTS.md` с описанием стека, API, фич и правил мульти-чатной работы через логи (`main`, `api`, `ui`, `modal`).
- **Файлы:** `AGENTS.md`, `logs/main.md`.
- **Дальше:** определиться с дизайном (раскладка на старте и тема) и утвердить структуру файлов проекта для MVP.

## 2026-12-04 — Подключение Rijksmuseum и аудит всех 4 музеев
- Подключён 4-й музей **Rijksmuseum (Амстердам)** (`demo/js/modules/museums/rijks.js`, `ArtApi.js`, `SearchCatalog.js`, `Gallery.js`, `InfoModal.js`):
  - Работает без API-ключа через `data.rijksmuseum.nl` + профиль `edm-framed` (1 запрос на картину) + IIIF `iiif.micr.io` (`1200px` для ленты, `max` для скачивания).
  - Строго Public Domain (`edmRights` → `creativecommons.org/publicdomain/mark/1.0/`).
  - Выводятся годы жизни художника, очищенные техника и размеры, кураторское описание и провенанс.
- В `Gallery.changeCategory()` добавлен сброс активного поиска при выборе категории.
- Проведён аудит всех 4 адаптеров (`met.js`, `cleveland.js`, `smk.js`, `rijks.js`) — единый контракт (`categoryLabel`, `position`, `total`, `pageBuffer`, `prefetchImage`, `isPublicDomain`, `__highlights__`, `fetchById`) и синтаксис в порядке.
- Обновлён `ARCHITECTURE.md`.
