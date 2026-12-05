# Журнал работы с ИИ (TSIS T7 → 03_AI_Evidence.pdf)

Нужно ≥ 6 значимых обменов, которые покрывают: **планирование, реализацию, тестирование, отладку, рефакторинг, ревью**.

## Правила записи

Каждый обмен — отдельный файл `NNN-<тема>.md` со структурой:

1. **Метаданные:** дата, инструмент, модель, этап (planning / implementation / testing / debugging / refactoring / review)
2. **Промпт** Родиона в литературной редакции (DEC-47): исправлены опечатки, разговорные и грубые выражения; смысл, порядок просьб, ссылки и команды не изменены. Промпты ИИ субагентам приводятся дословно
3. **Контекст**, который получил агент (файлы, AGENTS.md, требования): это context engineering
4. **Что сделал ИИ / какой результат использован**
5. **Проблемы, которые нашли**
6. **Что изменил / решил Родион** (👤)
7. **Как проверили** (команды, тесты, источники)
8. **Оценка Родиона** (заполняет Родион своими словами)

**Полные ответы ИИ** для PDF: экспорт транскрипта сессии из приложения Claude (меню сессии → Export)
или файл `.jsonl` в `%USERPROFILE%\.claude\projects\`. В журнале только краткое изложение и ссылка на экспорт.

## Индекс

| # | Дата | Этап | Тема | Инструмент / модель | Файл |
|---|---|---|---|---|---|
| 001 | 2026-12-03 | planning | Разбор TSIS, план, скиллы, репозиторий | Claude Code (desktop) / Claude Opus 5.5 | [001-planning-setup.md](001-planning-setup.md) |
| 002 | 2026-12-03 | planning | Требования T1 + контент и приватность T2 | Claude Code (desktop) / Claude Opus 5.5 | [002-requirements-content.md](002-requirements-content.md) |
| 003 | 2026-12-03 | planning (design) | Дизайн T3: концепция, шрифты, UML, wireframes | Claude Code (desktop) / Claude Opus 5.5 + скилл frontend-design | [003-design.md](003-design.md) |
| 004 | 2026-12-03 | planning (design) | Черновик анимаций + 5 логотипов по фидбеку Родиона | Claude Code (desktop) / Claude Opus 5.5 + скиллы анимации | [004-motion-draft-logo.md](004-motion-draft-logo.md) |
| 005 | 2026-12-03 | implementation | T4: первая версия сайта, каркас + 2 агента (промпты агентам дословно) | Claude Code (desktop) / Claude Opus 5.5 + 2 субагента | [005-t4-implementation.md](005-t4-implementation.md) |
| 006 | 2026-12-03 | implementation + debugging | Отзыв Родиона: правки, Music по референсу, свои переходы, ЕНТ | Claude Code (desktop) / Claude Opus 5.5 | [006-feedback-redesign.md](006-feedback-redesign.md) |
| 007 | 2026-12-04 | debugging + refactoring | Второй отзыв: полосы, масштаб, оптимизация Music, переход Education | Claude Code (desktop) / Claude Opus 5.5 | [007-feedback-2.md](007-feedback-2.md) |
| 008 | 2026-12-04 | implementation + testing | Третий отзыв: Code «экспо-зал» по Warhol, вау-контакты, наклейка | Claude Code (desktop) / Claude Opus 5.5 | [008-feedback-3.md](008-feedback-3.md) |
| 009 | 2026-12-04 | implementation + debugging | Четвёртый отзыв: Code назад, зал для отзывов, наклейка → Контакты, переход «взрыв», фото КБТУ, масштаб, буквы | Claude Code (desktop) / Claude Opus 5.5 | [009-feedback-4.md](009-feedback-4.md) |
| 010 | 2026-12-04 | implementation + testing | Пятый отзыв: «вау» Home — стикеры с ключевыми словами падают на четыре клавиши; первый вариант отклонён | Claude Code (desktop) / Claude Opus 5.5 | [010-home-keywords.md](010-home-keywords.md) |
| 011 | 2026-12-04 | implementation + testing | Шестой отзыв: Contact заново — конверт авиапочты, почта первой, Telegram убран (референсы Awwwards) | Claude Code (desktop) / Claude Opus 5.5 | [011-contact-envelope.md](011-contact-envelope.md) |
| 012 | 2026-12-04 | implementation + testing | Седьмой отзыв: Contact по референсу 5scontent.com в стиле сайта; конверт отклонён | Claude Code (desktop) / Claude Opus 5.5 | [012-contact-5s.md](012-contact-5s.md) |
| 013 | 2026-12-04 | debugging + refactoring | Восьмой запрос: переход на Music без лагов при том же виде; Claude убран из контрибьюторов | Claude Code (desktop) / Claude Opus 5.5 | [013-music-transition-perf.md](013-music-transition-perf.md) |
| 014 | 2026-12-04 | implementation + testing | Девятый запрос: переход на Home «меха аккордеона» по референсу accordion.net.au; отклонён | Claude Code (desktop) / Claude Opus 5.5 | [014-home-bellows.md](014-home-bellows.md) |
| 015 | 2026-12-04 | implementation + testing | Десятый запрос: меха отклонены; переход на Home по референсу nodcoding.com — волны с куполом и R из фигур | Claude Code (desktop) / Claude Opus 5.5 | [015-home-pieces.md](015-home-pieces.md) |
| 016 | 2026-12-04 | planning + implementation + testing | Одиннадцатый запрос: авторизация с JWT (PHP + MySQL InfinityFree вместо Neon) и закрытая «Моя коллекция футболок» | Claude Code (desktop) / Claude Opus 5.5 | [016-auth-jwt-shirts.md](016-auth-jwt-shirts.md) |
| 017 | 2026-12-04 | implementation + testing | Двенадцатый запрос: фото футболок; по референсам Awwwards — коллекция «комната ⇄ сетка», вход-пропуск и переход «полосы», меню из полос цветов R, переход на Future «пятна» | Claude Code (desktop) / Claude Opus 5.5 | [017-references-shirts-login-menu.md](017-references-shirts-login-menu.md) |
| 018 | 2026-12-04 | debugging + testing | Тринадцатый–пятнадцатый запросы: меню после регистрации, ЕНТ бланком ответов, вход в цветах сайта, пропуск двигается только при печати, клик в комнате, масштаб | Claude Code (desktop) / Claude Opus 5.5 | [018-menu-unt-auth-fixes.md](018-menu-unt-auth-fixes.md) |
| 019 | 2026-12-05 | refactoring + testing | Шестнадцатый запрос: рефакторинг (одна точка проверок окружения, удалены мёртвый код и лишний шрифт), сжатие на сервере; разбиение кода по страницам замерено и отклонено | Claude Code (desktop) / Claude Opus 5.5 | [019-refactoring-optimization.md](019-refactoring-optimization.md) |
| 020 | 2026-12-05 | planning + deployment + testing | Семнадцатый–девятнадцатый запросы: стиль отчёта как в Practice 10, что дальше по заданию, деплой на InfinityFree через Chrome Родиона, проверка живого сайта | Claude Code (desktop) / Claude Opus 5.5 + Claude in Chrome | [020-deploy-infinityfree.md](020-deploy-infinityfree.md) |
| 021 | 2026-12-05 | review + debugging + deployment | Двадцатый и двадцать первый запросы: что дальше, agentic review (8 находок, решения Родиона), исправления, проверка IP на хостинге, повторная выкладка | Claude Code (desktop) / Claude Opus 5.5 + Claude in Chrome | [021-agentic-review.md](021-agentic-review.md) |
| 022 | 2026-12-05 | testing + documentation | Двадцать второй–двадцать четвёртый запросы: отчёт и AI Evidence в стиле прошлых работ, промпты не дополняются (только DEC-47), финальный прогон, диаграмма компонентов v1.0, файлы для сдачи | Claude Code (desktop) / Claude Opus 5.5 | [022-report-ai-evidence.md](022-report-ai-evidence.md) |
