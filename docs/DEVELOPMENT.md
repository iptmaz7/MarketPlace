# Разработка и настройка

[Главная](../README.md) · [HTTP API](API.md) · [Архитектура](../ARCHITECTURE.md)

## Сборка из исходников

```bash
docker compose -f compose.yaml up -d --build
```

Указание файла позволяет пересобрать код даже внутри распакованного релиза.
При работе с готовой сборкой в ZIP Compose автоматически использует `compose.override.yaml`
и каталог `app/`. Для остановки проекта, запущенного с `-f compose.yaml`,
используйте `docker compose -f compose.yaml down`.

Для настройки скопируйте [пример](../.env.example) в `.env` в корне репозитория.
Порт задаёт `MARKKET_PORT`. Пример значения — `8088`. Значение `MARKKET_DEMO=false`
отключает добавление демонстрационных данных в пустую БД. Существующие данные
сохраняются. Пароль `POSTGRES_PASSWORD` задают до инициализации тома PostgreSQL.
База и Redis доступны внутри сети Compose. Из контейнеров на хост опубликован
только порт приложения на 127.0.0.1.

## Перед обновлением существующей базы

При запуске API автоматически выполняются миграции. Миграция
`20261225145548_MarketplaceQueryIndexes` добавляет уникальные индексы на
`lower("Email")` и `lower("UserName")`. Перед обновлением проверьте базу.

```sql
SELECT lower("Email"), count(*) FROM "Users"
GROUP BY lower("Email") HAVING count(*) > 1;

SELECT lower("UserName"), count(*) FROM "Users"
GROUP BY lower("UserName") HAVING count(*) > 1;
```

Если запросы вернули строки, согласуйте исправление данных до запуска.
Миграция остановится при конфликте и не будет объединять или удалять аккаунты.
Для большой базы запланируйте окно обновления, поскольку построение индексов
может блокировать запись. На пустой базе ручная подготовка не нужна.

## API без Docker Compose

Запустите PostgreSQL и Redis, затем задайте строку подключения через переменные окружения:

```bash
export ASPNETCORE_ENVIRONMENT=Development
export ConnectionStrings__DefaultConnection='Host=localhost;Port=5432;Database=marketplace;Username=marketplace;Password=change-me'
export ConnectionStrings__Redis='localhost:6379'
dotnet restore Markket.csproj
dotnet run --project Markket.csproj
```

По умолчанию API запускается на `http://localhost:5208`. Примеры запросов находятся в [Markket.http](../Markket.http).

Для разработки интерфейса используйте [Vite](../frontend/README.md).
Чтобы заполнить пустую базу при локальном запуске, задайте `Demo__Enabled=true` в Development.

## Настройка email в Production

Для внешнего развёртывания нужны HTTPS, отдельная конфигурация Production и собственные секреты.
Не публикуйте демонстрационные аккаунты и журналы Development.

Production не выводит проверочные коды в лог. Настройте SMTP через переменные окружения:

```text
Email__Provider=Smtp
Email__FromAddress=no-reply@example.com
Email__FromName=Mini Marketplace
Email__SmtpHost=smtp.example.com
Email__SmtpPort=587
Email__SmtpUser=user
Email__SmtpPassword=password
Email__EnableSsl=true
```

Если SMTP не настроен, endpoint отправки кода вернёт `503 Service Unavailable`, не раскрывая код пользователю.

## Миграции

Приложение применяет migrations автоматически при старте. Для ручной сборки новой миграции:

```bash
dotnet ef migrations add MigrationName
```

## Проверки

Нужны Bash, Docker, .NET 9 SDK и Node.js 22 с npm.

```bash
dotnet build Markket.csproj -c Release -warnaserror
(cd frontend && npm ci && npm run lint -- --deny-warnings && npm run build)
bash tests/integration.sh --no-build
```

Скрипт создаёт временные PostgreSQL и Redis на свободных портах localhost,
публикует API во временный каталог и проверяет его по HTTP. После завершения
скрипт удаляет эти контейнеры и каталог. Запущенный Docker Compose и локальный
`.env` не нужны. Для отдельного прогона API достаточно `bash tests/integration.sh`.
Если `frontend/dist` собран, тест дополнительно проверяет раздачу сайта.

## Релиз

На Linux с Bash, .NET 9 SDK, Node.js 22, npm, zip, unzip, curl и Docker Compose выполните

```bash
bash scripts/release.sh
bash tests/release.sh
```

Первый скрипт собирает `release/Markket.zip` из отдельной копии исходников.
Второй распаковывает этот ZIP, запускает временный проект Compose и проверяет
страницу, JS-бандл, каталог и оба демоаккаунта. Затем он удаляет только свой проект и его тома.

[GitHub Actions](../.github/workflows/backend.yml) запускает проверки при изменениях
в ветках `main`, `Backend`, `master` и при ручном запуске. Архив доступен
в артефактах сборки. При отправке тега вида `v1.0.0` отдельное задание создаёт
GitHub Release и прикрепляет проверенный `Markket.zip`. Используйте новый тег
для каждой версии.
