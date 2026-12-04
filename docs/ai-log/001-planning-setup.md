# 001: Разбор задания, план, скиллы, репозиторий

| | |
|---|---|
| **Дата** | 2026-12-03 |
| **Этап** | planning |
| **Инструмент** | Claude Code, десктоп-приложение (вкладка Code), Windows 11 |
| **Модель** | Claude Opus 5.5 (`claude-opus-5-5`) |
| **Автор промпта** | 👤 Родион |

## Промпт Родиона

Приложение: PDF `Lesson #14 - Software Engineering - TSIS #01.pdf` (55 слайдов).

```text
Изучи приложенный документ: в этом проекте ты работаешь как полноценный ИИ-ассистент. Составь план создания сайта, опиши важные технологии и идеи. В этой сессии мы вместе создаём сайт, а ты ведёшь конспект. Задачи, которые по документу выполняет человек, записывай на меня. Затем создай на GitHub проект с именем Rodion Personal Website.
Проверяй, что всё соответствует требованиям.
Конспектируй технологии, которые я применяю.

Моя задача — показать, что я умею работать с ИИ так, чтобы всё работало отлично.

Обязательные скиллы:
npx skills add iart-ai/web-animation-skills
npx -y skills add Harmitx7/tribunal-kit --skill 60fps-animation --agent claude-code

# Add marketplace to Claude Code
/plugin marketplace add freshtechbro/claudedesignskills

# Install individual plugins
/plugin install threejs-webgl
/plugin install gsap-scrolltrigger
/plugin install react-three-fiber

# Or install complete bundles
/plugin install core-3d-animation        # 5 skills: Three.js, GSAP, R3F, Motion, Babylon
/plugin install extended-3d-scroll       # 6 skills: A-Frame, Vanta, PlayCanvas, PixiJS, Locomotive, Barba
/plugin install animation-components     # 5 skills: React Spring, Magic UI, AOS, Anime.js, Lottie
/plugin install authoring-motion         # 4 skills: Blender, Spline, Rive, Substance 3D
/plugin install meta-skills             # 2 skills: Integration patterns, Modern design

На GitHub создай план и AGENTS.md и подготовь всё к началу разработки сайта.
Если есть вопросы, задавай. Сначала всё изучи и установи скиллы.
```

## Что сделал ИИ

1. Извлёк текст всех 55 слайдов (PyMuPDF), отрендерил слайды-картинки со скриншотами InfinityFree.
   Вывод: хостинг только статика/PHP, значит, сайт должен собираться в статические файлы.
2. Проверил окружение: Node 24, npm 11, git 2.55, `gh` авторизован.
3. Установил скиллы `iart-ai/web-animation-skills` (9 шт.).
   **Нашёл конфликт:** `60fps-animation` есть в обоих источниках. Поставил вариант tribunal-kit как
   `60fps-animation-tribunal` (DEC-05).
4. Подключил marketplace `freshtechbro/claudedesignskills`, установил 5 бандлов (22 скилла) со `--scope project`.
   Бандлы включают `threejs-webgl`, `gsap-scrolltrigger`, `react-three-fiber` из промпта.
5. Проверил безопасность скиллов (нет hooks/MCP/опасных команд) и лицензии (все MIT).
6. **Задал Родиону 3 вопроса**, ответы ниже.
7. Создал `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/PLAN.md`, `docs/TSIS-CHECKLIST.md`, `docs/DECISIONS.md`,
   `docs/TECH-NOTES.md`, этот журнал; создал публичный репозиторий на GitHub.

## Решения Родиона в этом обмене 👤

| Вопрос ИИ | Ответ Родиона |
|---|---|
| Репозиторий публичный или приватный? | **Public** |
| Стек? (Vite + vanilla + GSAP / React + Vite + R3F / чистый HTML) | **React + Vite + R3F** (ИИ рекомендовал Vite + vanilla, Родион выбрал другое) |
| Визуальный стиль? (тёмный кинематографичный / сдержанный / смешанный) | **Тёмный, кинематографичный** |
| В коммитах личный gmail; заменить на GitHub-noreply перед публикацией? | **Да, noreply** (DEC-10) |

## Проблемы, которые нашли

- Встроенный просмотрщик PDF не работал (нет `pdftoppm`), поэтому текст извлекли через PyMuPDF.
- Конфликт имён скиллов (см. выше).
- Дедлайн 6 декабря: на всё 4 дня, план сжат по дням.
- Скиллы из плагинов загружаются только в новой сессии Claude Code.
- Перед публикацией: личный gmail в метаданных коммитов → заменён на noreply (DEC-10).

## Как проверили

- `npx skills list` / дерево `.claude/skills/`, `skills-lock.json` (10 записей с commit и хешем)
- `claude plugin list`: 5 плагинов, scope `project`
- Сверка каждого пункта TSIS со слайдов 17–35 и 43–54 → `docs/TSIS-CHECKLIST.md`

## Оценка Родиона

> _(заполняет Родион: что было полезно, что пришлось менять, насколько доверяешь результату)_
