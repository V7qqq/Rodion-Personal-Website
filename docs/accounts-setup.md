# Аккаунты и «Моя коллекция футболок»: настройка на InfinityFree (DEC-41)

Код API лежит в `public/api/` и попадает в сборку как `dist/api/`. Секреты и фото в git не попадают: их создают
прямо на сервере. Шаги делает Родион, один раз.

## 1. База данных

1. Панель InfinityFree → **MySQL Databases** → создать базу (например, `site`).
2. Записать из панели: **MySQL Host** (вида `sqlXXX.infinityfree.com`), **имя базы** (`if0_…_site`),
   **пользователя** (`if0_…`) и **пароль** (пароль аккаунта хостинга, показан в панели).
3. **phpMyAdmin** → выбрать базу → **Import** → файл `public/api/_inc/schema.mysql.sql` из репозитория.
   Появятся таблицы `users` и `attempts`.

## 2. Секретный ключ JWT

На своём компьютере выполнить и скопировать результат (64 символа):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Ключ никому не показывать, в git и в отчёт не класть. Если его сменить, все пользователи выйдут из аккаунтов.

## 3. Файл `config.php` на сервере

1. Загрузить сборку как обычно (`dist/` → `htdocs/`). Папка `htdocs/api/` придёт вместе с ней.
2. В File Manager открыть `htdocs/api/_inc/`, скопировать `config.example.php` в `config.php`.
3. В `config.php` вписать host, имя базы, пользователя, пароль и ключ из шага 2.

Проверка: `https://<сайт>/api/me.php` отвечает `{"user":null}`. Если ответ `{"error":"not_configured"}`, значит
`config.php` не найден или ключ короче 32 символов. `https://<сайт>/api/_inc/config.php` должен давать 403.

## 4. Фото коллекции

1. Подготовить фото: WebP или JPEG, до ~1600 px по длинной стороне, **без EXIF/GPS** (можно положить в папку
   над репозиторием и прогнать `npm run assets` по образцу других фото, либо любой утилитой без метаданных).
2. По FTP или в File Manager создать `htdocs/api/_private/shirts/` и загрузить туда фото.
3. Необязательно: `shirts.json` в той же папке задаёт порядок и подписи на 4 языках:

```json
{
  "items": [
    { "file": "01.webp", "title": { "ru": "…", "kk": "…", "en": "…", "es": "…" } },
    { "file": "02.webp" }
  ]
}
```

Без `shirts.json` фото идут по имени файла. Имя файла: латиница, цифры, `_ . -`, расширение
`webp`, `jpg`, `jpeg`, `png` или `avif`.

Проверка: `https://<сайт>/api/_private/shirts/01.webp` должен давать 403, а на странице коллекции после входа фото
видны.

## 5. Локальный запуск

PHP 7.4+ с `pdo_sqlite` (на Windows — портативный PHP, путь в `PHP_BIN`):

```powershell
$env:PHP_BIN = "C:\путь\к\php.exe"; npm run api
```

```powershell
npm run dev
```

`npm run api` хранит базу в `.data/dev.sqlite`, фото берёт из `public/api/_private/shirts/` (обе папки в
`.gitignore`). Тесты: `npm test` (включая API) и `npm run test:e2e` поднимают PHP сами.
