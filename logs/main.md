# Worklog — Main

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
