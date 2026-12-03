# Worklog — Main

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
