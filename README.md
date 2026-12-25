<div align="center">
  <h1>Markket</h1>
  <p>Маркетплейс с витриной, кабинетом продавца и оформлением заказов</p>
  <p><strong>React 19</strong> · ASP.NET Core 9 · Entity Framework Core · PostgreSQL 17 · Redis · Docker Compose</p>
  <p>
    <a href="https://github.com/iptmaz7/MarketPlace/releases/latest/download/Markket.zip">Скачать Markket.zip</a> ·
    <a href="#быстрый-запуск">Запуск</a> ·
    <a href="ARCHITECTURE.md">Архитектура</a> ·
    <a href="docs/API.md">HTTP API</a> ·
    <a href="docs/README.en.md">English</a>
  </p>
</div>

![Главная страница Markket](docs/images/storefront.png)

В Markket можно пройти весь путь от публикации товара до покупки. Продавец создаёт карточку, загружает фотографию и назначает цену. Покупатель находит товар в каталоге, сравнивает отзывы, оформляет заказ и видит его в истории. Заказы сохраняются в PostgreSQL. Списания денег и доставки в демоверсии нет.

## Быстрый запуск

Понадобится **Docker с Docker Compose**. Скачайте **Markket.zip** из раздела [Releases](https://github.com/iptmaz7/MarketPlace/releases), распакуйте и откройте терминал в папке с `compose.yaml`. Для запуска из исходников можно использовать ту же команду.

```bash
docker compose up -d --build
```

Откройте **[магазин](http://localhost:8080)** или [Swagger UI](http://localhost:8080/swagger). При первом запуске Docker загрузит образы. ASP.NET Core применит миграции и заполнит пустую базу восемью товарами и тремя отзывами.

В ZIP уже есть собранный интерфейс и API. Устанавливать Node.js, .NET, PostgreSQL и Redis на компьютер не требуется. Чтобы остановить приложение с сохранением данных, выполните `docker compose down`.

### Посмотреть обе роли

Нажмите **Log in**. Пароль для обоих демонстрационных аккаунтов — `MarkketDemo!`.

| Роль | Email | Что попробовать |
| --- | --- | --- |
| Покупатель | `buyer@markket.test` | Найдите **Orbit Headphones**, добавьте в корзину и нажмите **Cart → Place Order**. Проверьте заказ в **History**. |
| Продавец | `seller@markket.test` | Откройте **Sell → Edit**, измените цену или загрузите JPEG/PNG до 5 МБ. Проверьте карточку в каталоге. |

Для регистрации нового пользователя выберите **Log in → Register**. В локальном режиме шестизначный код появляется в журнале приложения.

```bash
docker compose logs -f api
```

> Демонстрационные аккаунты предназначены для локального запуска. Приложение доступно на `127.0.0.1`. Если порт 8080 занят, создайте рядом с `compose.yaml` файл `.env` со строкой `MARKKET_PORT=8088` и снова выполните команду запуска. Для существующей базы сначала [проверьте миграции](docs/DEVELOPMENT.md#перед-обновлением-существующей-базы).

## Интерфейс

| Каталог | Корзина | Кабинет продавца |
| :---: | :---: | :---: |
| [![Каталог с рейтингами](docs/images/catalog.png)](docs/images/catalog.png) | [![Корзина с двумя товарами](docs/images/cart.png)](docs/images/cart.png) | [![Редактирование товара](docs/images/seller.png)](docs/images/seller.png) |

## Как устроен проект

```mermaid
flowchart LR
    UI["React · Vite"] -->|HTTP + cookie| API["ASP.NET Core"]
    API -->|EF Core| DB[("PostgreSQL")]
    API -->|Коды и токены| Cache[("Redis")]
    API -->|Фото товаров| Volume["Том uploads"]
```

- **Корзина и заказы.** [CartService](Services/CartService.cs) обрабатывает изменения одного покупателя последовательно. Создание заказа и очистка корзины выполняются в одной транзакции. Названия и цены сохраняются в истории, даже если продавец удалит товар.
- **Каталог.** [Запросы EF Core](Data/CatalogQueries.cs) фильтруют товары по названию, описанию, категории и цене. Страница каталога получает рейтинги и число отзывов одним HTTP-запросом.
- **Регистрация.** [RegistrationCodes](Services/RegistrationCodes.cs) ограничивает повторные отправки и число попыток. Сервер проверяет роль и владельца товара при изменениях. Пароли хранятся в виде bcrypt-хешей.
- **Интерфейс.** [React-клиент](frontend/README.md) отменяет устаревшие запросы поиска, хранит избранное в браузере и восстанавливает сеанс по cookie. В релизе интерфейс и API обслуживает один процесс ASP.NET Core.

## Проверки и сборка

[12 интеграционных тестов](tests/marketplace.test.mjs) проверяют реальные HTTP-запросы с PostgreSQL и Redis. В том числе проверяются одновременные добавления в корзину, двойное оформление заказа, разграничение прав и сохранение истории после удаления товара.

```bash
bash tests/integration.sh
```

[GitHub Actions](.github/workflows/backend.yml) собирает обе части проекта, запускает тесты, распаковывает готовый ZIP и проверяет запуск через Compose. Для тега `v*` проверенный архив прикрепляется к релизу.

[Разработка и сборка ZIP](docs/DEVELOPMENT.md) · [Примеры запросов](Markket.http) · [Технические решения и ограничения](ARCHITECTURE.md)
