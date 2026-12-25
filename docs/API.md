# HTTP API

[Главная](../README.md) · [Примеры HTTP-запросов](../Markket.http) · [Swagger UI](http://localhost:8080/swagger)

При запуске через Compose базовый адрес — `http://localhost:8080`.
При запуске через `dotnet run` по умолчанию используется порт 5208.
После регистрации или входа сохраняйте cookie `Marketplace.Auth` между запросами.
В режиме Development схема доступна по пути `/openapi/v1.json`.

```bash
curl 'http://localhost:8080/api/products?category=1&pageSize=4'
```


## Авторизация

- `POST /api/registration/send-code`
- `POST /api/registration/verify-code`
- `POST /api/registration/register`
- `POST /api/login`
- `GET /api/login/me` — текущий пользователь по cookie, без сеанса возвращает 401
- `POST /api/login/logout`

В запросе регистрации `role: 0` создаёт покупателя, `role: 1` — продавца.

## Товары

- `GET /api/products?search=&category=&minPrice=&maxPrice=&page=1&pageSize=20`
- `GET /api/products/{id}`
- `POST /api/products` — продавец
- `PUT /api/products/{id}` — владелец товара
- `DELETE /api/products/{id}` — владелец товара
- `POST /api/products/{id}/image` — владелец товара

Поиск охватывает название и описание без учёта регистра. Дополнительные
фильтры — `authorId` и повторяемый параметр `ids` (до 100 идентификаторов).
Ответы содержат `averageRating` и `reviewCount`. В цене допускаются не более
двух знаков после запятой.

Тип товара передаётся в поле `category`: `0` — Other, `1` — Electronics, `2` — Clothing, `3` — Home, `4` — Beauty, `5` — Accessories.

## Отзывы

- `GET /api/reviews?productId=&rating=&page=1&pageSize=20`
- `GET /api/reviews/{id}`
- `POST /api/reviews`
- `PUT /api/reviews/{id}` — автор
- `DELETE /api/reviews/{id}` — автор
- `GET /api/products/{productId}/reviews`
- `GET /api/products/{productId}/rating`

## Корзина и заказы

- `GET /api/cart`
- `POST /api/cart/items`
- `POST /api/cart/items/{productId}/decrement` — убрать одну единицу
- `DELETE /api/cart/items/{productId}` — убрать всю позицию
- `POST /api/orders`
- `GET /api/orders`

Все endpoints корзины, заказов и изменения отзывов требуют cookie-аутентификации.
