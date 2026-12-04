# Handoff — Main («Музей в кармане»)

## 1. Контекст и правила работы
- **Проект:** `c:\Frontend\api-gallary\` — цифровая галерея **«Музей в кармане»** на чистом HTML5, CSS3 и ES6+ JS (без сборщиков и библиотек).
- **Формат в паре:** `demo/` — основная развиваемая версия (задеплоена на GitHub Pages, репозиторий оставляем публичным); `my/` — тренировочная копия базы (**не редактировать `my/` без прямого запроса**).
- **Стиль кода в `demo/`:** БЭМ-классы, `data-js="..."` селекторы для JS, атрибут `class` всегда первый, `<script type="module">` в `<head>`.
- **Документация и логи:** паспорт проекта в `AGENTS.md`, живой справочник архитектуры и чек-лист музеев в `ARCHITECTURE.md`, прогресс в `logs/main.md`.
- **Локальные секреты:** файл `SECRETS-local.md` (добавлен в `.gitignore`, **не коммитить!**) — там сохранены доступы, `auth-token` и проверенная схема GraphQL для **Paris Musées**.

## 2. Что уже сделано и запушено в `main`
- **5 независимых музеев строго `CC0` / Public Domain (`demo/js/modules/museums/`):**
  - `met.js` (The Met, США), `cleveland.js` (Cleveland, США), `smk.js` (SMK, Дания), `rijks.js` (Rijksmuseum, Нидерланды), **`japan.js` (Japan Search, Япония — добавлен в этой сессии)**.
  - **Japan Search (`japan.js`):** открытый `jpsearch.go.jp/api/item/search/jps-cross` без ключа (`CORS: *`), 2 проверенных источника с `Public Domain Mark 1.0` и `CORS: *` на картинках — **Музей искусств Айти** (`apmoa_mapps`, 716 картин) и **Архив Кансай** (`ukansai`, 634 картины на IIIF с апскейлом до `1200px` / `full`, пропуском `manifest.json`). Источник `tokyomuseumcolection` исключён из-за `403`.
- **Разведка Paris Musées (Франция):**
  - Получен бесплатный `auth-token`, проверена схема GraphQL (`Peinture`, `tid=330958`, 7 516 картин, строгий CC0 по `publicUrl != null`), ID всех музеев Парижа.
  - Из браузера напрямую блокируется на CORS preflight (`auth-token` не включён в `Access-Control-Allow-Headers`), поэтому временно откатили до поднятия лёгкого воркера; всё записано в `SECRETS-local.md`.
- **Улучшенный рандомайзер во всех 5 музеях (`utils.js` + адаптеры):**
  - Честный Fisher-Yates (`shuffleArray`), «колода страниц» (`nextRandomOffset`), анти-повтор художника (`takeFromBuffer`), фоновый рефилл (`scheduleRefill`) и `prefetchImage`.
- **UI, навигация и шаринг:** `★ Шедевры коллекции` во всех музеях, автосброс поиска при выборе категории, Open Graph / Twitter Card мета-теги.

## 3. Ближайшие задачи (в новом чате)
- **Лёгкий серверный воркер (Cloudflare Workers / Яндекс Облако) — решает сразу 3 задачи:**
  1. Подключить **Paris Musées (Франция)** (14 музеев Парижа, схема и токен уже в `SECRETS-local.md`).
  2. Подключить **Te Papa (Новая Зеландия)** и **Art Institute of Chicago (США)** (спрятав ключи и обойдя CORS/Cloudflare).
  3. Сделать лёгкий бэкенд активации **Freemium / оплаты (Робокасса / ЮKassa)** для Android-приложения.
- **Приложение (PWA → TWA под Android: RuStore / Google Play):**
  - Проверить PWA-манифест/иконки и подготовить сборку TWA (PWABuilder / Bubblewrap).
- **Альтернативные музеи без ключа и воркера:** National Gallery of Art (США), Nationalmuseum (Швеция), V&A (Великобритания), National Palace Museum (Тайвань / китайская живопись).
- **Учебная практика в `my/`** (только по прямому запросу пользователя).
