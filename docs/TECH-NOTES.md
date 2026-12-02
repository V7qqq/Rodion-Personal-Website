# Конспект технологий

Живой документ: ИИ-агент обновляет его каждый раз, когда в проекте появляется новая технология (правило AGENTS.md §7).
У каждой записи: **что это**, **зачем здесь**, **как применили**, статус.

**Статус:** ✅ уже используется · 🟡 запланировано · ❌ отказались (с причиной)

---

## A. ИИ-инструменты и workflow

### Claude Code ✅
- **Что:** ИИ-агент для разработки от Anthropic: читает и пишет файлы, запускает команды, работает с git/GitHub.
  Есть CLI, десктоп-приложение, веб и расширения для IDE.
- **Здесь:** десктоп-приложение (вкладка Code), модель **Claude Opus 5.5** (`claude-opus-5-5`).
- **Применили (3 дек):** прочитал 55 слайдов TSIS, установил скиллы и плагины, создал репозиторий и документацию,
  задал Родиону 3 вопроса для решений (видимость репо, стек, стиль).

### AGENTS.md / CLAUDE.md: context engineering ✅
- **Что:** файл с инструкциями для ИИ-агента в корне репозитория: scope, команды, конвенции, ограничения, критерии приёмки.
  `AGENTS.md` — открытый стандарт для разных агентов; Claude Code читает `CLAUDE.md`, поэтому там стоит `@AGENTS.md` (импорт).
- **Зачем:** TSIS T4 требует AGENTS.md; T7 требует context engineering: давать агенту требования, карту репо
  и ограничения вместо расплывчатых промптов.
- **Ключевая мысль:** агент каждую сессию начинает «с нуля»; AGENTS.md — его долговременная память о проекте.

### Agent Skills ✅
- **Что:** папка с `SKILL.md` (YAML-шапка `name` + `description` + инструкции) и иногда скриптами/примерами.
  Агент видит только описания, а полный текст загружает, когда задача подходит (*progressive disclosure*:
  экономит контекст).
- **Установка:** CLI `skills` (`npx skills add <github-owner/repo>`), кладёт в `.claude/skills/`.
- **Полезные флаги:** `--list` (посмотреть, что в репо), `--skill <name>` (выбрать), `--agent claude-code`,
  `--copy` (копировать вместо symlink, надёжнее на Windows), `--rename` (решить конфликт имён), `-y`.
- **`skills-lock.json`:** фиксирует источник, commit и хеш каждого скилла, как `package-lock.json` для npm.
  `npx skills install` восстанавливает всё на другой машине.
- **Установлено:**

| Скилл | Источник | Для чего в проекте |
|---|---|---|
| `60fps-animation` | iart-ai/web-animation-skills | плавность: только transform/opacity, FLIP, без layout thrashing |
| `60fps-animation-tribunal` | Harmitx7/tribunal-kit | то же + тайминги, физика жестов, reduced-motion |
| `accessible-animation` | iart-ai | `prefers-reduced-motion`, WCAG 2.3.3 |
| `gsap-web` | iart-ai | GSAP-таймлайны, ScrollTrigger, Lenis |
| `page-transition-animation` | iart-ai | переходы между страницами, View Transitions API |
| `micro-interaction` | iart-ai | hover/press, тосты, модалки на Motion |
| `svg-animation` | iart-ai | рисование линией (идея с орнаментом) |
| `glassmorphism` | iart-ai | стеклянные карточки с fallback |
| `ascii-animation` | iart-ai | терминальное интро (идея) |
| `lottie-animation` | iart-ai | Lottie, если понадобится |

### Плагины Claude Code и marketplace ✅
- **Что:** плагин — пакет из скиллов, агентов (sub-agents), slash-команд, хуков. Marketplace — каталог плагинов из git-репо.
- **Команды:** в чате `/plugin marketplace add …` и `/plugin install …`; то же из терминала:
  `claude plugin marketplace add freshtechbro/claudedesignskills`,
  `claude plugin install <name>@claude-design-skillstack --scope project`.
- **`--scope project`** записывает плагины в `.claude/settings.json` репозитория (`enabledPlugins`), а
  `extraKnownMarketplaces` подсказывает, откуда их брать. Любой, кто откроет проект в Claude Code, получит тот же набор.
- **Установлено (5 бандлов, 22 скилла):**
  - `core-3d-animation`: threejs-webgl, react-three-fiber, gsap-scrolltrigger, motion-framer, babylonjs-engine
  - `extended-3d-scroll`: aframe-webxr, barba-js, lightweight-3d-effects (Vanta/Zdog), locomotive-scroll, pixijs-2d, playcanvas-engine
  - `animation-components`: animated-component-libraries (Magic UI), animejs, lottie-animations, react-spring-physics, scroll-reveal-libraries (AOS)
  - `authoring-motion`: blender-web-pipeline, rive-interactive, spline-interactive, substance-3d-texturing
  - `meta-skills`: web3d-integration-patterns, modern-web-design
- **Нюанс:** скиллы плагинов подхватываются в новой сессии Claude Code.

### Безопасность скиллов ✅
- Скиллы выполняются с правами агента. Перед использованием проверили: только `.md` + несколько примеров/скриптов,
  нет hooks, нет MCP-серверов, нет сетевых/удаляющих команд. Лицензии всех трёх источников: MIT.

### PyMuPDF ✅ (вспомогательный)
- **Что:** Python-библиотека для чтения PDF.
- **Применили:** агент извлёк текст 55 слайдов и отрендерил слайды-картинки (скриншоты InfinityFree), чтобы изучить задание.

### Встроенный браузер Claude ✅
- **Что:** браузер внутри приложения Claude, которым управляет агент: открывает страницы, читает текст и структуру.
- **Применили (3 дек):** агент сам открыл публичный профиль Preply и взял статистику (4.9★, 26 отзывов, 452 урока),
  проверил, что платформа для учеников закрыта логином.

### Pillow + OpenCV: анализ медиа ✅ (вспомогательный)
- **Pillow:** Python-библиотека для изображений; читает **EXIF** (метаданные: дата, модель телефона, **GPS**).
- **OpenCV (`cv2`):** читает видео, длительность и fps, достаёт кадры.
- **Применили:** нашли GPS-координаты в 2 фото с iPhone, а это утечка местоположения. Отсюда правило DEC-15: все картинки
  пересохраняются без метаданных.

---

## B. Инструменты разработки

### Git ✅
- Система контроля версий. Ветка `main`, Conventional Commits (`feat:`, `fix:`, `docs:`…).
- Для TSIS: «осмысленные коммиты» + история с датами = доказательство авторства и процесса.

### GitHub + GitHub CLI (`gh`) ✅
- `gh repo create` создаёт репозиторий и пушит из терминала, без браузера.
- Дальше: GitHub Actions (CI), теги релизов (`v1.0.0`).

### Node.js 24 + npm 11 ✅
- Среда для сборки и тестов (локально). На хостинге Node **не нужен**: туда едет готовая статика.

---

## C. Стек сайта (решение DEC-02)

### Vite 🟡
- Сборщик и dev-сервер: мгновенный HMR, `npm run build` → оптимизированная статика в `dist/`, code splitting.
- **Почему важен для InfinityFree:** результат — обычные файлы, их можно залить в `htdocs/`.

### React 19 + TypeScript 🟡
- Компонентный UI. TypeScript ловит ошибки до запуска, в том числе отсутствующие ключи переводов.
- React 19 умеет рендерить `<title>`/`<meta>` прямо из компонента: метаданные на каждом языке без лишних библиотек.

### React Router 🟡
- Клиентская маршрутизация `/:lang/:page`. На Apache нужен **SPA-fallback** в `.htaccess`: любой путь → `index.html`.

### Three.js / React Three Fiber / drei 🟡
- **Three.js:** 3D в браузере поверх WebGL. **R3F:** описание 3D-сцены React-компонентами (`<Canvas>`, `<mesh>`).
  **drei:** готовые помощники (камеры, тексты, окружение, `PerformanceMonitor`).
- **Правила:** `React.lazy` + `Suspense` (3D грузится после текста), `frameloop="demand"`/пауза вне экрана,
  fallback-постер без WebGL и при reduced motion.

### Motion (бывший Framer Motion) 🟡
- Анимации React-компонентов: `motion.div`, `AnimatePresence` (анимация выхода при смене страницы), `useScroll`, `layout`.

### GSAP + ScrollTrigger 🟡
- Профессиональные таймлайны; ScrollTrigger привязывает анимацию к скроллу (scrub, pin).
- Используем точечно (скролл-таймлайн «Школа → KBTU → Будущее»), чтобы не тащить две библиотеки везде.

### Tailwind CSS v4 🟡
- Utility-first CSS; v4 подключается плагином Vite, конфиг через CSS (`@theme`).
- Дизайн-токены тёмной темы в CSS-переменных.

### i18n: i18next + react-i18next 🟡 (DEC-25)
- **i18n** = internationalization (между i и n 18 букв): архитектура, в которой тексты отделены от кода и бывают на разных языках.
- **i18next:** самая распространённая JS-библиотека i18n. Хранит переводы как ресурсы (JSON), даёт `t('key')`,
  интерполяцию (`{{count}} lessons`), множественное число (у русского и казахского свои правила форм), fallback-язык.
- **react-i18next:** связка с React: хук `useTranslation()`, компонент `<Trans>`; при смене языка компоненты перерисовываются.
- **Структура:** `src/locales/{kk,ru,en,es}/translation.json`, ключи по страницам: `home.title`, `music.clip1.alt`.
- **Язык берётся из URL** (`/kk/…`), при смене маршрута вызывается `i18n.changeLanguage()`; выбор сохраняется в `localStorage`;
  `<html lang>` обновляется на событие `languageChanged`.
- **Типобезопасность:** через `CustomTypeOptions` TypeScript знает все ключи из английского JSON, и опечатка в ключе даёт
  ошибку компиляции. Unit-тест сравнивает наборы ключей во всех 4 файлах (AC-05).
- **Испанский (`es`)** добавлен по желанию Родиона (DEC-19): новый язык = одна папка с JSON. Это проверка NFR-07.
- **Было → стало:** сначала планировали свои словари (меньше зависимостей); Родион выбрал i18next, стандарт индустрии,
  его знают работодатели, и он лучше масштабируется.

---

## D. Тестирование и качество 🟡

| Инструмент | Что проверяет |
|---|---|
| **Vitest** | unit-тесты (полнота переводов, логика выбора языка) |
| **React Testing Library** | компоненты глазами пользователя (по ролям и тексту) |
| **Playwright** | e2e в Chromium/Firefox/WebKit, мобильные viewport, навигация, смена языка, ссылки, форма |
| **@axe-core/playwright** | автоматическая проверка доступности (WCAG) |
| **Lighthouse** | производительность, доступность, SEO, best practices |
| **ESLint + Prettier** | стиль и типичные ошибки кода |
| **GitHub Actions** | CI: на каждый push lint → test → build |

---

## E. Хостинг и безопасность 🟡

### InfinityFree
- Бесплатный хостинг: Apache + PHP + MySQL, бесплатные поддомены (`*.freedev.app` и др.), бесплатный SSL.
- Загрузка: File Manager в браузере или FTP (FileZilla) в папку `htdocs/`.
- Ограничения: нет Node.js, лимиты на запросы и размер файлов, возможны сбои (см. баннер на слайде 14).

### Видео на сайте 🟡
- Лимит InfinityFree 10 МБ на файл → **клипы 15–20 с**: H.264/MP4 (поддерживают все браузеры), ~720p, 1–1.5 Мбит/с ≈ 3–4 МБ.
- `<video controls playsinline preload="metadata" poster="…">`: не грузит видео целиком заранее, на iPhone играет внутри страницы.
- Полные версии на **YouTube**; ссылка или встраивание через `youtube-nocookie.com` (меньше трекинга).
- Сжатие: `ffmpeg` (на машине нет → npm-пакет `ffmpeg-static` в скрипте сборки ассетов).

### EXIF и приватность изображений 🟡
- Фото с телефона хранят метаданные: дату, модель, **GPS-координаты**. Браузер их не показывает, но любой может их прочитать.
- В конвейере ассетов: ресайз → WebP/AVIF → **без метаданных**; проверка скриптом по `dist/`.

### Защита email от спам-ботов 🟡
- Боты собирают адреса из HTML (`mailto:` и текст с `@`). Приём: адрес не лежит в HTML и в репо целиком,
  хранится закодированным (например, частями или в base64) и собирается JS-ом **по клику** «Показать email».
- Компромисс: без JavaScript адрес не виден, но Telegram-ссылка работает всегда.

### `.htaccess` (Apache)
- `RewriteRule` для редиректа HTTP → HTTPS; SPA-fallback на `index.html`;
  security-заголовки: `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.

---

## F. Понятия из задания (глоссарий)

| Понятие | Коротко |
|---|---|
| **Vibe coding** | разработка, где код пишет ИИ по описанию на естественном языке (термин Андрея Карпатого) |
| **Context engineering** | давать ИИ точный контекст (требования, файлы, ограничения) вместо расплывчатого промпта |
| **FR / NFR** | функциональные (*что* делает) / нефункциональные (*насколько хорошо*: скорость, доступность, безопасность) требования |
| **User story + Given/When/Then** | «Как <кто>, я хочу <что>, чтобы <зачем>» + критерий приёмки в форме условие → действие → результат |
| **Traceability matrix** | таблица: требование → критерий → тест → результат |
| **MoSCoW** | приоритизация backlog: Must / Should / Could / Won't |
| **SPA fallback** | сервер отдаёт `index.html` на любой путь, а маршрут разбирает JS |
| **WCAG** | стандарт веб-доступности; уровень AA = контраст 4.5:1, клавиатура, alt-тексты и т.д. |
| **prefers-reduced-motion** | настройка ОС «уменьшить движение»; сайт обязан её уважать |
| **Compositor-only анимации** | анимировать только `transform`/`opacity`: браузер не пересчитывает layout, стабильные 60 fps |
| **Code splitting / lazy loading** | тяжёлые части (3D) грузятся отдельным файлом и только когда нужны |
| **LCP / CLS** | Core Web Vitals: время до главного контента / сдвиги макета при загрузке |
| **CSP** | Content Security Policy: заголовок, разрешающий скрипты только из доверенных источников |
